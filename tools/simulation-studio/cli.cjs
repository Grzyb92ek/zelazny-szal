const fs = require("node:fs/promises");
const path = require("node:path");
const {randomUUID} = require("node:crypto");
const {snapshot,createEngine} = require("./engine.cjs");
const {configure,defaults,hardware,profiles} = require("./config.cjs");
const {simulate,benchmark,benchmarkConfig} = require("./runner.cjs");
const {exportReport} = require("./report.cjs");
const {campaignConfig,campaignProfiles,evolutionConfig,strategyOptions} = require("./campaign-config.cjs");
const {runSeries,discover} = require("./campaign-runner.cjs");
const store = require("./storage.cjs");
const agent = require("./agent.cjs");

const help = `Simulation Studio – CLI (szczegóły: tools/simulation-studio/README.md)

Symulacje (zapis do tools/simulation-studio/results/ oraz historii panelu):
  simulate|fight [konfiguracja.json] [prefiks]   pojedyncze walki jednego buildu
  campaign [konfiguracja.json] [prefiks]         pełne rozgrywki dla listy strategii (wspólne seedy)
  evolution [konfiguracja.json] [prefiks]        odkrywanie buildów
  resume ID [prefiks] [dodatkowe pokolenia]      wznowienie lub wydłużenie eksperymentu
  compare [konfiguracja.json] [prefiks]          warianty na identycznych seedach (walki lub rozgrywki)
  benchmark | campaign-benchmark [konfiguracja.json]

Informacje:
  catalog [--json]          identyfikatory klas, podklas, przeciwników, przedmiotów, umiejętności, efektów, strategii
  defaults [fight|campaign|evolution|compare|benchmark]   szablon konfiguracji JSON
  last [md|json|path]       ostatni raport z katalogu wyników
  reports                   lista raportów w historii
  show ID [md|txt|ai|json|csv|trace|strategies]
  experiments | experiment ID

Flagi: --config plik --out prefiks --json --quiet --set ścieżka=wartość --gear miejsce=przedmiot[:rzadkość]
  --seed --count --profile --workers --class --subclass --enemy --enemies a,b|all --round --level --exp --hp --gold
  --passive --skills a,b --general-skills a,b --strategies a,b --strategies-file --variants-file --max-rounds --max-turns --max-events
  --start-general a,a,b --start-subclass x (pełne rozgrywki i odkrywanie)
  --max-actions --min-group --trace N --population --generations --runs --holdout --finalists --elites
  --mutation-chance --mutation-power --fresh-rate --bench-count --bench-repeats --bench-warmup --mode fight|campaign --more N`;

const kinds = {simulate:"simulation",fight:"simulation",benchmark:"benchmark",campaign:"campaign","campaign-benchmark":"campaignbench",
  evolution:"evolution",resume:"evolution",compare:"compare"};
const out = (flags,text,data) => console.log(flags.json?JSON.stringify(data,null,2):text);

function catalogView(catalog) {
  const skills=catalog.wheels.flatMap(wheel=>wheel.nodes.map(node=>({...node,wheel:wheel.id})));
  return {classes:catalog.classes.map(({id,name})=>({id,name})),subclasses:catalog.subclasses,passives:catalog.passives,
    enemies:catalog.enemies,enemySettings:catalog.enemySettings,items:catalog.items,slots:catalog.slots,skills,wheels:catalog.wheels,points:catalog.points,effects:catalog.effects,
    strategies:strategyOptions.map(({id,name})=>({id,name})),profiles:{fight:profiles,campaign:campaignProfiles},hardware};
}

