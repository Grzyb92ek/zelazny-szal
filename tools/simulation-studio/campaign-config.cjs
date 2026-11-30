const {hardware,profiles,int,configurationError} = require("./config.cjs");
const {presets,normalize} = require("./strategy.cjs");

const campaignProfiles={...profiles,measured:Math.min(24,hardware.threads)};
function campaignConfig(body={},catalog,automatic) {
  if(!body||typeof body!=="object"||Array.isArray(body))throw configurationError("Nieprawidłowa konfiguracja rozgrywki.");
  const classId=body.classId??catalog.classes[0]?.id;
  const subclassId=body.subclassId===undefined?(catalog.subclasses.find(row=>row.classId===classId)?.id??null):body.subclassId;
  let workers;
  const profile=body.profile??"balanced";
  if(profile==="manual")workers=int(body.workers,1,hardware.threads,"Liczba workerów");
  else if(profile==="automatic"){
    if(!automatic)throw configurationError("Najpierw wykonaj benchmark pełnych rozgrywek.");
    workers=int(automatic.workers,1,hardware.threads,"Liczba workerów z benchmarku");
  }else if(Object.hasOwn(campaignProfiles,profile))workers=campaignProfiles[profile];
  else throw configurationError("Nieznany profil.");
  const count=int(body.count??1000,1,1000000,"Liczba rozgrywek");
  const choices=body.strategies??["balanced"];
  if(!Array.isArray(choices)||!choices.length||choices.length>16)throw configurationError("Wybierz od 1 do 16 strategii.");
  const strategies=choices.map((entry,index)=>{
    const preset=typeof entry==="string"?entry:entry?.preset;
    const overrides=typeof entry==="string"?{}:entry?.params;
    return {id:preset+"-"+(index+1),preset,params:normalize(preset,overrides,body.opening)};
  });
  return {mode:"campaign",classId,subclassId,workers,profile,count,strategies,
    seed:int(body.seed??12345,0,0xFFFFFFFF,"Seed"),
    maxRounds:int(body.maxRounds??40,1,500,"Limit rund"),maxTurns:int(body.maxTurns??2000,1,100000,"Limit tur"),
    maxEvents:int(body.maxEvents??50000,1,1000000,"Limit zdarzeń"),maxActions:int(body.maxActions??70,1,500,"Limit akcji w przygotowaniu"),
    minGroup:int(body.minGroup??5,2,10000,"Minimalna grupa synergii"),
    traceIndex:body.traceIndex==null?null:int(body.traceIndex,1,count,"Numer szczegółowej rozgrywki")};
}

function evolutionConfig(body={}) {
  const population=int(body.population??64,4,64,"Populacja");
  const generations=int(body.generations??32,1,100,"Pokolenia");
  const runs=int(body.runs??100,4,5000,"Rozgrywki na strategię");
  const fraction=(value,name)=>{
    if(!Number.isFinite(value)||value<0||value>1)throw configurationError(name+" musi mieścić się w zakresie 0–1.");
    return value;
  };
  const freshRate=fraction(body.freshRate??.20,"Udział nowych strategii");
  const elites=int(body.elites??Math.min(6,population-2),1,population-1,"Zachowywane strategie");
  const fresh=Math.max(1,Math.round((population-elites)*freshRate));
  if(elites+fresh>=population)throw configurationError("Pozostaw miejsce przynajmniej dla jednego potomka.");
  return {population,generations,runs,freshRate,elites,fresh,
    mutationChance:fraction(body.mutationChance??.30,"Szansa mutacji"),
    mutationPower:fraction(body.mutationPower??.35,"Siła mutacji"),
    finalists:int(body.finalists??Math.min(10,population),1,population,"Finaliści"),holdout:int(body.holdout??1000,4,10000,"Próba walidacyjna")};
}

const strategyOptions=Object.entries(presets).map(([id,{name}])=>({id,name,params:normalize(id)}));
module.exports={campaignConfig,campaignProfiles,evolutionConfig,strategyOptions};
