const sides = ["player","enemy"];
const amountFields = new Set(["damage","prevented","recovered","effectiveArmor","penetration","healing","reflected","blockPrevented"]);
const metricKeys = ["attempts","skipped","hits","crits","dodges","blockAttempts","blocks","bonus","extra","counters","stuns","armorIgnored",...amountFields];
const moneyKeys = ["reward","purse","exp","maxHpGain","levelGain","skillPoints","generalPoints","subclassPoints","permanentLayers"];
// Rozliczenie złota na poziomie walki. Pola są kwotami (w setnych) lub licznikami i sumują się liniowo między workerami.
const economyKeys = ["fights","goldStart","goldEnd","rewardGold","stolenGold","otherGold","stealAttempts","stealSuccesses","stealEmpty","stolenFights"];
const baseMetrics = () => Object.fromEntries(metricKeys.map(key => [key,0]));
const outcomes = ["win","loss","doubleDeath","turnLimit","eventLimit","engineError","invalidStat","stopped"];
const complete = new Set(outcomes.slice(0,3));
const maxSamples = 12;
const maxTrace = 25000;

function cents(value) {
  if (!Number.isFinite(value)) throw Object.assign(new Error("Wartość wkładu efektu lub wyniku nie jest skończona."),{code:"invalidStat"});
  const rounded = Math.round(value * 100);
  return Number.isSafeInteger(rounded) ? rounded : BigInt(Math.round(value)) * 100n;
}

function add(a,b) {
  if (typeof a === "number" && typeof b === "number" && Number.isSafeInteger(a+b)) return a+b;
  return BigInt(a)+BigInt(b);
}

function increment(target,key,value=1) { target[key] = add(target[key] ?? 0,value); }

function group(map, key, create) {
  if (!map.has(key)) map.set(key,create());
  return map.get(key);
}

function summary() {
  return {done:0, events:0, outcomes:Object.fromEntries(outcomes.map(key => [key,0])), turns:new Map(),
    hp:{player:{sum:0,min:Infinity,max:-Infinity},enemy:{sum:0,min:Infinity,max:-Infinity}},
    sides:{player:baseMetrics(),enemy:baseMetrics()}, effects:new Map(), rewards:Object.fromEntries(moneyKeys.map(key => [key,0])),
    economy:Object.fromEntries(economyKeys.map(key => [key,0])), anomalies:new Map(), trace:null};
}

function telemetry(trace) {
  const sides = {player:baseMetrics(), enemy:baseMetrics()};
  const effects = new Map(), guards = new Map(), log = trace ? [] : null;
  let omitted = 0;
  function effect(data) {
    const {id,side,source,origin,name,action,trigger} = data;
    return group(effects,JSON.stringify([side,source,id]),() => ({id,side,source,origin,name,action,trigger,
      activations:0, fightsWithActivation:0, eligibleEvents:0, attacksWithStacks:0, stacksOnAttacks:0,
      executed:0, uses:{}, changes:{}}));
  }
  function observe(type,data) {
    if(log) {
      if(log.length < maxTrace) log.push(structuredClone({type,...data}));
      else omitted++;
    }
    const stats = sides[data.side];
    if(type === "strike") {
      stats.attempts++;
      if(data.kind === "bonus") stats.bonus++;
      if(data.kind === "extra") stats.extra++;
      if(data.kind === "counter") stats.counters++;
      if(data.source && typeof data.source === "object") effect(data.source).executed++;
    } else if(type === "hit") {
      stats.hits++;
      if(data.critical) stats.crits++;
      if(data.ignoredArmor) stats.armorIgnored++;
      for(const key of ["prevented","recovered","effectiveArmor","penetration"]) increment(stats,key,cents(data[key]));
    } else if(type === "dodge") stats.dodges++;
    else if(type === "block") {
      stats.blockAttempts++;
      if(data.blocked) {stats.blocks++;increment(stats,"blockPrevented",cents(data.prevented))}
    } else if(type === "consumed") increment(effect(data).uses,"consumed");
    else if(type === "skip") stats.skipped++;
    else if(type === "heal") increment(stats,"healing",cents(data.amount));
    else if(type === "reflect") increment(stats,"reflected",cents(data.amount));
    else if(type === "effectEligible") effect(data).eligibleEvents++;
    else if(type === "attackStacks") {
      const row = effect(data);
      row.attacksWithStacks++;
      row.stacksOnAttacks += data.stacks;
    } else if(type === "effect" || type === "effectContribution") {
      const row = effect(data);
      if(type === "effect"){
        row.name = data.name;
        row.action = data.action;
        row.trigger = data.trigger;
        row.activations++;
        row.fightsWithActivation = 1;
        if(data.action === "skipAttack") sides[data.target].stuns++;
        if(data.stat && data.value !== undefined) increment(row.changes,`stat:${data.stat}`,cents(data.value));
      }
      for(const [key,value] of Object.entries(data.changes ?? {})) if(value !== 0) increment(row.changes,key,cents(value));
    } else if(type === "layer") {
      const row = effect(data);
      increment(row.uses,data.reason);
      increment(row.changes,`stat:${data.stat}:${data.reason}`,cents(data.value));
    } else if(type === "conditionEnded") increment(effect(data).uses,"conditionEnded");
    else if(type === "guard") guards.set(data.kind,(guards.get(data.kind) ?? 0)+1);
  }
  return {sides,effects,guards,log,observe,get omitted(){return omitted}};
}

