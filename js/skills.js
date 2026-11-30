// Dwa niezależne koła: ogólne (settings.generalWheelId, wspólne dla wszystkich) i koło wybranej podklasy.
// Każde ma własną pulę punktów (state.skillPoints[pula]) i własne rangi węzłów (state.skillRanks[pula]).
const skillView={general:{zoom:1,x:0,y:0},subclass:{zoom:1,x:0,y:0}};
let activeSkillPool="general";

function skillWheelFor(pool){
  const id=pool==="general"?skillCatalog.settings.generalWheelId:selectedSubclass()?.wheelId;
  return id?skillCatalog.wheels.find(wheel=>wheel.id===id):undefined;
}

function currentSkillWheel(){
  return skillWheelFor("subclass");
}

function availableSkillPools(){
  return skillPools.filter(pool=>skillWheelFor(pool));
}

// Węzły z co najmniej jedną rangą. Premie są liczone od zera w recalc(), więc ta sama ranga nie nalicza się dwa razy.
function ownedSkills(){
  return skillPools.flatMap(pool=>{
    const wheel=skillWheelFor(pool);
    return (wheel?.nodes??[]).flatMap(node=>{
      const rank=Math.min(state.skillRanks[pool].get(node.id)??0,skillMaxRank(node));
      return rank>0?[{pool,wheel,node,rank}]:[];
    });
  });
}

function canSpendSkillPoints(){
  return availableSkillPools().length>0&&!state.dead&&pending===null&&
    ((typeof buildsPrepActive==="function"&&buildsPrepActive())||state.phase==="main"||(state.phase==="result"&&state.exp<xpNeed()));
}

function skillStatuses(pool){
  const wheel=skillWheelFor(pool);
  return wheel&&skillStatus(wheel,state.skillRanks[pool],
    {points:state.skillPoints[pool],level:state.level,spendable:canSpendSkillPoints()});
}

function totalSkillPoints(){
  return state.skillPoints.general+state.skillPoints.subclass;
}

// Wspólne przyznawanie punktów z dowolnego źródła (zadanie, przeciwnik, przyszły boss, zdarzenie).
// `key` identyfikuje jednorazowe źródło: ten sam klucz nie przyzna punktów drugi raz.
// Zwraca przyznane punkty {general,subclass} albo null, gdy nic nie przyznano.
function grantSkillPoints(source,key){
  const points=skillRewardPoints(source);
  if(!points.general&&!points.subclass)return null;
  const granted=state.skillRewardKeys??=new Set();
  if(key){
    if(granted.has(key))return null;
    granted.add(key);
  }
  for(const pool of skillPools)state.skillPoints[pool]+=points[pool];
  return points;
}

// Odświeża liczniki, powiadomienie i otwarte koło po przyznaniu punktów.
function refreshSkillPoints(){
  syncSkillControls();
  renderSkillDialog();
}

// Bez podanej puli szukamy węzła najpierw w kole podklasy, potem w ogólnym.
function unlockSkill(id,pool){
  for(const candidate of pool?[pool]:["subclass","general"]){
    const node=skillWheelFor(candidate)?.nodes.find(entry=>entry.id===id);
    if(!node)continue;
    const info=skillStatuses(candidate).get(id);
    if(!info.canBuy)return false;
    const oldMax=state.max;
    state.skillPoints[candidate]-=info.cost;
    state.skillRanks[candidate].set(id,info.rank+1);
    if(candidate==="general"&&typeof buildsTrackUnlock==="function")buildsTrackUnlock(id);
    recalc();
    state.hp=num(Math.min(state.max,state.hp+Math.max(0,state.max-oldMax)));
    actionView.skill?.(id,candidate);
    return true;
  }
  return false;
}

// Węzły, które można teraz rozwinąć (dla symulatora i podpowiedzi).
function skillPurchases(){
  return availableSkillPools().flatMap(pool=>{
    const wheel=skillWheelFor(pool),statuses=skillStatuses(pool);
    return wheel.nodes.filter(node=>statuses.get(node.id).canBuy).map(node=>({pool,wheel,node,...statuses.get(node.id)}));
  });
}

