const {performance} = require("node:perf_hooks");
const {CombatPool} = require("./runner.cjs");
const {hardware} = require("./config.cjs");
const {seededRandom} = require("./engine.cjs");
const {normalize,presets,statKeys,statWeightBounds,actionKeys,controls,skillPreference} = require("./strategy.cjs");
const {campaignSummary,campaignResult,mergeCampaign} = require("./campaign-stats.cjs");

async function withPool(input,config,signal,callback) {
  const pool=new CombatPool(input,config,config.workers);
  const stop=()=>pool.stop();
  signal?.addEventListener("abort",stop);
  if(signal?.aborted)stop();
  try {await pool.ready();return await callback(pool)}
  finally {signal?.removeEventListener("abort",stop);await pool.close()}
}

function progressTracker(callback,total) {
  const started=performance.now();
  let processed=0,completed=0,bestRound=0,battles=0,peakRssBytes=0;
  return {
    update:(run,position)=>callback?.({...position,total,processed:processed+run.processed,resolved:completed+run.resolved,
      bestRound:Math.max(bestRound,run.bestRound??0),battles:battles+(run.battles??0),
      rate:(processed+run.processed)*1000/Math.max(1,performance.now()-started)}),
    commit(run){
      processed+=run.aggregate.done-run.aggregate.outcomes.stopped;completed+=run.aggregate.completed;
      bestRound=Math.max(bestRound,run.aggregate.bestRound);battles+=run.aggregate.battles;
      peakRssBytes=Math.max(peakRssBytes,run.performance.peakRssBytes);
    },
    performance(){
      const seconds=(performance.now()-started)/1000;
      return {seconds,processed,completed,battles,bestRound,peakRssBytes,runsPerSecond:processed/Math.max(.001,seconds)};
    }
  };
}

async function runSeries(input,config,build,{signal,onProgress}={}) {
  const meta={...input.meta,date:new Date().toISOString(),hardware,config,build};
  const total=config.count*config.strategies.length;
  const progress=progressTracker(onProgress,total);
  const groups=[], combined=campaignSummary();
  let failure;
  await withPool(input,config,signal,async pool=>{
    for(const {id,preset,params} of config.strategies){
      if(pool.stopped)break;
      const run=await pool.run(config.count,{strategy:params,traceIndex:config.traceIndex,
        onProgress:step=>progress.update(step,{strategy:params.name})});
      progress.commit(run);
      mergeCampaign(combined,run.aggregate);
      groups.push({id,preset,params,results:campaignResult(run.aggregate,config.count,config.minGroup),performance:run.performance});
      if(run.failure){failure=run.failure;break}
    }
  });
  return {kind:"campaign",status:failure?"error":signal?.aborted?"stopped":"completed",meta,groups,
    results:campaignResult(combined,total,config.minGroup),performance:progress.performance(),failure};
}

function evaluation(results,planned,limit) {
  const {mean,median,p10,sd}=results.reached;
  const capped=results.outcomes.roundLimit??0;
  const yieldRate=results.completed/planned;
  return {score:((mean??0)*.5+(median??0)*.25+(p10??0)*.25-(sd??0)*.15+capped/planned*limit*.05)*yieldRate,
    reached:results.reached,death:results.death,completed:results.completed,planned,capped,
    maxRound:results.maxRound,anomalies:results.anomalies,outcomes:results.outcomes,
    openings:results.openings,
    rare:{created:results.rare.created,average:results.rare.average,withRare:results.rare.withRare,firstRound:results.rare.firstRound.median}};
}

const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const round=value=>Number(value.toFixed(4));
const better=(a,b)=>b.training.score-a.training.score||a.id.localeCompare(b.id);
const clone=value=>structuredClone(value);

