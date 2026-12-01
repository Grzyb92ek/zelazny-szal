const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const {randomUUID} = require("node:crypto");
const {snapshot,createEngine} = require("./engine.cjs");
const {configure,hardware} = require("./config.cjs");
const {simulate,benchmark,benchmarkConfig} = require("./runner.cjs");
const {exportReport} = require("./report.cjs");
const {summary,telemetry,record} = require("./aggregate.cjs");
const {createServer,host} = require("./server.cjs");
const {saveParity} = require("./storage.cjs");

const input = snapshot();
const pure = createEngine(input);
const catalog = pure.catalog();
const requests = [], memory = new Map();
function element() {
  const classes = new Set();
  return {style:{setProperty(){}},value:"",dataset:{version:"1.8.1"},children:[],classList:{
    add:(...names)=>names.forEach(name=>classes.add(name)),remove:(...names)=>names.forEach(name=>classes.delete(name)),
    contains:name=>classes.has(name),toggle:(name,force=!classes.has(name))=>force?classes.add(name):classes.delete(name)
  },setAttribute(name,value){this[name]=value},prepend(child){this.children.unshift(child)},
  replaceChildren(...children){this.children=children},appendChild(child){this.children.push(child);child.parentNode=this},
  focus(){},remove(){},showModal(){this.open=true},close(){this.open=false}};
}
const nodes = new Map();
const browser = createEngine(input,{
  document:{createElement:element,getElementById(id){if(!nodes.has(id)) nodes.set(id,element());return nodes.get(id)}},
  window:{scrollTo(){},addEventListener(){}},setTimeout(callback){queueMicrotask(callback);return 0},clearTimeout(){},
  localStorage:{get length(){return memory.size},key:index=>[...memory.keys()][index],getItem:key=>memory.get(key)??null,
    setItem:(key,value)=>memory.set(key,value),removeItem:key=>memory.delete(key)},
  AbortSignal,crypto:{randomUUID},fetch:async (url,options)=>{requests.push({url,method:options.method});return {ok:true,json:async()=>({rank:1})};}
});
const selections = body => configure({profile:"manual",workers:1,...body},catalog);
const rare = id => ({id,rarity:"rare"});
const mismatches = [];
const coverage = {outcomes:new Set(), types:new Set(), actions:new Set(), triggers:new Set(), layers:new Set(), strikes:new Set(),
  critical:new Set(), armor:new Set(), effects:new Set()};
let comparisons=0;

async function compare(scenario, config, seed, fixture) {
  comparisons++;
  try {
    const trace=[], gameTrace=[];
    const headless = pure.run(pure.prepare(config),seed,{trace:true,fixture,observe:(type,details)=>trace.push(structuredClone({type,...details}))});
    const game = await browser.runBrowser(browser.prepare(config),seed,(type,details)=>gameTrace.push(structuredClone({type,...details})),fixture);
    assert.equal(headless.outcome,game.outcome,"inne rozstrzygnięcie");
    assert.equal(headless.turns,game.turns,"inna długość");
    const difference = trace.findIndex((event,index) => JSON.stringify(event) !== JSON.stringify(gameTrace[index]));
    assert.equal(trace.length,gameTrace.length,"inna liczba zdarzeń");
    assert.equal(difference,-1,difference === -1 ? "" : `Zdarzenie ${difference+1}: ${JSON.stringify(trace[difference])} / ${JSON.stringify(gameTrace[difference])}`);
    const {scoreSaved, runId, ...local} = headless.state;
    const {scoreSaved:browserScore, runId:browserId, ...actual} = game.state;
    assert.equal(scoreSaved,false,"headless nie wywołuje obsługi rankingu");
    assert.equal(runId,null);
    assert.equal(browserScore,game.outcome !== "win","przeglądarka wywołuje zapis po śmierci");
    if(browserScore) assert.ok(browserId,"przeglądarka tworzy identyfikator wyniku z podstawionym transportem");
    assert.deepEqual(structuredClone(local),structuredClone(actual),"inny stan po walce");
    coverage.outcomes.add(headless.outcome);
    for(const event of trace) {
      coverage.types.add(event.type);
      if(event.type === "effect"){
        coverage.actions.add(event.action);
        coverage.effects.add(event.id);
      }
      if(event.type === "event") coverage.triggers.add(event.trigger);
      if(event.type === "layer") coverage.layers.add(event.reason);
      if(event.type === "strike") coverage.strikes.add(event.kind);
      if(event.type === "hit" && event.critical) coverage.critical.add(event.side);
      if(event.type === "hit" && event.prevented>0) coverage.armor.add("prevented");
      if(event.type === "hit" && event.recovered>0) coverage.armor.add("recovered");
    }
    return headless;
  } catch(error) {
    mismatches.push({scenario,seed,message:error.message});
    return null;
  }
}

