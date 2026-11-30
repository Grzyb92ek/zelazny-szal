// Mechaniki przygotowane pod ogólne koło umiejętności: unik, rangi efektów, ekonomia, złoto, ogłuszenie i kumulacje.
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
  damageReduction:0,attackDamageBonus:0,blockChance:0,blockPower:0,dodgeChance:0,shopDiscount:0,shopRerolls:0,maxHpPercent:0};
function reset(player=[],enemy=[],own={},foe={}){
  state=fresh();
  Object.assign(state,stats,{location:"arena",phase:"combat",enemyHp:100,gold:0,
    enemy:{id:"test",name:"Cel",hp:100,damage:10,category:1,art:"bat",gold:0,armor:0,skill:"none",...foe}},own);
  logs.length=0;
  const report=battleReport();
  battleEffects=createEffectContext({player:player.map(source),enemy:enemy.map(source)},report);
  return report;
}
const never=()=>0.999,always=()=>0;

// Unik jako statystyka: limit 75%, brak rzutu przy 0%, dotyczy obu stron, po uniku można wykonać dodatkowy atak.
{
  let calls=0;
  let r=reset();
  playerStrike(r,()=>{calls++;return 0.5});
  assert.equal(r.hits,1,"bez statystyki unik nie występuje");
  assert.equal(calls,1,"przy 0% uniku zużywany jest tylko rzut krytyka");
  r=reset([],[],{},{dodgeChance:50});
  playerStrike(r,()=>0.4);
  assert.equal(r.hits,0,"przeciwnik unika ze statystyki");
  assert.ok(logs.some(line=>line.includes("unik")));
  r=reset([],[],{},{dodgeChance:50});
  playerStrike(r,()=>0.6);
  assert.equal(r.hits,1);
  r=reset([],[],{},{dodgeChance:100});
  assert.equal(limitedStat("enemy","dodgeChance"),statLimits.dodgeChance);
  assert.equal(statLimits.dodgeChance,75);
  playerStrike(r,()=>0.8);
  assert.equal(r.hits,1,"limit 75% pozostawia 25% trafień");
  r=reset([],[],{dodgeChance:50});
  const hp=state.hp;
  enemyStrike(r,()=>0.4);
  assert.equal(state.hp,hp,"gracz unika ataku ze statystyki");
  r=reset([configured("po-uniku","onDodge","extraAttack")],[],{dodgeChance:50});
  enemyStrike(r,()=>0.4);
  assert.equal(battleEffects.extra.length,1,"dodatkowy atak po udanym uniku");
  r=reset([configured("po-uniku","onDodge","extraAttack")],[],{dodgeChance:50});
  enemyStrike(r,()=>0.6);
  assert.equal(battleEffects.extra.length,0,"bez uniku nie ma dodatkowego ataku");
}

// Procentowe ignorowanie pancerza przy krytyku.
{
  const piercing=configured("rozcinanie","beforeAttackDamage","ignoreArmorPercent",{value:50,criticalOnly:true});
  let r=reset([piercing],[],{crit:100,critD:100,dmg:20},{armor:10});
  playerStrike(r,always);
  assert.equal(r.dealt,15,"krytyk ignoruje połowę pancerza");
  r=reset([piercing],[],{crit:0,dmg:20},{armor:10});
  playerStrike(r,never);
  assert.equal(r.dealt,10,"zwykłe trafienie nie ignoruje pancerza");
  r=reset([piercing,{...piercing,id:"drugie"}],[],{crit:100,critD:100,dmg:20},{armor:10});
  playerStrike(r,always);
  assert.equal(r.dealt,17.5,"ignorowanie łączy się multiplikatywnie");
  r=reset([{...piercing,value:100}],[],{crit:100,critD:100,dmg:20},{armor:10});
  playerStrike(r,always);
  assert.equal(r.dealt,20);
}

