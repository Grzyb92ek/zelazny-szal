// Automatyczny zapis i kontynuacja rozgrywki: odświeżanie przed walką, w jej trakcie, po zwycięstwie, awansie i śmierci,
// uszkodzone zapisy, inne wersje gry, błędy pamięci przeglądarki oraz konflikt wielu kart.
// „Odświeżenie” to nowa kopia wszystkich skryptów gry na tej samej pamięci localStorage.
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
const root=path.resolve(__dirname,"..");
const html=fs.readFileSync(path.join(root,"index.html"),"utf8");
const scripts=[...html.matchAll(/<script src="([^"?]+)(?:\?[^"]*)?"><\/script>/g)].map(match=>fs.readFileSync(path.join(root,match[1]),"utf8")).join("\n");
const factory=new Function("document","window","setTimeout","clearTimeout","localStorage","fetch","location",scripts+"\nreturn code=>eval(code);");
// Początkowe klasy i atrybut hidden z index.html (atrapa DOM nie parsuje HTML).
const initial=new Map();
for(const [tag] of html.matchAll(/<[a-z][^>]*>/g)){
  const id=/\sid="([^"]+)"/.exec(tag)?.[1];
  if(id)initial.set(id,{classes:(/\sclass="([^"]*)"/.exec(tag)?.[1]??"").split(/\s+/).filter(Boolean),hidden:/\shidden(?=[\s>])/.test(tag)});
}
const tick=()=>new Promise(resolve=>setImmediate(resolve));
const key="iron-fury.active-run.v1";

function makeStorage(mem,flags){
  return {
    get length(){return mem.size},key:index=>[...mem.keys()][index]??null,
    getItem(name){if(flags.failRead)throw new Error("storage blocked");return mem.has(name)?mem.get(name):null},
    setItem(name,value){if(flags.failWrite)throw new Error("quota");mem.set(name,String(value))},
    removeItem(name){mem.delete(name)}
  };
}
// Kopia gry w „karcie przeglądarki”. budget ogranicza liczbę przesunięć czasu: po jego wyczerpaniu karta „zamarza” (zamknięcie w trakcie walki).
function openPage(mem,flags={}){
  const nodes=new Map(),listeners={};
  const node=id=>{
    if(!nodes.has(id)){
      const start=initial.get(id)??{classes:[],hidden:false};
      const classes=new Set(start.classes);
      nodes.set(id,{innerHTML:"",textContent:"",value:"",style:{setProperty(){}},dataset:{},hidden:start.hidden,
        classList:{add:name=>classes.add(name),remove:name=>classes.delete(name),contains:name=>classes.has(name),toggle:(name,force)=>force?classes.add(name):classes.delete(name)},
        appendChild(child){child.parentNode=this},prepend(){},replaceChildren(...children){this.children=children},remove(){},
        setAttribute(name,value){this[name]=value},showModal(){this.open=true},close(){this.open=false},focus(){}});
    }
    return nodes.get(id);
  };
  node("gameVersion").dataset.version="1.8.1";node("gameVersion").textContent="Wersja 1.8.1";
  const document={getElementById:node,createElement:()=>({style:{},setAttribute(){},appendChild(){},remove(){}}),
    addEventListener:(type,fn)=>{listeners[type]=fn},visibilityState:"visible"};
  const window={scrollTo(){},addEventListener:(type,fn)=>{listeners[type]=fn}};
  const timers={budget:Infinity};
  const setTimeout=callback=>{if(timers.budget-->0)queueMicrotask(callback);return 0};
  const location={reload(){page.reloaded=true}};
  const fetch=async()=>{throw new Error("offline")};
  const run=factory(document,window,setTimeout,()=>{},makeStorage(mem,flags),fetch,location);
  const page=Object.assign(code=>run(code),{node,listeners,timers,flags,reloaded:false,classes:id=>node(id).classList});
  return page;
}
const hidden=(page,id)=>page.classes(id).contains("hidden");
async function startRun(page,{arena=true}={}){
  page("$('startPlay').onclick()");
  page("$('nickname').value='Tester';confirmName()");
  page("startGame()");
  page("if(state.phase==='subclass')chooseSubclass(subclassesFor(state.classId)[0])");
  assert.equal(page("state.phase"),"main");
  if(arena)page("changeLocation('arena')");
  await tick();
}
const stored=mem=>JSON.parse(mem.get(key));
const storedPayload=mem=>JSON.parse(stored(mem).payload);
async function finishBattle(page){
  for(let i=0;i<5000&&page("state.phase")==="combat";i++)await tick();
  assert.notEqual(page("state.phase"),"combat","battle finished");
}
const finalSnapshot=page=>page("saveBuildPayload()");

