// Premie do obrażeń zależne od HP (progi HP przeciwnika, kroki utraconego HP własnego) i warunkowy dodatkowy atak.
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
addLog=()=>{};
const configured=(id,trigger,action,fields={})=>({id,name:id,trigger,action,target:"self",...fields});
const source=effect=>({effect,key:effect.id,stackKey:effect.id});
const stats={hp:100,max:100,dmg:100,armor:0,crit:0,critD:150,critFloor:0,speed:1,healOnHit:0,damageReflect:0,armorPenetration:0,
  damageReduction:0,attackDamageBonus:0,blockChance:0,blockPower:0,dodgeChance:0,shopDiscount:0,shopRerolls:0,maxHpPercent:0,damageTaken:0,regen:0};
function reset(player=[],enemy=[],own={},foe={},enemyHp=10000){
  state=fresh();
  Object.assign(state,stats,{location:"arena",phase:"combat",enemyHp,gold:0,
    enemy:{id:"test",name:"Cel",hp:10000,damage:100,category:1,art:"bat",gold:0,armor:0,skill:"none",...foe}},own);
  const report=battleReport();
  battleEffects=createEffectContext({player:player.map(source),enemy:enemy.map(source)},report);
  battleEffects.runtime={random:()=>0.1};
  return report;
}
const never=()=>0.999;
const tiers=configured("progi","beforeAttackDamage","damageByOpponentHp",{tiers:[{hp:70,bonus:5},{hp:50,bonus:10},{hp:25,bonus:15}]});
const steps=configured("kroki","beforeAttackDamage","damageByOwnHp",{value:5,startPercent:70,stepPercent:10});
const dealt=(player,own={},enemyHp=10000)=>{const r=reset(player,[],own,{},enemyHp);playerStrike(r,never);return r.dealt};

// Mechanika 1: progi HP przeciwnika (max 10000). Progi się nie kumulują, obowiązuje najwyższy spełniony; próg jest ostry.
{
  assert.equal(dealt([]),100,"bez efektu brak premii");
  assert.equal(dealt([],{},500),100,"bez efektu nie ma premii także przy niskim HP");
  assert.equal(dealt([tiers],{},10000),100,"pełne HP");
  assert.equal(dealt([tiers],{},7000),100,"dokładnie 70% nie spełnia progu");
  assert.equal(dealt([tiers],{},6999),105,"tuż poniżej 70%");
  assert.equal(dealt([tiers],{},5000),105,"dokładnie 50% pozostaje przy progu 70%");
  assert.equal(dealt([tiers],{},4999),110,"tuż poniżej 50% (bez sumowania z progiem 70%)");
  assert.equal(dealt([tiers],{},2500),110,"dokładnie 25%");
  assert.equal(dealt([tiers],{},2499),115,"tuż poniżej 25%");
  assert.equal(dealt([tiers],{},200),115,"prawie martwy przeciwnik (2% HP)");
  const unsorted={...tiers,tiers:[{hp:25,bonus:15},{hp:70,bonus:5},{hp:50,bonus:10}]};
  assert.equal(dealt([unsorted],{},4000),110,"kolejność progów nie ma znaczenia");
  assert.equal(damageHpBonus(tiers,0,0),0,"zerowe maks. HP nie psuje obliczeń");
}

// Mechanika 2: kroki utraconego HP własnego (próg 70%, krok 10 p.p., +5% za krok).
{
  const own=hp=>({hp,max:100});
  assert.equal(dealt([steps],own(100)),100,"pełne HP");
  assert.equal(dealt([steps],own(71)),100,"powyżej progu");
  assert.equal(dealt([steps],own(70)),100,"70% HP: 0%");
  assert.equal(dealt([steps],own(61)),100,"niepełny krok nie daje premii");
  assert.equal(dealt([steps],own(60)),105,"60% HP: +5%");
  assert.equal(dealt([steps],own(51)),105,"niepełny drugi krok");
  assert.equal(dealt([steps],own(50)),110,"50% HP: +10%");
  assert.equal(dealt([steps],own(30)),120,"30% HP: +20%");
  assert.equal(dealt([steps],own(10)),130,"10% HP: +30%");
  assert.equal(dealt([steps],own(1)),130,"1% HP: nadal 6 pełnych kroków (+30%)");
  assert.equal(dealt([],own(10)),100,"bez efektu brak premii");
  assert.equal(dealt([steps],{hp:5,max:50}),130,"liczy się procent maks. HP, nie wartość bezwzględna");
}

