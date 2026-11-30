// Nazwane buildy startowe koła ogólnego, zapisywane lokalnie pod osobnym kluczem (niezależnym od autozapisu rozgrywki).
// Build to tylko plan wydania punktów: identyfikatory węzłów, rangi, kolejność odblokowania i koszt, z dokładną wersją gry.
// Wczytanie powtarza zakupy zwykłym odblokowywaniem węzłów (unlockSkill), więc nie przywraca żadnych gotowych statystyk.
// Śmierć, porzucenie i nowa gra nie dotykają tego klucza. Wczytywanie i reset punktów działają tylko przy przygotowaniu postaci.
const buildsKey="iron-fury.skill-builds.v1";
const buildsFormat="iron-fury-skill-builds";
const buildsSchema=1;
const buildsMaxCount=20;
const buildsNameMax=32;
// Przygotowanie nowej postaci: ekran wyboru klasy i podklasy, zanim zacznie się właściwa rozgrywka.
const buildsPrepPhases=["select","subclass"];
// Kolejność zakupów w bieżącym stanie gry (po wczytaniu zapisu gry albo nowym stanie jest odtwarzana z układu węzłów).
let buildsTracked={owner:null,ids:[]};
let buildsMessage="";

function buildsPrepActive(){
  return buildsPrepPhases.includes(state.phase)&&!state.dead&&pending===null;
}

function buildsTrackUnlock(id){
  if(buildsTracked.owner!==state)buildsTracked={owner:state,ids:[]};
  buildsTracked.ids.push(id);
}

function buildsBudget(){
  return skillCatalog.settings.general.startingPoints;
}

function buildsWheel(){
  return skillWheelFor("general");
}

// ---- Weryfikacja i odtwarzanie kolejności zakupów ----
// Powtarza zakupy od zera: każdy krok musi być dostępny na poziomie 1 (wymagania, połączenia, rangi, poziom węzła)
// i mieścić się w puli startowej. Zwraca {ranks,cost} albo {error}.
function buildsReplay(wheel,order,budget){
  const ranks=new Map();
  let cost=0;
  for(const id of order){
    const info=skillStatus(wheel,ranks,{points:Infinity,level:1}).get(id);
    if(!info)return {error:"nieznany węzeł "+id};
    if(!info.canBuy)return {error:"węzeł "+id+" nie spełnia wymagań"};
    cost+=info.cost;
    if(cost>budget)return {error:"koszt przekracza pulę startową ("+budget+")"};
    ranks.set(id,info.rank+1);
  }
  return {ranks,cost};
}

// Najkrótsza poprawna kolejność prowadząca do podanych rang (null, gdy układ nie jest osiągalny).
function buildsDeriveOrder(wheel,target){
  const ranks=new Map(),order=[];
  const total=[...target.values()].reduce((sum,rank)=>sum+rank,0);
  while(order.length<total){
    const statuses=skillStatus(wheel,ranks,{points:Infinity,level:1});
    const next=wheel.nodes.find(node=>(ranks.get(node.id)??0)<(target.get(node.id)??0)&&statuses.get(node.id).canBuy);
    if(!next)return null;
    order.push(next.id);
    ranks.set(next.id,(ranks.get(next.id)??0)+1);
  }
  return order;
}

function buildsCountOf(order){
  const counts=new Map();
  for(const id of order)counts.set(id,(counts.get(id)??0)+1);
  return counts;
}

function buildsSameCounts(a,b){
  return a.size===b.size&&[...a].every(([id,count])=>b.get(id)===count);
}

// Błąd zgodności z wersją gry. Inna wersja blokuje wczytanie bezwarunkowo, nawet gdy koło się nie zmieniło.
function buildsVersionError(build){
  if(build.schema!==buildsSchema)return "Build ma inny format niż obsługuje ta wersja gry.";
  if(build.game!==saveGameVersion())return "Build pochodzi z wersji "+String(build.game).slice(0,16)+" gry, a uruchomiona jest "+saveGameVersion()+".";
  return null;
}

// Pełna weryfikacja przed zastosowaniem: wersja, koło, rangi, koszt, wymagania i połączenia. Zwraca tekst błędu albo null.
function buildsValidate(build){
  if(!build||typeof build!=="object"||typeof build.id!=="string"||typeof build.name!=="string")return "Build jest uszkodzony.";
  const versionError=buildsVersionError(build);
  if(versionError)return versionError;
  const wheel=buildsWheel();
  if(!wheel||build.wheelId!==wheel.id)return "Build dotyczy innego koła niż koło ogólne.";
  if(!Array.isArray(build.nodes)||!Array.isArray(build.order)||!Number.isSafeInteger(build.cost))return "Build jest uszkodzony.";
  const target=new Map();
  for(const entry of build.nodes){
    const node=wheel.nodes.find(row=>row.id===entry?.id);
    if(!node||target.has(node.id))return "Build zawiera nieznany lub powtórzony węzeł.";
    if(!Number.isInteger(entry.rank)||entry.rank<1||entry.rank>skillMaxRank(node))return "Build zawiera niedozwoloną rangę.";
    target.set(node.id,entry.rank);
  }
  if(!target.size)return "Build nie zawiera żadnych umiejętności.";
  if(build.order.some(id=>typeof id!=="string")||!buildsSameCounts(buildsCountOf(build.order),target))return "Kolejność odblokowania nie zgadza się z rangami.";
  const replay=buildsReplay(wheel,build.order,buildsBudget());
  if(replay.error)return "Build jest niepoprawny: "+replay.error+".";
  if(replay.cost!==build.cost)return "Koszt builda nie zgadza się z kosztami koła.";
  return null;
}