// Poprawna polska odmiana: 1 nowy punkt, 2–4 nowe punkty (bez 12–14), reszta nowych punktów.
function skillPointsLabel(count){
  const lastTwo=count%100, last=count%10;
  if(count===1)return "1 nowy punkt do wydania";
  if(last>=2&&last<=4&&(lastTwo<12||lastTwo>14))return count+" nowe punkty do wydania";
  return count+" nowych punktów do wydania";
}

function syncSkillControls(){
  const points=totalSkillPoints();
  $("skillPointsText").textContent=skillPointsLabel(points);
  $("skillPoints").hidden=!(points>0);
  $("openSkills").disabled=!canSpendSkillPoints();
  $("skillControls").hidden=!availableSkillPools().length;
}

function skillPoolLabel(pool){
  const wheel=skillWheelFor(pool);
  return wheel?wheel.name:skillPoolNames[pool];
}

function renderSkillTabs(pools){
  $("skillTabs").replaceChildren(...pools.map(pool=>{
    const active=pool===activeSkillPool,points=state.skillPoints[pool];
    const tab=document.createElement("button"),name=document.createElement("span"),count=document.createElement("b");
    tab.type="button";
    tab.className="skill-tab"+(active?" active":"")+(points>0?" has-points":"");
    tab.dataset.pool=pool;
    tab.setAttribute("role","tab");
    tab.setAttribute("aria-selected",String(active));
    tab.setAttribute("aria-label",skillPoolLabel(pool)+" · punkty: "+points);
    name.textContent=skillPoolLabel(pool);
    count.textContent=points;
    tab.append(name,count);
    tab.onclick=()=>{activeSkillPool=pool;renderSkillDialog()};
    return tab;
  }));
}

function renderSkillDialog(focusId,pool){
  if(!$("skillDialog").open)return;
  const pools=availableSkillPools();
  if(pool&&pools.includes(pool))activeSkillPool=pool;
  if(!pools.includes(activeSkillPool))activeSkillPool=pools[0];
  const wheel=skillWheelFor(activeSkillPool),statuses=skillStatuses(activeSkillPool),current=activeSkillPool;
  renderSkillTabs(pools);
  $("skillDialogPoints").textContent="Punkty ogólne: "+state.skillPoints.general+(typeof buildsPrepActive==="function"&&buildsPrepActive()?"":" · Punkty podklasy: "+state.skillPoints.subclass);
  $("skillEmpty").hidden=!wheel||wheel.nodes.length>0;
  if(typeof renderBuildsPanel==="function")renderBuildsPanel();
  if(!wheel)return;
  drawSkillWheel($("skillWheel"),wheel,current==="subclass"?selectedSubclass():null,{
    // W grze widać tylko rzeczywiste połączenia; pierścienie są pomocą przy układaniu węzłów w Studio.
    rings:false,
    view:skillView[current],
    image:relative=>"assets/"+relative,
    nodeState:node=>statuses.get(node.id),
    description:node=>{
      const info=statuses.get(node.id);
      return skillTooltip(node,definedEffectInstances(node,"skill",wheel.id).map(({effect})=>effect),info.rank,info.cost);
    },
    choose:node=>unlockSkill(node.id,current)
  });
  if(focusId)$("skillWheel").querySelector('[data-node="'+focusId+'"]')?.focus();
}

let skillDialogReturnFocus="openSkills";

// returnFocus: element, do którego wraca fokus po zamknięciu koła (ekran pod spodem się nie zmienia).
// Bez wskazanej puli otwieramy koło, które ma punkty do wydania (preferując ostatnio oglądane).
function openSkillDialog(returnFocus="openSkills",pool){
  if(!canSpendSkillPoints()||$("skillDialog").open)return false;
  skillDialogReturnFocus=returnFocus;
  const pools=availableSkillPools();
  const wanted=pool??(state.skillPoints[activeSkillPool]>0?activeSkillPool:pools.find(entry=>state.skillPoints[entry]>0));
  if(wanted)activeSkillPool=wanted;
  $("skillDialog").showModal();
  renderSkillDialog();
  return true;
}

function initSkills(){
  $("openSkills").onclick=()=>openSkillDialog();
  // Kliknięcie powiadomienia o punktach otwiera koło bezpośrednio.
  $("skillPoints").onclick=()=>openSkillDialog("skillPoints");
  $("skillDialog").onclose=()=>$(skillDialogReturnFocus)?.focus?.();
}