function fixtures(state,{effectCatalog,modifierCatalog}) {
  function add(id,trigger,action,fields={},kind="class") {
    const effectId = `test-${id}`;
    if(effectCatalog.effects.some(effect=>effect.id===effectId)) return;
    effectCatalog.effects.push({id:effectId,name:effectId,trigger,action,target:"self",...fields});
    effectCatalog.assignments.push({kind,sourceId:kind === "enemy" ? state.enemy.id : kind === "item" ? "health-potion" : state.classId,
      ...(kind === "item"?{rarity:"cons"}:null),effectId});
  }
  Object.assign(state,{hp:96,max:100,dmg:9,armor:4,healOnHit:6,damageReflect:1,armorPenetration:2,crit:100,critD:150,exp:99,goldBonus:2.5,goldCarry:.75});
  Object.assign(state.enemy,{hp:135,armor:6,damage:10,damageReflect:.5,crit:100,critD:150,power:100,skill:"extra",xpBonus:9});
  state.enemyHp=state.enemy.hp;
  state.preparedEffects.push({id:"health-potion"});
  add("potion","onBattleStart","gold",{value:2},"item");
  add("opening","onBattleStart","stat",{stat:"speed",value:.15,duration:"turns",turns:2});
  add("clear","onTurnStart","stat",{stat:"armor",value:1,duration:"battle",clearOn:"onCrit",limit:1});
  add("stack","onHit","stat",{stat:"attackDamageBonus",value:1,duration:"battle",stack:true,maxStacks:0,totalCap:5});
  add("damage","onTurnEnd","damage",{target:"opponent",value:2});
  add("crit","onCrit","stat",{stat:"critD",value:1,duration:"battle",stack:true,maxStacks:1});
  add("heal","onDamaged","healPercent",{value:3,hitOnly:true});
  add("overflow","onHitHealOverflow","overflowDamage",{target:"opponent",value:1});
  add("hitHeal","beforeHitHeal","scaleHitHeal",{value:1.25});
  add("onheal","onHeal","gold",{value:1,runLimit:2});
  add("armor","onHit","reduceArmor",{target:"opponent",value:1,duration:"battle",stack:true,maxStacks:0});
  add("pen","onHit","damageFromStat",{target:"opponent",stat:"armorPenetration",value:50});
  add("ignore","beforeAttackDamage","ignoreArmor",{criticalOnly:true,limit:1});
  add("hit","beforeAttackDamage","scaleHitDamage",{value:1.1,every:2});
  add("counter","onDamaged","extraAttack",{hitOnly:true,limit:2});
  add("extra","onAttack","extraAttack",{every:4,limit:2});
  add("reflect","beforeReflect","reflectFromArmor",{value:25});
  add("reflect-scale","beforeReflect","scaleReflect",{value:1.5});
  add("kill","onKill","gold",{value:3});
  add("fortune","onVictory","scaleReward",{value:1.2});
  add("hpgain","onVictory","maxHpGain",{value:5,runCap:9});
  add("persistence","onBattleEnd","stat",{stat:"dmg",value:1,duration:"permanent"});
  add("dodge","beforeIncomingAttack","dodge",{limit:1},"enemy");
  add("dodged","onDodge","heal",{value:4},"enemy");
  add("stun","onHit","skipAttack",{target:"opponent",every:2},"enemy");
  add("cond","whileCondition","conditionalStat",{value:2,stat:"dmg",conditionTarget:"self",conditionUnit:"hp",conditionValue:98,conditionStrict:true});
  if(!modifierCatalog.some(row=>row.effect.id==="test-advanced")) modifierCatalog.push({kind:"class",sourceId:state.classId,
    effect:{id:"test-advanced",name:"Modyfikator z edytora",action:"scaleAttack",trigger:"onAttack",target:"self",value:1.1,every:2,runLimit:2}});
}