// ---- Pamięć lokalna ----
// Wynik: {status:"ok"|"none"|"corrupt"|"unavailable", builds}. Uszkodzone pojedyncze wpisy są pomijane.
function buildsRead(){
  let raw;
  try{raw=localStorage.getItem(buildsKey)}catch(e){return {status:"unavailable",builds:[]}}
  if(raw===null)return {status:"none",builds:[]};
  try{
    const data=JSON.parse(raw);
    if(data?.app!==buildsFormat||!Array.isArray(data.builds))return {status:"corrupt",builds:[]};
    const builds=data.builds.filter(row=>row&&typeof row==="object"&&typeof row.id==="string"&&typeof row.name==="string");
    return {status:"ok",builds};
  }catch(e){return {status:"corrupt",builds:[]}}
}

function buildsWrite(builds){
  try{localStorage.setItem(buildsKey,JSON.stringify({app:buildsFormat,schema:buildsSchema,builds}));return true}
  catch(e){return false}
}

function buildsCleanName(value){
  return String(value??"").replace(/\s+/g," ").trim().slice(0,buildsNameMax);
}

function buildsNameError(name,builds,exceptId){
  if(!name)return "Podaj nazwę builda.";
  if(builds.some(row=>row.id!==exceptId&&row.name.toLowerCase()===name.toLowerCase()))return "Build o takiej nazwie już istnieje.";
  return null;
}

const buildsStorageError="Nie można zapisać buildów: pamięć przeglądarki jest niedostępna lub pełna.";

// ---- Operacje (zwracają {ok,error?,build?}) ----
function buildsList(){
  return buildsRead().builds;
}

function buildsSaveCurrent(rawName){
  const wheel=buildsWheel();
  if(!wheel)return {ok:false,error:"Koło ogólne jest niedostępne."};
  const read=buildsRead();
  if(read.status==="unavailable")return {ok:false,error:buildsStorageError};
  const name=buildsCleanName(rawName);
  const nameError=buildsNameError(name,read.builds);
  if(nameError)return {ok:false,error:nameError};
  if(read.builds.length>=buildsMaxCount)return {ok:false,error:"Osiągnięto limit "+buildsMaxCount+" buildów. Usuń któryś, aby zapisać nowy."};
  const target=new Map();
  for(const [id,rank] of state.skillRanks.general)if(rank>0)target.set(id,rank);
  if(!target.size)return {ok:false,error:"Najpierw wydaj punkty w kole ogólnym."};
  const tracked=buildsTracked.owner===state?buildsTracked.ids:[];
  const order=buildsSameCounts(buildsCountOf(tracked),target)?[...tracked]:buildsDeriveOrder(wheel,target);
  const replay=order&&buildsReplay(wheel,order,buildsBudget());
  if(!replay||replay.error)return {ok:false,error:"Ten układ nie jest poprawnym buildem startowym (maks. koszt "+buildsBudget()+")."};
  const build={id:saveRandomId(),name,game:saveGameVersion(),schema:buildsSchema,wheelId:wheel.id,cost:replay.cost,
    nodes:wheel.nodes.filter(node=>target.has(node.id)).map(node=>({id:node.id,rank:target.get(node.id)})),order,savedAt:Date.now()};
  if(!buildsWrite([...read.builds,build]))return {ok:false,error:buildsStorageError};
  return {ok:true,build};
}

function buildsRename(id,rawName){
  const read=buildsRead();
  const build=read.builds.find(row=>row.id===id);
  if(!build)return {ok:false,error:"Nie znaleziono builda."};
  const name=buildsCleanName(rawName);
  const nameError=buildsNameError(name,read.builds,id);
  if(nameError)return {ok:false,error:nameError};
  build.name=name;
  return buildsWrite(read.builds)?{ok:true,build}:{ok:false,error:buildsStorageError};
}

function buildsDelete(id){
  const read=buildsRead();
  if(!read.builds.some(row=>row.id===id))return {ok:false,error:"Nie znaleziono builda."};
  return buildsWrite(read.builds.filter(row=>row.id!==id))?{ok:true}:{ok:false,error:buildsStorageError};
}

// Zeruje rozdział punktów ogólnych. Dozwolone wyłącznie przy przygotowaniu postaci.
function buildsResetPoints(){
  if(!buildsPrepActive())return {ok:false,error:"Punkty można rozdzielić od nowa tylko przy przygotowaniu postaci."};
  state.skillRanks.general.clear();
  state.skillPoints.general=buildsBudget();
  buildsTracked={owner:state,ids:[]};
  recalc();
  actionView.skill?.();
  return {ok:true};
}

