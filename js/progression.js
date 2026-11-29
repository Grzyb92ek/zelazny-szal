function xpNeed(){return 50*(state.level+1)}
function xpReward(){return 50+5*Math.floor(state.level/5)}

function awardSkillLevels(){
  const previous=state.level;
  while(state.exp>=xpNeed()){
    state.exp-=xpNeed();
    state.level++;
    state.skillPoints+=skillCatalog.settings.pointsPerLevel;
  }
  if(state.level===previous)return false;
  const gained=(state.level-previous)*skillCatalog.settings.pointsPerLevel;
  addLog("Awans na poziom "+state.level+" · +"+gained+" pkt umiejętności",true);
  for(const quest of worldCatalog.quests){
    if(quest.level>previous&&questComplete(quest))addLog("Quest ukończony · "+quest.name,true);
  }
  return true;
}

// Jedno okno na walkę: pokazuje końcowy poziom i aktualne punkty, nawet po kilku awansach.
function showLevelUp(){
  $("levelUpTitle").textContent="Osiągnięto poziom "+state.level;
  $("levelUpPoints").textContent="Dostępne punkty umiejętności: "+state.skillPoints;
  $("levelUpWheel").hidden=!currentSkillWheel();
  if(!$("levelUpDialog").open)$("levelUpDialog").showModal();
}

function closeLevelUp(){
  if($("levelUpDialog").open)$("levelUpDialog").close();
}

function initLevelUp(){
  $("levelUpSkip").onclick=()=>{closeLevelUp();$("continue").focus?.()};
  $("levelUpWheel").onclick=()=>{closeLevelUp();openSkillDialog("continue")};
}
