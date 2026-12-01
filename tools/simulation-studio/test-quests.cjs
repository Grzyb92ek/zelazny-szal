// Testy zadań w Simulation Studio: decyzje strategii, niezmienniki limitów w pełnych rozgrywkach, telemetria, determinizm i raport.
const assert = require("node:assert/strict");
const {snapshot,createEngine} = require("./engine.cjs");
const {normalize,player} = require("./strategy.cjs");
const {questDecision,rewardValue,hardshipCost} = require("./quest-strategy.cjs");
const {campaignConfig} = require("./campaign-config.cjs");
const {campaignSummary,campaignTelemetry,campaignResult} = require("./campaign-stats.cjs");
const {exportReport} = require("./report.cjs");

const input = snapshot();
const engine = createEngine(input);
const catalog = engine.catalog();
const config = campaignConfig({maxRounds:30,count:1},catalog);
const build = engine.prepareCampaign(config);

// ---------- Decyzje strategii na sztucznych ofertach ----------
{
  const strategy = normalize("balanced");
  const state = {level:3,hp:100,max:100,gold:60,potions:0,potionPrice:8,regen:6,armor:3};
  const rewards = (extra = {}) => ({exp:0,gold:0,generalPoints:0,subclassPoints:0,potions:0,items:[],choices:[],...extra});
  const offer = (kind,extra) => ({type:"accept",id:kind,kind,cost:{gold:0,potions:0},battles:0,modifiers:[],rules:[],rewards:rewards(),...extra});
  const value = () => 0;
  const random = () => .9;
  const claim = {type:"claim",id:"c",picks:{},rewards:rewards(),chosenItems:[]};
  assert.equal(questDecision(state,[offer("trial"),claim],strategy,random,value),claim,"odbiór nagrody ma pierwszeństwo");
  const deliver = {type:"deliver",id:"d",cost:{gold:30,potions:0},rewards:rewards()};
  assert.equal(questDecision(state,[offer("gold"),deliver],strategy,random,value),deliver,"dostawa po przyjęciu");
  const cheap = offer("gold",{cost:{gold:30,potions:0},rewards:rewards({exp:150})});
  assert.equal(questDecision(state,[cheap],strategy,random,value),cheap,"opłacalna dostawa złota zostaje przyjęta");
  const poor = offer("gold",{cost:{gold:30,potions:0},rewards:rewards({exp:20})});
  assert.equal(questDecision(state,[poor],strategy,random,value),null,"nieopłacalna dostawa jest pomijana (koszt alternatywny)");
  assert.equal(questDecision({...state,gold:20},[cheap],strategy,random,value),null,"brak złota blokuje przyjęcie dostawy");
  const costly = offer("trial",{battles:3,modifiers:[{side:"player",stat:"damageTaken",percent:50}],rewards:rewards({exp:20})});
  assert.equal(questDecision(state,[costly],strategy,random,value),null,"ryzykowna próba o małej nagrodzie jest pomijana");
  const rich = offer("trial",{battles:3,modifiers:[{side:"player",stat:"damageTaken",percent:20}],rewards:rewards({generalPoints:2})});
  assert.equal(questDecision(state,[rich],strategy,random,value),rich,"próba z dużą nagrodą jest przyjmowana");
  assert.equal(questDecision({...state,hp:40},[rich],strategy,random,value),null,"niskie HP blokuje wejście w próbę");
  const eager = normalize("balanced",{questRisk:1,questReward:3});
  assert.equal(questDecision(state,[costly],eager,random,value),null,"nawet chętna strategia nie bierze próby, której koszt przewyższa nagrodę");
  assert.ok(rewardValue(rich,state,value) > rewardValue(poor,state,value),"punkty umiejętności są cenniejsze niż mało EXP");
  assert.ok(hardshipCost(costly,state) > hardshipCost(rich,state),"koszt utrudnień rośnie z procentem");
  const better = {...claim,id:"b",chosenItems:[{item:{}}]};
  assert.equal(questDecision(state,[claim,better],strategy,random,entry => entry?.item ? 10 : 0),better,"wybór nagrody według wartości przedmiotu");
  assert.throws(() => normalize("balanced",{questRisk:2}),/questRisk/);
  assert.equal(normalize("offensive").questRisk,.8);
}