// Współdziałanie: niezależne źródła sumowane addytywnie, a pula mnoży obrażenia raz.
{
  const both=[tiers,steps];
  assert.equal(dealt(both,{hp:10,max:100},2000),145,"20% HP przeciwnika (+15%) i 10% HP gracza (+30%) dają +45%");
  assert.equal(dealt(both,{hp:100,max:100},2000),115,"samo źródło przeciwnika działa bez drugiego");
  assert.equal(dealt(both,{hp:10,max:100},10000),130,"samo źródło własne działa bez drugiego");
  assert.equal(dealt(both,{hp:100,max:100},10000),100,"żadne źródło nie jest aktywne");
  assert.equal(dealt([steps,tiers],{hp:10,max:100},2000),145,"kolejność efektów nie wpływa na wynik");
  assert.equal(dealt([...both,configured("podwojenie","onAttack","scaleAttack",{value:2})],{hp:10,max:100},2000),290,"mnożnik ataku ×2 i premia +45%");
  assert.equal(dealt(both,{hp:10,max:100,attackDamageBonus:20},2000),174,"statystyka premii do obrażeń mnoży pulę HP");
  const crit=reset(both,[],{hp:10,max:100,crit:100},{},2000);
  playerStrike(crit,never);
  assert.equal(crit.dealt,217,"trafienie krytyczne ×1,5 liczone po puli premii (145 × 1,5, zaokrąglone w dół)");
  const conditional=configured("warunek","beforeAttackDamage","damageByOwnHp",{value:5,startPercent:70,stepPercent:10,conditionTarget:"self",conditionUnit:"percent",conditionValue:20,conditionStrict:true});
  assert.equal(dealt([conditional],{hp:30,max:100}),100,"ogólny warunek HP nadal ogranicza efekt");
  assert.equal(dealt([conditional],{hp:10,max:100}),130,"warunek spełniony");
  // Przeciwnik jako właściciel efektu.
  const foeSteps=reset([],[steps],{hp:10000,max:10000},{hp:1000,damage:100},100);
  enemyStrike(foeSteps,never);
  assert.equal(foeSteps.received,130,"przeciwnik też korzysta z premii (10% HP: +30%)");
  // Dodatkowe obrażenia z efektów nie są atakiem i nie podlegają puli premii.
  reset(both,[],{hp:10,max:100},{},2000);
  assert.equal(dealEffectDamage("enemy","player",100),true);
  assert.equal(state.enemyHp,1900,"obrażenia z efektu (nie atak) są bez premii");
}

// Mechanika 3: poniżej 30% własnego HP każde trafienie ma 25% szansy na dodatkowy atak (istniejący extraAttack + warunek).
{
  const extra=configured("furia","onHit","extraAttack",{chance:25,conditionTarget:"self",conditionUnit:"percent",conditionValue:30,conditionStrict:true});
  const queued=(hp,roll)=>{const r=reset([extra],[],{hp,max:100});battleEffects.runtime={random:()=>roll};playerStrike(r,never);return battleEffects.extra.length};
  assert.equal(queued(29,0.1),1,"poniżej 30% i udany rzut");
  assert.equal(queued(29,0.249),1,"rzut tuż poniżej 25%");
  assert.equal(queued(29,0.25),0,"rzut równy 25% nie przechodzi");
  assert.equal(queued(30,0.1),0,"dokładnie 30% nie spełnia warunku");
  assert.equal(queued(80,0.1),0,"wysokie HP");
  // Dodatkowy atak nie uruchamia kolejnego (ochrona przed rekurencją).
  const r=reset([extra],[],{hp:29,max:100});
  battleEffects.runtime={random:()=>0.1};
  playerStrike(r,never);
  for(const delay of effectAttackSteps(r,()=>true));
  assert.equal(r.hits,2,"trafienie podstawowe i jeden dodatkowy atak");
  assert.equal(battleEffects.extra.length,0,"dodatkowy atak nie wywołuje kolejnych");
  // Dodatkowy atak korzysta z premii HP (29% HP: 4 pełne kroki, +20%).
  const mix=reset([extra,steps],[],{hp:29,max:100});
  battleEffects.runtime={random:()=>0.1};
  playerStrike(mix,never);
  for(const delay of effectAttackSteps(mix,()=>true));
  assert.equal(mix.dealt,240,"oba ataki liczą premię za utracone HP");
}