// Wczytuje build przez zwykłe odblokowywanie węzłów. Błąd na dowolnym kroku cofa rozdział do pustego.
function buildsLoad(id){
  if(!buildsPrepActive())return {ok:false,error:"Build można wczytać tylko przy przygotowaniu nowej postaci."};
  const build=buildsRead().builds.find(row=>row.id===id);
  if(!build)return {ok:false,error:"Nie znaleziono builda."};
  const error=buildsValidate(build);
  if(error)return {ok:false,error};
  buildsResetPoints();
  for(const nodeId of build.order){
    if(!unlockSkill(nodeId,"general")){
      buildsResetPoints();
      return {ok:false,error:"Nie udało się zastosować builda. Rozdział punktów został wyczyszczony."};
    }
  }
  return {ok:true,build};
}

// ---- Interfejs w oknie koła ogólnego ----
function buildsSetMessage(text){
  buildsMessage=text;
  const node=$("buildsStatus");
  if(node)node.textContent=text;
}

function buildsReport(result,success){
  buildsSetMessage(result.ok?success:result.error);
  renderBuildsPanel();
  return result;
}

function buildsRow(build,prep){
  const row=document.createElement("li"),title=document.createElement("div"),name=document.createElement("b"),meta=document.createElement("span");
  const versionError=buildsVersionError(build);
  row.className="build-row"+(versionError?" build-foreign":"");
  title.className="build-title";
  name.textContent=build.name;
  meta.className="small";
  meta.textContent=versionError?"Wersja "+String(build.game).slice(0,16)+" · nie można wczytać":"Koszt "+build.cost+"/"+buildsBudget()+" · "+(build.order?.length??0)+" zakup(y)";
  title.append(name,meta);
  const actions=document.createElement("div");
  actions.className="build-actions";
  const add=(text,label,disabled,handler)=>{
    const button=document.createElement("button");
    Object.assign(button,{type:"button",textContent:text,className:"btn",disabled});
    button.setAttribute("aria-label",label+": "+build.name);
    button.onclick=handler;
    actions.append(button);
    return button;
  };
  add("Wczytaj","Wczytaj build",!prep||Boolean(versionError),()=>buildsReport(buildsLoad(build.id),"Wczytano build „"+build.name+"”."));
  add("Zmień nazwę","Zmień nazwę builda",false,()=>{
    const input=document.createElement("input"),save=document.createElement("button");
    Object.assign(input,{type:"text",maxLength:buildsNameMax,value:build.name,className:"build-name-input"});
    input.setAttribute("aria-label","Nowa nazwa builda "+build.name);
    Object.assign(save,{type:"button",textContent:"Zapisz nazwę",className:"btn btn-main"});
    const commit=()=>buildsReport(buildsRename(build.id,input.value),"Zmieniono nazwę builda.");
    save.onclick=commit;
    input.onkeydown=event=>{if(event.key==="Enter"){event.preventDefault();commit()}};
    row.replaceChildren(input,save);
    input.focus();
    input.select?.();
  });
  const remove=add("Usuń","Usuń build",false,()=>{
    if(remove.dataset.confirm!=="1"){
      remove.dataset.confirm="1";
      remove.textContent="Potwierdź usunięcie";
      return;
    }
    buildsReport(buildsDelete(build.id),"Usunięto build „"+build.name+"”.");
  });
  row.append(title,actions);
  return row;
}

function renderBuildsPanel(){
  const panel=$("buildsPanel");
  if(!panel)return;
  const show=activeSkillPool==="general"&&$("skillDialog").open;
  panel.hidden=!show;
  if(!show)return;
  const prep=buildsPrepActive(),read=buildsRead();
  $("buildsHint").textContent=prep?
    "Wczytanie zastępuje obecny rozdział punktów ogólnych. Po rozpoczęciu gry rozdziału nie da się zmienić.":
    "Wczytywanie jest możliwe tylko przy przygotowaniu nowej postaci. Zapis, zmiana nazwy i usuwanie działają zawsze.";
  $("buildsReset").hidden=!prep;
  $("buildsStatus").textContent=read.status==="unavailable"?buildsStorageError:
    read.status==="corrupt"?"Zapisane buildy są uszkodzone. Zapis nowego builda zastąpi je.":buildsMessage;
  const rows=read.builds.map(build=>buildsRow(build,prep));
  $("buildsList").replaceChildren(...rows);
  $("buildsEmpty").hidden=rows.length>0;
}

function initBuilds(){
  const submit=()=>{
    const result=buildsSaveCurrent($("buildName").value);
    if(result.ok)$("buildName").value="";
    buildsReport(result,"Zapisano build „"+result.build?.name+"”.");
  };
  $("buildSave").onclick=submit;
  $("buildName").onkeydown=event=>{if(event.key==="Enter"){event.preventDefault();submit()}};
  $("buildsReset").onclick=()=>buildsReport(buildsResetPoints(),"Punkty ogólne wróciły do puli startowej.");
  for(const id of ["prepOpenWheel","prepOpenWheelSub"])$(id).onclick=()=>{buildsSetMessage("");openSkillDialog(id,"general")};
}
