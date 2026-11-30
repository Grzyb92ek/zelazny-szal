// Testy zgodności CLI dla agentów: flagi a plik JSON, determinizm, porównania, pełne pokrycie i katalog wyników.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const {spawnSync} = require("node:child_process");
const {parseArgs,buildOptions} = require("./agent.cjs");
const {snapshot,createEngine} = require("./engine.cjs");

const root = path.resolve(__dirname,"../..");
const temp = fs.mkdtempSync(path.join(os.tmpdir(),"sim-cli-"));
const env = {...process.env,SIMULATION_STUDIO_RESULTS:path.join(temp,"results")};
function cli(...args) {
  const result=spawnSync(process.execPath,[path.join(__dirname,"cli.cjs"),...args],{cwd:root,env,encoding:"utf8",windowsHide:true,maxBuffer:64*1024*1024});
  return {...result,json:()=>JSON.parse(result.stdout)};
}
const readJson = file => JSON.parse(fs.readFileSync(file,"utf8"));
const results = report => {const {performance,...rest}=report.results;return rest};

(async()=>{
  try {
    // Flagi i plik JSON dają tę samą konfigurację.
    const file=path.join(temp,"fight.json");
    const config={classId:"barbarian",subclassId:"berserk",enemyId:"crocodile",round:6,level:3,count:150,seed:4242,profile:"economical",
      skills:[],gear:{left:{id:"dagger",rarity:"rare"}}};
    fs.writeFileSync(file,JSON.stringify({config}));
    const fromFlags=await buildOptions(null,parseArgs(["--class","barbarian","--subclass","berserk","--enemy","crocodile","--round","6",
      "--level","3","--count","150","--seed","4242","--profile","economical","--set","config.skills=[]","--gear","left=dagger:rare"]));
    assert.deepEqual(fromFlags,{config});
    const overridden=await buildOptions(file,parseArgs(["--workers","2","--gear","left=none","--trace","3"]));
    assert.equal(overridden.config.profile,"manual");
    assert.equal(overridden.config.workers,2);
    assert.deepEqual(overridden.config.gear,{});
    assert.equal(overridden.config.logIndex,3);
    assert.throws(()=>parseArgs(["--set","bez-znaku"]),/ścieżka=wartość/);

    // Determinizm: ten sam seed z pliku i z flag daje identyczne agregaty.
    const a=cli("fight",file,"--json"), b=cli("fight","--class","barbarian","--enemy","crocodile","--round","6","--level","3",
      "--count","150","--seed","4242","--profile","manual","--workers","1","--gear","left=dagger:rare","--json");
    assert.equal(a.status,0,a.stderr);assert.equal(b.status,0,b.stderr);
    const ra=readJson(a.json().files.json), rb=readJson(b.json().files.json);
    assert.deepEqual(results(ra.report),results(rb.report));
    assert.ok(ra.coverage.enemies.find(row=>row.id==="crocodile").observed);
    const catalog=createEngine(snapshot()).catalog();
    assert.equal(ra.coverage.effects.length,catalog.effects.length);

    // Porównanie: wariant bazowy odtwarza samodzielną serię na tych samych seedach.
    const compareFile=path.join(temp,"compare.json");
    fs.writeFileSync(compareFile,JSON.stringify({mode:"fight",config,enemies:["crocodile","bat"],
      variants:[{label:"bazowy"},{label:"poziom 6",config:{level:6}}]}));
    const c=cli("compare",compareFile,"--json");
    assert.equal(c.status,0,c.stderr);
    const cmp=readJson(c.json().files.json);
    assert.equal(cmp.report.rows.length,4);
    const base=cmp.report.runs.find(run=>run.label==="bazowy"&&run.enemyId==="crocodile");
    assert.deepEqual(results(base.report),results(ra.report));
    assert.ok(cmp.report.runs.every(run=>run.report.meta.config.seed===4242&&run.report.meta.config.count===150));
    assert.equal(cli("compare",compareFile,"--set",'variants=[{"config":{"seed":1}}]').status,2);

    // Pełne rozgrywki: pełne listy w JSON i pokrycie całego katalogu.
    const campaign=cli("campaign","--strategies","balanced,collector","--count","24","--max-rounds","8","--min-group","2","--profile","economical",
      "--start-general","og-celnosc,og-celnosc","--start-subclass","zadza-krwi","--json");
    assert.equal(campaign.status,0,campaign.stderr);
    const full=readJson(campaign.json().files.json);
    const total=full.report.results;
    for(const kind of ["pair","trio","itemSkill","wheelPair","subclassSkill","effectPair","build"])
      assert.ok(total.synergies.full[kind].length>=total.synergies[kind].length);
    assert.ok(Array.isArray(total.skills));
    assert.ok(total.openings.every(row=>row.nodes.some(node=>node.id==="og-celnosc"&&node.rank>=2)&&row.meanUnspentSubclass===0));
    assert.equal(total.skillRanks.find(row=>row.id==="og-celnosc"&&row.rank===2).purchases,48);
    const cov=full.coverage.total;
    assert.equal(cov.enemies.length,catalog.enemies.length);
    assert.ok(cov.items.length>=catalog.items.length);
    assert.equal(cov.skills.length,catalog.wheels.reduce((sum,wheel)=>sum+wheel.nodes.length,0));
    assert.equal(cov.effects.length,catalog.effects.length);
    assert.equal(Object.keys(full.coverage.byStrategy).length,2);
    assert.equal(full.summary.strategies.length,2);

    // Katalog wyników i ostatni raport.
    const last=cli("last","path","--json").json();
    assert.equal(last.id,full.summary.id);
    assert.equal(cli("last","json").stdout,fs.readFileSync(last.json,"utf8"));
    assert.match(cli("last","md").stdout,/pełne rozgrywki/);
    assert.match(cli("show",full.summary.id,"csv").stdout,/skills/);
    assert.match(cli("campaign","--start-general","og-odsetki","--count","1").stderr,/Nielegalny zakup startowy/);
    assert.equal(cli("fight","--unknown","1").status,2);
    assert.equal(cli("catalog","--json").json().enemies.length,catalog.enemies.length);
    for(const mode of ["fight","campaign","evolution","compare","benchmark"])assert.ok(JSON.parse(cli("defaults",mode).stdout).config);
    console.log("PASS: CLI – flagi i JSON, determinizm, porównanie na wspólnych seedach, pełne pokrycie katalogów, katalog wyników i ostatni raport.");
  } finally {fs.rmSync(temp,{recursive:true,force:true})}
})().catch(error=>{console.error(error);process.exitCode=1});
