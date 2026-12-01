// Automatyczny zapis jednej aktywnej rozgrywki w localStorage (bez slotów, ręcznych zapisów i cofania stanu).
// Zapis przechowuje dokładną wersję gry i wersję schematu; zapisy z innych wersji nie są wczytywane.
// Walka jest odtwarzalna: przed pierwszym atakiem zapisujemy stan sprzed starcia i ziarno losowania,
// więc odświeżenie strony wznawia dokładnie tę samą walkę (nie da się wrócić do przygotowań ani zmienić wyniku).
// Moduł nie ma efektów ubocznych przy ładowaniu: uruchamia go initSave() z game.js.
const saveKey="iron-fury.active-run.v1";
const saveFormat="iron-fury-run";
const saveSchema=1;
const saveStablePhases=["main","result"];
const saveTabId=saveRandomId();
let saveEnabled=false,saveLocked=false,saveScheduled=false;
// Zapis, który ta karta ma prawo nadpisać: {saveId,revision}. Inna wersja w pamięci oznacza konflikt kart.
let saveHeld=null;
// Dane towarzyszące stanowi: ziarno rozpoczętej walki, raport ostatniej walki i niewyświetlone okno awansu.
let saveMeta={battle:null,result:null,levelUp:false};
let saveLastPayload="";

function saveRandomId(){
  try{return crypto.randomUUID()}catch(e){return Date.now().toString(36)+Math.random().toString(36).slice(2)}
}
function saveEntropy(){
  try{const words=new Uint32Array(1);crypto.getRandomValues(words);return words[0]}
  catch(e){return Math.floor(Math.random()*4294967296)>>>0}
}
// Generator mulberry32: jego stan to jedna liczba, więc można go zapisać i wznowić.
function createRunPrng(seed){
  let a=seed>>>0;
  const next=()=>{
    a=(a+0x6D2B79F5)>>>0;
    let t=Math.imul(a^a>>>15,a|1);
    t^=t+Math.imul(t^t>>>7,t|61);
    return((t^t>>>14)>>>0)/4294967296;
  };
  next.state=()=>a;
  return next;
}
// Generator rozgrywki żyje przy stanie (niewyliczalna właściwość), więc nowy stan z fresh() wraca do Math.random.
function attachRunRng(target,seed){
  Object.defineProperty(target,"runRng",{value:createRunPrng(seed),writable:true,configurable:true,enumerable:false});
}
function beginRunRandom(){attachRunRng(state,saveEntropy())}
function saveGameVersion(){
  const node=$("gameVersion");
  return node.dataset?.version??String(node.textContent??"").replace(/^Wersja\s*/,"");
}
function saveHash(text){
  let hash=0x811c9dc5;
  for(let i=0;i<text.length;i++){hash^=text.charCodeAt(i);hash=Math.imul(hash,0x01000193)>>>0}
  return hash.toString(16);
}

