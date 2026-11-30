const {parentPort, workerData} = require("node:worker_threads");
const {createEngine} = require("./engine.cjs");
const {summary, telemetry, record} = require("./aggregate.cjs");
const {campaignSummary,campaignTelemetry} = require("./campaign-stats.cjs");
const {player} = require("./strategy.cjs");

const {input,config,cancel} = workerData;
const engine = createEngine(input);
const isCampaign = config.mode==="campaign";
const build = isCampaign?engine.prepareCampaign(config):engine.prepare(config);
const flag = new Int32Array(cancel);
const stopped = () => Atomics.load(flag,0) !== 0;

parentPort.on("message", ({start,end,traceIndex,strategy,seedBase=config.seed,detail=true}) => {
  if(isCampaign){
    const total=campaignSummary(), reusable=strategy.rarePlanning>0?null:player(strategy);
    for(let index=start;index<end&&!stopped();index++){
      const seed=(seedBase+index-1)>>>0;
      const meter=campaignTelemetry(total,index,seed,{detail,trace:traceIndex===index});
      meter.finish(engine.runCampaign(build,seed,reusable??player(strategy),{observe:meter.observe,trace:meter.trace,stop:stopped,
        onRare:meter.onRare,onPlan:meter.onPlan,onOpening:meter.onOpening}));
    }
    parentPort.postMessage(total);
    return;
  }
  const total = summary();
  for(let index=start;index<end&&!stopped();index++) {
    const seed = (config.seed+index-1) >>> 0;
    const trace = traceIndex === index;
    const metrics = telemetry(trace);
    const fight = engine.run(build,seed,{observe:metrics.observe,trace,stop:stopped});
    record(total,fight,metrics,index,seed);
  }
  parentPort.postMessage(total);
});
parentPort.postMessage("ready");
