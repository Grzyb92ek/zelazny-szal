"use strict";

const $ = id => document.getElementById(id);
const form = $("config");
const field = name => form.elements.namedItem(name);
const format = new Intl.NumberFormat("pl-PL",{maximumFractionDigits:1});
let data, currentId, aiCopy, polling = false, lastStatus, catalogBusy = false;

async function api(url, options) {
  const response = await fetch(url,options);
  if(!response.ok) throw Error((await response.json()).error || `HTTP ${response.status}`);
  return response.headers.get("content-type").startsWith("application/json") ? response.json() : response.text();
}

function post(url, payload={}) {
  return api(url,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
}

function error(message) {
  $("error").hidden = !message;
  $("error").textContent = message ?? "";
}

function options(select,rows,selected=select.value) {
  select.replaceChildren(...rows.map(({id,name}) => new Option(name,id)));
  if(rows.some(row => row.id === selected)) select.value = selected;
}

// Dwa koła z osobnymi listami: pole z rangą 0–max dla każdego węzła (ranga = ile razy ID trafia do listy).
function skills(previous={}) {
  const subclass = data.catalog.subclasses.find(row => row.id === field("subclassId").value);
  const groups = [["general",data.catalog.wheels.find(row => row.id === data.catalog.points.generalWheelId),previous.generalSkills ?? []],
    ["subclass",data.catalog.wheels.find(row => row.id === subclass?.wheelId),previous.skills ?? []]];
  const target = $("skills");
  target.replaceChildren(...groups.flatMap(([pool,wheel,chosen]) => {
    const title = document.createElement("strong");
    title.textContent = wheel ? wheel.name : pool === "general" ? "Koło ogólne" : "Koło podklasy";
    if(!wheel?.nodes.length) {
      const empty = document.createElement("span");
      empty.textContent = "Brak węzłów w aktualnym kole.";
      return [title,empty];
    }
    return [title,...wheel.nodes.map(node => {
      const label = document.createElement("label"), rank = document.createElement("input");
      Object.assign(rank,{type:"number",min:0,max:node.maxRank,step:1,value:chosen.filter(id => id === node.id).length,name:"skill-rank"});
      Object.assign(rank.dataset,{pool,skill:node.id});
      const prereqs = wheel.links.filter(link => link.to === node.id && link.from !== "center")
        .map(link => (wheel.nodes.find(candidate => candidate.id === link.from)?.name ?? link.from) + (link.minRank > 1 ? ` (ranga ${link.minRank})` : ""));
      label.append(rank,` ${node.name} (maks. ranga ${node.maxRank}, ${node.cost} pkt, od poz. ${node.level})${prereqs.length?` · powiązane: ${prereqs.join(", ")}`:""}`);
      return label;
    })];
  }));
}

function subclasses(previous={}) {
  const id = field("classId").value;
  const rows = data.catalog.subclasses.filter(row => row.classId === id);
  options(field("subclassId"),rows.length?rows:[{id:"",name:"Brak podklasy"}]);
  const allowed = data.catalog.classes.find(row => row.id === id)?.passives ?? [];
  options(field("passiveId"),[{id:"",name:"Brak pasywki"},...data.catalog.passives.filter(row => allowed.includes(row.id))]);
  skills(previous);
}

function equipment(previous={}) {
  const {items,slots,rarities} = data.catalog;
  $("gear").replaceChildren(...Object.entries(slots).map(([slot,name]) => {
    const label = document.createElement("div"), caption = document.createElement("span");
    const item = document.createElement("select"), rarity = document.createElement("select");
    label.className="gear-entry";
    caption.textContent=name;
    item.name=`item-${slot}`;
    rarity.name=`rarity-${slot}`;
    item.setAttribute("aria-label",name);
    rarity.setAttribute("aria-label",`Rzadkość — ${name}`);
    const matches = items.filter(row => ["left","right"].includes(slot) ? row.slot === "weapon" && (slot !== "right" || !row.two) : row.slot === slot);
    const raritiesForItem = selected => {
      const keys = matches.find(row => row.id === item.value)?.rarities ?? [];
      options(rarity,keys.map(id => ({id,name:rarities[id]})),selected);
      rarity.disabled = !keys.length;
    };
    options(item,[{id:"",name:"Puste"},...matches],previous[slot]?.id);
    raritiesForItem(previous[slot]?.rarity);
    item.onchange = () => {
      raritiesForItem();
      if(slot === "left") {
        const right = field("item-right");
        right.disabled = Boolean(matches.find(row => row.id === item.value)?.two);
        if(right.disabled && right.value) {right.value="";right.onchange();}
      }
    };
    label.append(caption,item,rarity);
    return label;
  }));
  field("item-left").onchange();
}

function workers() {
  const select = field("profile"), input = field("workers");
  input.disabled = select.value !== "manual";
  if(input.disabled) input.value = select.value === "automatic" ? data.automatic?.workers ?? "" : data.profiles[select.value];
  else if(!input.value) input.value = 1;
}

function readConfig() {
  const gear = Object.fromEntries(Object.keys(data.catalog.slots).filter(slot => field(`item-${slot}`).value)
    .map(slot => [slot,{id:field(`item-${slot}`).value,rarity:field(`rarity-${slot}`).value}]));
  const ranked = pool => [...form.querySelectorAll(`[name="skill-rank"][data-pool="${pool}"]`)]
    .flatMap(element => Array(Math.max(0,Math.min(element.valueAsNumber || 0,Number(element.max)))).fill(element.dataset.skill));
  const config = {gear,skills:ranked("subclass"),generalSkills:ranked("general")};
  for(const name of ["classId","subclassId","enemyId","passiveId","profile"]) config[name]=field(name).value || null;
  for(const name of ["hp","gold","level","exp","round","count","seed","workers","maxTurns","maxEvents","logIndex"]) config[name]=field(name).value ? field(name).valueAsNumber : null;
  return config;
}

async function refresh() {
  const prior = data ? readConfig() : {};
  catalogBusy = true;
  try {
    data = await api("/api/catalog");
    $("version").textContent = `Żelazny Szał ${data.meta.version} · ${data.hardware.threads} dostępnych wątków`;
    $("candidates").textContent = `Liczby workerów w pomiarze: ${data.benchmarkWorkers.join(", ")}.${data.automatic?` Profil automatyczny: ${data.automatic.workers}.`:""}`;
    field("workers").max = data.hardware.threads;
    const auto = field("profile").querySelector('[value="automatic"]');
    auto.disabled = !data.automatic;
    auto.textContent = data.automatic ? `Automatyczny (${data.automatic.workers})` : "Automatyczny (wymaga benchmarku)";
    options(field("classId"),data.catalog.classes);
    options(field("enemyId"),data.catalog.enemies.map(row => ({...row,name:`${row.name} (kat. ${row.category})`})));
    subclasses(prior);
    equipment(prior.gear);
    workers();
    window.dispatchEvent(new CustomEvent("studio-catalog",{detail:data}));
  } finally {catalogBusy=false;}
}

async function history(selected=currentId) {
  const ids = await api("/api/history");
  options($("history"),[{id:"",name:"Wybierz raport"},...ids.map(id => {
    const [kind,timestamp,short] = id.split("-");
    const iso = `${timestamp.slice(0,4)}-${timestamp.slice(4,6)}-${timestamp.slice(6,11)}:${timestamp.slice(11,13)}:${timestamp.slice(13,15)}.${timestamp.slice(15)}`;
    const date = new Date(iso).toLocaleString("pl-PL",{timeZone:"Europe/Warsaw"});
    const titles={benchmark:"Benchmark walk",simulation:"Pojedyncze walki",campaign:"Rozgrywki",campaignbench:"Benchmark rozgrywek",evolution:"Odkrywanie buildów"};
    return {id,name:`${titles[kind]??kind} · ${date} · ${short}`};
  })],selected);
}

async function showReport(id) {
  if(!id) return;
  const route = `/api/report/${id}`;
  const [markdown,report] = await Promise.all([api(route),api(`${route}?format=json`)]);
  aiCopy = ["campaign","evolution"].includes(report.kind) ? `${route}?format=ai` : null;
  currentId = id;
  $("report").textContent = markdown;
  $("exports").hidden = false;
  $("copied").textContent = "";
  for(const link of $("exports").querySelectorAll("[data-format]")) {
    const format = link.dataset.format;
    link.hidden = (format === "trace" && !report.results?.trace) || (format==="strategies" && !report.bestStrategies?.length);
    link.href = `${route}?format=${format}&download=1`;
  }
}

function controls(state) {
  const {status,progress,kind} = state;
  const busy = status === "running" || status === "stopping";
  $("start").disabled = busy || !data;
  $("benchmark").disabled = busy || !data;
  $("refresh").disabled = busy || catalogBusy;
  $("stop").disabled = status !== "running";
  const labels = {idle:"Gotowe",running:"Trwa obliczanie",stopping:"Zatrzymywanie",completed:"Zakończono",stopped:"Zatrzymano",error:"Błąd zadania"};
  const stage = kind === "benchmark" && progress?.workers ? ` · ${progress.workers} workerów, pomiar ${progress.repeat}` : "";
  const detail = progress ? ` · przetworzono ${format.format(progress.processed)} / ${format.format(progress.total)} · zakończono ${format.format(progress.resolved)} walk · ${format.format(progress.rate)} walk/s` : "";
  $("status").textContent = labels[status]+stage+detail;
  $("progress").max = progress?.total || 1;
  $("progress").value = progress?.processed || 0;
  if(state.error) error(state.error);
  window.dispatchEvent(new CustomEvent("studio-job",{detail:state}));
  return busy;
}

async function tick() {
  if(polling) return;
  polling = true;
  try {
    const state = await api("/api/job");
    const busy = controls(state);
    if(!busy && state.id && state.id !== lastStatus?.id) {
      await history(state.id);
      await showReport(state.id);
      if(["benchmark","campaignbench"].includes(state.kind)) await refresh();
    }
    lastStatus=state;
  } catch(failure) {error(failure.message);}
  finally {polling=false;}
}

async function begin(kind) {
  if(!form.reportValidity()) return;
  error(null);
  controls({status:"running",kind});
  try {
    const config = readConfig();
    controls(await post(`/api/${kind}`,{config,benchmark:{count:field("benchCount").valueAsNumber,
      repeats:field("repeats").valueAsNumber,warmup:field("warmup").valueAsNumber}}));
  } catch(failure) {error(failure.message);controls({status:"idle"});}
}

form.onsubmit = event => {event.preventDefault();void begin("simulate");};
$("benchmark").onclick = () => begin("benchmark");
$("stop").onclick = () => post("/api/stop").then(controls).catch(failure => error(failure.message));
$("refresh").onclick = () => refresh().then(tick).catch(failure => error(failure.message));
$("history").onchange = () => showReport($("history").value).catch(failure => error(failure.message));
field("classId").onchange = () => subclasses();
field("subclassId").onchange = () => skills();
field("profile").onchange = workers;
$("copy").onclick = async () => {
  const report = $("report");
  try {
    await navigator.clipboard.writeText(aiCopy?await api(aiCopy):report.textContent);
    $("copied").textContent="Skopiowano raport.";
  } catch {
    const range = document.createRange();
    range.selectNodeContents(report);
    const selection = window.getSelection();
    selection.removeAllRanges();selection.addRange(range);
    $("copied").textContent="Zaznaczono raport. Naciśnij Ctrl+C.";
  }
};

Promise.all([refresh(),history()]).then(async () => {
  await tick();
  setInterval(tick,350);
}).catch(failure => error(failure.message));
