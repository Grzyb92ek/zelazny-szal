const fs = require("node:fs/promises");
const path = require("node:path");
const {randomUUID} = require("node:crypto");
const {hardware} = require("./config.cjs");

const local = path.join(__dirname,".local");
const idFormat = /^(simulation|benchmark|campaign|campaignbench|evolution)-\d{8}T\d{9}Z-[\da-f]{8}$/;
const experimentFormat=/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/;

async function readJson(file) {
  try {return JSON.parse(await fs.readFile(file,"utf8"));}
  catch(error) {if(error.code !== "ENOENT") throw error; return null;}
}

async function writeJson(file,data) {
  await fs.mkdir(path.dirname(file),{recursive:true});
  const temporary = `${file}.${randomUUID()}.tmp`;
  try {
    await fs.writeFile(temporary,JSON.stringify(data,null,2)+"\n",{flag:"wx"});
    await fs.rename(temporary,file);
  } finally {await fs.rm(temporary,{force:true});}
}

async function parity(meta,mode) {
  const value = await readJson(path.join(local,mode==="campaign"?"parity-campaign.json":"parity.json"));
  return value?.catalogHash === meta.catalogHash && value.codeHash === meta.codeHash ? value : null;
}

function saveParity(data,mode) {return writeJson(path.join(local,mode==="campaign"?"parity-campaign.json":"parity.json"),data)}

async function automatic(mode) {
  const value = await readJson(path.join(local,mode==="campaign"?"automatic-campaign.json":"automatic.json"));
  return value?.hardware.cpu === hardware.cpu && value.hardware.threads === hardware.threads &&
    value.hardware.platform === hardware.platform && value.hardware.node === hardware.node ? value : null;
}

async function save(report) {
  const id = `${report.kind}-${report.meta.date.replace(/[-:.]/g,"")}-${randomUUID().slice(0,8)}`;
  await writeJson(path.join(local,"reports",`${id}.json`),report);
  if(["benchmark","campaignbench"].includes(report.kind) && report.status === "completed" && report.best !== null) {
    await writeJson(path.join(local,report.kind==="campaignbench"?"automatic-campaign.json":"automatic.json"),{workers:report.best,reportId:id,date:report.meta.date,
      hardware,codeHash:report.meta.codeHash,catalogHash:report.meta.catalogHash});
  }
  return id;
}

async function history() {
  let files;
  try {files = await fs.readdir(path.join(local,"reports"));}
  catch(error) {if(error.code === "ENOENT") return []; throw error;}
  return files.filter(name => name.endsWith(".json")&&idFormat.test(name.slice(0,-5))).map(name => name.slice(0,-5))
    .sort((a,b) => b.split("-")[1].localeCompare(a.split("-")[1]));
}

function load(id) {return idFormat.test(id) ? readJson(path.join(local,"reports",`${id}.json`)) : null}

function saveExperiment(data) {
  if(!experimentFormat.test(data.id))throw Error("Nieprawidłowy identyfikator eksperymentu.");
  return writeJson(path.join(local,"experiments",data.id+".json"),data);
}
function loadExperiment(id) {
  return experimentFormat.test(id)?readJson(path.join(local,"experiments",id+".json")):null;
}
async function experiments() {
  let files;
  try {files=await fs.readdir(path.join(local,"experiments"))}
  catch(error){if(error.code==="ENOENT")return [];throw error}
  const list=[];
  for(const file of files)if(file.endsWith(".json")&&experimentFormat.test(file.slice(0,-5))){
    const data=await loadExperiment(file.slice(0,-5));
    if(data)list.push({id:data.id,completed:data.generations.length,total:data.protocol.generations,status:data.status,seed:data.config.seed});
  }
  return list;
}
module.exports = {automatic,save,history,load,parity,saveParity,saveExperiment,loadExperiment,experiments};