// ---- Kodowanie stanu: Map, Set, współdzielona broń dwuręczna i identyfikatory przedmiotów w efektach ----
// Błąd serializacji podaje ścieżkę pola, żeby odróżnić go od błędu pamięci przeglądarki.
function saveEncode(value,path="state",depth=0){
  if(value===null||typeof value==="boolean"||typeof value==="string")return value;
  if(typeof value==="number"){
    if(!Number.isFinite(value))throw new Error("Nieskończona lub niepoprawna liczba w polu "+path);
    return value;
  }
  if(value===undefined)return undefined;
  if(typeof value!=="object")throw new Error("Nieobsługiwany typ ("+typeof value+") w polu "+path);
  if(depth>40)throw new Error("Zbyt głębokie zagnieżdżenie (pętla odwołań?) w polu "+path);
  if(value instanceof Map)return {$map:[...value].map(([key,entry])=>[saveEncode(key,path+".key",depth+1),saveEncode(entry,path+"."+String(key),depth+1)])};
  if(value instanceof Set)return {$set:[...value].map(entry=>saveEncode(entry,path+"[]",depth+1))};
  if(Array.isArray(value))return value.map((entry,index)=>saveEncode(entry,path+"["+index+"]",depth+1)??null);
  const out={};
  for(const [key,entry] of Object.entries(value)){
    const encoded=saveEncode(entry,path+"."+key,depth+1);
    if(encoded!==undefined)out[key]=encoded;
  }
  // Klucze trwałych efektów zawierają numer przedmiotu (effectGearKey); zapisujemy go razem z przedmiotem.
  const gearId=effectGearIds.get(value);
  if(gearId!==undefined)out.$gid=gearId;
  return out;
}
function saveDecode(value){
  if(Array.isArray(value))return value.map(saveDecode);
  if(!value||typeof value!=="object")return value;
  if(Array.isArray(value.$map))return new Map(value.$map.map(([key,entry])=>[saveDecode(key),saveDecode(entry)]));
  if(Array.isArray(value.$set))return new Set(value.$set.map(saveDecode));
  const out={};
  let gearId;
  for(const [key,entry] of Object.entries(value)){
    if(key==="__proto__")continue;
    if(key==="$gid"){gearId=entry;continue}
    out[key]=saveDecode(entry);
  }
  if(Number.isInteger(gearId))effectGearIds.set(out,gearId);
  return out;
}
function saveEncodeState(){
  const copy={...state};
  delete copy.gear;
  const encoded=saveEncode(copy);
  encoded.gear={};
  for(const slot of Object.keys(state.gear)){
    const item=state.gear[slot];
    // Broń dwuręczna zajmuje obie ręce jako ten sam obiekt; zachowujemy tożsamość.
    encoded.gear[slot]=slot==="right"&&item&&item===state.gear.left?{$same:"left"}:saveEncode(item,"state.gear."+slot);
  }
  return encoded;
}
function saveRestoreState(encoded){
  const decoded=saveDecode(encoded);
  const restored=Object.assign(fresh(),decoded);
  if(restored.gear?.right?.$same==="left")restored.gear.right=restored.gear.left;
  // Zaznaczony przeciwnik i opcja puli to ten sam obiekt (jak przed zapisem).
  const chosen=Array.isArray(restored.enemyOptions)?restored.enemyOptions[restored.enemyChoice]:undefined;
  if(chosen)restored.enemy=chosen;
  return restored;
}