async function parityTests() {
  for(const enemy of catalog.enemies) {
    const config = selections({enemyId:enemy.id,round:6,hp:85});
    for(let seed=0;seed<8;seed++) await compare(enemy.name,config,seed);
  }
  for(const [enemyRank,enemyBonuses] of [["common",[]],["uncommon",["hpPercent"]],["rare",["hpPercent","speed"]]]){
    const config=selections({enemyId:"bandit",enemyRank,enemyBonuses,round:6});
    await compare("Brudna walka · "+enemyRank,config,5112026,state=>{
      Object.assign(state,{hp:200,max:200,dmg:4,armor:6,crit:0});
    });
  }
  for(const item of catalog.items) {
    for(const rarity of item.rarities) {
      const slot = item.slot === "weapon" ? "left" : item.slot;
      const config = selections({gear:{[slot]:{id:item.id,rarity}},round:9});
      for(const seed of [42,31337,0xFFFFFFFF]) await compare(`${item.name} / ${rarity}`,config,seed);
    }
  }
  for(const subclass of catalog.subclasses) {
    const full = catalog.wheels.find(wheel=>wheel.id===subclass.wheelId)?.nodes.map(({id})=>id) ?? [];
    const config = selections({classId:subclass.classId,subclassId:subclass.id,level:50,skills:full,round:15,hp:35});
    for(let seed=200;seed<220;seed++) await compare(subclass.name,config,seed);
  }
  const general=catalog.wheels.find(wheel=>wheel.id===catalog.points.generalWheelId);
  const berserk=catalog.wheels.find(wheel=>wheel.id==="berserk");
  assert.equal(general.nodes.length,36);
  assert.equal(berserk.nodes.length,13);
  const allRanks=wheel=>wheel.nodes.flatMap(({id,maxRank})=>Array(maxRank).fill(id));
  const fullBuild=selections({classId:"barbarian",subclassId:"berserk",level:100,
    generalSkills:allRanks(general),skills:allRanks(berserk)});
  assert.equal(pure.describe(pure.prepare(fullBuild)).skills.length,49);
  await compare("Wszystkie rangi obu kół",fullBuild,812);
  const berserkBuild=selections({classId:"barbarian",subclassId:"berserk",level:50,skills:allRanks(berserk)});
  const sustainedFight=state=>{
    Object.assign(state,{hp:64,max:100,speed:1,dmg:8,crit:35,regen:20,armor:0});
    Object.assign(state.enemy,{hp:180,damage:12,speed:1,armor:0,skill:"none"});
    state.enemyHp=180;
  };
  for(const seed of [811,812,813])await compare("Progi HP, konwersja, ogłuszenie i kumulacje Berserka",berserkBuild,seed,sustainedFight);
  const rageBuild=pure.prepare(selections({classId:"barbarian",subclassId:"berserk",level:50,
    skills:["sila-w-cierpieniu","krwawa-przemiana","okrzyk-bojowy","rage","wielki-gniew"]}));
  const meter=telemetry(false);
  const rageFight=pure.run(rageBuild,811,{fixture:sustainedFight,observe:meter.observe});
  assert.ok(["win","loss","doubleDeath"].includes(rageFight.outcome),rageFight.message);
  const totals=summary();
  record(totals,rageFight,meter,1,811);
  const effect=id=>[...totals.effects.values()].find(row=>row.id==="berserk-"+id);
  const rage=effect("rage"), amplified=effect("wielki-gniew-1"), damage=effect("wielki-gniew-2");
  assert.equal(amplified.fightsWithActivation,1);
  assert.ok(amplified.eligibleEvents>=amplified.activations);
  assert.ok(amplified.changes["stat:speed:read"]>0);
  assert.ok(damage.changes.hp<0);
  assert.ok(rage.attacksWithStacks>0&&rage.stacksOnAttacks>=rage.attacksWithStacks);
  const metadataOnly=telemetry(false);
  const replay=pure.run(rageBuild,811,{fixture:sustainedFight,observe(type,data){
    if(type==="effect"&&data.action==="amplifyStat")delete data.value;
    metadataOnly.observe(type,data);
  }});
  assert.equal(replay.outcome,rageFight.outcome);
  assert.deepEqual(replay.report,rageFight.report);

  const healingMeter=telemetry(false);
  const healingEngine=createEngine(input);
  const healingBuild=healingEngine.prepare(selections({classId:"barbarian"}));
  healingEngine.run(healingBuild,811,{observe:healingMeter.observe,fixture(state,{effectCatalog}){
    sustainedFight(state);
    state.hp=99;
    effectCatalog.effects.push({id:"test-effective-heal",name:"Próba leczenia",trigger:"onBattleStart",action:"heal",target:"self",value:20});
    effectCatalog.assignments.push({kind:"class",sourceId:state.classId,effectId:"test-effective-heal"});
  }});
  const heal=[...healingMeter.effects.values()].find(row=>row.id==="test-effective-heal");
  assert.equal(heal.eligibleEvents,1);
  assert.equal(heal.changes.effectiveHealing,100); // jedna jednostka HP zapisana w setnych
  const trace=[];
  pure.run(pure.prepare(selections({classId:"barbarian",subclassId:"berserk",skills:["okrzyk-bojowy"]})),811,{
    fixture:sustainedFight,observe:(type,data)=>trace.push({type,...data})
  });
  assert.equal(trace.filter(event=>event.type==="effect"&&event.id==="berserk-okrzyk-bojowy").length,1);
  const cryConfig=new Function(require("node:fs").readFileSync(path.join(__dirname,"..","..","data","effects.js"),"utf8")+";return effectCatalog")()
    .effects.find(effect=>effect.id==="berserk-okrzyk-bojowy");
  assert.ok(cryConfig.skips>=1,"Okrzyk bojowy ma skonfigurowaną liczbę pominięć");
  assert.equal(trace.filter(event=>event.type==="skip"&&event.side==="enemy").length,cryConfig.skips);
  const config = selections({gear:{left:rare("dagger"), right:rare("shield"), helmet:rare("bone-helmet")}});
  await compare("Zwycięstwo, awans i efekty trwałe",config,12,(state)=>{state.exp=99;state.enemyHp=2;});
  await compare("Zwycięstwo ze śmiertelnym trafieniem i przeżyciem",selections({enemyId:"boar",gear:{trinket:rare("lucky-bone")}}),13,state=>{
    Object.assign(state,{hp:2,dmg:1,speed:1});
    Object.assign(state.enemy,{hp:20,damage:5,speed:1,skill:"none"});state.enemyHp=20;
  });
  await compare("Porażka",config,14,state=>{state.hp=1;state.dmg=0;state.enemy.damage=100;});
  await compare("Jednoczesna śmierć",config,15,state=>{state.hp=1;state.enemyHp=1;state.enemy.damageReflect=100;});
  for(let seed=15;seed<19;seed++) await compare("Zdarzenia, zaawansowany modyfikator i przygotowany efekt",config,seed,fixtures);
  const checks = {outcomes:["win","loss","doubleDeath"],types:["hit","dodge","skip","heal","reflect","finish"],
    effects:["berserk-zadza-krwi","berserkerski-szal","berserk-krwawa-przemiana","berserk-okrzyk-bojowy",
      "berserk-rage","berserk-wielki-gniew-1","berserk-wielki-gniew-2",
      "wolf-hunt-frenzy","skeleton-bone-guard","bandit-dirty-fighting","cultist-curse","goblin-riposte","zombie-undead",
      "bear-wounded-frenzy","orc-crushing-blow","ghost-spectral-strike","minotaur-ram-damage","minotaur-ram-stun","demon-drunken-heal","demon-drunken-speed"],
    layers:["added","stacked","expired","replaced","onCrit","battleEnded"],strikes:["regular","counter","bonus","extra"],
    critical:["player","enemy"],armor:["prevented","recovered"],
    actions:["damage","heal","healPercent","stat","extraAttack","skipAttack","reduceArmor","gold","survive","scaleAttack","ignoreArmor",
      "scaleHitHeal","overflowDamage","reflectFromArmor","dodge","maxHpGain","scaleReward","scaleReflect","scaleHitDamage","damageFromStat","conditionalStat"]};
  for(const [area,values] of Object.entries(checks)) for(const value of values) {
    if(!coverage[area].has(value)) mismatches.push({scenario:`Pokrycie ${area}`,seed:"—",message:`Brak zdarzenia ${value}.`});
  }
  const evidence = {catalogHash:input.meta.catalogHash,codeHash:input.meta.codeHash,date:new Date().toISOString(),comparisons,
    coverage:Object.fromEntries(Object.entries(coverage).map(([key,values])=>[key,[...values].sort()])),mismatches};
  await saveParity(evidence);
  assert.equal(mismatches.length,0,JSON.stringify(mismatches,null,2));
  assert.ok(requests.some(entry=>entry.method==="POST"),"przeglądarkowy negatywny wynik korzysta z zaślepionego transportu");
  assert.ok(requests.every(entry=>entry.url.endsWith("/global-ranking")));
  console.log(`PASS: ${comparisons} walk browser/headless, ${coverage.actions.size} akcji efektów, trzy rozstrzygnięcia, identyczny ślad i stan; ranking tylko w przeglądarce.`);
}

