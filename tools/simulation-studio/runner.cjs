const path = require("node:path");
const {Worker} = require("node:worker_threads");
const {performance} = require("node:perf_hooks");
const {createHash} = require("node:crypto");
const {summary,merge,result,resolvedAttacks,outcomesResolved} = require("./aggregate.cjs");
const {hardware,benchmarkWorkers,int} = require("./config.cjs");
const {campaignSummary,mergeCampaign,campaignResult} = require("./campaign-stats.cjs");

function aggregateFingerprint(statistics) {
  // First insertion into a counter row depends on which worker returns first.
  const canonical=JSON.stringify(statistics,(_key,value)=>{
    if(!value||typeof value!=="object"||Array.isArray(value))return value;
    return Object.fromEntries(Object.keys(value).sort().map(key=>[key,value[key]]));
  });
  return createHash("sha256").update(canonical).digest("hex");
}

class WorkerSlot {
  constructor(data) {
    this.worker = new Worker(path.join(__dirname,"worker.cjs"),{workerData:data});
    this.ready = new Promise((resolve,reject) => { this.request = {resolve,reject}; });
    this.worker.on("message", value => {
      const request = this.request;
      this.request = null;
      request.resolve(value);
    });
    this.worker.on("error",error => this.fail(error));
    this.worker.on("exit",code => this.fail(new Error(`Worker zakończył pracę (kod ${code}).`)));
  }

  fail(error) {
    this.error = error;
    this.request?.reject(error);
    this.request = null;
  }

  async run(batch) {
    if(this.error) throw this.error;
    return new Promise((resolve,reject) => {
      this.request = {resolve,reject};
      this.worker.postMessage(batch);
    });
  }
}

class CombatPool {
  constructor(input,config,workers) {
    this.campaign=config.mode==="campaign";
    this.cancel = new Int32Array(new SharedArrayBuffer(4));
    this.slots = [];
    try {
      for(let i=0;i<workers;i++) this.slots.push(new WorkerSlot({input,config,cancel:this.cancel.buffer}));
    } catch(error) {
      for(const slot of this.slots) void slot.ready.catch(()=>{});
      void this.close();
      throw error;
    }
  }

  get stopped() {return Atomics.load(this.cancel,0) !== 0}
  stop() {Atomics.store(this.cancel,0,1)}
  async ready() {await Promise.all(this.slots.map(slot => slot.ready))}

  async warmup(count,batch={}) {
    await Promise.all(this.slots.map(slot => slot.run({start:1,end:count+1,...batch})));
  }

  async run(count,{onProgress,traceIndex,strategy,seedBase,detail}={}) {
    const aggregate = this.campaign?campaignSummary():summary();
    const combine=this.campaign?mergeCampaign:merge;
    const resolved=()=>this.campaign?aggregate.completed:outcomesResolved(aggregate);
    const batchSize = Math.min(this.campaign?32:128,Math.max(this.campaign?1:8,Math.floor(count/(this.slots.length*12))));
    const started = performance.now();
    const startRssBytes = process.memoryUsage.rss();
    let peakRssBytes = startRssBytes, lastProgress = 0, next = 1, failure;
    const update = force => {
      peakRssBytes = Math.max(peakRssBytes,process.memoryUsage.rss());
      const now = performance.now();
      if(!force && now-lastProgress < 125) return;
      lastProgress = now;
      onProgress?.({processed:aggregate.done-aggregate.outcomes.stopped,resolved:resolved(),total:count,
        ...(this.campaign?{bestRound:aggregate.bestRound,battles:aggregate.battles}:null),
        elapsedSeconds:(now-started)/1000,rate:(aggregate.done-aggregate.outcomes.stopped)*1000/Math.max(1,now-started)});
    };
    const sampler = setInterval(() => update(false),125);
    try {
      await Promise.all(this.slots.map(async slot => {
        try {
          while(next<=count&&!this.stopped) {
            const start = next, end = Math.min(count+1,start+batchSize);
            next = end;
            combine(aggregate,await slot.run({start,end,traceIndex,strategy,seedBase,detail}));
            update(false);
          }
        } catch(error) {
          failure ??= error.message;
          this.stop();
        }
      }));
    } finally {
      clearInterval(sampler);
      update(true);
    }
    const seconds = (performance.now()-started)/1000;
    return {aggregate,failure,stopped:this.stopped,performance:{seconds,startRssBytes,peakRssBytes,
      fightsPerSecond:(aggregate.done-aggregate.outcomes.stopped)/seconds,
      attacksPerSecond:(this.campaign?aggregate.attacks:resolvedAttacks(aggregate))/seconds}};
  }

  async close() {
    await Promise.allSettled(this.slots.map(slot => slot.worker.terminate()));
  }
}