// ---- Weryfikacja zapisu ----
const saveGearSlots=["left","right","armor","helmet","amulet","trinket"];
const saveNum=value=>typeof value==="number"&&Number.isFinite(value);
function saveItemOk(item){return item&&typeof item==="object"&&typeof item.id==="string"&&typeof item.name==="string"}
// Przeciwnik w zapisie: znane ID, skończone statystyki, znana ranga i poprawne premie rzadkości.
function saveEnemyOk(enemy){
  if(!enemy||typeof enemy.id!=="string"||!saveNum(enemy.hp)||!worldCatalog.enemies.some(row=>row.id===enemy.id))return false;
  if(enemy.rank!==undefined&&!enemySettings().ranks.some(rank=>rank.id===enemy.rank))return false;
  if(enemy.rewardMultiplier!==undefined&&(!saveNum(enemy.rewardMultiplier)||enemy.rewardMultiplier<=0))return false;
  return enemy.bonuses===undefined||(Array.isArray(enemy.bonuses)&&enemy.bonuses.every(row=>row&&enemyBonusStats[row.stat]&&saveNum(row.value)));
}
// Pula wyboru: do 3 różnych (id, ranga) opcji tylko w fazie wyboru; zaznaczenie wskazuje opcję w puli.
function saveOptionsError(s){
  if(!Array.isArray(s.enemyOptions)||!Number.isInteger(s.enemyChoice)||s.enemyChoice<0||!Array.isArray(s.huntTargets))return "niepoprawna pula przeciwników";
  if(!s.enemyOptions.length)return null;
  if(s.phase!=="main"||s.enemyOptions.length>3||s.enemyChoice>=s.enemyOptions.length||s.enemy!==s.enemyOptions[s.enemyChoice])return "niespójna pula przeciwników";
  const keys=new Set(s.enemyOptions.map(enemyVariantKey));
  if(keys.size!==s.enemyOptions.length||!s.enemyOptions.every(saveEnemyOk))return "niepoprawna pula przeciwników";
  return null;
}
// Stan zadań (js/quests.js) to czysty JSON: instancje ze znanymi definicjami i stanami, liczniki oraz ziarno losowań.
const saveQuestStates=["available","active","completed","claimed","abandoned","expired"];
function saveQuestsError(q){
  const bad="niepoprawne zadania";
  if(!q||typeof q!=="object"||!q.instances||typeof q.instances!=="object"||!Array.isArray(q.order)||!q.uses||typeof q.uses!=="object")return bad;
  if(!q.pool||!Number.isInteger(q.pool.generated)||q.pool.generated<0||!q.rng||!Number.isInteger(q.rng.n)||q.rng.n<0)return bad;
  if(q.rng.seed!==null&&!Number.isInteger(q.rng.seed))return bad;
  const offers=q.pool.current?.offers;
  if(q.pool.current&&(!Array.isArray(offers)||offers.some(id=>!q.instances[id])))return bad;
  for(const id of q.order){
    const inst=q.instances[id];
    if(!inst||inst.id!==id||!saveQuestStates.includes(inst.state)||!worldCatalog.quests.some(row=>row.id===inst.defId))return bad;
  }
  if(q.activeTrial!==null&&q.instances[q.activeTrial]?.state!=="active")return bad;
  // Polowania: pełna konfiguracja celów w instancji (z zamrożonymi premiami), licznik tropienia i postęp. Starsze zapisy nie mają ani polowań, ani huntRolls.
  if(q.huntRolls!==undefined&&(!q.huntRolls||typeof q.huntRolls!=="object"||Object.values(q.huntRolls).some(list=>!saveHuntObjectivesOk(list))))return bad;
  for(const id of q.order){
    const inst=q.instances[id];
    if(inst.kind!=="hunt")continue;
    if(!inst.hunt||!Number.isInteger(inst.hunt.counter)||inst.hunt.counter<0||!saveHuntObjectivesOk(inst.hunt.objectives))return bad;
    const wins=inst.progress?.objectives;
    if(wins!==undefined&&(!wins||typeof wins!=="object"||Object.entries(wins).some(([key,row])=>!inst.hunt.objectives.some(objective=>objective.id===key)||!Number.isInteger(row?.wins)||row.wins<0)))return bad;
  }
  return null;
}
// Lista celów polowania: znane rangi, dodatnia liczba zwycięstw i poprawne zamrożone premie.
function saveHuntObjectivesOk(list){
  return Array.isArray(list)&&list.length>0&&list.length<=6&&new Set(list.map(row=>row?.id)).size===list.length&&list.every(row=>row&&typeof row==="object"&&typeof row.id==="string"&&
    Number.isInteger(row.count)&&row.count>=1&&Array.isArray(row.ranks)&&row.ranks.length>0&&row.ranks.every(rank=>questHuntRanks.includes(rank))&&
    Array.isArray(row.trackRanks)&&row.trackRanks.every(rank=>questHuntTrackRanks.includes(rank)&&row.ranks.includes(rank))&&
    Array.isArray(row.kinds)&&Array.isArray(row.tags)&&
    (row.categories===undefined||(Array.isArray(row.categories)&&row.categories.every(category=>Number.isInteger(category)&&category>=1&&category<=4)))&&
    (row.bonuses===null||row.bonuses===undefined||(Array.isArray(row.bonuses)&&row.bonuses.every(bonus=>bonus&&enemyBonusStats[bonus.stat]&&saveNum(bonus.value)))));
}
function saveStateError(s,allowedPhases){
  if(!s||typeof s!=="object")return "brak stanu";
  if(!allowedPhases.includes(s.phase))return "nieobsługiwana faza "+s.phase;
  if(!worldCatalog.classes.some(profile=>profile.id===s.classId))return "nieznana klasa";
  if(s.subclassId!==null&&!skillCatalog.subclasses.some(row=>row.id===s.subclassId))return "nieznana podklasa";
  if(!["menu","town","arena"].includes(s.location)||!activeLocation(s.location))return "nieznana lokacja";
  if(typeof s.nickname!=="string"||!s.nickname)return "brak pseudonimu";
  for(const key of ["hp","max","gold","goldCarry","exp","level","round","rerollsUsed","wins","enemyHp","enemyCategory","permanentHpBonus"]){
    if(!saveNum(s[key]))return "niepoprawne pole "+key;
  }
  if(s.level<1||s.round<1||s.rerollsUsed<0||s.gold<0||s.exp<0||s.max<=0||s.hp<=0||s.hp>s.max+.001)return "wartości poza zakresem";
  for(const pool of skillPools){
    if(!(s.skillRanks?.[pool] instanceof Map)||!saveNum(s.skillPoints?.[pool])||s.skillPoints[pool]<0)return "niepoprawne koło umiejętności";
    for(const [id,rank] of s.skillRanks[pool])if(typeof id!=="string"||!Number.isInteger(rank)||rank<1)return "niepoprawna ranga";
  }
  if(!s.gear||saveGearSlots.some(slot=>s.gear[slot]!==null&&!saveItemOk(s.gear[slot])))return "niepoprawne wyposażenie";
  if(!Array.isArray(s.backpack)||s.backpack.length<1||s.backpack.some(entry=>entry!==null&&!(saveItemOk(entry?.item)&&Number.isInteger(entry.count)&&entry.count>0)))return "niepoprawny plecak";
  if(!Array.isArray(s.offers)||s.offers.some(item=>!saveItemOk(item)))return "niepoprawny sklep";
  if(!Array.isArray(s.permanentEffects)||!Array.isArray(s.preparedEffects))return "niepoprawne efekty";
  for(const key of ["effectRunTotals","effectRunUses","permanentHpSources"])if(!(s[key] instanceof Map))return "niepoprawne pole "+key;
  if(!(s.skillRewardKeys instanceof Set))return "niepoprawne nagrody";
  const questsError=saveQuestsError(s.quests);
  if(questsError)return questsError;
  if(s.huntIvOpen!==undefined&&typeof s.huntIvOpen!=="boolean")return "niepoprawne pole huntIvOpen";
  const noEnemy=s.enemy===null&&s.phase==="main";
  if(!noEnemy&&!saveEnemyOk(s.enemy))return "niepoprawny przeciwnik";
  return saveOptionsError(s);
}

