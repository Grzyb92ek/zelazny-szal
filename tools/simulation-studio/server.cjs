const http = require("node:http");
const path = require("node:path");
const fs = require("node:fs/promises");
const {execFile} = require("node:child_process");
const {randomUUID} = require("node:crypto");
const {snapshot,createEngine} = require("./engine.cjs");
const {hardware,profiles,benchmarkWorkers,defaults,configure,configurationError} = require("./config.cjs");
const {simulate,benchmark,benchmarkConfig} = require("./runner.cjs");
const {exportReport} = require("./report.cjs");
const {campaignConfig,campaignProfiles,evolutionConfig,strategyOptions} = require("./campaign-config.cjs");
const {runSeries,discover} = require("./campaign-runner.cjs");
const store = require("./storage.cjs");

const host = "127.0.0.1";
const files = {"/":"index.html","/studio.css":"studio.css","/studio.js":"studio.js","/campaign-ui.js":"campaign-ui.js"};
const formats = {md:"text/markdown",txt:"text/plain",json:"application/json",csv:"text/csv",trace:"application/json",ai:"text/plain",strategies:"application/json"};

function send(response,status,type,body,headers={}) {
  response.writeHead(status,{"Content-Type":`${type}; charset=utf-8`,"Cache-Control":"no-store",
    "X-Content-Type-Options":"nosniff","Content-Security-Policy":"default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",...headers});
  response.end(body);
}
const json = (response,status,data) => send(response,status,"application/json",JSON.stringify(data));

async function body(request) {
  let size = 0;
  const chunks = [];
  for await (const chunk of request) {
    size += chunk.length;
    if(size > 32768) {
      request.resume();
      return Promise.reject(configurationError("Konfiguracja jest za duża."));
    }
    chunks.push(chunk);
  }
  try {
    const value = JSON.parse(Buffer.concat(chunks));
    if(value && typeof value === "object" && !Array.isArray(value)) return value;
  } catch { /* Wspólny komunikat dla nieprawidłowej konfiguracji. */ }
  throw configurationError("Nieprawidłowa konfiguracja JSON.");
}

