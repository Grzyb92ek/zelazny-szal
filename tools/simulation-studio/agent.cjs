// Obsługa CLI dla agentów: parametry z linii poleceń, katalog wyników, podsumowania i pełne pokrycie katalogów.
const fs = require("node:fs/promises");
const path = require("node:path");
const {randomUUID} = require("node:crypto");
const {exportReport} = require("./report.cjs");

const resultsDir = process.env.SIMULATION_STUDIO_RESULTS ? path.resolve(process.env.SIMULATION_STUDIO_RESULTS) : path.join(__dirname,"results");
const usageError = message => Object.assign(new Error(message),{code:"usage"});

// Skróty flag -> ścieżka w pliku konfiguracyjnym i typ wartości.
const shortcuts = {
  seed:["config.seed","int"], count:["config.count","int"], profile:["config.profile","string"], workers:["config.workers","int"],
  class:["config.classId","string"], subclass:["config.subclassId","nullable"], enemy:["config.enemyId","string"],
  "enemy-rank":["config.enemyRank","string"], "enemy-bonuses":["config.enemyBonuses","list"],
  round:["config.round","int"], level:["config.level","int"], exp:["config.exp","int"], hp:["config.hp","nullableNumber"], gold:["config.gold","nullableNumber"],
  passive:["config.passiveId","nullable"], skills:["config.skills","list"], "general-skills":["config.generalSkills","list"], strategies:["config.strategies","list"],
  "start-general":["config.opening.general","list"], "start-subclass":["config.opening.subclass","list"],
  "max-rounds":["config.maxRounds","int"], "max-turns":["config.maxTurns","int"], "max-events":["config.maxEvents","int"],
  "max-actions":["config.maxActions","int"], "min-group":["config.minGroup","int"],
  "log-index":["config.logIndex","int"], "trace-index":["config.traceIndex","int"],
  population:["evolution.population","int"], generations:["evolution.generations","int"], runs:["evolution.runs","int"],
  holdout:["evolution.holdout","int"], finalists:["evolution.finalists","int"], elites:["evolution.elites","int"],
  "mutation-chance":["evolution.mutationChance","number"], "mutation-power":["evolution.mutationPower","number"],
  "fresh-rate":["evolution.freshRate","number"],
  "bench-count":["benchmark.count","int"], "bench-repeats":["benchmark.repeats","int"], "bench-warmup":["benchmark.warmup","int"],
  enemies:["enemies","list"], mode:["mode","string"]
};
const valueFlags = new Set([...Object.keys(shortcuts),"config","out","set","gear","trace","more","format","strategies-file","variants-file"]);
const booleanFlags = new Set(["json","quiet","help"]);

function coerce(value,type,name) {
  if(type==="string")return value;
  if(type==="list")return value.split(",").map(entry=>entry.trim()).filter(Boolean);
  if((type==="nullable"||type==="nullableNumber")&&["null","none",""].includes(value))return null;
  if(type==="nullable")return value;
  const number=Number(value);
  if(value.trim()===""||!Number.isFinite(number)||(type==="int"&&!Number.isInteger(number)))throw usageError(`Flaga --${name} wymaga liczby${type==="int"?" całkowitej":""}.`);
  return number;
}

function parseValue(text) {
  try {return JSON.parse(text)} catch {return text}
}

function setPath(target,dotted,value) {
  const keys=dotted.split(".");
  if(keys.some(key=>!key||["__proto__","prototype","constructor"].includes(key)))throw usageError(`Nieprawidłowa ścieżka ${dotted}.`);
  let node=target;
  for(const key of keys.slice(0,-1)){
    if(!node[key]||typeof node[key]!=="object"||Array.isArray(node[key]))node[key]={};
    node=node[key];
  }
  node[keys.at(-1)]=value;
}

