const fs = require("node:fs/promises");
const path = require("node:path");
const {randomUUID} = require("node:crypto");
const {snapshot,createEngine} = require("./engine.cjs");
const {configure} = require("./config.cjs");
const {simulate,benchmark,benchmarkConfig} = require("./runner.cjs");
const {exportReport} = require("./report.cjs");
const {campaignConfig,evolutionConfig} = require("./campaign-config.cjs");
const {runSeries,discover} = require("./campaign-runner.cjs");
const store = require("./storage.cjs");

async function main() {
  const [, , command, configPath, prefix, extra] = process.argv;
  if(!["simulate","benchmark","campaign","campaign-benchmark","evolution","resume"].includes(command)) {
    throw Error("node cli.cjs simulate|benchmark|campaign|campaign-benchmark|evolution [konfiguracja.json] [prefiks eksportu]\nnode cli.cjs resume ID [prefiks eksportu] [dodatkowe pokolenia]");
  }
  const resume=command==="resume"?await store.loadExperiment(configPath):null;
  if(command==="resume"&&!resume)throw Error("Nie znaleziono eksperymentu.");
  const options = configPath && !resume ? JSON.parse(await fs.readFile(configPath,"utf8")) : {};
  const input = snapshot();
  const engine = createEngine(input);
  const catalog = engine.catalog();
  const measured = ["benchmark","campaign-benchmark"].includes(command);
  const full=!["simulate","benchmark"].includes(command), evolve=command==="evolution"||Boolean(resume);
  if(resume && (resume.codeHash!==input.meta.codeHash||resume.catalogHash!==input.meta.catalogHash))throw Error("Wznowienie wymaga tej samej wersji kodu i katalogów.");
  const optimal=await store.automatic(full?"campaign":undefined);
  const config = full ? resume?.config??campaignConfig(measured?{...options.config,profile:"balanced",traceIndex:null}:options.config,catalog,optimal)
    : configure(measured?{...options.config,profile:"balanced",logIndex:null}:options.config,catalog,optimal);
  const campaign=full?engine.prepareCampaign(config):null;
  const build=campaign?{className:campaign.profile.name,subclassName:campaign.subclass?.name??null}:engine.describe(engine.prepare(config));
  const controller = new AbortController();
  process.once("SIGINT",() => controller.abort());
  const hooks = {signal:controller.signal};
  const protocol=()=>{
    if(!resume)return evolutionConfig(options.evolution);
    const increment=extra===undefined?0:Number(extra);
    if(!Number.isInteger(increment)||increment<0||resume.status==="completed"&&!increment)throw Error("Podaj poprawną liczbę dodatkowych pokoleń.");
    return evolutionConfig({...resume.protocol,generations:resume.protocol.generations+increment});
  };
  const report = measured ? await benchmark(input,config,build,benchmarkConfig(options.benchmark?.count??(full?300:undefined),
    options.benchmark?.repeats,options.benchmark?.warmup??(full?4:undefined)),hooks)
    : evolve ? await discover(input,config,build,protocol(),catalog,{...hooks,resume,experimentId:resume?.id??randomUUID(),onCheckpoint:store.saveExperiment})
    : full ? await runSeries(input,config,build,hooks) : await simulate(input,config,build,hooks);
  report.parity = await store.parity(report.meta);
  if(full)report.campaignParity=await store.parity(report.meta,"campaign");
  const id = await store.save(report);
  if(prefix) {
    await fs.mkdir(path.dirname(path.resolve(prefix)),{recursive:true});
    for(const format of ["md","txt","json","csv","trace",...(evolve?["strategies"]:[])]) {
      const data = exportReport(report,format);
      if(data) await fs.writeFile(`${prefix}.${["trace","strategies"].includes(format)?format+".json":format}`,data);
    }
  }
  console.log(`Zapisano raport ${id}.`);
  if(measured) console.log(report.rows.map(({workers,seconds,fightsPerSecond,errors,interrupted}) =>
    `${workers} · ${seconds?.toFixed(3)} s · ${Math.round(fightsPerSecond)} ${full?"rozgrywek":"walk"}/s · błędy ${errors} · przerwane ${interrupted}`).join("\n")+`\nNajlepsza konfiguracja ${report.best ?? "brak"}.`);
  else if(evolve)console.log(JSON.stringify({eksperyment:report.experimentId,pokolenia:report.generations.length,walidacja:report.validations.map(x=>
    ({id:x.id,próba:x.validation.completed,średnia:x.validation.reached.mean,mediana:x.validation.reached.median,ocena:x.validation.score})),wydajność:report.performance}));
  else if(full)console.log(JSON.stringify({strategie:report.groups.map(x=>({nazwa:x.params.name,wyniki:x.results.outcomes,średnia:x.results.reached.mean,
    mediana:x.results.reached.median,maksimum:x.results.maxRound})),wydajność:report.performance}));
  else console.log(JSON.stringify({wyniki:report.results.outcomes,czas:report.performance.seconds,walkiNaSekundę:report.performance.fightsPerSecond,rss:report.performance.peakRssBytes}));
  if(report.status === "error") process.exitCode=1;
  if(report.status === "stopped") process.exitCode=130;
}

main().catch(error => {console.error(error.message);process.exitCode=1;});
