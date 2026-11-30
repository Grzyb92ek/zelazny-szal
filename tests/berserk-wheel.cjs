// Końcowa weryfikacja koła Berserka na prawdziwych danych (data/skills.js, data/effects.js): progi, kroki, sumowanie, dodatkowe ataki i współdziałanie.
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
const doc={createElement:element,getElementById(id){if(!nodes.has(id))nodes.set(id,element());return nodes.get(id)}};

const test=new Function("document","window","setTimeout","clearTimeout","localStorage","assert",scripts.join("\n")+`
return (async()=>{
addLog=()=>{};
const wheel=skillCatalog.wheels.find(row=>row.id==="berserk");
const stats={hp:100,max:100,dmg:100,armor:0,crit:0,critD:150,critFloor:0,speed:1,healOnHit:0,damageReflect:0,armorPenetration:0,
  damageReduction:0,attackDamageBonus:0,blockChance:0,blockPower:0,dodgeChance:0,shopDiscount:0,shopRerolls:0,maxHpPercent:0,damageTaken:0,regen:0};
const never=()=>0.999;
// Gracz z wybranymi węzłami koła Berserka (efekty z prawdziwych danych), statystyki ustawione ręcznie.
function setup(ids,own={},foe={},enemyHp=10000,roll=0.1){
  state=fresh();
  Object.assign(state,stats,{classId:"barbarian",subclassId:"berserk",location:"arena",phase:"combat",enemyHp,gold:0,
    enemy:{id:"test",name:"Cel",hp:10000,damage:100,category:1,art:"bat",gold:0,armor:0,skill:"none",...foe}},own);
  for(const id of ids)state.skillRanks.subclass.set(id,1);
  const report=battleReport();
  battleEffects=createEffectContext({player:ownedSkills().flatMap(({node,wheel,rank})=>definedEffectInstances(node,"skill",wheel.id,rank)),enemy:[]},report);
  battleEffects.runtime={random:()=>roll};
  return report;
}
const dealt=(ids,own,enemyHp,foe)=>{const r=setup(ids,own,foe,enemyHp);playerStrike(r,never);return r.dealt};
const hpOwn=hp=>({hp,max:100});

// Struktura koła: 13 węzłów, każdy nazwany efekt istnieje.
assert.equal(wheel.nodes.length,13);
for(const node of wheel.nodes)for(const id of node.effects)assert.ok(effectCatalog.effects.some(row=>row.id===id),"brak efektu "+id+" w węźle "+node.id);

// Żądza krwi: wszystkie progi i wartości graniczne (HP przeciwnika, max 10000).
{
  const L=["zadza-krwi"];
  for(const [hp,expected] of [[10000,100],[7001,100],[7000,100],[6999,105],[5001,105],[5000,105],[4999,110],[2501,110],[2500,110],[2499,115],[200,115]])
    assert.equal(dealt(L,{},hp),expected,"Żądza krwi przy "+hp+" HP przeciwnika");
  assert.equal(dealt([],{},2000),100,"bez umiejętności brak premii");
}

// Berserkerski szał: od 70% własnego HP, +5% za każde pełne 10 p.p.
{
  const L=["berserkerski-szal"];
  for(const [hp,expected] of [[100,100],[71,100],[70,100],[61,100],[60,105],[50,110],[30,120],[10,130],[1,130]])
    assert.equal(dealt(L,hpOwn(hp)),expected,"Berserkerski szał przy "+hp+"% HP");
}

// Addytywne sumowanie: 20% HP przeciwnika (+15%) i 10% własnego HP (+30%) = +45%.
const both=["zadza-krwi","berserkerski-szal"];
{
  assert.equal(dealt(both,hpOwn(10),2000),145,"+45% addytywnie, nie 1,15 × 1,30 = 149,5");
  assert.equal(dealt(both,hpOwn(100),2000),115,"tylko Żądza krwi");
  assert.equal(dealt(both,hpOwn(10),10000),130,"tylko Berserkerski szał");
  assert.equal(dealt(["berserkerski-szal","zadza-krwi"],hpOwn(10),2000),145,"kolejność nie ma znaczenia");
}

// Współdziałanie z Egzekutorem (×1,25 poniżej 25% HP przeciwnika), Siłą w cierpieniu (+30% obrażeń) i krytykiem.
{
  assert.equal(dealt(["egzekutor"],{},2000),125,"Egzekutor osobno");
  assert.equal(dealt([...both,"egzekutor"],hpOwn(10),2000),181.25,"Egzekutor mnoży pulę +45% (100 × 1,25 × 1,45)");
  assert.equal(dealt([...both,"egzekutor"],hpOwn(10),2600),140,"od 25% HP Egzekutor nie działa; Żądza krwi +10% i Szał +30%");
  assert.equal(dealt([...both,"sila-w-cierpieniu"],{...hpOwn(10),attackDamageBonus:30},2000),188.5,"Siła w cierpieniu (+30%) mnoży pulę HP (100 × 1,3 × 1,45)");
  assert.equal(dealt([...both,"egzekutor","sila-w-cierpieniu"],{...hpOwn(10),attackDamageBonus:30},2000),235.62,"wszystkie trzy współdziałają (100 × 1,25 × 1,3 × 1,45, wynik zaokrąglony przez num)");
  const r=setup(both,{...hpOwn(10),crit:100},{},2000);playerStrike(r,never);
  assert.equal(r.dealt,217,"krytyk ×1,5 po puli");
}

// Nieokiełznana furia: poniżej 30% własnego HP, 25% szansy po trafieniu; brak rekurencji.
{
  const queued=(hp,roll)=>{const r=setup(["nieokielznana-furia"],hpOwn(hp),{},10000,roll);playerStrike(r,never);return battleEffects.extra.length};
  assert.equal(queued(29,0.1),1);
  assert.equal(queued(29,0.249),1);
  assert.equal(queued(29,0.25),0,"rzut równy 25% nie przechodzi");
  assert.equal(queued(30,0.1),0,"dokładnie 30% nie spełnia warunku");
  assert.equal(queued(100,0.1),0);
  const r=setup(["nieokielznana-furia","berserkerski-szal"],hpOwn(29),{},10000,0.1);
  playerStrike(r,never);
  for(const delay of effectAttackSteps(r,()=>true));
  assert.equal(r.hits,2,"jeden dodatkowy atak, bez łańcucha mimo rzutu 10% przy każdym trafieniu");
  assert.equal(battleEffects.extra.length,0);
  assert.equal(r.dealt,240,"dodatkowy atak korzysta z Berserkerskiego szału (+20%)");
  const own=setup(["nieokielznana-furia"],hpOwn(29),{},10000,0.1);
  battleEffects.extraCount.player=maxEffectAttacks;
  playerStrike(own,never);
  assert.equal(battleEffects.extra.length,0,"limit dodatkowych ataków nadal obowiązuje");
}

// Rage i Wielki gniew obok nowych premii: kumulacje szybkości, dodatkowe obrażenia i brak wpływu na pulę premii.
{
  const ids=[...both,"rage","wielki-gniew"];
  const r=setup(ids,{hp:1000,max:1000,speed:1},{hp:100000,damage:10},100000);
  enemyStrike(r,never);
  assert.equal(battleEffects.layers.filter(layer=>layer.stat==="speed").length,1,"Rage nakłada kumulację po otrzymanym trafieniu");
  const before=state.hp;
  enemyStrike(r,never);
  assert.ok(state.hp<before,"gracz nadal otrzymuje obrażenia (w tym z Wielkiego gniewu)");
  const own=setup(ids,hpOwn(10),{},2000);
  playerStrike(own,never);
  assert.equal(own.dealt,145,"Rage i Wielki gniew nie zmieniają puli premii do obrażeń");
}

// Dynamiczne opisy i panel efektów.
{
  const describe=id=>generateEffectDescription(effectCatalog.effects.find(row=>row.id===id));
  assert.equal(describe("berserk-zadza-krwi"),"Zadajesz więcej obrażeń osłabionym przeciwnikom: +5% poniżej 70% jego HP, +10% poniżej 50% jego HP, +15% poniżej 25% jego HP. Obowiązuje najwyższy spełniony próg, a progi się nie sumują.");
  assert.ok(describe("berserkerski-szal").startsWith("Poniżej 70% własnego HP zadajesz o 5% więcej obrażeń za każde pełne 10% utraconego HP"));
  assert.equal(describe("nieokielznana-furia"),"Poniżej 30% HP, po trafieniu wykonujesz dodatkowy atak. Szansa zadziałania to 25%.");
  setup([...both,"nieokielznana-furia"],hpOwn(100));
  document.getElementById("characterEffects").textContent="";
  renderCharacterEffects();
  const panel=document.getElementById("characterEffects").textContent;
  for(const name of ["Żądza krwi","Berserkerski szał","Nieokiełznana furia"])assert.ok(panel.includes(name),"panel efektów: "+name);
}

// Pozostałe umiejętności: modyfikatory i efekty bez zmian.
{
  const expected={"brutalna-sila":{dmg:3,armorPenetration:2},"sila-w-cierpieniu":{attackDamageBonus:30,damageTaken:10}};
  for(const [id,modifiers] of Object.entries(expected))assert.deepEqual(wheel.nodes.find(node=>node.id===id).modifiers,modifiers,id);
  const effectIds={"krwawy-trans":["krwawy-trans"],egzekutor:["egzekutor"],"pogarda-dla-bolu":["pogarda-dla-bolu"],"ostatni-szal":["ostatni-szal"],
    "krwawa-przemiana":["berserk-krwawa-przemiana"],"okrzyk-bojowy":["berserk-okrzyk-bojowy"],rage:["berserk-rage"],
    "wielki-gniew":["berserk-wielki-gniew-1","berserk-wielki-gniew-2"]};
  for(const [id,effects] of Object.entries(effectIds))assert.deepEqual(wheel.nodes.find(node=>node.id===id).effects,effects,id);
}

console.log("PASS: koło Berserka: progi, kroki, sumowanie, furia, współdziałanie, opisy, panel i pozostałe umiejętności");
})();
`);
test(doc,{scrollTo(){}},callback=>{queueMicrotask(callback);return 0},()=>{},
  {getItem(){return null},setItem(){}},assert).catch(error=>{console.error(error);process.exitCode=1});
