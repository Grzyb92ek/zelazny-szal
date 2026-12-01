// Mechaniki pod umiejętności Berserka: Siła w cierpieniu, Krwawa przemiana, Okrzyk bojowy, Rage i Wielki gniew (bez zawartości koła).
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const root=path.resolve(__dirname,"..");
const html=fs.readFileSync(path.join(root,"index.html"),"utf8");
const scripts=[...html.matchAll(/<script src="([^"?]+)/g)].map(match=>fs.readFileSync(path.join(root,match[1]),"utf8"));
const nodes=new Map();
function element(){
  return {
    value:"",textContent:"",innerHTML:"",style:{setProperty(){}},dataset:{},classList:{add(){},remove(){},toggle(){}},
    setAttribute(){},appendChild(child){this.textContent+=child.textContent},prepend(){},replaceChildren(){this.textContent=""},focus(){},remove(){}
  };
}
const doc={
  createElement:element,
  getElementById(id){if(!nodes.has(id))nodes.set(id,element());return nodes.get(id)}
};

const test=new Function("document","window","setTimeout","clearTimeout","localStorage","assert",scripts.join("\n")+`
return (async()=>{
const logs=[];
addLog=line=>logs.push(line);
const configured=(id,trigger,action,fields={})=>({id,name:id,trigger,action,target:"self",...fields});
const source=effect=>({effect,key:effect.id,stackKey:effect.id});
const stats={hp:100,max:100,dmg:10,armor:0,crit:0,critD:150,critFloor:0,speed:1,healOnHit:0,damageReflect:0,armorPenetration:0,
  damageReduction:0,attackDamageBonus:0,blockChance:0,blockPower:0,dodgeChance:0,shopDiscount:0,shopRerolls:0,maxHpPercent:0,damageTaken:0,regen:0};
function reset(player=[],enemy=[],own={},foe={}){
  state=fresh();
  Object.assign(state,stats,{location:"arena",phase:"combat",enemyHp:100,gold:0,
    enemy:{id:"test",name:"Cel",hp:100,damage:10,category:1,art:"bat",gold:0,armor:0,skill:"none",...foe}},own);
  logs.length=0;
  const report=battleReport();
  battleEffects=createEffectContext({player:player.map(source),enemy:enemy.map(source)},report);
  return report;
}
const never=()=>0.999;
const rage=(fields={})=>configured("rage","onDamaged","stat",{stat:"speed",value:.05,duration:"attacks",attacks:3,stack:true,maxStacks:5,sharedDuration:true,...fields});
const independentRage=()=>rage({sharedDuration:undefined});
const bigRage=[configured("wielki-gniew-premia","whileCondition","amplifyStat",{stat:"speed",value:100,sourceEffectId:"rage"}),
  configured("wielki-gniew-obrazenia","onDamaged","damagePerStack",{stat:"speed",value:1,sourceEffectId:"rage"})];
const dance=()=>configured("taniec-ostrzy","onHit","stat",{stat:"speed",value:.05,duration:"battle",stack:true,maxStacks:5});
const speedOf=()=>num(battleStat("player","speed"));
const layersOf=()=>battleEffects.layers.filter(layer=>layer.stat==="speed");

// Siła w cierpieniu: +30% zadawanych i +10% otrzymywanych obrażeń; bez damageTaken redukcja pozostaje bez zmian.
{
  let r=reset([],[],{attackDamageBonus:30,damageTaken:10});
  playerStrike(r,never);
  assert.equal(r.dealt,13,"+30% zadawanych obrażeń");
  r=reset([],[],{attackDamageBonus:30,damageTaken:10});
  enemyStrike(r,never);
  assert.equal(state.hp,89,"+10% otrzymywanych obrażeń");
  r=reset([],[],{damageReduction:20,damageTaken:10});
  enemyStrike(r,never);
  assert.equal(state.hp,num(100-8.8),"redukcja i zwiększenie otrzymywanych obrażeń łączą się multiplikatywnie");
  reset([],[],{damageReduction:20});
  assert.equal(incomingDamageReduction("player"),20,"bez damageTaken wynik się nie zmienia");
  r=reset([configured("cierpienie","onBattleStart","stat",{stat:"damageTaken",value:10,duration:"battle"})]);
  emitBattleEffect("player","onBattleStart");
  enemyStrike(r,never);
  assert.equal(state.hp,89,"damageTaken działa także jako efekt");
  reset([],[],{damageTaken:10});
  assert.equal(dealEffectDamage("player","enemy",10),true);
  assert.equal(state.hp,89,"obrażenia z efektów też uwzględniają damageTaken");
}

// Krwawa przemiana: 10% regeneracji zamienia się na leczenie przy trafieniu i znika z regeneracji.
{
  const convert=configured("krwawa","whileCondition","statFromStat",{stat:"healOnHit",sourceStat:"regen",value:10,consumeSource:true});
  reset([convert],[],{regen:20});
  assert.equal(battleStat("player","healOnHit"),2);
  assert.equal(battleStat("player","regen"),18,"konwertowana wartość jest odjęta od regeneracji");
  reset([convert],[],{regen:20,healOnHit:5});
  assert.equal(battleStat("player","healOnHit"),7,"premia dodaje się do istniejącego leczenia");
  reset([convert],[],{regen:20});
  battleEffects.layers.push({side:"player",owner:"player",key:"x",stat:"regen",value:10,until:Infinity,name:"premia"});
  assert.equal(battleStat("player","healOnHit"),3,"aktualne modyfikatory regeneracji są uwzględnione");
  assert.equal(battleStat("player","regen"),27);
  assert.equal(num(battleStat("player","healOnHit")+battleStat("player","regen")),30,"suma nie jest naliczana podwójnie");
  battleEffects.ended=true;
  assert.equal(battleStat("player","regen"),27,"po rozstrzygnięciu walki regeneracja nadal jest pomniejszona");
  const r=reset([convert],[],{regen:20,hp:50});
  playerStrike(r,never);
  assert.equal(state.hp,52,"leczenie przy trafieniu pochodzi z konwersji");
  reset([],[],{regen:20});
  assert.equal(battleStat("player","regen"),20,"bez efektu regeneracja bez zmian");
  const text=generateEffectDescription(convert);
  assert.ok(text.includes("amieniasz 10% leczenia po zwycięstwie na leczenie po trafieniu"),text);
}

// Krwawa przemiana z niezależnym kosztem: +20% R do leczenia przy trafieniu, regeneracja = 60% R, obie z tego samego R.
{
  const convert=configured("krwawa2","whileCondition","statFromStat",{stat:"healOnHit",sourceStat:"regen",value:20,consumeSource:true,sourceCost:40});
  reset([convert],[],{regen:20,healOnHit:2});
  assert.equal(battleStat("player","healOnHit"),6,"2 + 20% z 20");
  assert.equal(battleStat("player","regen"),12,"60% z 20");
  for(let i=0;i<5;i++){
    assert.equal(battleStat("player","regen"),12,"powtórne przeliczenie daje ten sam wynik");
    assert.equal(battleStat("player","healOnHit"),6);
  }
  reset([convert],[],{regen:20,healOnHit:2});
  battleEffects.layers.push({side:"player",owner:"player",key:"x",stat:"regen",value:10,until:Infinity,name:"premia"});
  assert.equal(battleStat("player","healOnHit"),8,"R = 30: 2 + 6");
  assert.equal(battleStat("player","regen"),18,"R = 30: 60%");
  reset([convert],[],{regen:3.33,healOnHit:0});
  assert.equal(battleStat("player","healOnHit"),num(3.33*.2),"wartości ułamkowe zgodnie z silnikiem");
  assert.equal(battleStat("player","regen"),num(3.33*.6));
  battleEffects.ended=true;
  assert.equal(battleStat("player","regen"),num(3.33*.6),"po rozstrzygnięciu walki regeneracja pozostaje pomniejszona");
  const text=generateEffectDescription(convert);
  assert.ok(text.includes("odajesz 20%")&&text.includes("tracisz 40%"),text);
  // Zgodność wsteczna: bez sourceCost koszt równa się wartości.
  const old=configured("stara","whileCondition","statFromStat",{stat:"healOnHit",sourceStat:"regen",value:10,consumeSource:true});
  reset([old],[],{regen:20});
  assert.equal(battleStat("player","regen"),18);
}

// Okrzyk bojowy: jednorazowo na starcie ogłusza na 3 ataki niezależnie od szybkości; zwykłe ogłuszenie pomija jeden atak.
{
  const cry=configured("okrzyk","onBattleStart","skipAttack",{target:"opponent",skips:3,feedbackText:"OKRZYK"});
  let r=reset([cry]);
  const cues=[];
  battleEffects.runtime={view:{cue:(...args)=>cues.push(args)}};
  emitBattleEffect("player","onBattleStart");
  assert.equal(battleEffects.skips.enemy,3);
  assert.equal(cues.length,1,"jedno zdarzenie wizualne");
  assert.equal(cues[0][0],"battleCry");assert.equal(cues[0][1],"player");assert.equal(cues[0][2].text,"OKRZYK");
  assert.equal(cues[0][2].remaining,3,"zdarzenie niesie liczbę pomijanych ataków przeciwnika");
  const hp=state.hp;
  for(let index=0;index<3;index++)enemyStrike(r,never);
  assert.equal(state.hp,hp,"trzy ataki pominięte");
  enemyStrike(r,never);
  assert.equal(state.hp,hp-10,"czwarty atak trafia");
  r=reset([cry],[],{},{speed:3});
  emitBattleEffect("player","onBattleStart");
  assert.equal(battleEffects.skips.enemy,3);
  assert.equal(attackBudget(0,3).attacks,3);
  for(let index=0;index<3;index++)battleStrike("enemy",r);
  assert.equal(state.hp,100,"szybki przeciwnik traci pierwsze trzy ataki");
  assert.equal(battleEffects.skips.enemy,0);
  reset([configured("stun","onHit","skipAttack",{target:"opponent"})]);
  emitBattleEffect("player","onHit",{damage:1});
  assert.equal(battleEffects.skips.enemy,1,"dotychczasowe ogłuszenie pomija jeden atak");
  reset([cry]);
  emitBattleEffect("player","onBattleStart");emitBattleEffect("player","onBattleStart");
  assert.equal(battleEffects.skips.enemy,6,"ponowne ogłuszenie dolicza ataki");
  emitBattleEffect("player","onBattleStart");emitBattleEffect("player","onBattleStart");
  assert.equal(battleEffects.skips.enemy,maxEffectAttacks,"licznik ma limit ochronny");
  assert.equal(generateEffectDescription(cry),"Na początku walki ogłusza przeciwnika, powodując pominięcie jego następnych 3 ataków.");
  assert.equal(generateEffectDescription({...cry,skips:undefined}),"Na początku walki ogłusza przeciwnika, powodując pominięcie jego następnego ataku.");
}

// Rage: +0,05 szybkości na kumulację (do 5), wspólny licznik 3 własnych ataków odświeżany każdą aktywacją.
{
  let r=reset([rage()]);
  const cues=[];
  battleEffects.runtime={view:{cue:(...args)=>cues.push(args)}};
  assert.equal(speedOf(),1);
  battleStrike("enemy",r);
  assert.equal(speedOf(),1.05,"jedna kumulacja po otrzymaniu obrażeń");
  assert.equal(cues.length,1);
  assert.equal(cues[0][0],"rage");assert.equal(cues[0][1],"player");assert.equal(cues[0][2].stacks,1);
  assert.equal(cues[0][2].bonus,.05,"zdarzenie niesie premię szybkości");
  battleStrike("player",r);
  battleStrike("enemy",r);
  assert.deepEqual(layersOf().map(layer=>layer.untilAttack),[4,4],"wspólny licznik: druga aktywacja odświeżyła pierwszą kumulację");
  assert.equal(speedOf(),1.1);
  battleStrike("player",r);battleStrike("player",r);
  assert.equal(speedOf(),1.1,"po dwóch atakach obie kumulacje nadal działają");
  battleStrike("player",r);
  assert.equal(speedOf(),1,"wszystkie kumulacje wygasły jednocześnie po trzecim ataku");
  assert.equal(layersOf().length,0);
  // Pełny limit: kolejne aktywacje nie zwiększają liczby kumulacji, ale odświeżają wspólny licznik do 3 ataków.
  r=reset([rage()],[],{hp:1000,max:1000});
  for(let index=0;index<5;index++)battleStrike("enemy",r);
  assert.equal(layersOf().length,5);
  assert.equal(speedOf(),1.25);
  battleStrike("player",r);battleStrike("player",r);
  battleStrike("enemy",r);
  assert.equal(layersOf().length,5,"limit pięciu kumulacji");
  assert.deepEqual(layersOf().map(layer=>layer.untilAttack),Array(5).fill(5),"odświeżenie przy pełnym limicie");
  assert.equal(speedOf(),1.25);
  battleStrike("player",r);battleStrike("player",r);
  assert.equal(speedOf(),1.25,"dwa ataki po odświeżeniu: nadal pięć kumulacji");
  battleStrike("player",r);
  assert.equal(speedOf(),1,"trzeci atak kończy wszystkie kumulacje naraz");
  // Niezależne liczniki pozostają dla efektów bez sharedDuration.
  r=reset([independentRage()]);
  battleStrike("enemy",r);battleStrike("player",r);battleStrike("enemy",r);
  assert.deepEqual(layersOf().map(layer=>layer.untilAttack),[3,4],"niezależne liczniki bez trybu wspólnego");
  battleStrike("player",r);battleStrike("player",r);
  assert.equal(speedOf(),1.05,"pierwsza kumulacja wygasła osobno");
  r=reset([independentRage()],[],{hp:1000,max:1000});
  for(let index=0;index<5;index++)battleStrike("enemy",r);
  battleStrike("player",r);
  const before=layersOf().map(layer=>layer.untilAttack);
  battleStrike("enemy",r);
  assert.deepEqual(layersOf().map(layer=>layer.untilAttack),[...before.slice(1),4],"bez trybu wspólnego nowa kumulacja zastępuje najstarszą");
  // Dwa różne efekty: tryb wspólny nie dotyka licznika drugiego efektu.
  r=reset([rage(),rage({id:"rage-inny",sharedDuration:undefined})],[],{hp:1000,max:1000});
  battleStrike("enemy",r);battleStrike("player",r);battleStrike("enemy",r);
  assert.deepEqual(layersOf().filter(layer=>layer.effect.id==="rage").map(layer=>layer.untilAttack),[4,4]);
  assert.deepEqual(layersOf().filter(layer=>layer.effect.id==="rage-inny").map(layer=>layer.untilAttack),[3,4]);
  r=reset([rage()],[],{dodgeChance:50});
  enemyStrike(r,()=>0.1);
  assert.equal(layersOf().length,0,"unik nie daje Rage");
  r=reset([rage()]);battleStrike("enemy",r);
  r=reset([rage()]);
  assert.equal(layersOf().length,0,"nowa walka zaczyna bez kumulacji");
  const text=generateEffectDescription(rage());
  assert.ok(text.startsWith("Po otrzymaniu obrażeń zwiększasz szybkość ataku o 0,05 na 3 własne ataki."),text);
  assert.ok(text.includes("kumuluje się do 5 razy")&&text.includes("wspólny czas trwania")&&!text.includes("zastępuje najstarszą"),text);
  assert.ok(generateEffectDescription(independentRage()).includes("zastępuje najstarszą"),"opis niezależnych liczników bez zmian");
}

// Rage: źródła aktywacji i zużycie licznika (odbicie, dodatkowe ataki, kontrataki, unik, ogłuszenie, blok).
{
  // Odbicie podczas własnego ataku aktywuje Rage; atak, w którym doszło do odbicia, nie liczy się do 3.
  let r=reset([rage()],[],{},{damageReflect:5,hp:1000});
  state.enemyHp=1000;
  battleEffects.runtime={random:never};
  battleStrike("player",r);
  assert.equal(state.hp,95,"odbicie zadało obrażenia");
  assert.equal(speedOf(),1.05,"odbicie aktywuje Rage");
  assert.deepEqual(layersOf().map(layer=>layer.untilAttack),[4]);
  battleStrike("player",r);
  assert.deepEqual(layersOf().map(layer=>layer.untilAttack),[5,5],"kolejne odbicie dodaje kumulację i odświeża licznik");
  // Dodatkowy atak i kontratak zużywają licznik tak samo jak zwykły atak.
  r=reset([rage()],[],{hp:1000,max:1000});
  battleEffects.runtime={random:never};
  battleStrike("enemy",r);
  battleStrike("player",r,"extra");
  battleStrike("player",r,"counter");
  assert.equal(speedOf(),1.05,"dwa dodatkowe ataki to jeszcze nie trzy");
  battleStrike("player",r);
  assert.equal(speedOf(),1,"dodatkowe ataki i kontrataki zużyły licznik");
  // Ataki przeciwnika nie zużywają licznika gracza.
  r=reset([rage()],[],{hp:1000,max:1000});
  battleStrike("enemy",r);battleStrike("enemy",r,"bonus");battleStrike("enemy",r);
  assert.equal(layersOf().length,3);
  assert.equal(battleEffects.attacks.player,0,"ataki przeciwnika nie liczą się do licznika gracza");
  // Unik przeciwnika: wykonany atak zużywa licznik.
  r=reset([rage()],[],{hp:1000,max:1000},{skill:"dodge",power:100,hp:1000});
  state.enemyHp=1000;
  battleEffects.runtime={random:()=>0.1};
  battleStrike("enemy",r);
  battleStrike("player",r);battleStrike("player",r);
  assert.equal(speedOf(),1.05);
  battleStrike("player",r);
  assert.equal(r.dealt,0,"wszystkie ataki zostały uniknięte");
  assert.equal(speedOf(),1,"atak zakończony unikiem zużywa licznik");
  // Ogłuszenie: pominięty atak nie zużywa licznika.
  r=reset([rage()],[],{hp:1000,max:1000});
  battleEffects.runtime={random:never};
  battleStrike("enemy",r);
  battleEffects.skips.player=2;
  battleStrike("player",r);battleStrike("player",r);
  assert.equal(battleEffects.attacks.player,0,"pominięte ataki nie są liczone");
  assert.equal(speedOf(),1.05,"ogłuszenie nie zużywa licznika Rage");
  battleStrike("player",r);battleStrike("player",r);
  assert.equal(speedOf(),1.05);
  battleStrike("player",r);
  assert.equal(speedOf(),1,"po trzech wykonanych atakach Rage wygasa");
  // Blok: zablokowane trafienie z realnymi obrażeniami aktywuje Rage, całkowicie zablokowane nie.
  r=reset([rage()],[],{blockChance:100,blockPower:50});
  battleEffects.runtime={random:()=>0};
  battleStrike("enemy",r);
  assert.ok(state.hp>90&&state.hp<100,"blok zmniejszył obrażenia, ale część przeszła: "+state.hp);
  assert.equal(speedOf(),1.05,"zablokowane trafienie z obrażeniami aktywuje Rage");
  r=reset([rage()],[],{damageReduction:100});
  battleEffects.runtime={random:()=>0};
  battleStrike("enemy",r);
  assert.equal(state.hp,100,"obrażenia zredukowane do zera");
  assert.equal(speedOf(),1,"brak realnych obrażeń: brak Rage");
  // Komunikaty: licznik kumulacji rośnie do pięciu i pozostaje pięć przy odświeżeniu.
  r=reset([rage()],[],{hp:1000,max:1000});
  const seen=[];battleEffects.runtime={view:{cue:(...args)=>seen.push(args[2].stacks)}};
  for(let index=0;index<7;index++)battleStrike("enemy",r);
  assert.deepEqual(seen,[1,2,3,4,5,5,5],"komunikaty: licznik kumulacji z limitem 5");
}

// Wielki gniew: premia Rage +100% (0,1 na kumulację) i 1 obrażenie za każdą aktywną kumulację, bez rekurencji.
{
  const run=order=>{
    const r=reset(order,[],{hp:1000,max:1000});
    const hp=[];
    for(let index=0;index<7;index++){battleStrike("enemy",r);hp.push(state.hp)}
    return {hp,speed:speedOf(),layers:layersOf().length,received:r.received};
  };
  const forward=run([rage(),...bigRage]);
  assert.deepEqual(forward.hp.slice(0,3),[990,979,967],"1 obrażenie za każdą kumulację sprzed trafienia");
  assert.equal(forward.layers,5,"limit pięciu kumulacji zostaje");
  assert.equal(forward.speed,1.5,"+0,1 na kumulację");
  assert.equal(forward.hp[6],1000-7*10-(0+1+2+3+4+5+5),"dodatkowe obrażenia nie dodają kumulacji");
  assert.deepEqual(run([...bigRage,rage()]),forward,"kolejność efektów nie wpływa na wynik");
  assert.deepEqual(run([rage(),...bigRage]),forward,"deterministyczny wynik");
  const rageOnly=run([rage()]);
  assert.equal(rageOnly.speed,1.25,"bez Wielkiego gniewu premia pozostaje 0,05");
  assert.equal(rageOnly.hp[1],980);
  reset([rage(),...bigRage],[],{hp:1000,max:1000});
  assert.equal(speedOf(),1,"bez kumulacji brak premii");
  let r=reset([rage(),...bigRage],[],{hp:1000,max:1000});
  battleStrike("enemy",r);
  assert.equal(layersOf()[0].value,.05,"wartość warstwy pozostaje bazowa");
  assert.equal(effectiveLayerValue(layersOf()[0]),.1,"wzmocnienie jest liczone przy odczycie");
  r=reset([rage(),...bigRage,configured("przetrwanie","onDamaged","survive",{limit:1})],[],{hp:12,max:100});
  battleStrike("enemy",r);
  battleStrike("enemy",r);
  assert.ok(state.hp>0,"dodatkowe obrażenia nie omijają ochrony przed śmiercią");
  assert.ok(generateEffectDescription(bigRage[0]).includes("umulowane premie do szybkości ataku ze wskazanego efektu są większe o 100%"));
  const damage=generateEffectDescription(bigRage[1]);
  assert.ok(damage.includes("dodatkowo 1 punkt obrażeń za każdą aktywną kumulację")&&damage.includes("nie uruchamiają kolejnych efektów"),damage);
}

// Zdarzenia wizualne nie wpływają na wynik: ta sama walka z widokiem i bez widoku, także z Wielkim gniewem (premia 0,1 na kumulację).
{
  const run=view=>{
    const r=reset([rage(),...bigRage],[],{hp:1000,max:1000},{hp:1000});
    if(view)battleEffects.runtime={view};
    for(let index=0;index<6;index++){battleStrike("enemy",r);battleStrike("player",r)}
    return JSON.stringify([state.hp,state.enemyHp,r.received,r.dealt,speedOf(),layersOf().map(layer=>layer.untilAttack)]);
  };
  const cues=[];
  const withView=run({cue:(...args)=>cues.push(args),stun:()=>{},callout:()=>{}});
  assert.equal(withView,run(null),"widok nie zmienia wyniku");
  assert.equal(withView,run({cue:()=>{throw new Error("błąd animacji")}}),"błąd widoku nie zmienia wyniku");
  assert.ok(cues.length>=5);
  assert.ok(cues.every(cue=>cue[0]==="rage"&&cue[2].bonus>0));
  const wrath=reset([rage(),...bigRage],[],{hp:1000,max:1000},{hp:1000});
  const seen=[];battleEffects.runtime={view:{cue:(...args)=>seen.push(args[2])}};
  battleStrike("enemy",wrath);battleStrike("enemy",wrath);
  assert.deepEqual(seen.map(row=>[row.stacks,row.bonus]),[[1,.1],[2,.2]],"z Wielkim gniewem premia 0,1 na kumulację");
}

// Dane gry: pięć węzłów Berserka używa wspólnych efektów z katalogu (bez zakodowanych wyjątków) i działa razem.
{
  const wheel=skillCatalog.wheels.find(row=>row.id==="berserk");
  const ids=["sila-w-cierpieniu","krwawa-przemiana","okrzyk-bojowy","rage","wielki-gniew"];
  const nodes=ids.map(id=>wheel.nodes.find(node=>node.id===id));
  assert.ok(nodes.every(Boolean),"pięć nowych węzłów w kole Berserka");
  const real=id=>{const effect=effectCatalog.effects.find(row=>row.id===id);assert.ok(effect,id);return effect};
  const fromNodes=nodes.flatMap(node=>node.effects.map(real));
  assert.equal(fromNodes.length,5,"Krwawa przemiana, Okrzyk, Rage, dwa efekty Wielkiego gniewu");
  assert.deepEqual(nodes[0].modifiers,{attackDamageBonus:30,damageTaken:10});
  const r=reset(fromNodes,[],{hp:1000,max:1000,regen:10},{hp:1000,speed:1});
  const cues=[];
  battleEffects.runtime={view:{cue:(...args)=>cues.push([args[0],args[1],args[2].stacks,args[2].bonus,args[2].remaining])}};
  emitBattleEffect("player","onBattleStart");
  const cryConfig=real("berserk-okrzyk-bojowy");
  assert.equal(battleEffects.skips.enemy,cryConfig.skips,"liczba pominięć z konfiguracji efektu");
  for(let index=0;index<cryConfig.skips+5;index++)battleStrike("enemy",r);
  assert.equal(layersOf().filter(layer=>layer.effect.id==="berserk-rage").length,5,"limit pięciu kumulacji");
  assert.equal(real("berserk-rage").sharedDuration,true,"Rage w katalogu ma wspólny czas trwania");
  assert.equal(new Set(layersOf().map(layer=>layer.untilAttack)).size,1,"wszystkie kumulacje Rage z danych gry mają wspólny licznik");
  assert.deepEqual(cues.map(cue=>cue[0]),["battleCry",...Array(5).fill("rage")],"pominięte ataki nie dają Rage; pięć ataków daje pięć zdarzeń");
  assert.deepEqual(cues.slice(1).map(cue=>[cue[2],cue[3]]),[[1,.1],[2,.2],[3,.3],[4,.4],[5,.5]],"Wielki gniew: 0,1 na kumulację");
  assert.equal(cues[0][4],cryConfig.skips,"licznik ogłuszenia z konfiguracji");
  const expected=cryConfig.skips>1?"pominięcie jego następnych "+cryConfig.skips+" ataków":"pominięcie jego następnego ataku";
  assert.ok(generateEffectDescription(cryConfig).includes(expected),expected);
}

// Filtrowanie kumulacji po ID efektu: Wielki gniew działa tylko na Rage, Taniec ostrzy zostaje nietknięty.
{
  const effects=[rage(),...bigRage,dance()];
  const setup=(rageStacks,danceStacks)=>{
    const r=reset(effects,[],{hp:1000,max:1000},{hp:1000});
    state.enemyHp=1000;
    for(let index=0;index<danceStacks;index++)battleStrike("player",r);
    for(let index=0;index<rageStacks;index++)battleStrike("enemy",r);
    return r;
  };
  const rageLayers=()=>layersOf().filter(layer=>layer.effect.id==="rage");
  for(let stacks=0;stacks<=5;stacks++){
    // Rage zbiera się po trafieniach przeciwnika; Taniec po trafieniach gracza, które same wygaszają najstarsze Rage, więc Taniec zbieramy najpierw.
    setup(stacks,0);
    assert.equal(rageLayers().length,stacks);
    assert.equal(speedOf(),num(1+stacks*.1),stacks+" kumulacji Rage: 0,1 na kumulację");
  }
  for(let stacks=0;stacks<=5;stacks++){
    const r=setup(stacks,0);
    const before=state.hp;
    const hits=r.received;
    battleStrike("enemy",r);
    const received=num(r.received-hits);
    assert.equal(received,10+stacks,stacks+" kumulacji Rage: "+stacks+" dodatkowych obrażeń, zero przy braku kumulacji");
    assert.equal(num(before-state.hp),received);
  }
  // Taniec ostrzy działa jednocześnie i nie jest podwajany ani liczony do obrażeń.
  {
    const r=reset([dance(),rage(),...bigRage],[],{hp:1000,max:1000},{hp:1000});
    state.enemyHp=1000;
    for(let index=0;index<5;index++)battleStrike("player",r);
    assert.equal(speedOf(),1.25,"Taniec ostrzy bez Rage: 0,05 na kumulację");
    const hp=state.hp,received=r.received;
    battleStrike("enemy",r);
    assert.equal(r.received-received,10,"zero kumulacji Rage: brak dodatkowych obrażeń mimo kumulacji Tańca");
    assert.equal(speedOf(),1.35,"Taniec 5×0,05 + Rage 1×0,1");
    assert.equal(layersOf().filter(layer=>layer.effect.id==="taniec-ostrzy").length,5,"limit pięciu kumulacji Tańca");
    const danceLayer=layersOf().find(layer=>layer.effect.id==="taniec-ostrzy");
    assert.equal(effectiveLayerValue(danceLayer),.05,"Taniec nie jest wzmacniany");
    // Wygasanie: Rage znika po trzech własnych atakach, Taniec do końca walki.
    for(let index=0;index<2;index++)battleStrike("player",r);
    assert.equal(rageLayers().length,1);
    battleStrike("player",r);
    assert.equal(rageLayers().length,0,"Rage wygasło po trzech atakach");
    assert.equal(speedOf(),1.25,"po wygaśnięciu zostaje tylko Taniec");
    const before=r.received;
    battleStrike("enemy",r);
    assert.equal(r.received-before,10,"po wygaśnięciu Rage brak dodatkowych obrażeń");
    // Pełny limit 5 Rage przy 5 Tańca.
    for(let index=0;index<8;index++)battleStrike("enemy",r);
    assert.equal(rageLayers().length,5,"limit pięciu kumulacji Rage");
    assert.equal(speedOf(),1.75,"5×0,05 + 5×0,1 przy 5 kumulacjach Tańca");
  }
  // Efekt z modyfikatora (prefiks advanced:) jest rozpoznawany po ID bez prefiksu.
  {
    const advanced=configured("advanced:rage","onDamaged","stat",{stat:"speed",value:.05,duration:"attacks",attacks:3,stack:true,maxStacks:5});
    const r=reset([advanced,...bigRage],[],{hp:1000,max:1000});
    battleStrike("enemy",r);
    assert.equal(speedOf(),1.1);
  }
  // Bez filtra mechanika zachowuje się jak dotychczas (wszystkie kumulacje statystyki).
  {
    const r=reset([rage(),dance(),{...bigRage[0],sourceEffectId:undefined}],[],{hp:1000,max:1000},{hp:1000});
    battleStrike("player",r);battleStrike("enemy",r);
    assert.equal(speedOf(),1.2,"bez sourceEffectId wzmacniane są obie kumulacje");
  }
  const text=generateEffectDescription(bigRage[0]);
  assert.ok(text.includes("ze wskazanego efektu"),text);
  assert.ok(generateEffectDescription(bigRage[1]).includes("ze wskazanego efektu"));
}

console.log("PASS: Siła w cierpieniu, Krwawa przemiana, Okrzyk bojowy, Rage i Wielki gniew");
})();
`);
test(doc,{scrollTo(){}},callback=>{queueMicrotask(callback);return 0},()=>{},
  {getItem(){return null},setItem(){}},assert).catch(error=>{console.error(error);process.exitCode=1});

