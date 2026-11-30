// Zatwierdzone koło ogólne: rangi, efekty każdej rangi, pule punktów, ścieżki i Odsetki ze Szczęściem hazardzisty.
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
// Kontrola strukturalna zatwierdzonego koła ogólnego: bez sprawdzania wartości balansowych.
const wheel=skillWheelFor("general");
assert.ok(wheel&&wheel.nodes.length>0);
const totalRanks=wheel.nodes.reduce((sum,node)=>sum+skillMaxRank(node),0);
const settle=(gold,ranks,enemyGold=20,random=()=>0)=>{
  state=fresh();
  Object.assign(state,{location:"arena",phase:"combat",gold,dmg:1000,hp:1000,max:1000,
    enemy:{id:"test",name:"Cel",hp:10,damage:1,category:1,art:"bat",gold:enemyGold,armor:0,skill:"none"}});
  state.enemyHp=10;
  for(const [id,rank] of Object.entries(ranks))state.skillRanks.general.set(id,rank);
  const r=battleReport();
  const steps=battleSteps(r,()=>true,{random});
  while(!steps.next().done);
  assert.equal(state.gold-gold,r.reward);
  return r.reward;
};
state=fresh();
const baseStats=Object.fromEntries(Object.keys(characterStatLabels).map(key=>[key,key==="hp"?state.max:state[key]]));
recalc();
// 1. Każda ranga każdego węzła: statystyki liniowo, efekty jako jedna instancja ze skalowaniem.
for(const node of wheel.nodes){
  for(let rank=1;rank<=skillMaxRank(node);rank++){
    state=fresh();recalc();
    const base={max:state.max,...Object.fromEntries(Object.keys(node.modifiers).map(key=>[key,state[key]]))};
    state.skillRanks.general.set(node.id,rank);
    recalc();
    for(const [key,value] of Object.entries(node.modifiers)){
      if(key==="hp"||key==="maxHpPercent")continue;
      assert.equal(state[key],key==="speed"?Math.max(.25,num(base[key]+value*rank)):num(base[key]+value*rank),node.id+" "+key+" ranga "+rank);
    }
    const flatHp=(node.modifiers.hp??0)*rank,percent=(node.modifiers.maxHpPercent??0)*rank;
    const baseFlat=base.max;
    assert.equal(state.max,Math.max(1,num((baseFlat+flatHp)*(1+percent/100))),node.id+" HP ranga "+rank);
    const mine=playerEquipmentEffects().filter(({source})=>source==="skill:"+wheel.id+"/"+node.id);
    assert.equal(mine.length,node.effects.length,node.id+": jedna instancja efektu na ranga "+rank);
    for(const [index,id] of node.effects.entries()){
      const definition=effectCatalog.effects.find(effect=>effect.id===id);
      const expected=scaleEffectForRank(definition,rank);
      assert.deepEqual(mine[index].effect,expected,node.id+" efekt "+id+" ranga "+rank);
      if(!definition.rankScale)assert.equal(mine[index].effect,definition);
      assert.doesNotMatch(generateEffectDescription(mine[index].effect),/NaN|undefined/);
    }
    const tip=skillTooltip(node,node.effects.map(id=>effectCatalog.effects.find(effect=>effect.id===id)),rank,null);
    assert.doesNotMatch(tip,/NaN|undefined/);
    if(skillMaxRank(node)>1)assert.match(tip,new RegExp("Ranga "+rank+"/"+skillMaxRank(node)));
  }
}
// 2. Pule punktów są oddzielne, a wszystkie rangi da się kupić drogą od centrum.
{
  state=fresh();
  const ranks=new Map();let spent=0,steps=0;
  for(;;){
    const statuses=skillStatus(wheel,ranks,{points:Infinity,level:99});
    const next=wheel.nodes.find(node=>statuses.get(node.id).canBuy);
    if(!next)break;
    spent+=statuses.get(next.id).cost;
    ranks.set(next.id,(ranks.get(next.id)??0)+1);steps++;
  }
  assert.equal(steps,totalRanks,"wszystkie rangi są osiągalne");
  assert.equal(spent,wheel.nodes.reduce((sum,node)=>sum+skillTotalCost(node),0));
  const before={...state.skillPoints};
  state.skillRanks.general=new Map(ranks);
  assert.deepEqual(state.skillPoints,before,"zakup w kole ogólnym nie zmienia puli podklasy");
  assert.ok(state.skillPoints.general>=0&&Number.isInteger(state.skillPoints.subclass));
  // Koło ogólne nie widzi punktów podklasy: pula ogólna 5 nie wystarczy na całe koło.
  assert.ok(spent>skillPointsAtLevel(skillCatalog.settings,"general",1));
}
// 3. Alternatywne ścieżki: każdy węzeł otwiera się przez dowolnego sąsiada z drogą od centrum (tryb ANY), a rangi łączy są respektowane.
{
  const pathTo=(target,avoid)=>{
    const parent=new Map([[skillRoot,null]]),queue=[skillRoot];
    while(queue.length){
      const id=queue.shift();
      if(id===target)break;
      for(const link of wheel.links.filter(entry=>entry.from===id&&!parent.has(entry.to)&&entry.to!==avoid)){parent.set(link.to,id);queue.push(link.to)}
    }
    const chain=[];
    for(let id=target;id&&id!==skillRoot;id=parent.get(id))chain.push(id);
    return chain;
  };
  let alternatives=0;
  for(const node of wheel.nodes){
    for(const link of wheel.links.filter(entry=>entry.to===node.id&&entry.from!==skillRoot)){
      const route=pathTo(link.from,node.id);
      if(route.includes(node.id)||!route.length)continue;
      const owned=new Map(route.map(id=>[id,skillMaxRank(wheel.nodes.find(entry=>entry.id===id))]));
      const status=skillStatus(wheel,owned,{points:99,level:99}).get(node.id);
      assert.ok(status.canBuy,node.id+" odblokowany przez "+link.from);
      alternatives++;
    }
  }
  assert.ok(alternatives>=wheel.nodes.length,"każdy węzeł ma co najmniej jedną drogę");
  assert.equal(skillStatus(wheel,new Map(),{points:99,level:99}).get(wheel.nodes.find(node=>!wheel.links.some(link=>link.to===node.id&&link.from===skillRoot)).id).status,"locked");
}
// 4. Odsetki ze Szczęściem hazardzisty: odsetki z kodu danych liczone przed nagrodą, po mnożniku i do limitu.
{
  const interest=effectCatalog.effects.find(effect=>effect.id==="og-odsetki-efekt");
  const luck=effectCatalog.effects.find(effect=>effect.id==="og-szczescie-hazardzisty-efekt");
  assert.ok(interest.unscaledReward&&interest.totalCap===5&&luck.action==="scaleReward");
  const cap=interest.totalCap;
  for(const gold of [0,10,50,100]){
    const bonus=Math.min(cap,Math.floor(gold*interest.value/100));
    assert.equal(settle(gold,{"og-odsetki":1},20),20+bonus,"odsetki bez mnożnika "+gold);
    for(const rank of [1,2]){
      const lucky=settle(gold,{"og-odsetki":1,"og-szczescie-hazardzisty":rank},20,()=>0);
      assert.equal(lucky,40+bonus,"odsetki po mnożniku, ranga "+rank+", złoto "+gold);
      assert.ok(lucky-40<=cap);
      assert.equal(settle(gold,{"og-odsetki":1,"og-szczescie-hazardzisty":rank},20,()=>0.999),20+bonus,"mnożnik nie zadziałał, złoto "+gold);
    }
  }
}
// 5. Szczęście hazardzisty: szansa rośnie z rangą, ale tylko jedna aktywacja na walkę.
{
  const luck=effectCatalog.effects.find(effect=>effect.id==="og-szczescie-hazardzisty-efekt");
  assert.equal(scaleEffectForRank(luck,2).chance,luck.chance*2);
  assert.equal(settle(0,{"og-szczescie-hazardzisty":2},20,()=>0),40,"mnożnik ×2, a nie ×4 mimo rangi 2");
}
console.log("PASS: ogólne koło: "+wheel.nodes.length+" węzłów, "+totalRanks+" rang, statystyki i efekty każdej rangi, pule punktów, ścieżki, Odsetki ze Szczęściem");
})();
`);
test(doc,{scrollTo(){}},callback=>{queueMicrotask(callback);return 0},()=>{},
  {getItem(){return null},setItem(){}},assert).catch(error=>{console.error(error);process.exitCode=1});
