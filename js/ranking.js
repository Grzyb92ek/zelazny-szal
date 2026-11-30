const nameKey="iron-fury.nickname.v1";
let memoryName="";
// Wyniki trafiają wyłącznie do rankingu globalnego. Usuń pozostałość dawnego rankingu lokalnego.
try{localStorage.removeItem("iron-fury.local-ranking.v1")}catch(e){}
function readName(){try{return localStorage.getItem(nameKey)===null?memoryName:JSON.parse(localStorage.getItem(nameKey))}catch(e){return memoryName}}
function writeName(value){memoryName=value;try{localStorage.setItem(nameKey,JSON.stringify(value))}catch(e){}}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c])}
function cleanName(s){return String(s||"").trim().slice(0,24)}
function rankingClassName(id){return id?worldCatalog.classes.find(row=>row.id===id)?.name??id:"—"}
function rankingProfileName(classId,subclassId,savedSubclassName){
  const subclass=skillCatalog.subclasses.find(row=>row.id===subclassId)?.name||savedSubclassName||subclassId;
  return [rankingClassName(classId??"barbarian"),subclass].filter(Boolean).join(" – ");
}
function showStart(){
  state.phase="start";
  for(const id of ["nameSelect","classSelect","subclassSelect"])$(id).classList.add("hidden");
  $("startScreen").classList.remove("hidden");
  $("startMenu").hidden=false;
  if(typeof syncGameMenu==="function")syncGameMenu();
  if(typeof refreshStartMenu==="function")refreshStartMenu();
}
function showName(){
  state.phase="name";
  $("startScreen").classList.remove("hidden");
  $("startMenu").hidden=true;
  if(typeof syncGameMenu==="function")syncGameMenu();
  $("classSelect").classList.add("hidden");
  $("nameSelect").classList.remove("hidden");
  $("nickname").value=cleanName(readName());
}
function confirmName(){if(state.phase!=="name")return;let n=cleanName($("nickname").value);if(!n){$("nickname").focus();return}state.nickname=n;writeName(n);state.phase="select";$("nameSelect").classList.add("hidden");$("classSelect").classList.remove("hidden")}
function showRanking(){$("rankingSelect").classList.remove("hidden");void loadGlobalRanking(++globalRankingView)}
const gameOverStatus={
  sending:"Wysyłanie wyniku do rankingu globalnego…",
  queued:"Brak połączenia z rankingiem globalnym. Wynik czeka w kolejce i zostanie wysłany automatycznie.",
  sent:"Wynik wysłany. Oczekiwanie na aktualną pozycję w rankingu globalnym.",
  unknown:"Wynik zapisany w rankingu globalnym. Nie udało się jeszcze ustalić pozycji.",
  rejected:"Ranking globalny nie przyjął tego wyniku."
};
function showGameOverRank(status,rank){
  $("gameOverRank").textContent=status==="ranked"?"Pozycja w rankingu globalnym: "+rank:gameOverStatus[status];
  $("gameOverRank").classList.toggle("gold",status==="ranked");
}
function scoreEntry(){
  const p=scoreParts();
  return {name:state.nickname,round:state.round,level:state.level,score:p.score,wins:p.wins,uncommon:p.uncommon,classId:state.classId,subclassId:state.subclassId};
}
function finishScore(){
  if(state.scoreSaved)return;
  state.scoreSaved=true;
  const p=scoreParts();
  const entry=scoreEntry();
  $("gameOverScore").textContent=p.score+" PKT";
  $("gameOverRound").textContent=state.round;
  $("gameOverLevel").textContent=state.level;
  $("gameOverDetails").textContent=[state.nickname,rankingProfileName(entry.classId,entry.subclassId),"Wygrane walki "+p.wins,"Niepospolite i rzadkie "+p.uncommon].filter(Boolean).join(" · ");
  showGameOverRank("sending");
  state.runId=queueGlobalScore(entry,(status,rank)=>{if(state.phase==="dead"&&state.scoreSaved)showGameOverRank(status,rank)});
  $("gameOver").classList.remove("hidden");
  $("gameOverRetry").focus?.();
  // Wynik jest już w kolejce rankingu globalnego, więc aktywny zapis rozgrywki się kończy.
  if(typeof saveEndRun==="function")saveEndRun();
}