function templates(catalog) {
  const fight=defaults(catalog);
  const campaign=campaignConfig({},catalog);
  const campaignTemplate={classId:campaign.classId,subclassId:campaign.subclassId,profile:campaign.profile,count:campaign.count,seed:campaign.seed,
    strategies:["balanced"],maxRounds:campaign.maxRounds,maxTurns:campaign.maxTurns,maxEvents:campaign.maxEvents,maxActions:campaign.maxActions,
    minGroup:campaign.minGroup,traceIndex:null,opening:{general:[],subclass:[]}};
  const {fresh,...evolution}=evolutionConfig({});
  return {
    fight:{config:fight},
    campaign:{config:campaignTemplate},
    evolution:{config:{...campaignTemplate,strategies:["balanced","berserker"]},evolution},
    compare:{mode:"fight",config:{...fight,count:2000},enemies:[fight.enemyId],
      variants:[{label:"bazowy"},{label:"poziom 5",config:{level:5}}]},
    benchmark:{config:fight,benchmark:benchmarkConfig()}
  };
}

async function info(command,positional,flags,catalog) {
  if(command==="catalog"){
    const view=catalogView(catalog);
    const line=(title,rows,extra=()=>"")=>`${title}:\n`+rows.map(row=>`  ${row.id} – ${row.name}${extra(row)}`).join("\n");
    return out(flags,[line("Klasy",view.classes),line("Podklasy",view.subclasses,row=>` (klasa ${row.classId})`),
      line("Pasywki",view.passives),line("Przeciwnicy",view.enemies,row=>` (kategoria ${row.category}, ${row.kind??"bez rodzaju"}, ranga ${row.rank}${row.tags?.length?", znaczniki "+row.tags.join("/"):""})`),
      `Rangi: ${view.enemySettings?.ranks.map(row=>`${row.id} (${row.chance}%, nagrody ×${row.rewardMultiplier}, dodatkowe statystyki ${row.bonusCount}${row.reserved?", zarezerwowana":""})`).join(", ")}; ścieżki: ${view.enemySettings?.pathCount}`,
      line("Przedmioty",view.items,row=>` (${row.slot}${row.two?", dwuręczny":""}; ${row.rarities.join("/")})`),
      `Miejsca: ${Object.entries(view.slots).map(([id,name])=>`${id} (${name})`).join(", ")}`,
      line("Koła",view.wheels,row=>` (start ${view.points[row.id===view.points.generalWheelId?"general":"subclass"].startingPoints} pkt)`),
      line("Umiejętności",view.skills,row=>` (koło ${row.wheel}, koszt ${row.cost}, poziom ${row.level}${row.maxRank>1?`, rang ${row.maxRank}`:""})`),
      line("Efekty",view.effects),line("Strategie",view.strategies)].join("\n\n"),view);
  }
  if(command==="defaults"){
    const all=templates(catalog), mode=positional[0]??"fight";
    if(!Object.hasOwn(all,mode))throw agent.usageError("Dostępne szablony: "+Object.keys(all).join(", ")+".");
    return console.log(JSON.stringify(all[mode],null,2));
  }
}

async function history(command,positional,flags) {
  if(command==="last"){
    const latest=await agent.latest();
    if(!latest)throw agent.usageError("Brak raportów w katalogu wyników.");
    const format=positional[0]??flags.format??"md";
    if(format==="path")return out(flags,`${latest.id}\n${latest.md}\n${latest.json}`,latest);
    if(!["md","json"].includes(format))throw agent.usageError("Użyj: last md|json|path.");
    return process.stdout.write(await fs.readFile(format==="md"?latest.latestMd:latest.latestJson,"utf8"));
  }
  if(command==="reports")return out(flags,(await store.history()).join("\n"),await store.history());
  if(command==="show"){
    const report=await store.load(positional[0]??"");
    if(!report)throw agent.usageError("Nie znaleziono raportu. Lista: node tools/simulation-studio/cli.cjs reports");
    const data=exportReport(report,positional[1]??flags.format??"md");
    if(data===null)throw agent.usageError("Ten raport nie ma takiego formatu.");
    return process.stdout.write(data);
  }
  if(command==="experiments")return out(flags,(await store.experiments()).map(row=>`${row.id} · ${row.completed}/${row.total} pokoleń · seed ${row.seed} · ${row.status}`).join("\n"),await store.experiments());
  if(command==="experiment"){
    const data=await store.loadExperiment(positional[0]??"");
    if(!data)throw agent.usageError("Nie znaleziono eksperymentu.");
    return console.log(JSON.stringify(data,null,2));
  }
}