function mergeEffect(map,key,data) {
  const counters = ["activations","fightsWithActivation","eligibleEvents","attacksWithStacks","stacksOnAttacks","executed"];
  const row = group(map,key,() => ({...data,...Object.fromEntries(counters.map(field=>[field,0])),uses:{},changes:{}}));
  row.name ??= data.name;
  row.action ??= data.action;
  row.trigger ??= data.trigger;
  for(const field of counters)row[field] += data[field];
  for(const field of ["uses","changes"]) for(const [name,value] of Object.entries(data[field])) increment(row[field],name,value);
}

function anomaly(map,key,count,samples) {
  const row = group(map,key,() => ({count:0,samples:[]}));
  row.count += count;
  row.samples = row.samples.concat(samples).sort((a,b) => a.index-b.index).slice(0,maxSamples);
}

// Księguje złoto jednej walki. Nagroda i kradzież pochodzą z raportu walki, a „inne” to reszta
// zmiany stanu złota (np. efekty), więc suma pozycji zawsze zgadza się ze stanem początkowym i końcowym.
function ledger(economy,fight) {
  const {report} = fight;
  if(!Number.isFinite(fight.goldStart) || !Number.isFinite(fight.goldEnd)) return;
  const reward = cents(report.reward ?? 0), stolen = cents(report.stolen ?? 0);
  increment(economy,"fights");
  increment(economy,"goldStart",cents(fight.goldStart));
  increment(economy,"goldEnd",cents(fight.goldEnd));
  increment(economy,"rewardGold",reward);
  increment(economy,"stolenGold",stolen);
  increment(economy,"otherGold",cents(fight.goldEnd)-cents(fight.goldStart)-reward+stolen);
  increment(economy,"stealAttempts",report.stealAttempts ?? 0);
  increment(economy,"stealSuccesses",report.stealSuccesses ?? 0);
  if((report.stealSuccesses ?? 0) > 0 && !stolen) increment(economy,"stealEmpty",report.stealSuccesses);
  if(stolen) increment(economy,"stolenFights");
}

function record(total,fight,metrics,index,seed) {
  const {outcome,report} = fight;
  total.done++;
  total.events += fight.events;
  total.outcomes[outcome]++;
  if(outcome !== "invalidStat" && outcome !== "engineError") {
    metrics.sides.player.damage = cents(report.dealt);
    metrics.sides.enemy.damage = cents(report.received);
    for(const side of sides) for(const key of metricKeys) increment(total.sides[side],key,metrics.sides[side][key]);
    for(const [key,data] of metrics.effects) mergeEffect(total.effects,key,data);
  }
  if(complete.has(outcome)) {
    total.turns.set(fight.turns,(total.turns.get(fight.turns) ?? 0)+1);
    for(const [side,hp] of [["player",fight.hp],["enemy",fight.enemyHp]]) {
      const row = total.hp[side];
      row.sum = add(row.sum,cents(hp));
      row.min = Math.min(row.min,hp);
      row.max = Math.max(row.max,hp);
    }
    for(const key of moneyKeys) increment(total.rewards,key,cents(report[key] ?? fight[key]));
    ledger(total.economy,fight);
  } else if(outcome !== "stopped") anomaly(total.anomalies,outcome,1,[{index,seed,message:fight.message}]);
  for(const [kind,count] of metrics.guards) anomaly(total.anomalies,`guard:${kind}`,count,[{index,seed}]);
  if(metrics.log) total.trace = {index,seed,outcome,events:metrics.log,omitted:metrics.omitted,state:fight.state,message:fight.message};
}