// ---- Dostęp do pamięci przeglądarki ----
function saveReadRaw(){
  try{return {ok:true,raw:localStorage.getItem(saveKey)}}
  catch(e){return {ok:false,raw:null}}
}
function saveLooseEnvelope(raw){
  try{
    const env=JSON.parse(raw);
    return env&&typeof env.saveId==="string"&&Number.isInteger(env.revision)?env:null;
  }catch(e){return null}
}
// Wynik: {status:"none"|"ok"|"ended"|"corrupt"|"version"|"unavailable", env, data, message}
function saveProbe(){
  const read=saveReadRaw();
  if(!read.ok)return {status:"unavailable"};
  if(read.raw===null)return {status:"none"};
  let env;
  try{env=JSON.parse(read.raw)}catch(e){return {status:"corrupt"}}
  if(!env||typeof env!=="object"||env.app!==saveFormat||typeof env.payload!=="string"||typeof env.saveId!=="string"||!Number.isInteger(env.revision))return {status:"corrupt"};
  if(env.schema!==saveSchema)return {status:"version",message:"Zapis ma inny format niż obsługuje ta wersja gry."};
  if(env.version!==saveGameVersion())return {status:"version",message:"Zapis pochodzi z wersji "+String(env.version).slice(0,16)+" gry, a uruchomiona jest "+saveGameVersion()+"."};
  if(env.sum!==saveHash(env.payload))return {status:"corrupt"};
  const checked=saveInspectPayload(env.payload);
  if(checked.error)return {status:"corrupt"};
  return {status:checked.restored.phase==="dead"?"ended":"ok",env,data:checked.data,restored:checked.restored,gearSeq:checked.data.gearSeq};
}
// Kontrola ładunku zapisu: ta sama przy odczycie i (przed nadpisaniem) przy zapisie. Zwraca {data,restored} albo {error}.
function saveInspectPayload(payload){
  try{
    const data=JSON.parse(payload);
    const restored=saveRestoreState(data.state);
    const ended=restored.phase==="dead";
    const error=ended?null:saveStateError(restored,saveStablePhases);
    if(error)return {error};
    if(data.battle&&(restored.phase!=="main"||restored.location!=="arena"||!restored.enemy||!Number.isInteger(data.battle.seed)))return {error:"niepoprawna walka w toku"};
    return {data,restored};
  }catch(e){return {error:"błąd odczytu: "+(e?.message??e)}}
}
function saveSummary(restored){
  const subclass=skillCatalog.subclasses.find(row=>row.id===restored.subclassId)?.name;
  return [restored.nickname,rankingProfileName(restored.classId,restored.subclassId,subclass),"Poziom "+restored.level,"Runda "+restored.round].join(" · ");
}
// Rodzaje błędów zapisu: "storage" (pamięć przeglądarki), "serialize" (stan nie daje się zapisać), "invalid" (stan nie przeszedł kontroli),
// "size" (za duży zapis). Przy każdym z nich ostatni poprawny zapis w pamięci zostaje nietknięty.
const saveWarnings={
  storage:"Nie można zapisać postępu: pamięć przeglądarki jest niedostępna lub pełna. Odświeżenie strony zakończy tę rozgrywkę.",
  serialize:"Nie można zapisać postępu: stan gry zawiera dane, których nie da się zapisać. Ostatni poprawny zapis został zachowany.",
  invalid:"Nie można zapisać postępu: stan gry nie przeszedł kontroli zapisu. Ostatni poprawny zapis został zachowany.",
  size:"Nie można zapisać postępu: zapis jest zbyt duży. Ostatni poprawny zapis został zachowany."
};
const saveMaxPayload=1000000;
let saveLastFailure=null;
function saveWarn(visible,kind="storage",detail=""){
  saveLastFailure=visible?{kind,detail}:null;
  if(visible&&typeof console!=="undefined")console.warn?.("Autozapis nie powiódł się ("+kind+")"+(detail?": "+detail:""));
  try{
    const node=$("saveWarning");
    if(visible)node.textContent=saveWarnings[kind]??saveWarnings.storage;
    node.classList.toggle("hidden",!visible);
  }catch(e){}
}

