// Ścieżki przeciwników w Simulation Studio: wspólny generator, wybór strategii, zgodność silnika bez interfejsu z przeglądarkowym,
// raporty rzadkości i rodzajów oraz test pojedynczego konkretnego przeciwnika z rangą i premiami.
const assert=require("node:assert/strict");
const {randomUUID}=require("node:crypto");
const {snapshot,createEngine}=require("./engine.cjs");
const {configure}=require("./config.cjs");
const {campaignConfig}=require("./campaign-config.cjs");
const {normalize,player}=require("./strategy.cjs");
const {campaignSummary,campaignTelemetry,campaignResult}=require("./campaign-stats.cjs");

const original=snapshot();
const clone=value=>structuredClone(value);
function browser(input){
  const nodes=new Map(),memory=new Map();
  function element(){
    return {dataset:{version:"1.8.1"},style:{setProperty(){}},classList:{add(){},remove(){},toggle(){},contains(){return false}},
      value:"",children:[],setAttribute(){},prepend(){},replaceChildren(...children){this.children=children},
      appendChild(child){this.children.push(child);child.parentNode=this},focus(){},remove(){},showModal(){this.open=true},close(){this.open=false}};
  }
  return createEngine(input,{
    document:{createElement:element,getElementById(id){if(!nodes.has(id))nodes.set(id,element());return nodes.get(id)}},
    window:{scrollTo(){},addEventListener(){}},setTimeout(callback){queueMicrotask(callback);return 0},clearTimeout(){},
    localStorage:{get length(){return memory.size},key:index=>[...memory.keys()][index],getItem:key=>memory.get(key)??null,
      setItem:(key,value)=>memory.set(key,value),removeItem:key=>memory.delete(key)},
    AbortSignal,crypto:{randomUUID},fetch:async()=>({ok:true,json:async()=>({rank:1})})
  });
}

async function paths(){
  const headless=createEngine(clone(original)),visible=browser(clone(original)),catalog=headless.catalog();
  assert.equal(catalog.enemySettings.pathCount,3);
  assert(catalog.enemies.every(enemy=>enemy.kind&&enemy.rank==="common"),"katalog podaje rodzaj i rangę");
  const config=campaignConfig({strategies:["balanced"],maxRounds:12},catalog);
  const run=async (engine,method,params,seed)=>{
    const summary=campaignSummary(),meter=campaignTelemetry(summary,1,seed,{trace:true});
    const result=await engine[method](engine.prepareCampaign(config),seed,player(normalize("balanced",params)),meter);
    meter.finish(result);
    return {result,report:campaignResult(summary,1)};
  };
  // Zgodność pełnych rozgrywek: ta sama rozgrywka bez interfejsu i w przeglądarce, także z aktywnym wyborem ścieżki.
  for(const params of [{},{pathRisk:6,pathFit:2,pathReward:1},{pathRarity:10}]){
    const left=await run(headless,"runCampaign",params,77),right=await run(visible,"runCampaignBrowser",params,77);
    assert.deepEqual(clone(left.report),clone(right.report),"zgodność "+JSON.stringify(params));
    assert.equal(left.result.round,right.result.round);
  }
  // Raporty: rzadkości, rodzaje, dodatkowe statystyki i liczba opcji w puli.
  let offered=0,chosen=0,encounters=0;
  const seen=new Set();
  for(let seed=1;seed<=12;seed++){
    const {report}=await run(headless,"runCampaign",{},seed);
    assert(report.enemyRanks.length>=1&&report.enemyKinds.length>=1&&report.pathOffers.length>=1);
    for(const row of report.enemyRanks){
      assert(["common","uncommon","rare"].includes(row.rank)&&row.name);
      assert(row.chosen<=row.offered&&row.encounters===row.chosen,"każda wybrana opcja jest rozegrana: "+JSON.stringify(row));
      offered+=row.offered;chosen+=row.chosen;encounters+=row.encounters;seen.add(row.rank);
    }
    const rounds=report.pathOffers.reduce((sum,row)=>sum+row.rounds,0);
    assert.equal(rounds,report.enemyRanks.reduce((sum,row)=>sum+row.chosen,0),"jedna wybrana opcja na rundę");
    assert(report.enemyKinds.every(row=>row.kind&&row.encounters>=1));
  }
  assert(offered>chosen&&chosen===encounters&&seen.has("common"),"pule zawierają więcej opcji niż rozegrane starcia");
  // Strategie: preferencja rzadkości wybiera wyższe rangi częściej niż brak preferencji.
  const rareShare=async params=>{
    let rare=0,total=0;
    for(let seed=1;seed<=24;seed++){
      const {report}=await run(headless,"runCampaign",params,seed);
      for(const row of report.enemyRanks){total+=row.chosen;if(row.rank!=="common")rare+=row.chosen}
    }
    return rare/total;
  };
  const neutral=await rareShare({}),seeking=await rareShare({pathRarity:10}),avoiding=await rareShare({pathRarity:-10});
  assert(seeking>neutral&&neutral>avoiding,`rzadkość: szukanie ${seeking}, bez preferencji ${neutral}, unikanie ${avoiding}`);
  // Powtarzalność: ten sam seed i strategia dają ten sam wynik.
  assert.deepEqual(clone((await run(headless,"runCampaign",{pathRisk:3},5)).report),clone((await run(headless,"runCampaign",{pathRisk:3},5)).report));
}

async function singleEnemy(){
  const engine=createEngine(clone(original)),catalog=engine.catalog();
  const base=configure({profile:"manual",workers:1,classId:"barbarian",subclassId:"berserk",enemyId:"bull",round:5},catalog);
  const common=engine.prepare(base);
  assert.equal(common.enemy.rank,"common");assert.deepEqual(common.enemy.bonuses,[]);
  const rare=engine.prepare(configure({profile:"manual",workers:1,classId:"barbarian",subclassId:"berserk",enemyId:"bull",round:5,
    enemyRank:"rare",enemyBonuses:["hpPercent","armor"]},catalog));
  assert.equal(rare.enemy.rank,"rare");assert.equal(rare.enemy.hp,Math.floor(common.enemy.hp*1.25));assert.equal(rare.enemy.armor,common.enemy.armor+3);
  assert.equal(rare.enemy.gold,Math.round(common.enemy.gold*1.5));
  assert.equal(engine.run(rare,3).outcome,engine.run(rare,3).outcome,"deterministycznie");
  assert.throws(()=>engine.prepare(configure({profile:"manual",workers:1,classId:"barbarian",subclassId:"berserk",enemyId:"bull",enemyRank:"boss"},catalog)),/zarezerwowana/);
  assert.throws(()=>engine.prepare(configure({profile:"manual",workers:1,classId:"barbarian",subclassId:"berserk",enemyId:"bull",enemyRank:"rare",enemyBonuses:["nonsense"]},catalog)),/premia/);
  assert.throws(()=>configure({enemyBonuses:"armor"},catalog),/Dodatkowe statystyki/);
}

(async()=>{await paths();await singleEnemy();console.log("PASS: ścieżki przeciwników w symulatorze: zgodność, wybór strategii, raporty rzadkości i pojedynczy wariant")})()
  .catch(error=>{console.error(error);process.exit(1)});