// Zdarzenie po ogłuszeniu osłabia przeciwnika.
{
  const stun=configured("ogl","onHit","skipAttack",{target:"opponent"});
  const weaken=configured("oslab","onStun","stat",{target:"opponent",stat:"dmg",value:-3,duration:"battle"});
  const r=reset([stun,weaken],[],{crit:0});
  assert.equal(battleStat("enemy","dmg"),10);
  playerStrike(r,never);
  assert.equal(battleEffects.skips.enemy,1);
  assert.equal(battleStat("enemy","dmg"),7,"ogłuszenie zmniejsza obrażenia przeciwnika");
  const none=reset([weaken],[],{crit:0});
  playerStrike(none,never);
  assert.equal(battleStat("enemy","dmg"),10,"bez ogłuszenia zdarzenie nie występuje");
}

// Premia ze złota: próg, krok i limit.
{
  const bonus=configured("zlotnik","whileCondition","statFromGold",{stat:"dmg",value:1,goldStep:50,goldMin:100,totalCap:3});
  reset([bonus]);
  const dmgAt=gold=>{state.gold=gold;return battleStat("player","dmg")};
  assert.equal(dmgAt(90),10);
  assert.equal(dmgAt(149),10);
  assert.equal(dmgAt(150),11);
  assert.equal(dmgAt(200),12);
  assert.equal(dmgAt(10000),13,"limit premii");
  const half=configured("polowa","whileCondition","statFromGold",{stat:"crit",value:.5,conditionTarget:"self",conditionUnit:"percent",conditionValue:50,conditionAbove:true});
  reset([half],[],{hp:100,gold:200});
  assert.equal(battleStat("player","crit"),1);
  state.hp=40;
  assert.equal(battleStat("player","crit"),0,"warunek HP nadal działa");
}

// Dodatkowa nagroda zależna od złota sprzed rozliczenia nagród.
{
  const bonus=configured("procent","onVictory","goldFromGold",{value:10,goldMin:100,totalCap:25});
  const settle=gold=>{reset([bonus],[],{gold});battleVictoryEffects(true);return [state.gold,battleEndEffects()]};
  assert.deepEqual(settle(50),[50,0]);
  assert.deepEqual(settle(100),[110,10]);
  assert.deepEqual(settle(200),[220,20]);
  assert.deepEqual(settle(1000),[1025,25],"limit dodatkowej nagrody");
  reset([bonus],[],{gold:300});
  battleVictoryEffects(false);
  assert.equal(state.gold,300,"porażka nie daje nagrody");
  const doubled=configured("podwojenie","onVictory","scaleReward",{value:2,chance:100});
  reset([bonus,doubled],[],{gold:300});
  battleVictoryEffects(true);
  assert.equal(battleEffects.rewardScale,2);
  assert.equal(battleEndEffects(),25,"nagroda ze złota jest liczona przed rozliczeniem nagród");
}

// Odsetki: podstawa to złoto sprzed nagród, a dodatek bez mnożników jest doliczany po mnożnikach i nie przekracza limitu.
{
  const interest=(extra={})=>({id:"odsetki",name:"Odsetki",trigger:"onVictory",action:"goldFromGold",target:"self",value:10,totalCap:5,...extra});
  const luck={id:"szczescie",name:"Szczęście",trigger:"onVictory",action:"scaleReward",target:"self",value:2,chance:100};
  const effectCount=effectCatalog.effects.length,assignments=effectCatalog.assignments.length;
  const settle=(gold,effects)=>{
    effectCatalog.effects.length=effectCount;effectCatalog.assignments.length=assignments;
    for(const effect of effects){effectCatalog.effects.push(effect);effectCatalog.assignments.push({kind:"class",sourceId:fresh().classId,effectId:effect.id})}
    state=fresh();
    Object.assign(state,stats,{location:"arena",phase:"combat",gold,dmg:1000,hp:1000,max:1000,
      enemy:{id:"test",name:"Cel",hp:10,damage:1,category:1,art:"bat",gold:20,armor:0,skill:"none"}});
    state.enemyHp=10;
    const r=battleReport();
    const steps=battleSteps(r,()=>true,{random:()=>0.5});
    while(!steps.next().done);
    assert.equal(state.gold-gold,r.reward,"zmiana złota równa nagrodzie");
    return r.reward-gold*0;
  };
  try{
    for(const gold of [0,10,50,100]){
      const bonus=Math.min(5,Math.floor(gold*.1));
      assert.equal(settle(gold,[interest({unscaledReward:true})]),20+bonus,"odsetki bez mnożnika: "+gold);
      assert.equal(settle(gold,[interest({unscaledReward:true}),luck]),40+bonus,"odsetki po mnożniku: "+gold);
      assert.ok(settle(gold,[interest({unscaledReward:true}),luck])-40<=5,"limit odsetek");
      assert.equal(settle(gold,[interest(),luck]),2*(20+bonus),"bez oznaczenia dodatek podlega mnożnikom (stare zasady)");
      assert.equal(settle(gold,[{id:"stale",name:"S",trigger:"onVictory",action:"gold",target:"self",value:3,unscaledReward:true},luck]),43);
    }
  }finally{
    effectCatalog.effects.length=effectCount;effectCatalog.assignments.length=assignments;state=fresh();
  }
}

