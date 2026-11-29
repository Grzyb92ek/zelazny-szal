function currentSkillWheel(){
  const wheelId=selectedSubclass()?.wheelId;
  return skillCatalog.wheels.find(wheel=>wheel.id===wheelId);
}

function unlockedSkills(){
  return currentSkillWheel()?.nodes.filter(node=>state.unlockedSkills.has(node.id))??[];
}

function canSpendSkillPoints(){
  return Boolean(currentSkillWheel())&&!state.dead&&pending===null&&
    (state.phase==="main"||(state.phase==="result"&&state.exp<xpNeed()));
}

function skillNodeState(wheel,node){
  if(state.unlockedSkills.has(node.id))return "unlocked";
  return canSpendSkillPoints()&&state.skillPoints>=node.cost&&state.level>=node.level&&
    skillPrerequisites(wheel,node,state.unlockedSkills)?"available":"locked";
}

function unlockSkill(id){
  const wheel=currentSkillWheel();
  const node=wheel?.nodes.find(entry=>entry.id===id);
  if(!node||skillNodeState(wheel,node)!=="available")return false;
  const oldMax=state.max;
  state.skillPoints-=node.cost;
  state.unlockedSkills.add(id);
  recalc();
  state.hp=num(Math.min(state.max,state.hp+Math.max(0,state.max-oldMax)));
  actionView.skill?.(id);
  return true;
}

// Poprawna polska odmiana: 1 nowy punkt, 2–4 nowe punkty (bez 12–14), reszta nowych punktów.
function skillPointsLabel(count){
  const lastTwo=count%100, last=count%10;
  if(count===1)return "1 nowy punkt do wydania";
  if(last>=2&&last<=4&&(lastTwo<12||lastTwo>14))return count+" nowe punkty do wydania";
  return count+" nowych punktów do wydania";
}

function syncSkillControls(){
  const points=state.skillPoints;
  $("skillPointsText").textContent=skillPointsLabel(points);
  $("skillPoints").hidden=!(points>0);
  $("openSkills").disabled=!canSpendSkillPoints();
  $("skillControls").hidden=!selectedSubclass()?.wheelId;
}

function renderSkillDialog(focusId){
  const wheel=currentSkillWheel();
  const profile=selectedSubclass();
  if(!wheel||!$("skillDialog").open)return;
  $("skillDialogPoints").textContent="Dostępne punkty: "+state.skillPoints;
  $("skillEmpty").hidden=wheel.nodes.length>0;
  drawSkillWheel($("skillWheel"),wheel,profile,{
    // W grze widać tylko rzeczywiste połączenia; pierścienie są pomocą przy układaniu węzłów w Studio.
    rings:false,
    image:relative=>"assets/"+relative,
    nodeState:node=>skillNodeState(wheel,node),
    description:node=>skillDescription(node,definedEffectInstances(node,"skill").map(({effect})=>effect)),
    choose:node=>unlockSkill(node.id)
  });
  if(focusId)$("skillWheel").querySelector('[data-node="'+focusId+'"]')?.focus();
}

let skillDialogReturnFocus="openSkills";

// returnFocus: element, do którego wraca fokus po zamknięciu koła (ekran pod spodem się nie zmienia).
function openSkillDialog(returnFocus="openSkills"){
  if(!canSpendSkillPoints()||$("skillDialog").open)return false;
  skillDialogReturnFocus=returnFocus;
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