async function runnerTests() {
  const same = createEngine(input);
  const config = selections({count:1000,seed:0xFFFFFFFE,round:8,logIndex:17,enemyId:"monkey",gear:{left:rare("dagger"),right:rare("shield")}});
  const build = same.describe(same.prepare(config));
  const single = await simulate(input,config,build);
  const multi = await simulate(input,{...config,workers:Math.min(4,hardware.threads)},build);
  assert.deepEqual(single.results,multi.results);
  assert.equal(single.results.trace.seed,14);
  assert.equal(single.results.resolved,1000);
  assert.ok(exportReport(single,"trace"));
  assert.match(exportReport(single,"md"),/Wyniki pomiaru/);
  assert.match(exportReport(single,"csv"),/Obrażenia zadane/);

  for(const [limits,key] of [[{maxTurns:1},"turnLimit"],[{maxEvents:1},"eventLimit"]]) {
    const capped = await simulate(input,{...config,...limits,count:8,logIndex:null},build);
    assert.equal(capped.results.outcomes[key],8);
    assert.equal(capped.results.winRate,null);
    assert.equal(capped.results.anomalies[key].samples[0].seed,config.seed);
  }
  for(const [injected,expected] of [[state=>{state.dmg=Infinity},"invalidStat"],[()=>{throw Error("awaria testowa")},"engineError"]]) {
    assert.equal(same.run(same.prepare(config),11,{fixture:injected}).outcome,expected);
  }
  assert.equal(same.run(same.prepare(config),11).outcome,single.results.trace.outcome);
  const cancel = new AbortController();
  const stopped = await simulate(input,{...config,count:1000000,logIndex:null},build,{signal:cancel.signal,
    onProgress:progress=>{if(progress.processed>0) cancel.abort();}});
  assert.equal(stopped.status,"stopped");
  assert.ok(stopped.results.processed>0 && stopped.results.unstarted>0);
  const bench = await benchmark(input,config,build,benchmarkConfig(128,2,8),{candidates:[1]});
  assert.equal(bench.best,1);
  assert.equal(bench.rows[0].speedup,1);
  assert.deepEqual(bench.rows[0].measurements[0].outcomes,bench.rows[0].measurements[1].outcomes);
  console.log(`PASS: identyczne 1000 walk na 1 i ${Math.min(4,hardware.threads)} workerach, limity, przerwanie, błędy, eksport i powtórzenia benchmarku.`);
}