// Zniżka na zakupy i dodatkowe przelosowania sklepu.
{
  reset();
  const item={cost:10};
  const base=shopPrice(item);
  assert.equal(base,Math.round(10*shopCatalog.buyMultiplier));
  state.shopDiscount=20;
  assert.equal(shopPrice(item),Math.max(1,Math.round(base*.8)));
  state.shopDiscount=500;
  assert.equal(shopPrice(item),Math.max(1,Math.round(base*(1-statLimits.shopDiscount/100))),"limit zniżki");
  assert.equal(shopPrice({cost:0}),0,"darmowy przedmiot pozostaje darmowy");
  state.shopDiscount=0;
  const before=totalRerolls();
  assert.equal(before,shopCatalog.rerolls);
  state.shopRerolls=2;
  assert.equal(totalRerolls(),before+2);
  state.shopRerolls=999;
  assert.equal(totalRerolls(),before+statLimits.shopRerolls);
  state.shopRerolls=2;state.rerollsUsed=before+1;
  assert.equal(remainingRerolls(),1);
  state.rerollsUsed=0;
  battleEffects=null;
}

// Rangi węzłów: modyfikatory i efekty rosną liniowo, a efekt pozostaje jedną instancją.
{
  const heal=configured("rs-wartosc","onHit","heal",{value:2,rankScale:"value",healPercent:undefined});
  const chance=configured("rs-szansa","onHit","extraAttack",{chance:20,rankScale:"chance"});
  const multiplier=configured("rs-mnoznik","onAttack","scaleAttack",{value:1.1,rankScale:"value"});
  const plain=configured("rs-brak","onHit","heal",{value:2});
  const percent=configured("rs-pancerz","beforeAttackDamage","ignoreArmorPercent",{value:40,rankScale:"value"});
  const effects=[heal,chance,multiplier,plain,percent];
  assert.equal(scaleEffectForRank(heal,1),heal);
  assert.equal(scaleEffectForRank(heal,3).value,6);
  assert.equal(scaleEffectForRank(chance,3).chance,60);
  assert.equal(scaleEffectForRank(chance,9).chance,100);
  assert.equal(scaleEffectForRank(multiplier,3).value,1.3);
  assert.equal(scaleEffectForRank(plain,3).value,2);
  assert.equal(scaleEffectForRank(percent,3).value,100);
  assert.equal(scaleEffectForRank({...heal,rankScale:undefined},3).value,2);
  const node={id:"rs",name:"Rangi",icon:"x",description:"",image:"",cost:1,level:1,x:0,y:-150,ringId:"r1",requireMode:"all",maxRank:3,
    modifiers:{maxHpPercent:10,dodgeChance:3,shopDiscount:5,shopRerolls:1},effects:effects.map(effect=>effect.id)};
  const wheel={id:"rs-wheel",name:"Test",rings:[{id:"r1",radius:150}],nodes:[node],links:[{from:"center",to:"rs"}]};
  const catalogEffects=effectCatalog.effects.length,wheels=skillCatalog.wheels.length,general=skillCatalog.settings.generalWheelId;
  effectCatalog.effects.push(...effects);
  skillCatalog.wheels.push(wheel);
  skillCatalog.settings.generalWheelId="rs-wheel";
  try{
    reset();
    recalc();
    const base=state.max;
    state.skillRanks.general.set("rs",2);
    recalc();
    assert.equal(state.max,num(base*1.2),"maksymalne HP rosną procentowo razy ranga");
    assert.equal(state.dodgeChance,6);
    assert.equal(state.shopDiscount,10);
    assert.equal(state.shopRerolls,2);
    const owned=playerEquipmentEffects().filter(({source})=>source==="skill:rs-wheel/rs");
    assert.equal(owned.length,effects.length,"każdy efekt występuje raz niezależnie od rangi");
    const byId=Object.fromEntries(owned.map(({effect})=>[effect.id,effect]));
    assert.equal(byId["rs-wartosc"].value,4);
    assert.equal(byId["rs-szansa"].chance,40);
    assert.equal(byId["rs-mnoznik"].value,1.2);
    assert.equal(byId["rs-brak"].value,2);
    assert.equal(byId["rs-pancerz"].value,80);
    state.skillRanks.general.set("rs",3);
    assert.equal(playerEquipmentEffects().find(({effect})=>effect.id==="rs-wartosc").effect.value,6);
    assert.equal(effectCatalog.effects.find(effect=>effect.id==="rs-wartosc").value,2,"katalog pozostaje nietknięty");
    // Jedna aktywacja i jeden rzut na walkę, mimo rangi 3.
    state.hp=50;
    reset([],[],{hp:50});
    state.skillRanks.general.set("rs",3);
    beginBattleEffects(battleReport());
    const instances=battleEffects.instances.player.filter(({source})=>source==="skill:rs-wheel/rs");
    assert.equal(instances.length,effects.length);
    battleEffects=null;
    assert.match(skillTooltip(node,[heal],1,1),/Efekt na następnej randze: .*4/);
    assert.match(skillTooltip(node,[heal],3,null),/Maksymalna ranga/);
  }finally{
    effectCatalog.effects.length=catalogEffects;skillCatalog.wheels.length=wheels;skillCatalog.settings.generalWheelId=general;
    state=fresh();
  }
}

