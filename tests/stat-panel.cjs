// Panel statystyk postaci musi zgadzać się z silnikiem walki (wspólny kalkulator battleStat) na prawdziwych danych.
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const root=path.resolve(__dirname,"..");
const html=fs.readFileSync(path.join(root,"index.html"),"utf8");
const scripts=[...html.matchAll(/<script src="([^"?]+)/g)].map(match=>fs.readFileSync(path.join(root,match[1]),"utf8"));
const nodes=new Map();
function element(){
  return {value:"",textContent:"",innerHTML:"",style:{setProperty(){}},dataset:{},classList:{add(){},remove(){},toggle(){}},
    setAttribute(){},appendChild(child){this.textContent+=child.textContent},prepend(){},replaceChildren(){this.textContent=""},focus(){},remove(){}};
}
const doc={createElement:element,getElementById(id){if(!nodes.has(id))nodes.set(id,element());return nodes.get(id)}};
const test=new Function("document","window","setTimeout","clearTimeout","localStorage","assert",scripts.join("\n")+`
return (async()=>{
addLog=()=>{};
const keys=["armor","dmg","speed","critD","regen","healOnHit","damageReflect","armorPenetration"];
const foe={id:"test",name:"Cel",hp:1000,damage:10,category:1,art:"bat",gold:0,armor:0,skill:"none"};
function setup(classId,subclassId,pool,ids,own={}){
  state=fresh();
  Object.assign(state,{classId,subclassId,location:"arena",phase:"main",enemy:{...foe},enemyHp:1000,gold:0});
  for(const id of ids)state.skillRanks[pool].set(id,1);
  // Statystyki bazowe ustawiamy ręcznie; premie z umiejętności dolicza kalkulator (nie recalc).
  Object.assign(state,own);
}
// Silnik: te same wartości po starcie walki (bez zdarzeń, które jeszcze nie zaszły).
function engineStats(){
  beginBattleEffects(battleReport());
  const values=Object.fromEntries(keys.map(key=>[key,battleStat("player",key)]));
  values.dmg=num(values.dmg*(1+battleStat("player","attackDamageBonus")/100));
  battleEffects=null;
  return values;
}
function parity(label){
  const panel=playerStatSummary();
  assert.equal(battleEffects,null,"podgląd nie zostawia kontekstu walki");
  const before=JSON.stringify([state.hp,state.gold,state.permanentEffects]);
  const engine=engineStats();
  for(const key of keys)assert.equal(key==="speed"?panel.speed:panel[key],engine[key],label+": "+key);
  assert.equal(before,JSON.stringify([state.hp,state.gold,state.permanentEffects]));
  return panel;
}

// Hartowana stal: 18 pancerza i 3 bazowego odbicia → 7,5 (25% pancerza, limit 5).
setup("barbarian","berserk","general",["og-hartowana-stal"],{armor:18,damageReflect:3});
assert.equal(playerStatSummary().damageReflect,7.5);
assert.equal(parity("Hartowana stal").armor,18);
// Odbicie reaguje od razu na zmianę pancerza; limit +5.
state.armor=8;assert.equal(playerStatSummary().damageReflect,5);
state.armor=100;assert.equal(playerStatSummary().damageReflect,8);

// Najemnik i Złota zbroja: +1 za każde 10 zł, limit +5; aktualizacja natychmiast po zmianie złota.
setup("barbarian","berserk","general",["og-najemnik","og-zlota-zbroja"],{armor:2,dmg:10});
for(const [gold,bonus] of [[0,0],[9,0],[10,1],[35,3],[50,5],[500,5]]){
  state.gold=gold;
  const panel=parity("złoto "+gold);
  assert.equal(panel.dmg,10+bonus);assert.equal(panel.armor,2+bonus);
}

// Brutalna siła (+3 DMG, +2 przebicia), Siła w cierpieniu (+30% obrażeń), Krwawa przemiana (+20% regeneracji do leczenia przy trafieniu, regeneracja ×0,6).
// Premie bezpośrednie wchodzą do state przez recalc, więc porównujemy z bazą klasy i podklasy.
function baseOf(subclassId){setup("barbarian",subclassId,"subclass",[]);recalc();return {dmg:state.dmg,pen:state.armorPenetration,regen:state.regen}}
const base=baseOf("berserk");
setup("barbarian","berserk","subclass",["brutalna-sila"]);recalc();
assert.equal(playerStatSummary().dmg,num(base.dmg+3));assert.equal(playerStatSummary().armorPenetration,base.pen+2);
parity("Brutalna siła");
setup("barbarian","berserk","subclass",["brutalna-sila","sila-w-cierpieniu"]);recalc();
assert.equal(playerStatSummary().dmg,num((base.dmg+3)*1.3),"(DMG + 3) × 1,3");
parity("Siła w cierpieniu");
setup("barbarian","berserk","subclass",["krwawa-przemiana"]);recalc();state.regen=10;state.healOnHit=0;
const blood=parity("Krwawa przemiana");
assert.equal(blood.regen,6,"regeneracja spada do 60%");assert.equal(blood.healOnHit,2,"leczenie przy trafieniu +20% regeneracji");
for(let i=0;i<3;i++){const again=parity("Krwawa przemiana");assert.equal(again.regen,6);assert.equal(again.healOnHit,2)}

// Krwawa przemiana: zmiana wyposażenia (regeneracja), odblokowanie, zapis i wczytanie oraz rozliczenie po walce.
{
  setup("barbarian","berserk","subclass",[],{regen:20,healOnHit:2});
  let p=parity("bez umiejętności");assert.equal(p.regen,20);assert.equal(p.healOnHit,2);
  state.skillRanks.subclass.set("krwawa-przemiana",1);
  p=parity("po odblokowaniu");assert.equal(p.regen,12);assert.equal(p.healOnHit,6);
  state.regen=26.66;
  p=parity("zmiana wyposażenia");assert.equal(p.regen,num(26.66*.6));assert.equal(p.healOnHit,num(2+26.66*.2));
  state.regen=20;
  const restored=saveRestoreState(JSON.parse(JSON.stringify(saveEncodeState())));
  const before=playerStatSummary();state=restored;
  p=parity("po wczytaniu");assert.equal(p.regen,before.regen);assert.equal(p.healOnHit,before.healOnHit);
  state.hp=50;state.max=100;
  beginBattleEffects(battleReport());battleEffects.ended=true;
  assert.equal(battleStat("player","regen"),12,"regeneracja po zwycięstwie zgodna z panelem");
  assert.equal(battleStat("player","regen"),12,"powtórne odczyty są identyczne");
  battleEffects=null;
  state.skillRanks.subclass.delete("krwawa-przemiana");
  p=parity("po usunięciu umiejętności");assert.equal(p.regen,20);
}

// Bez umiejętności panel równa się statystykom bazowym.
setup("barbarian","berserk","subclass",[]);recalc();
assert.equal(playerStatSummary().dmg,base.dmg);
// Efekty bojowe bez kumulacji nie są doliczane (Rage, Wielki gniew, Nieustępliwość, Stalowa determinacja).
setup("barbarian","berserk","subclass",["brutalna-sila","nieokielznana-furia"]);recalc();
assert.equal(playerStatSummary().dmg,num(base.dmg+3));
console.log("stat-panel: ok");
})()`);
test(doc,{},()=>0,()=>{},{getItem:()=>null,setItem(){},removeItem(){}},assert).catch(e=>{console.error(e);process.exit(1)});