async function catalogTests() {
  const directory = path.join(__dirname,".local",`fixture-${randomUUID()}`);
  await fs.mkdir(path.join(directory,"data"),{recursive:true});
  await fs.mkdir(path.join(directory,"js"));
  try {
    const index = await fs.readFile(path.join(__dirname,"../../index.html"));
    await fs.writeFile(path.join(directory,"index.html"),index);
    for(const {name,source} of input.scripts) await fs.writeFile(path.join(directory,name),source);
    const previous = snapshot(directory);
    const file = path.join(directory,"data/world.js");
    const source = await fs.readFile(file,"utf8");
    const changed = source.replace('"name": "Nietoperz"','"name": "Nietoperz z edytora"');
    assert.notEqual(changed,source);
    await fs.writeFile(`${file}.tmp`,changed);
    await fs.rename(`${file}.tmp`,file);
    const newer = snapshot(directory);
    assert.notEqual(previous.meta.catalogHash,newer.meta.catalogHash);
    assert.equal(previous.meta.codeHash,newer.meta.codeHash);
    assert.equal(createEngine(newer).catalog().enemies[0].name,"Nietoperz z edytora");
    assert.equal(createEngine(previous).catalog().enemies[0].name,"Nietoperz");
  } finally {
    for(const {name} of input.scripts) await fs.unlink(path.join(directory,name)).catch(()=>{});
    await fs.unlink(path.join(directory,"index.html")).catch(()=>{});
    await fs.rmdir(path.join(directory,"data"));
    await fs.rmdir(path.join(directory,"js"));
    await fs.rmdir(directory);
  }
  console.log("PASS: nowa seria odczytuje dane po zapisie katalogu, uruchomiona zachowuje swoją migawkę.");
}