function parseArgs(argv) {
  const positional=[], flags={}, changes=[];
  for(let i=0;i<argv.length;i++){
    const arg=argv[i];
    if(!arg.startsWith("--")||arg==="--"){positional.push(arg);continue}
    const split=arg.indexOf("=");
    const name=split<0?arg.slice(2):arg.slice(2,split);
    if(booleanFlags.has(name)){flags[name]=true;continue}
    if(!valueFlags.has(name))throw usageError(`Nieznana flaga --${name}. Pomoc: node tools/simulation-studio/cli.cjs help`);
    let value=split<0?argv[++i]:arg.slice(split+1);
    if(value===undefined)throw usageError(`Flaga --${name} wymaga wartości.`);
    if(name==="set"){
      const eq=value.indexOf("=");
      if(eq<1)throw usageError("Użyj --set ścieżka=wartość, np. --set config.round=20.");
      changes.push([value.slice(0,eq),parseValue(value.slice(eq+1))]);
    }else if(name==="gear"){
      const match=value.match(/^([\w-]+)=(?:(none)|([\w-]+)(?::(common|uncommon|rare))?)$/);
      if(!match)throw usageError("Użyj --gear miejsce=przedmiot[:rzadkość] albo --gear miejsce=none.");
      changes.push(["gear",{slot:match[1],item:match[2]?null:{id:match[3],rarity:match[4]??"common"}}]);
    }else if(name==="trace"){
      const index=coerce(value,"int",name);
      changes.push(["config.logIndex",index],["config.traceIndex",index]);
    }else if(Object.hasOwn(shortcuts,name)){
      const [target,type]=shortcuts[name];
      changes.push([target,coerce(value,type,name)]);
      if(name==="workers")changes.push(["config.profile","manual"]);
    }else flags[name]=value;
  }
  return {positional,flags,changes};
}

async function readJsonFile(file,label) {
  try {return JSON.parse(await fs.readFile(file,"utf8"))}
  catch(error){throw usageError(`Nie można odczytać ${label} ${file}: ${error.message}`)}
}

// Plik JSON + flagi. Kolejność: plik konfiguracyjny, potem flagi w kolejności podania.
async function buildOptions(configPath,{flags,changes}) {
  const options=configPath?await readJsonFile(configPath,"konfiguracji"):{};
  if(!options||typeof options!=="object"||Array.isArray(options))throw usageError("Plik konfiguracyjny musi zawierać obiekt JSON.");
  if(flags["strategies-file"]){
    const list=await readJsonFile(flags["strategies-file"],"strategii");
    setPath(options,"config.strategies",Array.isArray(list)?list:list.strategies);
  }
  if(flags["variants-file"])options.variants=await readJsonFile(flags["variants-file"],"wariantów");
  for(const [key,value] of changes){
    if(key==="gear"){
      options.config??={};
      const gear=options.config.gear={...options.config.gear};
      if(value.item)gear[value.slot]=value.item;else delete gear[value.slot];
    }else setPath(options,key,value);
  }
  return options;
}

// ---------- Podsumowania ----------
const pick = (stats,keys=["mean","median","p10","p90"]) => stats?Object.fromEntries(keys.map(key=>[key,stats[key]])):null;
function campaignBrief(results) {
  return {completed:results.completed,outcomes:results.outcomes,reached:pick(results.reached),maxRound:results.maxRound,
    death:pick(results.death),levels:pick(results.levels,["mean","median"]),scores:pick(results.scores,["mean","median"]),
    rareCreated:results.rare?.created,goldLedger:results.goldLedger,interestGold:results.economy?.interestGold,
    openings:results.openings?.slice(0,3).map(({label,runs,meanRound,meanScore})=>({label,runs,meanRound,meanScore})),
    quests:results.questTotals?{pools:results.questTotals.pools,accepted:results.questTotals.accepted,completed:results.questTotals.completed,claimed:results.questTotals.claimed,
      abandoned:results.questTotals.abandoned,levels:results.questTotals.levels,exp:results.questTotals.exp,netGold:results.questTotals.netGold,
      generalPoints:results.questTotals.generalPoints,subclassPoints:results.questTotals.subclassPoints,perRun:results.questTotals.perRun}:undefined,
    anomalies:Object.fromEntries(Object.entries(results.anomalies??{}).map(([key,row])=>[key,row.count]))};
}
function fightBrief(results) {
  return {outcomes:results.outcomes,winRate:results.winRate,unresolved:results.unresolved,turns:pick(results.length,["mean","median","p90","p99"]),
    hp:results.hp,economy:results.economy,anomalies:Object.fromEntries(Object.entries(results.anomalies??{}).map(([key,row])=>[key,row.count]))};
}