// Mechaniki istniejące wcześniej, używane przez ogólne koło: leczenie, kumulacje, limity i jednorazowe progi.
{
  let r=reset([configured("lecz-blok","onBlock","heal",{value:4})],[],{hp:50,blockChance:100},{damage:10});
  enemyStrike(r,always);
  assert.equal(state.hp,49,"blok: 10 obrażeń, siła 50%, potem +4 HP");
  r=reset([configured("lecz-krytyk","onCrit","heal",{value:5})],[],{hp:50,crit:100});
  playerStrike(r,always);
  assert.equal(state.hp,55);

  const chance=configured("szansa","onHit","stat",{stat:"crit",value:10,stack:true,maxStacks:0,totalCap:30,nonCriticalOnly:true,clearOn:"onCrit",duration:"battle"});
  r=reset([chance]);
  for(let i=0;i<5;i++)playerStrike(r,never);
  assert.equal(battleStat("player","crit"),30,"kumulacja krytyka z limitem");
  playerStrike(r,always);
  assert.equal(r.crits,1);
  assert.equal(battleStat("player","crit"),0,"krytyk resetuje kumulację");

  const every=configured("co-trzecie","onHit","stat",{stat:"dmg",value:2,every:3,stack:true,maxStacks:0,duration:"battle"});
  r=reset([every]);
  for(let i=0;i<7;i++)playerStrike(r,never);
  assert.equal(battleStat("player","dmg"),14,"premia co trzecie trafienie");

  const finisher=configured("dobijanie","onAttack","scaleAttack",{value:2,conditionTarget:"opponent",conditionUnit:"percent",conditionValue:30,conditionStrict:true});
  r=reset([finisher]);state.enemyHp=20;
  playerStrike(r,never);
  assert.equal(r.dealt,20);
  r=reset([finisher]);state.enemyHp=40;
  playerStrike(r,never);
  assert.equal(r.dealt,10);

  const rescue=configured("ratunek","onDamaged","healPercent",{value:20,hitOnly:true,nonLethalOnly:true,limit:1,
    conditionTarget:"self",conditionUnit:"percent",conditionValue:50,conditionStrict:true,conditionCrossing:true});
  r=reset([rescue],[],{hp:60},{damage:15});
  enemyStrike(r,never);
  assert.equal(state.hp,65,"jednorazowe leczenie po przekroczeniu progu");
  enemyStrike(r,never);
  assert.equal(state.hp,50,"limit jednego użycia");

  const turns=configured("tury","onTurnStart","stat",{stat:"dmg",value:5,duration:"turns",turns:2,limit:1});
  r=reset([turns]);
  startEffectTurn("player");
  assert.equal(battleStat("player","dmg"),15);
  endEffectTurn("player");
  assert.equal(battleStat("player","dmg"),15,"premia trwa drugą turę");
  startEffectTurn("player");endEffectTurn("player");
  assert.equal(battleStat("player","dmg"),10,"premia wygasa po własnych turach");
  battleEffects=null;
}