function createServer() {
  let job;
  const status = () => job ? {kind:job.kind,status:job.status,progress:job.progress,id:job.id,error:job.error,experimentId:job.experimentId} : {status:"idle"};

  async function launch(kind,options) {
    if(job?.status === "running" || job?.status === "stopping") throw Object.assign(new Error("Trwa inne zadanie."),{status:409});
    const input = snapshot();
    const engine = createEngine(input);
    const measured=["benchmark","campaignbench"].includes(kind);
    const full=["campaign","campaignbench","evolution"].includes(kind);
    const protocol = measured ? benchmarkConfig(options?.benchmark?.count,options?.benchmark?.repeats,options?.benchmark?.warmup) : null;
    job = {kind,controller:new AbortController(),status:"running"};
    const current = job;
    try {
      const optimal = await store.automatic(full?"campaign":undefined);
      const catalog=engine.catalog();
      let config,build,evolution,resume,planned;
      if(full){
        if(options.resume && kind==="evolution"){
          resume=await store.loadExperiment(options.resume);
          if(!resume)throw configurationError("Nie znaleziono eksperymentu.");
          if(resume.codeHash!==input.meta.codeHash||resume.catalogHash!==input.meta.catalogHash)throw configurationError("Wznowienie wymaga tej samej wersji kodu i katalogów.");
          const more=options.moreGenerations??0;
          if(!Number.isInteger(more)||more<0||more>100)throw configurationError("Nieprawidłowa liczba dodatkowych pokoleń.");
          if(resume.status==="completed"&&!more)throw configurationError("Podaj liczbę dodatkowych pokoleń.");
          config=resume.config;
          evolution=evolutionConfig({...resume.protocol,generations:resume.protocol.generations+more});
        }else{
          config=campaignConfig(measured?{...options.config,profile:"balanced",traceIndex:null}:options.config,catalog,optimal);
          if(kind==="evolution")evolution=evolutionConfig(options.evolution);
        }
        const campaign=engine.prepareCampaign(config);
        build={className:campaign.profile.name,subclassName:campaign.subclass?.name??null};
        if(evolution){
          current.experimentId=resume?.id??randomUUID();
          planned=(evolution.generations-(resume?.generations.length??0))*evolution.population*evolution.runs+evolution.finalists*evolution.holdout;
        }else planned=config.count*config.strategies.length;
      }else{
        config=configure(measured?{...options.config,profile:"balanced",logIndex:null}:options.config,catalog,optimal);
        build=engine.describe(engine.prepare(config));
        planned=config.count;
      }
      current.progress = {processed:0,resolved:0,total:protocol?benchmarkWorkers.length*protocol.count*protocol.repeats:planned,rate:0};
      const hooks = {signal:current.controller.signal,onProgress:progress => {current.progress=progress}};
      const execute = measured ? benchmark(input,config,build,protocol,hooks) :
        evolution ? discover(input,config,build,evolution,catalog,{...hooks,resume,experimentId:current.experimentId,onCheckpoint:store.saveExperiment}) :
        full ? runSeries(input,config,build,hooks) : simulate(input,config,build,hooks);
      void execute.then(async report => {
        report.parity = await store.parity(report.meta);
        if(full)report.campaignParity=await store.parity(report.meta,"campaign");
        current.id = await store.save(report);
        current.status = report.status;
        current.error = report.failure;
      }).catch(error => {current.status="error";current.error=error.message});
    } catch(error) {
      job = undefined;
      throw error;
    }
    return status();
  }

  const server = http.createServer(async (request,response) => {
    const origin = `http://${host}:${server.address().port}`;
    if (request.headers.host !== new URL(origin).host || (request.headers.origin && request.headers.origin !== origin)) {
      return json(response,403,{error:"Dostęp jest możliwy z lokalnego panelu Simulation Studio."});
    }
    try {
      const url = new URL(request.url,origin);
      if(request.method === "GET" && Object.hasOwn(files,url.pathname)) {
        const file = files[url.pathname];
        const ext = path.extname(file);
        const type = {".html":"text/html",".css":"text/css",".js":"text/javascript"}[ext];
        return send(response,200,type,await fs.readFile(path.join(__dirname,file)));
      }
      if(request.method === "GET" && url.pathname === "/api/catalog") {
        const input = snapshot();
        const catalog = createEngine(input).catalog();
        return json(response,200,{catalog,defaults:defaults(catalog),meta:input.meta,hardware,profiles,benchmarkWorkers,automatic:await store.automatic(),
          campaignProfiles,campaignAutomatic:await store.automatic("campaign"),strategies:strategyOptions});
      }
      if(request.method === "GET" && url.pathname === "/api/job") return json(response,200,status());
      if(request.method === "GET" && url.pathname === "/api/history") return json(response,200,await store.history());
      if(request.method === "GET" && url.pathname === "/api/experiments") return json(response,200,await store.experiments());
      if(request.method === "GET" && url.pathname.startsWith("/api/experiment/")){
        const id=url.pathname.slice("/api/experiment/".length);
        const experiment=await store.loadExperiment(id);
        if(!experiment)return json(response,404,{error:"Nie znaleziono eksperymentu."});
        return send(response,200,"application/json",JSON.stringify(experiment,null,2),{"Content-Disposition":`attachment; filename="eksperyment-${id}.json"`});
      }
      if(request.method === "GET" && url.pathname.startsWith("/api/report/")) {
        const id = url.pathname.slice("/api/report/".length);
        const format = url.searchParams.get("format") ?? "md";
        const report = await store.load(id);
        const output = report && Object.hasOwn(formats,format) ? exportReport(report,format) : null;
        if(output === null) return json(response,404,{error:"Nie znaleziono raportu lub formatu."});
        const filename = `${id}${format === "trace" ? "-slad.json" : format==="strategies"?"-strategie.json":`.${format}`}`;
        return send(response,200,formats[format],output,url.searchParams.has("download")?{"Content-Disposition":`attachment; filename="${filename}"`}:{});
      }
      if(request.method === "POST" && request.headers["content-type"]?.split(";")[0] === "application/json") {
        if(url.pathname === "/api/simulate") return json(response,202,await launch("simulation",await body(request)));
        if(url.pathname === "/api/benchmark") return json(response,202,await launch("benchmark",await body(request)));
        if(url.pathname === "/api/campaign") return json(response,202,await launch("campaign",await body(request)));
        if(url.pathname === "/api/campaign-benchmark") return json(response,202,await launch("campaignbench",await body(request)));
        if(url.pathname === "/api/evolution") return json(response,202,await launch("evolution",await body(request)));
        if(url.pathname === "/api/stop") {
          if(job?.status === "running") {job.status="stopping";job.controller.abort();}
          return json(response,200,status());
        }
      }
      return json(response,404,{error:"Nie znaleziono zasobu."});
    } catch(error) {
      return json(response,error.status ?? (error.code === "configuration" ? 400 : 500),{error:error.message});
    }
  });
  server.on("close",() => job?.controller.abort());
  return server;
}

if(require.main === module) {
  const server = createServer();
  server.on("error",error => {console.error(`Nie można uruchomić panelu: ${error.message}`);process.exitCode=1;});
  server.listen(0,host,() => {
    const address = `http://${host}:${server.address().port}/`;
    console.log(`Simulation Studio: ${address}\nZakończ serwer skrótem Ctrl+C.`);
    if(process.argv.includes("--open") && process.platform === "win32") {
      execFile("cmd.exe",["/d","/c","start","",address],{windowsHide:true},error => {if(error) console.error(`Otwórz adres ręcznie: ${address}`);});
    }
  });
}

module.exports = {createServer,host};