// ---- Zapis (porównaj i zapisz: jedna karta jest właścicielem zapisu) ----
function saveBuildPayload(){
  return JSON.stringify({
    state:saveEncodeState(),gearSeq:effectGearSequence,rng:state.runRng?state.runRng.state():null,
    battle:saveMeta.battle,result:saveMeta.result,levelUp:saveMeta.levelUp
  });
}
// Zwraca "ok", "conflict" albo "error". Konflikt oznacza, że pamięć zmieniła inna karta.
function saveWriteRaw(payload){
  if(saveLocked)return "conflict";
  if(payload.length>saveMaxPayload){saveWarn(true,"size",payload.length+" znaków");return "error"}
  // Nigdy nie nadpisujemy ostatniego poprawnego zapisu stanem, którego nie dałoby się wczytać.
  const checked=saveInspectPayload(payload);
  if(checked.error){saveWarn(true,"invalid",checked.error);return "error"}
  const read=saveReadRaw();
  if(!read.ok){saveWarn(true,"storage","odczyt niedostępny");return "error"}
  const stored=read.raw===null?null:saveLooseEnvelope(read.raw);
  if(saveHeld?(!stored||stored.saveId!==saveHeld.saveId||stored.revision!==saveHeld.revision):read.raw!==null)return "conflict";
  const env={app:saveFormat,schema:saveSchema,version:saveGameVersion(),saveId:saveHeld?.saveId??saveRandomId(),
    revision:(saveHeld?.revision??0)+1,owner:saveTabId,savedAt:Date.now(),sum:saveHash(payload),payload};
  try{localStorage.setItem(saveKey,JSON.stringify(env))}
  catch(e){saveWarn(true,"storage",String(e?.name??e));return "error"}
  saveHeld={saveId:env.saveId,revision:env.revision};
  saveLastPayload=payload;
  saveWarn(false);
  return "ok";
}
function saveCommit(){
  let payload;
  try{payload=saveBuildPayload()}catch(e){saveWarn(true,"serialize",e?.message??String(e));return "error"}
  const result=saveWriteRaw(payload);
  if(result==="conflict")saveConflict();
  return result;
}
function saveRequest(){
  if(!saveEnabled||saveScheduled)return;
  saveScheduled=true;
  Promise.resolve().then(saveFlush);
}
function saveFlush(){
  saveScheduled=false;
  // Podczas walki w pamięci zostaje zapis sprzed starcia; wynik zapisuje saveBattleResult.
  if(!saveEnabled||saveLocked||saveMeta.battle||!saveStablePhases.includes(state.phase)||!state.location||!state.nickname)return false;
  if(state.phase==="main")saveMeta.result=null;
  let payload;
  try{payload=saveBuildPayload()}catch(e){saveWarn(true,"serialize",e?.message??String(e));return false}
  // Stan wrócił do ostatnio zapisanego: pamięć jest aktualna, więc dawne ostrzeżenie przestaje być prawdziwe.
  if(saveHeld&&payload===saveLastPayload){if(saveLastFailure)saveWarn(false);return true}
  const result=saveWriteRaw(payload);
  if(result==="conflict")saveConflict();
  return result==="ok";
}
// Przed pierwszym atakiem: stan sprzed starcia i ziarno losowania. Zwraca ziarno, null (zwykłe losowanie) albo false (zablokowana karta).
function beginBattleSave(resumeSeed){
  if(saveLocked)return false;
  if(Number.isInteger(resumeSeed))return resumeSeed>>>0;
  if(!state.runRng)return null;
  const seed=Math.floor(gameRandom()*4294967296)>>>0;
  if(saveEnabled){
    saveMeta.battle={seed};
    saveMeta.result=null;
    saveMeta.levelUp=false;
    if(saveCommit()==="conflict")return false;
  }
  return seed;
}
// Po rozstrzygnięciu walki: jeden zapis końcowego stanu zastępuje stan sprzed starcia (nagrody nie liczą się dwa razy).
function saveBattleResult(result,report){
  saveMeta.battle=null;
  saveMeta.result={report,outcome:result.outcome};
  saveMeta.levelUp=Boolean(result.leveledUp);
  if(saveEnabled&&!saveLocked)saveCommit();
}
function saveAckLevelUp(){
  if(!saveMeta.levelUp)return;
  saveMeta.levelUp=false;
  saveRequest();
}
function saveClear(){
  saveHeld=null;
  saveLastPayload="";
  saveMeta={battle:null,result:null,levelUp:false};
  try{localStorage.removeItem(saveKey)}catch(e){saveWarn(true,"storage",String(e?.name??e))}
}
// Śmierć kończy aktywny zapis; wynik czeka w kolejce rankingu globalnego (js/global-ranking.js).
function saveEndRun(){
  if(!saveEnabled)return;
  if(saveLocked)return;
  saveClear();
}