// Ogólne koło: wiele pierścieni, połączenia boczne, wymagane rangi i alternatywne ścieżki.
{
  const rings=Array.from({length:7},(_,index)=>({id:"r"+index,radius:150+index*100}));
  const wheel={id:"big",name:"Duże",rings,nodes:[
    {id:"a",maxRank:3,requireMode:"all"},{id:"b",maxRank:1,requireMode:"all"},{id:"c",maxRank:1,requireMode:"all"},
    {id:"d",maxRank:1,requireMode:"any"},{id:"e",maxRank:2,requireMode:"all"}
  ].map(node=>({cost:1,level:1,...node})),links:[
    {from:"center",to:"a"},{from:"center",to:"b"},{from:"a",to:"c",minRank:3},{from:"b",to:"c",minRank:1},
    {from:"b",to:"d"},{from:"c",to:"d"},{from:"c",to:"e"},{from:"d",to:"e"}
  ]};
  const statuses=ranks=>skillStatus(wheel,new Map(Object.entries(ranks)),{points:99,level:99});
  assert.equal(wheel.rings.length,7);
  assert.equal(statuses({}).get("c").status,"locked","wymaga ścieżki");
  assert.equal(statuses({a:1}).get("c").status,"locked","boczne połączenie wymaga rangi 3");
  assert.equal(statuses({a:3}).get("c").status,"locked","wszystkie poprzedniki są wymagane");
  assert.equal(statuses({a:3,b:1}).get("c").status,"available");
  assert.equal(statuses({b:1,d:1}).get("d").status,"maxed","alternatywna ścieżka ANY");
  assert.equal(statuses({b:1}).get("d").status,"available","wystarcza jeden poprzednik w trybie ANY");
  assert.equal(statuses({d:1}).get("d").status,"locked","ranga bez drogi od centrum nie liczy się");
  assert.equal(skillLinkState({from:"a",to:"c",minRank:3},id=>statuses({a:2,b:1}).get(id)),"locked");
  assert.equal(skillLinkState({from:"a",to:"c",minRank:3},id=>statuses({a:3,b:1}).get(id)),"open");
}
console.log("PASS: unik, ignorowanie pancerza, ogłuszenie, złoto, ekonomia, rangi efektów, kumulacje i duże koło");
})();
`);
test(doc,{scrollTo(){}},callback=>{queueMicrotask(callback);return 0},()=>{},
  {getItem(){return null},setItem(){}},assert).catch(error=>{console.error(error);process.exitCode=1});