async function exportFiles(report,prefix,evolve) {
  await fs.mkdir(path.dirname(path.resolve(prefix)),{recursive:true});
  for(const format of ["md","txt","ai","json","csv","trace",...(evolve?["strategies"]:[])]) {
    const data = exportReport(report,format);
    if(data) await fs.writeFile(`${prefix}.${["trace","strategies"].includes(format)?format+".json":format==="ai"?"ai.md":format}`,data);
  }
}

async function finishReport(report,store,{catalog,prefix,evolve}) {
  report.parity = await store.parity(report.meta);
  if(["campaign","campaignbench","evolution"].includes(report.kind))report.campaignParity=await store.parity(report.meta,"campaign");
  const id = await store.save(report);
  if(prefix)await exportFiles(report,prefix,evolve);
  return {id,files:await agent.writeResults(report,id,catalog)};
}

async function compare(input,engine,catalog,options,hooks,flags) {
  const mode=options.mode??"fight";
  if(!["fight","campaign"].includes(mode))throw agent.usageError("Porównanie obsługuje tryb fight albo campaign.");
  const fight=mode==="fight";
  const variants=options.variants?.length?options.variants:[{label:"bazowy"}];
  if(!Array.isArray(variants)||variants.some(variant=>!variant||typeof variant!=="object"))throw agent.usageError("variants musi być tablicą obiektów {label, config}.");
  for(const variant of variants)if(variant.config&&("seed" in variant.config||"count" in variant.config))
    throw agent.usageError("Warianty używają wspólnego seeda i liczby prób z config. Usuń seed i count z wariantu "+(variant.label??"")+".");
  const optimal=await store.automatic(fight?undefined:"campaign");
  const base=fight?configure(options.config,catalog,optimal):campaignConfig(options.config,catalog,optimal);
  let enemies=options.enemies??[base.enemyId];
  if(enemies==="all"||enemies?.[0]==="all")enemies=catalog.enemies.map(({id})=>id);
  if(!fight)enemies=[null];
  const entries=[];
  let status="completed";
  for(const [index,variant] of variants.entries())for(const enemyId of enemies){
    const label=variant.label??`wariant ${index+1}`;
    if(hooks.signal.aborted){status="stopped";entries.push({label,enemyId});continue}
    const body={...options.config,...variant.config,seed:base.seed,count:base.count,...(fight?{enemyId}:{})};
    const config=fight?configure(body,catalog,optimal):campaignConfig(body,catalog,optimal);
    const build=fight?engine.describe(engine.prepare(config)):(()=>{const c=engine.prepareCampaign(config);return {className:c.profile.name,subclassName:c.subclass?.name??null}})();
    const report=fight?await simulate(input,config,build,hooks):await runSeries(input,config,build,hooks);
    const {id}=await finishReport(report,store,{catalog});
    if(!flags.quiet&&!flags.json)console.error(`${label}${enemyId?" · "+enemyId:""}: ${report.status} (${id})`);
    entries.push({label,enemyId,report,reportId:id});
    if(report.status!=="completed")status=report.status;
  }
  return agent.compareReport(input,mode,base,entries,status,hardware);
}