function summary(report,id) {
  const meta=report.meta??{};
  const base={id,kind:report.kind,status:report.status,version:meta.version,date:meta.date,codeHash:meta.codeHash,catalogHash:meta.catalogHash,
    seed:meta.config?.seed,count:meta.config?.count};
  if(report.kind==="simulation")return {...base,enemy:meta.build?.enemy?.id,round:meta.config.round,...fightBrief(report.results),performance:report.performance};
  if(report.kind==="campaign")return {...base,strategies:report.groups.map(({params,results})=>({name:params.name,...campaignBrief(results)})),performance:report.performance};
  if(report.kind==="evolution")return {...base,experimentId:report.experimentId,generations:report.generations.length,
    validations:report.validations.map(row=>({id:row.id,score:row.validation.score,...campaignBrief(row.results)})),performance:report.performance};
  if(["benchmark","campaignbench"].includes(report.kind))return {...base,best:report.best,
    rows:report.rows.map(({workers,seconds,fightsPerSecond,errors,interrupted})=>({workers,seconds,perSecond:fightsPerSecond,errors,interrupted}))};
  if(report.kind==="compare")return {...base,mode:meta.mode,rows:report.rows};
  return base;
}

// ---------- Pełne pokrycie katalogów ----------
function sumBy(rows,filter,key) {return rows.filter(filter).reduce((total,row)=>total+(row[key]??0),0)}
function catalogSkills(catalog) {
  return catalog.wheels.flatMap(wheel=>wheel.nodes.map(({id,name,cost,level,maxRank})=>
    ({id,name,cost,level,maxRank,wheel:wheel.id,wheels:[wheel.id]})));
}

function campaignCoverage(results,catalog) {
  const enemies=results.enemies??[], abilities=results.abilities??[], items=results.items??[], skillRows=results.skills;
  const effects=results.playerEffects??{};
  const known=new Set(catalog.items.map(({id})=>id)), effectNames=new Set();
  const itemStats=row=>({offered:row.offered??0,bought:row.bought??0,sold:row.sold??0,equipped:row.equipped??0,upgraded:row.upgraded??0,
    runs:row.runs??0,meanRound:row.meanRound??null,meanFirstRound:row.meanFirstRound??null,meanExposure:row.meanExposure??null,cappedRate:row.cappedRate??null});
  const coverage={
    enemies:catalog.enemies.map(enemy=>{
      const row=enemies.find(entry=>entry.id===enemy.id);
      return {id:enemy.id,name:enemy.name,category:enemy.category,kind:enemy.kind??null,rank:enemy.rank??"common",tags:enemy.tags??[],observed:Boolean(row),encounters:row?.encounters??0,wins:row?.wins??0,
        losses:row?.losses??0,lossRate:row?row.lossRate:null,
        abilities:abilities.filter(entry=>entry.enemy===enemy.name).map(({name,kind,observations,activations,losses,lossRate})=>
          ({name,kind,observations,activations:activations??0,losses:losses??0,lossRate}))};
    }),
    items:[...catalog.items.map(item=>{
      const rows=items.filter(entry=>entry.id===item.id);
      return {id:item.id,name:item.name,slot:item.slot,two:item.two,observed:rows.length>0,
        byRarity:Object.fromEntries(rows.map(row=>[row.rarity,itemStats(row)]))};
    }),...[...new Set(items.filter(row=>!known.has(row.id)).map(row=>row.id))].map(id=>{
      const rows=items.filter(entry=>entry.id===id);
      return {id,name:rows[0].name,slot:null,observed:true,byRarity:Object.fromEntries(rows.map(row=>[row.rarity,itemStats(row)]))};
    })],
    skills:catalogSkills(catalog).map(skill=>{
      const row=skillRows?.find(entry=>entry.id===skill.id&&(!entry.wheel||entry.wheel===skill.wheel));
      return {...skill,observed:skillRows?Boolean(row):null,runs:row?.runs??(skillRows?0:null),meanRound:row?.meanRound??null,
        ranks:results.skillRanks?.filter(entry=>entry.id===skill.id&&entry.wheel===skill.wheel),
        meanFirstRound:row?.meanFirstRound??null,meanExposure:row?.meanExposure??null,cappedRate:row?.cappedRate??null};
    }),
    quests:(catalog.quests??[]).map(quest=>{
      const row=(results.quests??[]).find(entry=>entry.id===quest.id);
      return {id:quest.id,name:quest.name,kind:quest.kind,availability:quest.availability,enabled:quest.enabled,observed:Boolean(row?.offered),
        offered:row?.offered??0,accepted:row?.accepted??0,completed:row?.completed??0,claimed:row?.claimed??0,abandoned:row?.abandoned??0,
        expired:row?.expired??0,unfinished:row?.unfinished??0,ignored:row?.ignored??0};
    }),
    effects:catalog.effects.map(effect=>{
      effectNames.add(effect.name);effectNames.add(effect.name+" (wykorzystana premia)");
      const byId=results.effectActivations?.filter(row=>row.id===effect.id);
      const player=byId?sumBy(byId,()=>true,"activations"):effects[effect.name]??0;
      const bonus=byId?sumBy(byId,()=>true,"consumed"):effects[effect.name+" (wykorzystana premia)"]??0;
      const enemy=sumBy(abilities,row=>row.name===effect.name,"activations");
      return {id:effect.id,name:effect.name,observed:Boolean(player||bonus||enemy),playerActivations:player,playerBonusUsed:bonus,
        enemyBattlesWithActivation:enemy};
    })
  };
  coverage.otherPlayerEffects=Object.fromEntries(Object.entries(effects).filter(([name])=>!effectNames.has(name)));
  return coverage;
}

