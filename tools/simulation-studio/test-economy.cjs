// Test rozliczenia złota: kradzież Elfa Złodzieja, złoto początkowe, agregacja i raporty.
const assert = require("node:assert/strict");
const {snapshot,createEngine} = require("./engine.cjs");
const {configure,hardware} = require("./config.cjs");
const {simulate} = require("./runner.cjs");
const {exportReport} = require("./report.cjs");
const {campaignConfig} = require("./campaign-config.cjs");
const {runSeries} = require("./campaign-runner.cjs");

const input = snapshot();
const engine = createEngine(input);
const catalog = engine.catalog();
const work = workers => ({profile:"manual",workers:Math.min(workers,hardware.threads)});
const thief = {id:"thief-elf", stealChance:50, stealGold:2};
const fightConfig = body => configure({enemyId:thief.id, round:3, count:300, seed:777, ...work(1), ...body},catalog);
const near = (a,b,message) => assert.ok(Math.abs(a-b) < 1e-6, `${message}: ${a} ≠ ${b}`);

async function verify(label, body) {
  const config = fightConfig(body), build = engine.prepare(config);
  const run = await simulate(input,config,{});
  const e = run.results.economy;
  // Niezależne przeliczenie: te same seedy, silnik uruchamiany walka po walce.
  const sum = {fights:0,start:0,end:0,reward:0,stolen:0,attempts:0,successes:0,empty:0};
  for (let i = 0; i < config.count; i++) {
    const fight = engine.run(build,(config.seed+i)>>>0);
    if (!["win","loss","doubleDeath"].includes(fight.outcome)) continue;
    const {report} = fight;
    sum.fights++; sum.start += fight.goldStart; sum.end += fight.goldEnd; sum.reward += report.reward; sum.stolen += report.stolen;
    sum.attempts += report.stealAttempts; sum.successes += report.stealSuccesses;
    if (report.stealSuccesses && !report.stolen) sum.empty += report.stealSuccesses;
    assert.ok(report.stealSuccesses <= report.stealAttempts, "udane ≤ próby");
    assert.ok(report.stolen <= report.stealSuccesses * thief.stealGold, "skradzione ≤ udane × kwota");
  }
  assert.equal(e.fights,sum.fights);
  near(e.goldStart.total,sum.start,`${label}: złoto początkowe`);
  near(e.goldEnd.total,sum.end,`${label}: złoto końcowe`);
  near(e.gains.rewards,sum.reward,`${label}: nagrody`);
  near(e.losses.stolen,sum.stolen,`${label}: skradzione`);
  assert.equal(e.steal.attempts,sum.attempts);
  assert.equal(e.steal.successes,sum.successes);
  assert.equal(e.steal.empty,sum.empty);
  near(e.steal.meanStolenPerEncounter,sum.stolen/sum.fights,`${label}: średnia na spotkanie`);
  // Tożsamość księgowa: początek + przychody − straty = koniec.
  near(e.goldStart.total+e.gains.total-e.losses.total,e.goldEnd.total,`${label}: bilans`);
  near(e.net,e.goldEnd.total-e.goldStart.total,`${label}: zmiana netto`);
  return {run,e,config};
}

