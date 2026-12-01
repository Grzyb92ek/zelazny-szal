const os = require("node:os");

const threads = os.availableParallelism();
const profiles = {
  economical: Math.max(1, Math.floor(threads * .25)),
  balanced: Math.max(1, Math.floor(threads * .50)),
  efficient: Math.max(1, Math.round(threads * .625)),
  maximum: threads
};
const hardware = {cpu:os.cpus()[0]?.model ?? "Nieznany", threads, ramBytes:os.totalmem(), platform:os.platform(), node:process.version};
const benchmarkWorkers = [...new Set([1,4,8,16,20,24,28,32,threads].filter(value => value <= threads))].sort((a,b) => a-b);

function configurationError(message) {
  return Object.assign(new Error(message), {code:"configuration"});
}

function defaults(catalog) {
  const classId = catalog.classes[0]?.id;
  const subclassId = catalog.subclasses.find(profile => profile.classId === classId)?.id ?? null;
  return {classId, subclassId, enemyId:catalog.enemies[0]?.id, gear:{}, skills:[], generalSkills:[], level:1, exp:0, hp:null, gold:null, passiveId:null,
    round:1, count:1000, seed:12345, profile:"balanced", workers:profiles.balanced, maxTurns:2000, maxEvents:50000, logIndex:null};
}

function int(value, min, max, label) {
  if (!Number.isSafeInteger(value) || value < min || value > max) throw configurationError(`${label} musi być liczbą całkowitą od ${min} do ${max}.`);
  return value;
}

function configure(body, catalog, automatic) {
  const config = {...defaults(catalog), ...body};
  const {classId, subclassId, enemyId, passiveId, level, exp, round, count, hp, gold, seed, gear, skills, generalSkills, profile, maxTurns, maxEvents, logIndex} = config;
  const isId = value => typeof value === "string" && value.length > 0 && value.length <= 150;
  for (const value of [classId,enemyId]) if (!isId(value)) throw configurationError("Wybierz klasę i przeciwnika.");
  for (const value of [subclassId,passiveId]) if (value !== null && !isId(value)) throw configurationError("Nieprawidłowy identyfikator podklasy lub pasywki.");
  int(level,1,10000,"Poziom");
  int(exp,0,10000000,"EXP");
  int(round,1,1000000,"Runda");
  if (gold !== null) int(gold,0,1000000000,"Początkowe złoto");
  int(count,1,10000000,"Liczba walk");
  int(seed,0,0xFFFFFFFF,"Seed");
  int(maxTurns,1,100000,"Limit tur");
  int(maxEvents,1,1000000,"Limit zdarzeń");
  if (logIndex !== null) int(logIndex,1,count,"Numer walki do śladu");
  if(hp !== null && (!Number.isFinite(hp) || hp < .01 || Number(hp.toFixed(2)) !== hp)) throw configurationError("HP musi wynosić co najmniej 0,01 i mieć najwyżej dwa miejsca po przecinku.");
  // Powtórzenie ID oznacza kolejną rangę węzła; maksymalną rangę sprawdza przygotowanie buildu.
  for(const list of [skills,generalSkills]) if(!Array.isArray(list) || list.length > 500 || !list.every(isId)) throw configurationError("Nieprawidłowa lista umiejętności.");
  if(!gear || typeof gear !== "object" || Array.isArray(gear)) throw configurationError("Nieprawidłowe wyposażenie.");
  for(const [slot,item] of Object.entries(gear)) {
    if(!Object.hasOwn(catalog.slots,slot) || !item || !isId(item.id) || !["common","uncommon","rare"].includes(item.rarity)) throw configurationError("Nieprawidłowe miejsce, przedmiot lub rzadkość wyposażenia.");
  }
  const {enemyRank = "common", enemyBonuses = []} = config;
  if (!isId(enemyRank)) throw configurationError("Nieprawidłowa ranga przeciwnika.");
  if (!Array.isArray(enemyBonuses) || enemyBonuses.length > 20 || !enemyBonuses.every(bonus => isId(bonus) || (bonus && isId(bonus.stat) && Number.isFinite(bonus.value)))) {
    throw configurationError("Dodatkowe statystyki przeciwnika muszą być listą ID albo obiektów {stat, value}.");
  }
  const equipment = Object.fromEntries(Object.keys(catalog.slots).filter(slot => Object.hasOwn(gear,slot)).map(slot => [slot,{id:gear[slot].id, rarity:gear[slot].rarity}]));
  let workers;
  if (profile === "manual") workers = int(config.workers,1,threads,"Liczba workerów");
  else if (profile === "automatic") {
    if (!automatic) throw configurationError("Profil automatyczny wymaga ukończonego benchmarku na tym komputerze.");
    workers = int(automatic.workers,1,threads,"Liczba workerów z benchmarku");
  } else if (Object.hasOwn(profiles,profile)) workers = profiles[profile];
  else throw configurationError("Nieznany profil wydajności.");
  return {classId, subclassId, enemyId, enemyRank, enemyBonuses, gear:equipment, skills, generalSkills, level, exp, hp, gold, passiveId, round, count, seed, profile, workers, maxTurns, maxEvents, logIndex};
}

module.exports = {hardware, profiles, benchmarkWorkers, configurationError, defaults, configure, int};