function genes(catalog,config) {
  const subclass=catalog.subclasses.find(row=>row.id===config.subclassId);
  const wheels=catalog.wheels.filter(wheel=>[catalog.points.generalWheelId,subclass?.wheelId].includes(wheel.id));
  const ranks=(wheel,node)=>Array.from({length:node.maxRank},(_,index)=>wheel.id+"/"+node.id+":"+(index+1));
  const skills=wheels.flatMap(wheel=>wheel.nodes.flatMap(node=>ranks(wheel,node))).sort();
  const starts=wheels.flatMap(wheel=>wheel.nodes.filter(node=>node.level<=1).flatMap(node=>ranks(wheel,node))).sort();
  const effectActions=new Map((catalog.effects??[]).map(({id,action})=>[id,action]));
  const effectIds=[...new Set([...actionKeys,...effectActions.keys()])].sort();
  return [
    ...statKeys.map(key=>["weights",key,...statWeightBounds(key)]),
    ...effectIds.map(key=>["effects",key,-50,100,effectActions.get(key)]),
    ...skills.map(key=>["skills",key,-50,100]),
    ...starts.map(key=>["startSkills",key,-50,100]),
    ...Object.entries(controls).map(([key,[min,max]])=>[null,key,min,max])
  ];
}
function get(params,group,key,action){
  if(group==="skills"||group==="startSkills"){
    const colon=key.lastIndexOf(":"), scoped=key.slice(0,colon), id=scoped.slice(scoped.indexOf("/")+1), rank=key.slice(colon+1);
    return skillPreference(params[group],scoped,id,rank)??skillPreference(params.skills,scoped,id,rank)??0;
  }
  return group?(params[group]?.[key]??(group==="effects"?params.effects?.[action]??1.5:0)):params[key];
}
const set=(params,group,key,value)=>{
  const destination=group?(params[group]??={}):params;
  destination[key]=["potionStock","rarePatience","rarePackSlots"].includes(key)?Math.round(value):round(value);
};

function vary(base,other,genes,random,protocol,immigrant=false) {
  const output=clone(base);
  output.random=false;
  output.opening=Object.fromEntries(["general","subclass"].map(pool=>[pool,
    immigrant||random()<protocol.mutationChance?[]:[...((random()<.5?base:other).opening?.[pool]??[])]]));
  for(const [group,key,min,max,action] of genes){
    const a=get(base,group,key,action), b=get(other,group,key,action);
    const blend=random();
    let value=a*blend+b*(1-blend);
    const mutate=immigrant||random()<protocol.mutationChance;
    if(action&&!mutate&&base.effects?.[key]===undefined&&other.effects?.[key]===undefined)continue;
    if(mutate){
      const span=group==="weights"?Math.max(4,Math.abs(value)*1.2):group?8:(max-min);
      value+=(random()+random()-1)*span*(immigrant ? .9 : protocol.mutationPower)*2;
    }
    set(output,group,key,clamp(value,min,max));
  }
  return output;
}

function initialPopulation(config,protocol,list) {
  const random=seededRandom((config.seed^0x71BA321D)>>>0);
  const anchors=[...config.strategies.map(({params})=>params),...Object.keys(presets).filter(id=>id!=="random").map(id=>normalize(id))];
  return Array.from({length:protocol.population},(_,index)=>{
    const params=index<Math.min(config.strategies.length,protocol.population-1)?{...clone(anchors[index]),random:false}:
      vary(anchors[index%anchors.length],anchors[Math.floor(random()*anchors.length)],list,random,protocol,true);
    params.name="Strategia P0-"+(index+1);
    return {id:"P0-"+String(index+1).padStart(2,"0"),params,origin:index<config.strategies.length?"start":"losowa"};
  });
}

function diversity(population,list) {
  let distance=0,pairs=0;
  for(let i=0;i<population.length;i++)for(let j=i+1;j<population.length;j++){
    for(const [group,key,min,max,action] of list)distance+=Math.abs(get(population[i].params,group,key,action)-get(population[j].params,group,key,action))/(max-min);
    pairs++;
  }
  return pairs?distance/(pairs*list.length):0;
}