// Walidacja GDS i GDS CLI współdzieli schemat efektów.
const {validateEffectDefinitions}=require("../tools/game-designer/effect-schema.cjs");
const good=[
  {id:"rage",name:"Rage",trigger:"onDamaged",action:"stat",target:"self",stat:"speed",value:.05,duration:"attacks",attacks:3,stack:true,maxStacks:5,feedbackText:"RAGE"},
  {id:"gniew-a",name:"Gniew",trigger:"whileCondition",action:"amplifyStat",target:"self",stat:"speed",value:100},
  {id:"gniew-b",name:"Gniew B",trigger:"onDamaged",action:"damagePerStack",target:"self",stat:"speed",value:1},
  {id:"okrzyk",name:"Okrzyk",trigger:"onBattleStart",action:"skipAttack",target:"opponent",skips:3,feedbackText:"OKRZYK"},
  {id:"przemiana",name:"Przemiana",trigger:"whileCondition",action:"statFromStat",target:"self",stat:"healOnHit",sourceStat:"regen",value:10,consumeSource:true},
  {id:"cierpienie",name:"Cierpienie",trigger:"onBattleStart",action:"stat",target:"self",stat:"damageTaken",value:10,duration:"battle"}
];
assert.deepEqual(validateEffectDefinitions(good),[],"poprawne definicje przechodzą walidację");
const invalid=(row,message)=>assert.ok(validateEffectDefinitions([row]).length,message);
const {attacks,...noAttacks}=good[0];
invalid(noAttacks,"czas w atakach wymaga liczby ataków");
invalid({...good[0],duration:"battle"},"liczba ataków dotyczy czasu w atakach");
invalid({...good[0],attacks:0},"liczba ataków od 1");
invalid({...good[3],skips:9},"limit pomijanych ataków");
invalid({...good[3],skips:0},"minimum pomijanych ataków");
invalid({...good[0],skips:2},"skips tylko dla ogłuszenia");
invalid({...good[4],value:150},"konwersja najwyżej 100%");
assert.deepEqual(validateEffectDefinitions([{...good[4],value:20,sourceCost:40}]),[],"sourceCost przechodzi walidację");
invalid({...good[4],sourceCost:150},"koszt najwyżej 100%");
invalid({...good[3],sourceCost:10},"koszt wymaga przeniesienia wartości");
invalid({...good[4],consumeSource:undefined,sourceCost:10},"koszt wymaga consumeSource");
invalid({...good[2],trigger:"onHit"},"obrażenia za kumulacje wymagają otrzymania obrażeń");
invalid({...good[1],target:"opponent"},"wzmocnienie dotyczy właściciela");
assert.deepEqual(validateEffectDefinitions([{...good[1],sourceEffectId:"rage"},{...good[2],id:"gniew-c",sourceEffectId:"rage"}]),[],"filtr po ID efektu");
invalid({...good[1],sourceEffectId:"Zły ID"},"niepoprawne ID efektu źródłowego");
invalid({...good[0],sourceEffectId:"rage"},"filtr dotyczy tylko wzmocnienia i obrażeń za kumulacje");
// Wspólny czas trwania kumulacji (sharedDuration): tylko z kumulowaniem i czasem w turach lub atakach.
assert.deepEqual(validateEffectDefinitions([{...good[0],sharedDuration:true}]),[],"wspólny czas w atakach");
assert.deepEqual(validateEffectDefinitions([{...good[0],duration:"turns",turns:2,attacks:undefined,sharedDuration:true}].map(row=>JSON.parse(JSON.stringify(row)))),[],"wspólny czas w turach");
invalid({...good[0],sharedDuration:true,stack:false,maxStacks:undefined},"wspólny czas wymaga kumulowania");
invalid({...good[0],sharedDuration:true,duration:"battle",attacks:undefined},"wspólny czas wymaga tur lub ataków");
invalid({...good[0],sharedDuration:"tak"},"sharedDuration jest wartością logiczną");
invalid({...good[3],sharedDuration:true},"sharedDuration nie dotyczy ogłuszenia");
console.log("PASS: walidacja schematu efektów dla nowych mechanik");