// ---- Konflikt wielu kart ----
function saveConflict(){
  if(saveLocked)return;
  saveLocked=true;
  battleToken++;
  if(typeof stopBattleSprites==="function")stopBattleSprites();
  $("saveConflict").classList.remove("hidden");
  $("saveConflictReload").focus?.();
}
function saveVerifyHeld(){
  if(!saveEnabled||saveLocked||!saveHeld)return;
  const read=saveReadRaw();
  if(!read.ok)return;
  const stored=read.raw===null?null:saveLooseEnvelope(read.raw);
  if(!stored||stored.saveId!==saveHeld.saveId||stored.revision!==saveHeld.revision)saveConflict();
}

// ---- Wznawianie ----
function saveApplyRun(probe){
  const {data,restored}=probe;
  battleToken++;
  if(typeof stopBattleSprites==="function")stopBattleSprites();
  closeHand();
  if($("levelUpDialog").open)$("levelUpDialog").close();
  clearTimeout(noticeTimer);
  pending=null;battleEffects=null;
  effectGearSequence=Math.max(effectGearSequence,Number.isInteger(data.gearSeq)?data.gearSeq:0);
  state=restored;
  attachRunRng(state,Number.isInteger(data.rng)?data.rng:saveEntropy());
  // Zapis sprzed zadań (bez state.quests) kontynuuje z zadaniami startowymi.
  if(!state.quests.started&&state.phase!=="dead")questStartRun();
  // Oznaczenia kart wynikają z aktywnego polowania, więc po wczytaniu liczymy je ponownie (bez żadnego losowania).
  questSyncHuntTargets();
  for(const id of ["startScreen","nameSelect","classSelect","subclassSelect","rankingSelect","gameOver","upgradeNotice","continue"])$(id).classList.add("hidden");
  $("combat").classList.add("hidden");
  $("main").classList.remove("hidden");
  renderLocation();
  render();
  if(state.phase==="result"&&!data.battle)saveShowResult(data.result);
  window.scrollTo(0,0);
}
// Ekran wyniku ostatniej walki (po zwycięstwie, przed przyciskiem „Dalej”).
function saveShowResult(result){
  const enemy=state.enemy;
  $("main").classList.add("hidden");
  $("combat").classList.remove("hidden");
  $("battleText").replaceChildren();
  $("battleTitle").textContent="Runda "+state.round+" – "+enemyDisplayName(enemy);
  renderEnemySprite(enemy.art,enemy.image);
  if(typeof battleSprite==="function")for(const side of ["player","enemy"])battleSprite(side,"idle");
  $("enemyName").textContent=enemyDisplayName(enemy);
  $("enemyAbility").textContent=enemyAbilities(enemy).map(ability=>ability.name+": "+ability.description).join(" ");
  $("battleSubclass").textContent=selectedSubclass()?.name??"";
  const r={...battleReport(),...result?.report};
  bars();report(r);
  $("outcome").textContent="ZWYCIĘSTWO";
  addLog("Zwycięstwo! +"+r.reward+" złota, +"+r.exp+" EXP",true);
  $("continue").classList.remove("hidden");
  renderLocationLinks();
}
function continueSavedGame(){
  if(state.phase!=="start"||!saveEnabled)return false;
  const probe=saveProbe();
  if(probe.status!=="ok"){refreshStartMenu();return false}
  saveLocked=false;
  saveHeld={saveId:probe.env.saveId,revision:probe.env.revision};
  // Przejęcie zapisu: nowa wersja z numerem tej karty unieważnia inne otwarte karty.
  if(saveWriteRaw(probe.env.payload)!=="ok"){saveHeld=null;refreshStartMenu();return false}
  saveMeta={battle:probe.data.battle??null,result:probe.data.result??null,levelUp:Boolean(probe.data.levelUp)};
  saveApplyRun(probe);
  if(saveMeta.levelUp&&state.phase==="result"&&!saveMeta.battle)showLevelUp();
  // Walka rozpoczęta przed odświeżeniem trwa dalej z tym samym ziarnem; wynik jest taki sam.
  if(saveMeta.battle)void fight({resumeSeed:saveMeta.battle.seed});
  return true;
}
function saveSettleEnded(probe){
  try{
    const prior=state;
    state=probe.restored;
    let entry;
    try{entry=state.scoreSaved?null:scoreEntry()}finally{state=prior}
    if(entry)queueGlobalScore(entry);
  }catch(e){}
  saveClear();
}