async function main() {
  const [command,...rest] = process.argv.slice(2);
  const args = agent.parseArgs(rest);
  const {positional,flags} = args;
  if(!command||["help","--help","-h"].includes(command)||flags.help)return console.log(help);
  if(["last","reports","show","experiments","experiment"].includes(command))return history(command,positional,flags);
  const input = snapshot();
  const engine = createEngine(input);
  const catalog = engine.catalog();
  if(["catalog","defaults"].includes(command))return info(command,positional,flags,catalog);
  if(!Object.hasOwn(kinds,command))throw agent.usageError(`Nieznane polecenie ${command}.\n\n${help}`);

  const resumeId=command==="resume"?positional[0]:null;
  const configPath=flags.config??(resumeId?null:positional[0]);
  const prefix=flags.out??positional[1];
  const extra=flags.more??(resumeId?positional[2]:undefined);
  const resume=resumeId?await store.loadExperiment(resumeId):null;
  if(resumeId&&!resume)throw agent.usageError("Nie znaleziono eksperymentu.");
  const options=await agent.buildOptions(configPath,args);
  const controller = new AbortController();
  process.once("SIGINT",() => controller.abort());
  const hooks = {signal:controller.signal};

  let report;
  if(command==="compare") report=await compare(input,engine,catalog,options,hooks,flags);
  else {
    const measured = ["benchmark","campaign-benchmark"].includes(command);
    const full=!["simulate","fight","benchmark"].includes(command), evolve=command==="evolution"||Boolean(resume);
    if(resume && (resume.codeHash!==input.meta.codeHash||resume.catalogHash!==input.meta.catalogHash))throw agent.usageError("Wznowienie wymaga tej samej wersji kodu i katalogów.");
    const optimal=await store.automatic(full?"campaign":undefined);
    const config = full ? resume?.config??campaignConfig(measured?{...options.config,profile:"balanced",traceIndex:null}:options.config,catalog,optimal)
      : configure(measured?{...options.config,profile:"balanced",logIndex:null}:options.config,catalog,optimal);
    const campaign=full?engine.prepareCampaign(config):null;
    const build=campaign?{className:campaign.profile.name,subclassName:campaign.subclass?.name??null}:engine.describe(engine.prepare(config));
    const protocol=()=>{
      if(!resume)return evolutionConfig(options.evolution);
      const increment=extra===undefined?0:Number(extra);
      if(!Number.isInteger(increment)||increment<0||resume.status==="completed"&&!increment)throw agent.usageError("Podaj poprawną liczbę dodatkowych pokoleń.");
      return evolutionConfig({...resume.protocol,generations:resume.protocol.generations+increment});
    };
    report = measured ? await benchmark(input,config,build,benchmarkConfig(options.benchmark?.count??(full?300:undefined),
      options.benchmark?.repeats,options.benchmark?.warmup??(full?4:undefined)),hooks)
      : evolve ? await discover(input,config,build,protocol(),catalog,{...hooks,resume,experimentId:resume?.id??randomUUID(),onCheckpoint:store.saveExperiment})
      : full ? await runSeries(input,config,build,hooks) : await simulate(input,config,build,hooks);
  }

  let id, files;
  if(report.kind==="compare"){
    id=`compare-${report.meta.date.replace(/[-:.]/g,"")}-${randomUUID().slice(0,8)}`;
    files=await agent.writeResults(report,id,catalog);
    if(prefix){
      await fs.mkdir(path.dirname(path.resolve(prefix)),{recursive:true});
      await fs.writeFile(prefix+".md",agent.compareMarkdown(report));
      await fs.writeFile(prefix+".json",JSON.stringify(report,null,2)+"\n");
    }
  } else ({id,files}=await finishReport(report,store,{catalog,prefix,evolve:report.kind==="evolution"}));

  if(flags.json)console.log(JSON.stringify({...agent.summary(report,id),files},null,2));
  else if(!flags.quiet){
    console.log(`Zapisano raport ${id}.`);
    if(["benchmark","campaignbench"].includes(report.kind)) console.log(report.rows.map(({workers,seconds,fightsPerSecond,errors,interrupted}) =>
      `${workers} · ${seconds?.toFixed(3)} s · ${Math.round(fightsPerSecond)} ${report.kind==="campaignbench"?"rozgrywek":"walk"}/s · błędy ${errors} · przerwane ${interrupted}`).join("\n")+`\nNajlepsza konfiguracja ${report.best ?? "brak"}.`);
    else console.log(JSON.stringify(agent.summary(report,id)));
    console.log(`Markdown: ${files.md}\nJSON: ${files.json}`);
  }
  if(report.status === "error") process.exitCode=1;
  if(report.status === "stopped") process.exitCode=130;
}

main().catch(error => {console.error(error.message);process.exitCode=["usage","configuration"].includes(error.code)?2:1;});