async function singleFights() {
  const rich = await verify("bogaty",{gold:50});
  assert.equal(rich.config.gold,50);
  assert.ok(rich.e.goldStart.total === 50*rich.e.fights, "złoto początkowe z konfiguracji");
  assert.ok(rich.e.steal.attempts > 0 && rich.e.steal.successes > 0 && rich.e.losses.stolen > 0, "Elf Złodziej kradnie");
  assert.ok(rich.e.steal.successes < rich.e.steal.attempts, "szansa < 100%");

  // Bez złota nic nie można zabrać: próby i udane rzuty są policzone, a skradzione złoto wynosi 0.
  const poor = await verify("bez złota",{gold:0});
  assert.equal(poor.e.losses.stolen,0);
  assert.ok(poor.e.steal.successes > 0 && poor.e.steal.empty === poor.e.steal.successes, "puste kradzieże");

  // Domyślne złoto klasy zostaje, gdy pole jest puste (null).
  const base = await verify("domyślne",{});
  assert.equal(base.config.gold,null);
  assert.equal(base.e.goldStart.mean,engine.describe(engine.prepare(base.config)).initialGold);

  // Przeciwnik bez efektów ekonomicznych: zero prób, bilans = nagrody.
  const plain = catalog.enemies.find(row => row.id !== thief.id);
  const calm = await simulate(input,fightConfig({enemyId:plain.id,gold:10}),{});
  assert.equal(calm.results.economy.steal.attempts,0);
  assert.equal(calm.results.economy.losses.total,0);
  near(calm.results.economy.net,calm.results.economy.gains.total,"bez strat");

  // Wynik nie zależy od liczby workerów.
  const several = await simulate(input,fightConfig({gold:50,...work(4)}),{});
  assert.deepEqual(several.results.economy,rich.e);
  return rich;
}

function validation() {
  for (const gold of [-1,1.5,2e9]) assert.throws(() => fightConfig({gold}),{code:"configuration"},`złoto ${gold}`);
  assert.equal(fightConfig({gold:0}).gold,0);
}

function exports(rich) {
  const report = {kind:"simulation",status:"completed",meta:{...input.meta,date:new Date().toISOString(),hardware,config:rich.config,
    build:{className:"X",subclassName:null,initialHp:1,initialGold:50,enemy:{name:"E",category:1,hp:1,damage:1},equipment:[],skills:[],stats:{}}},
    results:rich.run.results,performance:{seconds:1,wallSeconds:1,fightsPerSecond:1,attacksPerSecond:1,peakRssBytes:1,startRssBytes:1}};
  const md = exportReport(report,"md"), csv = exportReport(report,"csv"), json = JSON.parse(exportReport(report,"json"));
  assert.ok(md.includes("### Rozliczenie złota") && md.includes("Kradzież złota: próby"));
  assert.ok(csv.includes("Kradzież złota") && csv.includes("skradzione złoto"));
  assert.deepEqual(json.results.economy,rich.e);
}

async function campaign() {
  const config = campaignConfig({count:110,maxRounds:18,strategies:["balanced"],...work(1)},catalog);
  const one = await runSeries(input,config,{className:"Barbarzyńca",subclassName:"Berserk"});
  const several = await runSeries(input,{...config,...work(4)},{className:"Barbarzyńca",subclassName:"Berserk"});
  assert.deepEqual(one.results.goldLedger,several.results.goldLedger);
  const g = one.results.goldLedger, e = one.results.economy;
  assert.ok(g.steal.attempts > 0, "Elf Złodziej pojawia się w rozgrywkach");
  assert.ok(g.steal.successes <= g.steal.attempts);
  assert.ok(g.steal.stolen <= g.steal.successes*thief.stealGold);
  near(g.steal.stolen,e.stolenGold,"skradzione = ekonomia");
  near(g.rewards.total,e.battleGold,"nagrody = ekonomia");
  near(g.steal.meanStolenPerEncounter,g.steal.stolen/g.battles,"średnia na spotkanie");
  assert.ok(g.startGold.total > 0 && g.endGold.total >= 0);
  const md = exportReport({...one,kind:"campaign"},"md");
  assert.ok(md.includes("Rozliczenie złota"));
}

(async () => {
  const rich = await singleFights();
  validation();
  exports(rich);
  console.log("PASS: złoto początkowe, próby i udane kradzieże, skradzione złoto, bilans, 1 i 4 workery, walidacja, eksport.");
  await campaign();
  console.log("PASS: rozliczenie złota w pełnych rozgrywkach (próby, udane, skradzione, początek i koniec, 1 i 4 workery).");
})().catch(error => { console.error(error); process.exit(1); });
