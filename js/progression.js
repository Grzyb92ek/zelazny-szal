function xpNeed(){return 50*(state.level+1)}
function xpReward(){return 50+5*Math.floor(state.level/5)}

function nextRound(){
  if(state.location!=="arena"||state.phase!=="result"||state.exp>=xpNeed())return;
  actionView.beforeRound?.();
  state.round++;
  state.rerollsUsed=0;
  enemySetup();
  rollShop();
  state.phase="main";
  if(actionView.afterRound)actionView.afterRound();
  else actionView.render();
  return true;
}

function awardSkillLevels(log=addLog){
  const previous=state.level;
  while(state.exp>=xpNeed()){
    state.exp-=xpNeed();
    state.level++;
  }
  if(state.level===previous)return false;
  // Oba koła mają własne reguły nagród: punkty ogólne co awans, punkty podklasy co kilka awansów (data/skills.js).
  const gained={};
  for(const pool of skillPools){
    gained[pool]=skillPointsGranted(skillCatalog.settings,pool,previous,state.level);
    state.skillPoints[pool]+=gained[pool];
  }
  log?.("Awans na poziom "+state.level+" · punkty ogólne +"+gained.general+" · punkty podklasy +"+gained.subclass,true);
  for(const quest of worldCatalog.quests){
    if(quest.level>previous&&questComplete(quest))log?.("Quest ukończony · "+quest.name,true);
  }
  return true;
}

// Jedno okno na walkę: pokazuje końcowy poziom i aktualne punkty, nawet po kilku awansach.
function showLevelUp(){
  $("levelUpTitle").textContent="Osiągnięto poziom "+state.level;
  $("levelUpPoints").textContent="Punkty ogólne: "+state.skillPoints.general+" · Punkty podklasy: "+state.skillPoints.subclass;
  $("levelUpWheel").hidden=!availableSkillPools().length;
  if(!$("levelUpDialog").open)$("levelUpDialog").showModal();
}

function closeLevelUp(){
  if($("levelUpDialog").open)$("levelUpDialog").close();
  if(typeof saveAckLevelUp==="function")saveAckLevelUp();
}

function initLevelUp(){
  $("levelUpSkip").onclick=()=>{closeLevelUp();$("continue").focus?.()};
  $("levelUpWheel").onclick=()=>{closeLevelUp();openSkillDialog("continue")};
}