function merge(target, part) {
  target.done += part.done;
  target.events += part.events;
  for(const [key,value] of Object.entries(part.outcomes)) target.outcomes[key] += value;
  for(const [key,value] of part.turns) target.turns.set(key,(target.turns.get(key) ?? 0)+value);
  for(const side of sides) {
    target.hp[side].sum = add(target.hp[side].sum,part.hp[side].sum);
    target.hp[side].min = Math.min(target.hp[side].min,part.hp[side].min);
    target.hp[side].max = Math.max(target.hp[side].max,part.hp[side].max);
    for(const key of metricKeys) increment(target.sides[side],key,part.sides[side][key]);
  }
  for(const key of moneyKeys) increment(target.rewards,key,part.rewards[key]);
  for(const key of economyKeys) increment(target.economy,key,part.economy[key]);
  for(const [key,data] of part.effects) mergeEffect(target.effects,key,data);
  for(const [key,{count,samples}] of part.anomalies) anomaly(target.anomalies,key,count,samples);
  target.trace ??= part.trace;
}

function outcomesResolved(total) {return [...complete].reduce((sum,key) => sum+total.outcomes[key],0)}
function resolvedAttacks(total) {return sides.reduce((sum,side) => sum+total.sides[side].attempts-total.sides[side].skipped,0)}
const human = value => Number(value)/100;

function economyResult(total) {
  const e = total.economy, fights = Number(e.fights), per = value => fights ? human(value)/fights : null;
  const gains = human(e.rewardGold) + Math.max(0,human(e.otherGold)), losses = human(e.stolenGold) + Math.max(0,-human(e.otherGold));
  return {fights, goldStart:{total:human(e.goldStart),mean:per(e.goldStart)}, goldEnd:{total:human(e.goldEnd),mean:per(e.goldEnd)},
    gains:{total:gains,rewards:human(e.rewardGold),other:Math.max(0,human(e.otherGold))},
    losses:{total:losses,stolen:human(e.stolenGold),other:Math.max(0,-human(e.otherGold))},
    net:human(e.goldEnd)-human(e.goldStart), meanNet:per(e.goldEnd-e.goldStart),
    steal:{attempts:Number(e.stealAttempts), successes:Number(e.stealSuccesses), empty:Number(e.stealEmpty), fightsWithTheft:Number(e.stolenFights),
      successRate:Number(e.stealAttempts) ? Number(e.stealSuccesses)/Number(e.stealAttempts) : null,
      stolen:human(e.stolenGold), meanStolenPerEncounter:per(e.stolenGold), meanAttemptsPerEncounter:fights ? Number(e.stealAttempts)/fights : null,
      meanStolenPerSuccess:Number(e.stealSuccesses) ? human(e.stolenGold)/Number(e.stealSuccesses) : null}};
}

function result(total, count) {
  const resolved = outcomesResolved(total);
  const histogram = [...total.turns].sort((a,b) => a[0]-b[0]);
  function nth(index) {
    for(const [turn,n] of histogram) { if(index <= n) return turn; index -= n; }
    return null;
  }
  const mean = resolved ? histogram.reduce((sum,[turn,n]) => sum+turn*n,0)/resolved : null;
  const median = resolved ? (nth(Math.floor((resolved+1)/2))+nth(Math.ceil((resolved+1)/2)))/2 : null;
  return {
    outcomes:total.outcomes, processed:total.done-total.outcomes.stopped, resolved,
    unresolved:total.outcomes.doubleDeath+total.outcomes.turnLimit+total.outcomes.eventLimit+total.outcomes.engineError+total.outcomes.invalidStat,
    unstarted:count-total.done, winRate:resolved ? 100*total.outcomes.win/resolved : null,
    length:{mean,median,p05:nth(Math.ceil(.05*resolved)),p90:nth(Math.ceil(.90*resolved)),p95:nth(Math.ceil(.95*resolved)),p99:nth(Math.ceil(.99*resolved)),histogram},
    hp:Object.fromEntries(sides.map(side => [side,resolved ? {mean:human(total.hp[side].sum)/resolved,min:total.hp[side].min,max:total.hp[side].max} : null])),
    combat:Object.fromEntries(sides.map(side => [side,Object.fromEntries(metricKeys.map(key => [key,amountFields.has(key) ? human(total.sides[side][key]) : total.sides[side][key]]))])),
    effects:[...total.effects.entries()].sort(([a],[b]) => a.localeCompare(b)).map(([,row]) => ({...row,
      uses:Object.fromEntries(Object.entries(row.uses).sort()),
      changes:Object.fromEntries(Object.entries(row.changes).sort().map(([key,value]) => [key,human(value)]))})),
    rewards:Object.fromEntries(moneyKeys.map(key => [key,human(total.rewards[key])])), economy:economyResult(total), events:total.events, attacks:resolvedAttacks(total),
    anomalies:Object.fromEntries([...total.anomalies.entries()].sort()), trace:total.trace
  };
}

module.exports = {summary,telemetry,record,merge,result,outcomesResolved,resolvedAttacks};