// ---------- Pełne rozgrywki: niezmienniki, telemetria i determinizm ----------
function play(seed,preset = "balanced") {
  const invariants = {maxContracts:0,maxCombat:0,pools:0};
  const total = campaignSummary(), meter = campaignTelemetry(total,1,seed,{detail:true,trace:false});
  const result = engine.runCampaign(build,seed,player(normalize(preset)),{observe:meter.observe,trace:(type,state) => {
    const active = state.quests.active;
    invariants.maxContracts = Math.max(invariants.maxContracts,active.contracts);
    invariants.maxCombat = Math.max(invariants.maxCombat,active.combat);
    invariants.pools = Math.max(invariants.pools,state.quests.pools);
  }});
  meter.finish(result);
  return {result,total,invariants};
}

let pools = 0, accepted = 0, claims = 0;
for (let seed = 1; seed <= 80; seed++) {
  for (const preset of ["balanced","offensive","defensive","economy","collector","random"]) {
    const {result,total,invariants} = play(seed,preset);
    assert.ok(["death","roundLimit"].includes(result.outcome),`${preset}/${seed}: ${result.outcome} ${result.message}`);
    assert.ok(invariants.maxContracts <= 1,"najwyżej jeden aktywny kontrakt losowy");
    assert.ok(invariants.maxCombat <= 1,"najwyżej jedno zadanie modyfikujące walkę");
    // Pula po każdym 3. zwycięstwie, bez kumulowania.
    assert.equal(result.quests.pools,Math.floor(result.wins / 3),`${preset}/${seed}: liczba pul wynika z liczby zwycięstw`);
    pools += result.quests.pools;
    accepted += total.questTotals.accepted;
    claims += total.questTotals.claimed;
    for (const row of total.quests.values()) {
      assert.ok((row.accepted ?? 0) >= (row.completed ?? 0) && (row.completed ?? 0) >= (row.claimed ?? 0),"lejek: przyjęte ≥ ukończone ≥ odebrane");
    }
    assert.equal(result.quests.totals.exp,total.questTotals.exp,"EXP z zadań zgadza się z telemetrią");
    assert.equal(result.quests.totals.generalPoints,total.questTotals.generalPoints);
    assert.equal(Math.round(result.quests.totals.gold * 100),total.questTotals.gold,"złoto z nagród");
    assert.equal(Math.round(result.quests.totals.spentGold * 100),total.questTotals.spentGold,"złoto oddane w dostawach");
  }
}
assert.ok(pools > 500 && accepted > 500 && claims > 300,"rozgrywki dotykają całego cyklu zadań: " + JSON.stringify({pools,accepted,claims}));

{
  // Ten sam seed daje identyczny wynik i telemetrię.
  const a = play(7,"collector"), b = play(7,"collector");
  assert.deepEqual(a.result,b.result);
  assert.deepEqual([...a.total.quests],[...b.total.quests]);
  assert.notDeepEqual(play(8,"collector").result.quests,a.result.quests);
}

{
  // Raport zawiera zadania: częstotliwość wyboru, ukończenia, porzucenia, niewykonania oraz wpływ na poziom, ekonomię i punkty.
  const total = campaignSummary();
  for (let seed = 1; seed <= 60; seed++) {
    const meter = campaignTelemetry(total,seed,seed,{detail:true});
    meter.finish(engine.runCampaign(build,seed,player(normalize("offensive")),{observe:meter.observe}));
  }
  const results = campaignResult(total,60);
  assert.ok(results.quests.length >= 15 && results.questTotals.pools > 0);
  const starter = results.quests.find(row => row.id === "reach-level-three");
  assert.equal(starter.offered,60);
  assert.equal(starter.acceptRate,1);
  assert.ok(results.quests.some(row => row.kind === "trial" && row.accepted > 0));
  assert.ok(Number.isFinite(results.questTotals.perRun.exp) && results.questTotals.generalPoints > 0);
  const report = {kind:"campaign",status:"completed",meta:{...input.meta,date:new Date().toISOString(),hardware:{},config:{...config,seed:1,count:60},
    build:{className:"Barbarzyńca",subclassName:"Berserk"}},groups:[{id:"o",preset:"offensive",params:normalize("offensive"),results,performance:{}}],
    results,performance:{seconds:1,processed:60,completed:60,battles:1,bestRound:1,peakRssBytes:1,runsPerSecond:60}};
  const markdown = exportReport(report,"md");
  assert.match(markdown,/### Zadania/);
  assert.match(markdown,/Początek drogi/);
  assert.match(markdown,/W toku na końcu/);
  assert.match(exportReport(report,"csv"),/Zadania/);
}

console.log("PASS: zadania w Simulation Studio — decyzje strategii, limity w 480 rozgrywkach, telemetria, determinizm i raport.");