function fightCoverage(report,catalog) {
  const rows=report.results.effects??[], build=report.meta.build;
  const equipped=new Set(build.equipment.map(({id})=>id)), skills=new Set(build.skills.map(({id})=>id));
  const side=(effect,name)=>rows.filter(row=>row.side===name&&(row.id?row.id===effect.id:row.name===effect.name));
  return {
    enemies:catalog.enemies.map(enemy=>({id:enemy.id,name:enemy.name,category:enemy.category,kind:enemy.kind??null,rank:enemy.rank??"common",tags:enemy.tags??[],observed:enemy.id===build.enemy?.id,
      ...(enemy.id===build.enemy?.id?{fights:report.results.processed,outcomes:report.results.outcomes,winRate:report.results.winRate}:{})})),
    items:catalog.items.map(item=>({id:item.id,name:item.name,slot:item.slot,observed:equipped.has(item.id),
      equipped:build.equipment.filter(({id})=>id===item.id)})),
    skills:catalogSkills(catalog).map(skill=>({...skill,observed:skills.has(skill.id)})),
    effects:catalog.effects.map(effect=>{
      const player=side(effect,"player"), enemy=side(effect,"enemy");
      return {id:effect.id,name:effect.name,observed:Boolean(player.length||enemy.length),
        playerActivations:sumBy(player,()=>true,"activations"),enemyActivations:sumBy(enemy,()=>true,"activations"),
        rows:[...player,...enemy]};
    })
  };
}

function coverage(report,catalog) {
  if(!catalog)return null;
  if(report.kind==="simulation")return fightCoverage(report,catalog);
  if(report.kind==="campaign")return {total:campaignCoverage(report.results,catalog),
    byStrategy:Object.fromEntries(report.groups.map(({params,results})=>[params.name,campaignCoverage(results,catalog)]))};
  if(report.kind==="evolution")return {byFinalist:Object.fromEntries(report.validations.map(row=>[row.id,campaignCoverage(row.results,catalog)]))};
  return null;
}

// ---------- Porównania na identycznych seedach ----------
const number=new Intl.NumberFormat("pl-PL",{maximumFractionDigits:2});
const n=value=>value==null?"—":number.format(value);
const signed=value=>value==null?"—":(value>0?"+":"")+number.format(value);
const cell=value=>String(value??"—").replaceAll("|","\\|").replace(/[\r\n]/g," ");
const table=(headers,rows)=>[headers,headers.map(()=>"---"),...rows].map(row=>"| "+row.map(cell).join(" | ")+" |").join("\n");

function compareMarkdown(report) {
  const {meta,rows}=report;
  const fight=meta.mode==="fight";
  const head=`# Simulation Studio · porównanie wariantów\n\n- ${({completed:"Zakończono",stopped:"Zatrzymano",error:"Błąd"})[report.status]??report.status}. Żelazny Szał ${meta.version}, ${meta.date}.\n`+
    `- Tryb ${fight?"pojedyncze walki":"pełne rozgrywki"}. Wspólny seed bazowy **${meta.seed}**, ${n(meta.count)} ${fight?"walk":"rozgrywek"} na wariant${fight?"":" i strategię"}.\n`+
    `- Kod \`${meta.codeHash}\`. Katalogi \`${meta.catalogHash}\`.\n- Różnica liczona względem pierwszego wariantu dla tego samego ${fight?"przeciwnika":"wzorca strategii"}.`;
  const body=fight?table(["Wariant","Przeciwnik","Zwycięstwa","Porażki","Inne","% wygranych","Δ % wygranych","Śr. tury","Śr. HP gracza","Raport"],
    rows.map(row=>[row.label,row.enemyName??row.enemyId,n(row.wins),n(row.losses),n(row.other),n(row.winRate),signed(row.deltaWinRate),
      n(row.turns),n(row.playerHp),row.reportId]))
    :table(["Wariant","Strategia","Próba","Śr. runda","Δ śr. rundy","Mediana","P10","Maksimum","Limit rund","Śr. punktacja","Raport"],
      rows.map(row=>[row.label,row.strategy,n(row.completed),n(row.mean),signed(row.deltaMean),n(row.median),n(row.p10),n(row.maxRound),
        n(row.roundLimit),n(row.score),row.reportId]));
  const failures=report.runs.filter(run=>run.status!=="completed").map(run=>`- ${run.label}: ${run.status}${run.failure?` (${run.failure})`:""}`);
  return `${head}\n\n## Wyniki\n\n${body}\n${failures.length?`\n## Problemy\n\n${failures.join("\n")}\n`:""}\nPełne statystyki każdego wariantu są w eksporcie JSON (\`runs[].report\`) i w raportach Studio o podanych identyfikatorach.\n`;
}