async function apiTests() {
  const server = createServer();
  await new Promise((resolve,reject)=>{server.once("error",reject);server.listen(0,host,resolve)});
  const url = `http://${host}:${server.address().port}`;
  const get = route=>fetch(url+route);
  const post = (route,body,origin=url)=>fetch(url+route,{method:"POST",headers:{Origin:origin,"Content-Type":"application/json"},body:JSON.stringify(body)});
  let reportId;
  try {
    assert.equal((await get("/")).status,200);
    assert.equal((await get("/studio.js")).status,200);
    assert.equal((await get("/js/combat.js")).status,404);
    assert.equal((await post("/api/simulate",{},"http://example.test")).status,403);
    const fresh = await (await get("/api/catalog")).json();
    assert.equal(fresh.catalog.enemies.length,catalog.enemies.length);
    const invalid = await post("/api/simulate",{config:{workers:0,profile:"manual"}});
    assert.equal(invalid.status,400);
    assert.match((await invalid.json()).error,/workerów/);
    const accepted = await post("/api/simulate",{config:{count:5000000,profile:"manual",workers:1}});
    assert.equal(accepted.status,202);
    assert.equal((await post("/api/simulate",{})).status,409);
    assert.equal((await post("/api/stop",{})).status,200);
    let state;
    for(let attempt=0;attempt<100;attempt++) {
      state = await (await get("/api/job")).json();
      if(state.status !== "stopping") break;
      await new Promise(resolve=>setTimeout(resolve,30));
    }
    assert.equal(state.status,"stopped");
    reportId = state.id;
    assert.ok((await (await get("/api/history")).json()).includes(state.id));
    const exported = await get(`/api/report/${state.id}?format=csv&download=1`);
    assert.equal(exported.status,200);
    assert.match(exported.headers.get("content-disposition"),/attachment/);
    assert.match(await exported.text(),/Nieuruchomione|unstarted/);
  } finally {
    await new Promise(resolve=>server.close(resolve));
    if(reportId) await fs.unlink(path.join(__dirname,".local","reports",reportId+".json"));
  }
  console.log("PASS: panel HTTP, zły build, równoległe żądanie, zatrzymanie, historia i eksport.");
}

(async()=>{
  await parityTests();
  await runnerTests();
  await catalogTests();
  await apiTests();
})().catch(error=>{console.error(error);process.exitCode=1;});