(async()=>{
  // 1. Bez zapisu: brak przycisku Kontynuuj, nowa gra bez potwierdzenia.
  {
    const mem=new Map(),page=openPage(mem);
    assert.equal(page("$('startContinue').hidden"),true,"no save, no continue button");
    assert.match(html,/id="startContinue"[^>]*>Kontynuuj grę</);
    assert.match(html,/id="startPlay">Rozpocznij nową grę</);
    assert.match(html,/id="startGlobalRanking">Ranking globalny</);
    page("$('startPlay').onclick()");
    assert.equal(page("state.phase"),"name");
    assert.ok(hidden(page,"newGameConfirm"),"no confirmation without an existing save");
    assert.equal(mem.has(key),false,"nothing saved before the character exists");
  }

  // 2. Odświeżenie przed walką: pełny stan wraca bez zmian, ranking pozostaje poza zapisem.
  let preFight;
  {
    const mem=new Map(),page=openPage(mem);
    await startRun(page);
    assert.ok(mem.has(key),"autosave after the subclass choice");
    assert.deepEqual(Object.keys(stored(mem)).sort(),["app","owner","payload","revision","saveId","savedAt","schema","sum","version"]);
    assert.equal(stored(mem).version,"1.8.1");
    assert.equal(stored(mem).schema,1);
    // Różne operacje: przelosowanie sklepu, zakup, plecak, dwuręczna broń, trwałe klucze efektów.
    page("state.gold=500;render()");
    page("reroll()");
    const offered=page("state.offers.findIndex(item=>!item.potion&&shopPrice(item)<=state.gold)");
    page(`buy(${offered})`);
    const two=page("baseItems.find(item=>item.two&&item.slot==='weapon').id");
    page(`state.gear.left=state.gear.right={...baseItems.find(item=>item.id==='${two}')};effectGearKey(state.gear.left);render()`);
    page("state.effectRunUses.set('player:item:test:gear:7:eff',2);state.effectRunTotals.set('cap',3);state.skillRewardKeys.add('quest:x');state.questStates.q1='accepted';render()");
    await tick();
    const before=finalSnapshot(page),shop=page("JSON.stringify(state.offers)"),rerolls=page("state.rerollsUsed");
    assert.equal(before,stored(mem).payload,"autosaved after each operation");
    preFight=new Map(mem);

    const next=openPage(mem);
    assert.equal(next("$('startContinue').hidden"),false,"continue is available");
    assert.match(next("$('startSaveNote').textContent"),/Tester/);
    assert.equal(next("continueSavedGame()"),true);
    assert.equal(next("state.phase"),"main");
    assert.ok(hidden(next,"startScreen"));
    assert.equal(finalSnapshot(next),before,"identical state, shop, rolls, wheels and RNG after refresh");
    assert.equal(next("JSON.stringify(state.offers)"),shop);
    assert.equal(next("state.rerollsUsed"),rerolls);
    assert.ok(next("state.gear.left===state.gear.right&&state.gear.left.two"),"two-handed weapon keeps one identity");
    assert.equal(next("effectGearKey(state.gear.left)"),page("effectGearKey(state.gear.left)"),"item ids used by persistent effect keys survive");
    assert.equal(next("state.effectRunUses.get('player:item:test:gear:7:eff')"),2);
    assert.ok(next("state.skillRewardKeys.has('quest:x')&&state.questStates.q1==='accepted'&&Object.getPrototypeOf(state.questStates)===null"));
    assert.ok(next("state.skillRanks.general instanceof Map&&state.skillRanks.subclass instanceof Map"));
    // Odświeżenie nie daje darmowych przelosowań ani innego losowania: ta sama sekwencja co bez odświeżenia.
    page("state.gold=500;reroll()");
    next("state.gold=500;reroll()");
    assert.equal(next("JSON.stringify(state.offers)"),page("JSON.stringify(state.offers)"),"RNG state is saved");
    assert.equal(next("state.rerollsUsed"),page("state.rerollsUsed"));
  }

  // 3. Odświeżenie podczas walki: wznowienie tej samej walki, brak powrotu do przygotowań i podwójnych nagród.
  {
    const mem=new Map(),original=openPage(mem);
    await startRun(original);
    // Dużo losowości (krytyki, unik wroga) i długa walka, żeby seed naprawdę decydował o przebiegu.
    original("state.gold=40;state.gear.helmet={id:'test-crit',name:'Test',slot:'helmet',rarity:'common',crit:45,armor:30,hp:400};state.enemy={...state.enemy,hp:240,skill:'dodge',power:35};state.enemyHp=240;state.hp=state.max=1;render();state.hp=state.max");
    await tick();
    const prepared=finalSnapshot(original);
    const goldBefore=original("state.gold"),expBefore=original("state.exp"),winsBefore=original("state.wins");
    const fight=original("fight()");
    // Zapis sprzed starcia powstaje synchronicznie, przed pierwszym atakiem.
    assert.equal(original("state.phase"),"combat");
    assert.ok(Number.isInteger(storedPayload(mem).battle.seed),"battle seed is saved before the first strike");
    assert.equal(storedPayload(mem).state.phase,"main","pre-battle state is stored");
    const startSave=new Map(mem);
    await fight;
    await finishBattle(original);
    assert.equal(original("state.phase"),"result");
    const reference=finalSnapshot(original);
    assert.equal(storedPayload(mem).battle,null,"result replaces the pre-battle snapshot");
    assert.equal(storedPayload(mem).state.phase,"result");

    for(const budget of [0,1,3,6]){
      const interrupted=new Map(startSave);
      const frozen=openPage(interrupted);
      frozen.timers.budget=budget;
      assert.equal(frozen("continueSavedGame()"),true);
      await tick();
      assert.equal(frozen("state.phase"),"combat","resumed straight into the battle");
      assert.ok(hidden(frozen,"startScreen"));
      assert.ok(frozen.classes("main").contains("hidden"),"preparation screen stays closed");
      assert.equal(frozen("buy(0)"),undefined,"cannot shop during the battle");
      assert.equal(frozen("reroll()"),undefined);
      assert.equal(storedPayload(interrupted).state.phase,"main","still the pre-battle snapshot");
      const again=openPage(interrupted);      // zamknięcie karty w trakcie walki i ponowne otwarcie
      assert.equal(again("continueSavedGame()"),true);
      await finishBattle(again);
      assert.equal(finalSnapshot(again),reference,"resumed battle ends identically (budget "+budget+")");
      assert.equal(again("state.gold")+0,original("state.gold"));
      assert.equal(again("state.wins"),winsBefore+1,"win counted once");
      // Kolejne odświeżenia po rozstrzygnięciu nie liczą nagród drugi raz.
      const third=openPage(interrupted);
      assert.equal(third("continueSavedGame()"),true);
      assert.equal(third("state.phase"),"result");
      assert.equal(third("state.gold"),original("state.gold"));
      assert.equal(third("state.exp"),original("state.exp"));
      assert.equal(finalSnapshot(third),reference);
    }
    assert.ok(original("state.exp")>expBefore||original("state.level")>1,"experience was granted");
    assert.notEqual(original("state.gold"),goldBefore);
    assert.notEqual(reference,prepared);
  }

  // 4. Po zwycięstwie: ekran wyniku wraca, „Dalej” przechodzi do następnej rundy i zapisuje ją.
  {
    const mem=new Map(),page=openPage(mem);
    await startRun(page);
    await page("fight()");
    assert.equal(page("state.phase"),"result");
    const next=openPage(mem);
    next("continueSavedGame()");
    assert.equal(next("state.phase"),"result");
    assert.ok(!hidden(next,"combat")&&hidden(next,"startScreen"));
    assert.equal(next("$('outcome').textContent"),"ZWYCIĘSTWO");
    assert.ok(!hidden(next,"continue"),"continue button after refresh");
    assert.match(next("$('report').innerHTML"),/Zdobyte złoto/);
    assert.equal(next("nextRound()"),true);
    await tick();
    const round=next("state.round");
    assert.equal(round,2);
    assert.equal(storedPayload(mem).state.round,2);
    assert.equal(storedPayload(mem).result,null);
    const afterRound=openPage(mem);
    afterRound("continueSavedGame()");
    assert.equal(afterRound("state.round"),2);
    assert.equal(afterRound("state.phase"),"main");
    assert.equal(afterRound("JSON.stringify(state.offers)"),next("JSON.stringify(state.offers)"));
    assert.equal(afterRound("state.enemy.id"),next("state.enemy.id"));
  }

  // 5. Po awansie: poziom, punkty obu kół i okno awansu wracają dokładnie raz.
  {
    const mem=new Map(),page=openPage(mem);
    await startRun(page);
    page("state.exp=xpNeed()-1;render()");
    await tick();
    const before=page("totalSkillPoints()");
    await page("fight()");
    assert.equal(page("state.level"),2);
    assert.ok(page("totalSkillPoints()")>before,"points granted for the level");
    assert.ok(page("$('levelUpDialog').open"));
    assert.equal(storedPayload(mem).levelUp,true);
    const pools=page("JSON.stringify(state.skillPoints)");
    const next=openPage(mem);
    next("continueSavedGame()");
    assert.equal(next("state.level"),2);
    assert.equal(next("JSON.stringify(state.skillPoints)"),pools);
    assert.ok(next("$('levelUpDialog').open"),"level-up window returns after refresh");
    next("closeLevelUp()");
    await tick();
    assert.equal(storedPayload(mem).levelUp,false);
    const again=openPage(mem);
    again("continueSavedGame()");
    assert.equal(again("Boolean($('levelUpDialog').open)"),false,"shown only once");
    assert.equal(again("JSON.stringify(state.skillPoints)"),pools);
    // Wydane punkty i rangi przeżywają odświeżenie.
    const spent=again("(()=>{const buy=skillPurchases()[0];if(!buy)return null;unlockSkill(buy.node.id,buy.pool);return buy.node.id})()");
    await tick();
    const withSkill=openPage(mem);
    withSkill("continueSavedGame()");
    if(spent)assert.ok(withSkill(`[...state.skillRanks.general,...state.skillRanks.subclass].some(([id])=>id==='${spent}')`),"unlocked skill persists");
    assert.equal(finalSnapshot(withSkill),finalSnapshot(again));
  }

  // 6. Po śmierci: zapis się kończy, wynik trafia do kolejki rankingu, nie ma „Kontynuuj”.
  {
    const mem=new Map(),page=openPage(mem);
    await startRun(page);
    page("state.hp=1;state.enemy={...state.enemy,damage:9999,hp:9999,armor:9999};state.enemyHp=9999;render()");
    await tick();
    await page("fight()");
    assert.equal(page("state.phase"),"dead");
    assert.equal(mem.has(key),false,"active save ended on death");
    assert.ok([...mem.keys()].some(name=>name.startsWith("iron-fury.global-score.v1.")),"score waits in the unsent queue");
    assert.ok(!hidden(page,"gameOver"));
    const next=openPage(mem);
    assert.equal(next("$('startContinue').hidden"),true);
    assert.ok([...mem.keys()].some(name=>name.startsWith("iron-fury.global-score.v1.")),"queue survives a refresh");
    // Śmierć zapisana, ale nieukończona (np. zamknięta karta przed wysłaniem): wynik jest dopisany do kolejki raz.
    const crash=new Map(),crashPage=openPage(crash);
    await startRun(crashPage);
    crashPage("state.hp=1;state.enemy={...state.enemy,damage:9999,hp:9999,armor:9999};state.enemyHp=9999;render()");
    await tick();
    crashPage("finishScore=()=>{}");              // symuluje przerwanie tuż po zapisie wyniku walki
    await crashPage("fight()");
    assert.equal(storedPayload(crash).state.phase,"dead");
    const settled=openPage(crash);
    assert.equal(crash.has(key),false);
    assert.equal([...crash.keys()].filter(name=>name.startsWith("iron-fury.global-score.v1.")).length,1,"score queued exactly once");
    assert.equal(settled("$('startContinue').hidden"),true);
  }

  // 7. Potwierdzenie porzucenia i uszkodzone zapisy.
  {
    const mem=new Map(),page=openPage(mem);
    await startRun(page);
    const good=new Map(mem);
    const next=openPage(mem);
    next("$('startPlay').onclick()");
    assert.ok(!hidden(next,"newGameConfirm"),"existing run needs confirmation");
    assert.equal(next("state.phase"),"start");
    next("$('newGameCancel').onclick()");
    assert.ok(hidden(next,"newGameConfirm")&&mem.has(key),"cancel keeps the run");
    next("$('startPlay').onclick();$('newGameConfirmYes').onclick()");
    assert.equal(mem.has(key),false,"confirmation drops the run");
    assert.equal(next("state.phase"),"name");

    const raw=good.get(key),env=JSON.parse(raw);
    const bad={
      "invalid JSON":"{\"app\":",
      "garbage":"[1,2,3]",
      "tampered payload":JSON.stringify({...env,payload:env.payload.replace("\"gold\":","\"gold\":9")}),
      "unknown class":(()=>{const p=JSON.parse(env.payload);p.state.classId="nobody";const payload=JSON.stringify(p);return JSON.stringify({...env,payload,sum:openPage(new Map())("saveHash")(payload)})})(),
      "battle without seed":(()=>{const p=JSON.parse(env.payload);p.battle={};const payload=JSON.stringify(p);return JSON.stringify({...env,payload,sum:openPage(new Map())("saveHash")(payload)})})()
    };
    for(const [name,value] of Object.entries(bad)){
      const broken=new Map([[key,value]]),pageBad=openPage(broken);
      assert.equal(pageBad("$('startContinue').hidden"),true,name+": no continue");
      assert.match(pageBad("$('startSaveNote').textContent"),/uszkodzony/,name);
      assert.equal(pageBad("continueSavedGame()"),false,name);
      assert.equal(pageBad("state.phase"),"start");
      pageBad("$('startPlay').onclick()");
      assert.ok(!hidden(pageBad,"newGameConfirm"),name+": confirmation before dropping");
      pageBad("$('newGameConfirmYes').onclick()");
      assert.equal(broken.has(key),false,name+": broken save removed");
      assert.equal(pageBad("state.phase"),"name");
    }
  }

  // 8. Inna wersja gry lub schematu: zapis jest zablokowany, ale nie kasowany bez zgody.
  {
    const mem=new Map(),page=openPage(mem);
    await startRun(page);
    for(const patch of [{version:"1.7.0"},{schema:2}]){
      const modified=new Map([[key,JSON.stringify({...stored(mem),...patch})]]);
      const next=openPage(modified);
      assert.equal(next("$('startContinue').hidden"),true,JSON.stringify(patch));
      assert.equal(next("continueSavedGame()"),false);
      assert.match(next("$('startSaveNote').textContent"),patch.version?/wersji 1\.7\.0/:/format/);
      assert.equal(modified.has(key),true,"kept until the player confirms");
      assert.equal(next("state.phase"),"start");
    }
  }

  // 9. Błędy pamięci przeglądarki.
  {
    const blocked=new Map(),page=openPage(blocked,{failRead:true,failWrite:true});
    assert.match(page("$('startSaveNote').textContent"),/Pamięć przeglądarki jest niedostępna/);
    await startRun(page);
    assert.ok(!hidden(page,"saveWarning"),"warning when progress cannot be saved");
    await page("fight()");
    assert.equal(page("state.phase"),"result","game keeps working without storage");
    // Zapis przestaje się udawać tylko na czas awarii; po naprawie pamięci ostrzeżenie znika.
    const mem=new Map(),flaky=openPage(mem);
    await startRun(flaky);
    flaky.flags.failWrite=true;
    flaky("state.gold+=1;render()");await tick();
    assert.ok(!hidden(flaky,"saveWarning"));
    flaky.flags.failWrite=false;
    flaky("state.gold+=1;render()");await tick();
    assert.ok(hidden(flaky,"saveWarning"));
    assert.equal(storedPayload(mem).state.gold,flaky("state.gold"));
  }

  // 9b. Rodzaje błędów zapisu: pamięć, serializacja, kontrola stanu i rozmiar. Ostatni poprawny zapis zostaje nietknięty,
  // a po usunięciu przyczyny kolejny zapis go zastępuje i ostrzeżenie znika.
  {
    const mem=new Map(),page=openPage(mem);
    await startRun(page);
    const good=mem.get(key),text=()=>page("$('saveWarning').textContent");
    const expectFailure=async(label,breakIt,repair,pattern)=>{
      page(breakIt);page("render()");await tick();
      assert.ok(!hidden(page,"saveWarning"),label+": warning shown");
      assert.match(text(),pattern,label+": message names the cause");
      assert.equal(mem.get(key),good,label+": last good save untouched");
      page(repair);page("render()");await tick();
      assert.ok(hidden(page,"saveWarning"),label+": warning cleared after repair");
      assert.equal(page("saveInspectPayload(saveBuildPayload()).error"),undefined);
    };
    await expectFailure("non-finite number","state.goldCarry=NaN","state.goldCarry=0",/dane, których nie da się zapisać/);
    assert.match(page("saveLastFailure===null?'ok':'bad'"),/ok/);
    // Stan, którego nie dałoby się wczytać (np. brak koła umiejętności), nie nadpisuje zapisu.
    const good2=mem.get(key);
    page("globalThis.__sr=state.skillRanks;state.skillRanks=null;persist()");await tick();
    assert.match(text(),/nie przeszedł kontroli/);
    assert.equal(mem.get(key),good2,"invalid state does not overwrite the save");
    page("state.skillRanks=globalThis.__sr;persist()");await tick();
    assert.ok(hidden(page,"saveWarning"));
    // Funkcja lub pętla odwołań w stanie to błąd serializacji z nazwą pola.
    const good3=mem.get(key);
    page("state.questStates.loop=state.questStates;render()");await tick();
    assert.equal(mem.get(key),good3);
    assert.match(page("saveLastFailure.detail"),/state\.questStates/);
    page("delete state.questStates.loop;render()");await tick();
    assert.ok(hidden(page,"saveWarning"));
    // Za duży zapis.
    const good4=mem.get(key);
    page("state.questStates.big='x'.repeat(saveMaxPayload);render()");await tick();
    assert.match(text(),/zbyt duży/);
    assert.equal(mem.get(key),good4);
    page("delete state.questStates.big;render()");await tick();
    // Pełna pamięć: komunikat o pamięci i zachowany zapis.
    const good5=mem.get(key);
    page.flags.failWrite=true;
    page("state.gold+=1;render()");await tick();
    assert.match(text(),/pamięć przeglądarki jest niedostępna lub pełna/);
    assert.equal(mem.get(key),good5);
    page.flags.failWrite=false;
    // Po tych awariach odświeżenie wczytuje ostatni poprawny zapis.
    page("state.gold+=1;render()");await tick();
    const refreshed=openPage(mem);
    assert.equal(refreshed("continueSavedGame()"),true);
    assert.equal(refreshed("state.gold"),page("state.gold"));
  }

  // 10. Wiele kart: zapis ma jednego właściciela, druga karta jest blokowana.
  {
    const mem=new Map(),first=openPage(mem);
    await startRun(first);
    const second=openPage(mem);
    assert.equal(second("continueSavedGame()"),true,"the second tab takes the run over");
    const revision=stored(mem).revision;
    first("state.gold+=5;render()");await tick();
    assert.ok(!hidden(first,"saveConflict"),"older tab is locked");
    assert.equal(stored(mem).revision,revision,"locked tab does not overwrite the save");
    assert.equal(storedPayload(mem).state.gold,second("state.gold"));
    first("$('saveConflictReload').onclick()");
    assert.ok(first.reloaded);
    // Zdarzenie storage blokuje kartę od razu, także gdy nic nie zmienia stanu.
    const third=openPage(mem);
    second("state.gold+=1;render()");await tick();
    third("continueSavedGame()");
    second.listeners.storage({key});
    assert.ok(!hidden(second,"saveConflict"));
    // Porzucenie gry w jednej karcie blokuje drugą.
    const fourth=openPage(mem);
    fourth("$('startPlay').onclick();$('newGameConfirmYes').onclick()");
    third.listeners.storage({key});
    assert.ok(!hidden(third,"saveConflict"),"run abandoned elsewhere");
    third("state.gold+=1;render()");await tick();
    assert.equal(mem.has(key),false,"abandoned run is not recreated by the old tab");
    // Równoległa nowa gra i start z istniejącym zapisem nie nadpisują się.
    const a=openPage(new Map(mem)),shared=new Map(),b=openPage(shared),c=openPage(shared);
    c("$('startPlay').onclick()");
    await startRun(b);
    c("$('nickname').value='Inny';confirmName();startGame();if(state.phase==='subclass')chooseSubclass(subclassesFor(state.classId)[0])");
    await tick();
    assert.ok(!hidden(c,"saveConflict"),"new run cannot overwrite another tab's save");
    assert.equal(storedPayload(shared).state.nickname,"Tester");
    void a;
  }

  // 11. Zablokowana karta w trakcie walki przerywa walkę i nie zapisuje wyniku.
  {
    const mem=new Map(),first=openPage(mem);
    await startRun(first);
    first.timers.budget=5;
    first("fight()");
    const second=openPage(mem);
    second("continueSavedGame()");
    first.timers.budget=Infinity;
    first.listeners.storage({key});
    assert.ok(!hidden(first,"saveConflict"));
    await finishBattle(second);
    assert.equal(storedPayload(mem).state.phase,"result");
  }

  // 12. Menu w grze: powrót do startu zachowuje jedyny zapis, ranking nie zmienia postępu, nowa gra wymaga TAK.
  {
    const mem=new Map(),page=openPage(mem);
    assert.equal(page("$('gameMenuButton').hidden"),true,"no menu before a run");
    await startRun(page);
    assert.equal(page("$('gameMenuButton').hidden"),false,"menu button during a run");
    page("state.gold+=7;render()");
    page("openGameMenu()");
    assert.ok(!hidden(page,"gameMenu"));
    const raw=mem.get(key);
    page("$('gameMenuRanking').onclick()");
    assert.ok(!hidden(page,"rankingSelect"));
    page("$('closeRanking').onclick()");
    page("$('gameMenuResume').onclick()");
    assert.ok(hidden(page,"gameMenu"));
    assert.equal(mem.get(key),raw,"ranking and menu leave the save untouched");
    const snapshot=finalSnapshot(page);
    page("openGameMenu();$('gameMenuStart').onclick()");
    assert.equal(page("state.phase"),"start");
    assert.equal(mem.get(key),raw,"going to the start screen keeps the same save, no checkpoint");
    assert.equal([...mem.keys()].filter(name=>name.includes("run")||name.includes("save")).length,1,"only one save key");
    assert.equal(page("$('startContinue').hidden"),false);
    assert.equal(page("$('gameMenuButton').hidden"),true);
    page("$('startContinue').onclick()");
    assert.equal(finalSnapshot(page),snapshot,"continue restores the same state");
    assert.equal(stored(mem).revision,JSON.parse(raw).revision+1,"continue only claims the same save");
    // Kolejne operacje nadpisują ten sam zapis; po powrocie do startu nie wraca nic starszego.
    page("state.gold+=5;render()");await tick();
    const latest=storedPayload(mem).state.gold;
    page("openGameMenu();$('gameMenuStart').onclick();$('startContinue').onclick()");
    assert.equal(page("state.gold"),latest);
    assert.equal(storedPayload(mem).state.gold,latest);
    // Nowa gra z menu: NIE nic nie zmienia, TAK usuwa zapis bez wysyłania wyniku.
    page("openGameMenu();$('gameMenuNew').onclick()");
    assert.ok(!hidden(page,"newGameConfirm"));
    assert.equal(page("$('newGameConfirmText').textContent"),"Czy na pewno chcesz porzucić bieżącą rozgrywkę i rozpocząć grę od nowa? Dotychczasowy postęp zostanie bezpowrotnie utracony.");
    const before=mem.get(key);
    page("$('newGameCancel').onclick()");
    assert.ok(hidden(page,"newGameConfirm")&&mem.get(key)===before&&page("state.phase")==="main");
    page("$('gameMenuNew').onclick();$('newGameConfirmYes').onclick()");
    assert.equal(mem.has(key),false);
    assert.equal(page("state.phase"),"name");
    assert.ok(hidden(page,"gameMenu")&&hidden(page,"newGameConfirm"));
    assert.equal([...mem.keys()].filter(name=>name.startsWith("iron-fury.global-score")).length,0,"abandoning sends no score");
    page("$('nickname').value='Drugi';confirmName();startGame();if(state.phase==='subclass')chooseSubclass(subclassesFor(state.classId)[0])");
    await tick();
    assert.equal(storedPayload(mem).state.nickname,"Drugi");
    // Menu jest zablokowane w walce.
    page("changeLocation('arena')");
    await tick();
    page.timers.budget=2;
    page("fight()");
    assert.equal(page("state.phase"),"combat");
    assert.equal(page("$('gameMenuButton').hidden"),true,"menu button hidden in battle");
    page("openGameMenu()");
    assert.ok(hidden(page,"gameMenu"),"menu cannot open in battle");
    page("leaveToStart()");
    assert.equal(page("state.phase"),"combat","cannot leave to start in battle");
    assert.equal(storedPayload(mem).state.phase,"main");
    assert.ok(Number.isInteger(storedPayload(mem).battle.seed));
  }

  console.log("PASS: autozapis i kontynuacja: przed walką, w walce, po zwycięstwie, awansie i śmierci, uszkodzone zapisy, wersje, pamięć i wiele kart");
})().catch(error=>{console.error(error);process.exitCode=1});