function compareRows(mode,entries) {
  const rows=[];
  for(const {label,enemyId,report,reportId} of entries){
    if(mode==="fight"){
      const r=report.results, o=r.outcomes;
      const baseline=rows.find(row=>row.enemyId===enemyId);
      rows.push({label,enemyId,enemyName:report.meta.build.enemy?.name,reportId,wins:o.win,losses:o.loss,
        other:Object.entries(o).filter(([key])=>!["win","loss"].includes(key)).reduce((sum,[,value])=>sum+value,0),
        winRate:r.winRate,deltaWinRate:baseline&&r.winRate!=null&&baseline.winRate!=null?r.winRate-baseline.winRate:null,
        turns:r.length.mean,playerHp:r.hp.player?.mean??null});
    }else for(const group of report.groups){
      const r=group.results, baseline=rows.find(row=>row.strategyId===group.id);
      rows.push({label,strategy:group.params.name,strategyId:group.id,preset:group.preset,reportId,completed:r.completed,mean:r.reached.mean,
        deltaMean:baseline&&r.reached.mean!=null&&baseline.mean!=null?r.reached.mean-baseline.mean:null,
        median:r.reached.median,p10:r.reached.p10,maxRound:r.maxRound,roundLimit:r.outcomes.roundLimit??0,score:r.scores.mean});
    }
  }
  return rows;
}

function compareReport(input,mode,base,entries,status,hardware) {
  return {kind:"compare",status,meta:{...input.meta,date:new Date().toISOString(),hardware,mode,seed:base.seed,count:base.count,config:{seed:base.seed,count:base.count}},
    rows:compareRows(mode,entries.filter(entry=>entry.report)),
    runs:entries.map(({label,enemyId,report,reportId})=>({label,enemyId,reportId,status:report?.status??"skipped",failure:report?.failure,
      report:report?JSON.parse(exportReport(report,"json")):null}))};
}

// ---------- Katalog wyników ----------
async function writeAtomic(file,data) {
  const temporary=`${file}.${randomUUID()}.tmp`;
  try {await fs.writeFile(temporary,data);await fs.rename(temporary,file)}
  finally {await fs.rm(temporary,{force:true})}
}

async function writeResults(report,id,catalog) {
  await fs.mkdir(resultsDir,{recursive:true});
  const markdown=report.kind==="compare"?compareMarkdown(report):exportReport(report,"md");
  const full=report.kind==="compare"?report:JSON.parse(exportReport(report,"json"));
  const json=JSON.stringify({summary:summary(report,id),coverage:coverage(report,catalog),report:full},null,2)+"\n";
  const files={md:path.join(resultsDir,id+".md"),json:path.join(resultsDir,id+".json")};
  await writeAtomic(files.md,markdown);
  await writeAtomic(files.json,json);
  await writeAtomic(path.join(resultsDir,"latest.md"),markdown);
  await writeAtomic(path.join(resultsDir,"latest.json"),json);
  await writeAtomic(path.join(resultsDir,"latest.txt"),`${id}\n${files.md}\n${files.json}\n`);
  return files;
}

async function latest() {
  try {
    const [id,md,json]=(await fs.readFile(path.join(resultsDir,"latest.txt"),"utf8")).trim().split(/\r?\n/);
    return {id,md,json,latestMd:path.join(resultsDir,"latest.md"),latestJson:path.join(resultsDir,"latest.json")};
  }catch(error){if(error.code==="ENOENT")return null;throw error}
}

module.exports={resultsDir,usageError,shortcuts,parseArgs,buildOptions,summary,coverage,compareReport,compareMarkdown,writeResults,latest};