function nextPopulation(ranking,config,protocol,list,generation) {
  const random=seededRandom((config.seed+Math.imul(generation+1,0x9E3779B9))>>>0);
  const next=ranking.slice(0,protocol.elites).map(({id,params})=>({id,params,origin:"elita"}));
  const anchors=Object.keys(presets).filter(id=>id!=="random").map(id=>normalize(id));
  const parent=()=>ranking[Math.floor(random()*Math.max(2,Math.ceil(ranking.length*.55)))];
  while(next.length<protocol.population){
    const index=next.length+1;
    const immigrant=index>protocol.population-protocol.fresh;
    const a=immigrant?anchors[Math.floor(random()*anchors.length)]:parent().params;
    const b=immigrant?anchors[Math.floor(random()*anchors.length)]:parent().params;
    const id="P"+generation+"-"+String(index).padStart(2,"0");
    const params=vary(a,b,list,random,protocol,immigrant);params.name=id;
    next.push({id,params,origin:immigrant?"losowa":"potomek"});
  }
  return next;
}

async function discover(input,config,build,protocol,catalog,{signal,onProgress,onCheckpoint,resume,experimentId}={}) {
  const meta={...input.meta,date:new Date().toISOString(),hardware,config,build};
  const list=genes(catalog,config);
  const state=resume?clone(resume):{id:experimentId,version:1,config,protocol,codeHash:input.meta.codeHash,catalogHash:input.meta.catalogHash,
    generations:[],nextPopulation:initialPopulation(config,protocol,list),status:"running"};
  state.config={...state.config,workers:config.workers,profile:config.profile};
  state.protocol=protocol;
  state.status="running";
  const trainingSeed=config.seed, holdoutSeed=(config.seed+0x80000000)>>>0;
  const remaining=protocol.generations-state.generations.length;
  const progress=progressTracker(onProgress,remaining*protocol.population*protocol.runs+protocol.finalists*protocol.holdout);
  const validations=[];
  let failure;
  await onCheckpoint?.(state);
  await withPool(input,config,signal,async pool=>{
    while(state.generations.length<protocol.generations&&!pool.stopped){
      const generation=state.generations.length+1;
      const ranking=[];
      for(const entry of state.nextPopulation){
        if(pool.stopped)break;
        const run=await pool.run(protocol.runs,{strategy:entry.params,seedBase:trainingSeed,detail:false,
          onProgress:step=>progress.update(step,{generation,strategy:entry.params.name,stage:"training"})});
        progress.commit(run);
        if(run.failure){failure=run.failure;break}
        if(run.stopped)break;
        ranking.push({...entry,training:evaluation(campaignResult(run.aggregate,protocol.runs),protocol.runs,config.maxRounds)});
      }
      if(ranking.length!==protocol.population)break;
      ranking.sort(better);
      state.generations.push({generation,diversity:diversity(ranking,list),ranking});
      state.nextPopulation=nextPopulation(ranking,config,protocol,list,generation);
      await onCheckpoint?.(state);
    }
    if(pool.stopped||failure)return;
    const ranked=[...new Map(state.generations.flatMap(row=>row.ranking).sort(better).map(row=>[row.id,row])).values()].sort(better);
    for(const entry of ranked.slice(0,protocol.finalists)){
      if(pool.stopped)break;
      const run=await pool.run(protocol.holdout,{strategy:entry.params,seedBase:holdoutSeed,
        onProgress:step=>progress.update(step,{generation:protocol.generations,strategy:entry.params.name,stage:"holdout"})});
      progress.commit(run);
      if(run.failure){failure=run.failure;break}
      if(run.stopped)break;
      const results=campaignResult(run.aggregate,protocol.holdout,config.minGroup);
      validations.push({...entry,validation:evaluation(results,protocol.holdout,config.maxRounds),results});
    }
  });
  validations.sort((a,b)=>b.validation.score-a.validation.score||better(a,b));
  state.status=failure?"error":signal?.aborted?"stopped":"completed";
  await onCheckpoint?.(state);
  return {kind:"evolution",status:state.status,meta,protocol,trainingSeed,holdoutSeed,experimentId:state.id,
    generations:state.generations,validations,bestStrategies:validations.map(({id,params})=>({label:id,preset:"balanced",params})),
    performance:progress.performance(),failure};
}

module.exports={runSeries,discover,evaluation};
