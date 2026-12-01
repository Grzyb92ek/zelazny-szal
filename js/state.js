const $=id=>document.getElementById(id);
function fresh(){const profile=classById();return {...classBase(profile),classId:profile.id,subclassId:null,skillRanks:{general:new Map(),subclass:new Map()},skillPoints:{general:skillCatalog.settings.general.startingPoints,subclass:skillCatalog.settings.subclass.startingPoints},max:profile.hp,gold:profile.gold,goldCarry:0,round:1,enemyCategory:1,bonusEnemyId:null,huntIvOpen:false,level:1,exp:0,passive:null,enemyHp:0,enemy:null,enemyOptions:[],enemyChoice:0,huntTargets:[],gear:{left:null,right:null,armor:null,helmet:null,amulet:null,trinket:null},backpack:createBackpack(),permanentEffects:[],preparedEffects:[],permanentHpBonus:0,effectRunTotals:new Map(),effectRunUses:new Map(),permanentHpSources:new Map(),offers:[],rerollsUsed:0,dead:false,location:null,quests:createQuestState(),skillRewardKeys:new Set(),phase:"start",nickname:"",wins:0,scoreSaved:false,runId:null}}
let state=fresh(),battleToken=0,pending=null,noticeTimer=null;
let runRandom;
// Losowania rozgrywki: generator symulacji (runRandom), potem zapisywalny generator bieżącej gry, na końcu Math.random.
const gameRandom=()=> (runRandom??state.runRng??Math.random)();
function persist(){if(typeof saveRequest==="function")saveRequest();if(typeof syncGameMenu==="function")syncGameMenu();if(typeof syncWiki==="function")syncWiki()}
const browserActions={
  render:()=>render(), text:(id,value)=>{$(id).textContent=value}, upgrade:(...args)=>notifyUpgrade(...args),
  skillPoints:()=>refreshSkillPoints(),
  skill:id=>{renderCharacter();syncSkillControls();if(state.phase==="result")bars();renderSkillDialog(id);persist()},
  classChosen:profile=>{if(typeof beginRunRandom==="function")beginRunRandom();$("classSelect").classList.add("hidden");showSubclasses(profile)},
  subclassChosen:()=>{ $("subclassSelect").classList.add("hidden");$("startScreen").classList.add("hidden") },
  location:location=>{hideEquipmentTooltip();closeInventoryMenu();renderLocation();window.scrollTo(0,0);$(location.focusId).focus({preventScroll:true});persist()},
  questOpen:()=>Boolean($("questBoard").open), openQuest:()=>{$("questBoard").showModal();renderQuests();renderLocationLinks()},
  levelUp:()=>showLevelUp(),
  closeQuest:()=>{$("questBoard").close();renderQuests();render();persist()},
  beforeRound:()=>{if(typeof stopBattleSprites==="function")stopBattleSprites();closeLevelUp()},
  afterRound:()=>{$("combat").classList.add("hidden");$("main").classList.remove("hidden");render();window.scrollTo(0,0)}
};
let actionView=browserActions;
function scoreParts(){const uncommon=equipped().filter(item=>["uncommon","rare"].includes(item.rarity)).length;return {wins:state.wins,level:state.level,uncommon,score:state.wins*100+(state.level-1)*50+uncommon*25}}
function num(x){return Number(x.toFixed(2))}
function equipped(){return [...new Set(Object.values(state.gear).filter(Boolean))]}
function inventoryMatches(id,rarity){
  return [...equipped(),...state.backpack.flatMap(entry=>entry?[entry.item]:[])].filter(item=>
    !item.potion&&item.id===id&&(!rarity||itemRarity(item)===rarity)
  );
}
function owned(it,rarity){return it.potion?undefined:inventoryMatches(it.id,rarity)[0]}
function recalc(){
  const stats=classBase(selectedClass());
  const sources=[selectedSubclass()?.modifiers,...ownedSkills().map(({node,rank})=>skillRankModifiers(node,rank)),...equipped()];
  let flatHp=0;
  for(const key of Object.keys(stats)){
    const sum=num(sources.reduce((total,source)=>total+(source?.[key]??0),stats[key]));
    if(key==="hp")flatHp=sum;
    else state[key]=key==="speed"?Math.max(.25,sum):sum;
  }
  // Procentowy wzrost maks. HP obejmuje bazę, premie płaskie i stałe zwiększenia z rozgrywki.
  state.max=Math.max(1,num((flatHp+state.permanentHpBonus)*(1+Math.max(-90,state.maxHpPercent??0)/100)));
  state.hp=num(Math.min(state.hp,state.max));
}