async function simulate(input,config,build,{signal,onProgress}={}) {
  const date = new Date().toISOString();
  const started = performance.now();
  const pool = new CombatPool(input,config,config.workers);
  const stop = () => pool.stop();
  signal?.addEventListener("abort",stop);
  if(signal?.aborted) stop();
  try {
    await pool.ready();
    const run = await pool.run(config.count,{onProgress,traceIndex:config.logIndex});
    const results = result(run.aggregate,config.count);
    return {kind:"simulation",status:run.failure?"error":run.stopped?"stopped":"completed",meta:{...input.meta,date,hardware,config,build},
      results, failure:run.failure, performance:{...run.performance,wallSeconds:(performance.now()-started)/1000}};
  } finally {
    signal?.removeEventListener("abort",stop);
    await pool.close();
  }
}

function benchmarkConfig(count=5000,repeats=3,warmup=64) {
  return {count:int(count,1,1000000,"Walki w pomiarze"),repeats:int(repeats,2,10,"Powtórzenia"),warmup:int(warmup,1,10000,"Rozgrzewka na worker")};
}

async function benchmark(input,config,build,protocol,{signal,onProgress,candidates=benchmarkWorkers}={}) {
  const date = new Date().toISOString();
  const campaign = config.mode==="campaign";
  const strategy=campaign?config.strategies[0].params:undefined;
  const rows = [];
  let baseline, reference, current=0, resolved=0;
  const total = candidates.length*protocol.repeats*protocol.count;
  for(const workers of candidates) {
    if(signal?.aborted) break;
    const measurements = [];
    let pool, failure;
    const stop = () => pool?.stop();
    signal?.addEventListener("abort",stop);
    try {
      pool = new CombatPool(input,config,workers);
      if(signal?.aborted) stop();
      await pool.ready();
      await pool.warmup(protocol.warmup,{strategy});
      for(let repeat=1;repeat<=protocol.repeats&&!pool.stopped;repeat++) {
        const run = await pool.run(protocol.count,{strategy,onProgress:progress => onProgress?.({...progress,total,
          processed:current+progress.processed, resolved:resolved+progress.resolved, workers, repeat})});
        const {outcomes,done} = run.aggregate;
        const statistics=campaign?campaignResult(run.aggregate,protocol.count,config.minGroup):result(run.aggregate,protocol.count);
        const fingerprint = aggregateFingerprint(statistics);
        if(done === protocol.count && !run.stopped && !run.failure) reference ??= fingerprint;
        measurements.push({...run.performance,outcomes,processed:done-outcomes.stopped,
          attacks:campaign?run.aggregate.attacks:resolvedAttacks(run.aggregate),unstarted:protocol.count-done,
          errors:campaign?Object.entries(outcomes).filter(([key])=>!["death","roundLimit","stopped"].includes(key)).reduce((sum,[,n])=>sum+n,0)
            :outcomes.engineError+outcomes.invalidStat,
          interrupted:(outcomes.turnLimit??0)+(outcomes.eventLimit??0)+(outcomes.actionLimit??0)+outcomes.stopped+protocol.count-done,
          stopped:run.stopped,fingerprint});
        current += done-outcomes.stopped;
        resolved += campaign?run.aggregate.completed:outcomesResolved(run.aggregate);
        failure = run.failure;
      }
    } catch(error) { failure = error.message; }
    finally {
      signal?.removeEventListener("abort",stop);
      await pool?.close();
    }
    const valid = measurements.length === protocol.repeats && !failure && measurements.every(row =>
      row.fingerprint === reference && !row.stopped && !row.errors && !row.interrupted);
    const mismatches = measurements.filter(row => row.processed === protocol.count && row.fingerprint !== reference).length;
    const times = measurements.map(row => row.seconds).sort((a,b) => a-b);
    const seconds = times.length ? (times[Math.floor((times.length-1)/2)]+times[Math.floor(times.length/2)])/2 : null;
    if(workers === 1 && valid) baseline = seconds;
    const representative = measurements.find(row => row.processed === protocol.count);
    rows.push({workers,valid,seconds, fightsPerSecond:representative&&seconds?protocol.count/seconds:null,
      attacksPerSecond:representative&&seconds?representative.attacks/seconds:null,
      speedup: baseline&&valid?baseline/seconds:null, peakRssBytes:measurements.length?Math.max(...measurements.map(row=>row.peakRssBytes)):null,
      errors:measurements.reduce((n,row)=>n+row.errors,0),mismatches,
      interrupted:measurements.reduce((n,row)=>n+row.interrupted,0),
      measurements,failure});
  }
  const best = rows.filter(row => row.valid).sort((a,b)=>a.seconds-b.seconds||a.workers-b.workers)[0]?.workers ?? null;
  return {kind:campaign?"campaignbench":"benchmark",status:signal?.aborted?"stopped":best===null?"error":"completed",meta:{...input.meta,date,hardware,config,build},
    protocol,candidates,rows,best};
}

module.exports = {CombatPool,simulate,benchmark,benchmarkConfig};