// Opisy dla graczy.
{
  const text=generateEffectDescription(tiers);
  assert.ok(/\\+5% poniżej 70% jego HP/.test(text)&&/\\+15% poniżej 25% jego HP/.test(text)&&text.includes("najwyższy spełniony próg"),text);
  assert.ok(text.indexOf("70%")<text.indexOf("25%"),"progi w kolejności malejącej");
  const own=generateEffectDescription(steps);
  assert.ok(own.includes("oniżej 70% własnego HP")&&own.includes("5% więcej obrażeń")&&own.includes("10% utraconego HP")&&own.includes("sumują"),own);
  const extra=generateEffectDescription(configured("furia","onHit","extraAttack",{chance:25,conditionTarget:"self",conditionUnit:"percent",conditionValue:30,conditionStrict:true}));
  assert.ok(extra.includes("oniżej 30% HP")&&extra.includes("25%")&&extra.includes("dodatkowy atak"),extra);
}

console.log("PASS: premie do obrażeń zależne od HP i warunkowy dodatkowy atak");
})();
`);
test(doc,{scrollTo(){}},callback=>{queueMicrotask(callback);return 0},()=>{},
  {getItem(){return null},setItem(){}},assert).catch(error=>{console.error(error);process.exitCode=1});

// Walidacja GDS i GDS CLI współdzieli schemat efektów.
const {validateEffectDefinitions}=require("../tools/game-designer/effect-schema.cjs");
const rule=require("../js/effect-rules.js");
const row=(action,fields)=>({id:"t",name:"T",trigger:"beforeAttackDamage",action,target:"self",...fields});
const goodTiers=row("damageByOpponentHp",{tiers:[{hp:70,bonus:5},{hp:50,bonus:10},{hp:25,bonus:15}]});
const goodSteps=row("damageByOwnHp",{value:5,startPercent:70,stepPercent:10});
assert.deepEqual(validateEffectDefinitions([goodTiers,{...goodSteps,id:"u"}]),[],"poprawne definicje przechodzą walidację");
assert.deepEqual(validateEffectDefinitions([{id:"f",name:"F",trigger:"onHit",action:"extraAttack",target:"self",chance:25,
  conditionTarget:"self",conditionUnit:"percent",conditionValue:30,conditionAbove:false,conditionStrict:true}]),[],"dodatkowy atak z warunkiem HP jest obsługiwany");
const invalid=(definition,message)=>assert.ok(validateEffectDefinitions([definition]).length,message);
invalid({...goodTiers,tiers:[]},"progi nie mogą być puste");
invalid({...goodTiers,tiers:undefined},"progi są wymagane");
invalid({...goodTiers,tiers:[{hp:50,bonus:5},{hp:50,bonus:6}]},"progi muszą mieć unikalne HP");
invalid({...goodTiers,tiers:[{hp:0,bonus:5}]},"próg HP większy od 0");
invalid({...goodTiers,tiers:[{hp:101,bonus:5}]},"próg HP najwyżej 100%");
invalid({...goodTiers,tiers:[{hp:50,bonus:0}]},"premia większa od 0");
invalid({...goodTiers,tiers:[{hp:50,bonus:5,extra:1}]},"nieznane pole progu");
invalid({...goodTiers,tiers:Array.from({length:11},(_,index)=>({hp:index+1,bonus:1}))},"najwyżej 10 progów");
invalid({...goodTiers,value:5},"progi nie mają pola value");
invalid({...goodTiers,trigger:"onHit"},"akcja wymaga zdarzenia przed obliczeniem obrażeń");
invalid({...goodTiers,target:"opponent"},"akcja dotyczy właściciela");
invalid({...goodTiers,rankScale:"value"},"progi nie skalują się rangą");
invalid({...goodSteps,tiers:goodTiers.tiers},"progi tylko dla premii z HP przeciwnika");
invalid({...goodSteps,startPercent:0},"próg początkowy większy od 0");
invalid({...goodSteps,startPercent:undefined},"próg początkowy wymagany");
invalid({...goodSteps,stepPercent:0},"krok większy od 0");
invalid({...goodSteps,stepPercent:101},"krok najwyżej 100");
invalid({...goodSteps,value:1001},"premia za krok najwyżej 1000%");
invalid({id:"x",name:"X",trigger:"onHit",action:"damage",target:"opponent",value:5,startPercent:70},"próg początkowy dotyczy tylko premii z utraconego HP");
assert.deepEqual(validateEffectDefinitions([{...goodSteps,rankScale:"value"}]),[],"premia za krok może rosnąć z rangą");
assert.equal(rule.scaleEffectForRank({...goodSteps,rankScale:"value"},2).value,10,"ranga skaluje premię za krok");
assert.ok(rule.combatOnlyAction(goodTiers)&&rule.combatOnlyAction(goodSteps),"akcje działają tylko w walce");
assert.equal(rule.damageStepBonus(goodSteps,100,100),0);
assert.equal(rule.damageStepBonus(goodSteps,60,100),5);
console.log("PASS: walidacja schematu premii do obrażeń zależnych od HP");