// ---- Ekran startowy ----
function refreshStartMenu(){
  const probe=saveProbe();
  const notes={
    corrupt:"Zapis rozgrywki jest uszkodzony i nie można go wczytać. Rozpoczęcie nowej gry go usunie.",
    version:(probe.message??"")+" Nie można go wczytać. Rozpoczęcie nowej gry go usunie.",
    unavailable:"Pamięć przeglądarki jest niedostępna. Postęp nie będzie zapisywany."
  };
  const note=probe.status==="ok"?"Zapisana gra: "+saveSummary(probe.restored):notes[probe.status]??"";
  $("startContinue").hidden=probe.status!=="ok";
  $("startSaveNote").textContent=note;
  $("startSaveNote").hidden=!note;
  return probe;
}
const saveAbandonText="Czy na pewno chcesz porzucić bieżącą rozgrywkę i rozpocząć grę od nowa? Dotychczasowy postęp zostanie bezpowrotnie utracony.";
function startNewGame(){
  const inRun=saveMenuAvailable();
  if(state.phase!=="start"&&!inRun)return;
  const probe=inRun?{status:"ok"}:saveProbe();
  if(probe.status==="none"||probe.status==="unavailable"){showName();return}
  $("newGameConfirmText").textContent=probe.status==="ok"?saveAbandonText:
    "Istniejący zapis, którego nie można wczytać, zostanie usunięty. Czy na pewno chcesz rozpocząć grę od nowa?";
  $("newGameConfirm").classList.remove("hidden");
  $("newGameCancel").focus?.();
}
function confirmNewGame(){
  $("newGameConfirm").classList.add("hidden");
  const inRun=saveMenuAvailable();
  if(state.phase!=="start"&&!inRun)return;
  // Porzucenie nie wysyła wyniku do rankingu; usuwamy wyłącznie aktywny zapis.
  saveClear();
  if(inRun){$("gameMenu").classList.add("hidden");saveResetView()}
  refreshStartMenu();
  showName();
}
// ---- Menu podczas gry ----
// Menu jest dostępne w przygotowaniach i na ekranie wyniku; w walce, w oknach i przy zablokowanej karcie nie.
function saveMenuAvailable(){
  return saveEnabled&&!saveLocked&&saveStablePhases.includes(state.phase)&&Boolean(state.location)&&pending===null;
}
function syncGameMenu(){
  try{$("gameMenuButton").hidden=!saveMenuAvailable()}catch(e){}
}
function openGameMenu(){
  if(!saveMenuAvailable())return;
  saveFlush();
  $("gameMenu").classList.remove("hidden");
  $("gameMenuResume").focus?.();
}
function closeGameMenu(){$("gameMenu").classList.add("hidden")}
// Czyści widok gry w pamięci karty, nie dotykając zapisu w localStorage (jedyny zapis pozostaje bez zmian).
function saveResetView(){
  battleToken++;
  if(typeof stopBattleSprites==="function")stopBattleSprites();
  closeHand();
  if($("levelUpDialog").open)$("levelUpDialog").close();
  clearTimeout(noticeTimer);
  pending=null;battleEffects=null;
  saveHeld=null;saveLastPayload="";saveMeta={battle:null,result:null,levelUp:false};
  state=fresh();
  for(const id of ["upgradeNotice","combat","continue","gameOver"])$(id).classList.add("hidden");
  $("main").classList.remove("hidden");
  renderLocation();
  render();
  syncGameMenu();
}
function leaveToStart(){
  if(!saveMenuAvailable())return;
  saveFlush();
  if(saveLocked)return;
  closeGameMenu();
  saveResetView();
  showStart();
  window.scrollTo(0,0);
}
function initSave(){
  saveEnabled=true;
  $("gameMenuButton").onclick=openGameMenu;
  $("gameMenuResume").onclick=closeGameMenu;
  $("gameMenuRanking").onclick=showRanking;
  $("gameMenuStart").onclick=leaveToStart;
  $("gameMenuNew").onclick=startNewGame;
  const probe=saveProbe();
  if(probe.status==="ended")saveSettleEnded(probe);
  $("startContinue").onclick=continueSavedGame;
  $("startPlay").onclick=startNewGame;
  $("newGameConfirmYes").onclick=confirmNewGame;
  $("newGameCancel").onclick=()=>$("newGameConfirm").classList.add("hidden");
  $("saveConflictReload").onclick=()=>{try{location.reload()}catch(e){}};
  // Zapis nie zależy od zdarzenia zamknięcia okna: główne zapisy idą po każdej operacji, a tu jest dodatkowa siatka bezpieczeństwa.
  window.addEventListener?.("pagehide",saveFlush);
  window.addEventListener?.("storage",event=>{
    if(event.key!==null&&event.key!==saveKey)return;
    if(saveHeld)saveVerifyHeld();
    else if(state.phase==="start")refreshStartMenu();
  });
  document.addEventListener?.("visibilitychange",()=>{
    if(document.visibilityState==="hidden")saveFlush();
    else if(saveHeld)saveVerifyHeld();
    else if(state.phase==="start")refreshStartMenu();
  });
}
