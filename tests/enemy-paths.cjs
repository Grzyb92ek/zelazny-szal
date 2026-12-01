// Ścieżki przeciwników: pula do trzech opcji, klasyfikacja, losowe rzadkości, premie, nagrody, autozapis i oznaczenie celu polowania.
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const root=path.resolve(__dirname,"..");
const html=fs.readFileSync(path.join(root,"index.html"),"utf8");
const scripts=[...html.matchAll(/<script src="([^"?]+)/g)].map(match=>fs.readFileSync(path.join(root,match[1]),"utf8"));
const nodes=new Map(),mem=new Map();
function element(){
  const classes=new Set();
  return {value:"",textContent:"",innerHTML:"",hidden:false,style:{setProperty(){}},dataset:{},
    classList:{add:n=>classes.add(n),remove:n=>classes.delete(n),toggle:(n,f)=>{(f??!classes.has(n))?classes.add(n):classes.delete(n)},contains:n=>classes.has(n)},
    setAttribute(){},appendChild(){},prepend(){},replaceChildren(){},focus(){},remove(){},open:false,showModal(){this.open=true},close(){this.open=false}};
}
const doc={createElement:element,getElementById(id){if(!nodes.has(id))nodes.set(id,element());return nodes.get(id)}};
const storage={getItem:k=>mem.has(k)?mem.get(k):null,setItem:(k,v)=>mem.set(k,v),removeItem:k=>mem.delete(k)};
const test=new Function("document","window","setTimeout","clearTimeout","localStorage","assert",scripts.join("\n")+`
return (async()=>{
const catalogBefore=JSON.stringify(worldCatalog);
const settings=enemySettings(), limits=enemyBonusLimits();
const active=enemy=>worldCatalog.enemies.find(row=>row.id===enemy);

// --- Klasyfikacja katalogu ---
const expected={bat:"beast",monkey:"beast",boar:"beast",bull:"beast",crocodile:"beast",goblin:"humanoid","thief-elf":"humanoid",peasant:"human","puffer-toad":"monster",
  wolf:"beast",skeleton:"undead",bandit:"human",cultist:"human","goblin-warrior":"humanoid",zombie:"undead",bear:"beast",orc:"humanoid",ghost:"undead",minotaur:"monster","barrel-demon":"demon"};
for(const [id,kind] of Object.entries(expected)){
  assert.equal(active(id).kind,kind,id+" rodzaj");
  assert.equal(active(id).rank,"common",id+" ranga bazowa");
  assert(settings.kinds.some(row=>row.id===kind));
}
assert.deepEqual(settings.kinds.map(row=>row.id),["human","humanoid","beast","undead","demon","monster","construct","elemental"]);
assert.deepEqual(settings.ranks.map(row=>row.id),["common","uncommon","rare","elite","boss"]);
assert(settings.ranks.filter(rank=>rank.reserved).every(rank=>["elite","boss"].includes(rank.id)&&rank.chance===0));
assert.equal(settings.pathCount,3);

const newSpecies=["wolf","skeleton","bandit","cultist","goblin-warrior","zombie","bear","orc","ghost","minotaur","barrel-demon"];
for(const id of newSpecies){
  const common=createEnemyVariant({id,round:6});
  assert.equal(common.image,"enemies/"+id.replaceAll("-","_")+".png",id+" ma własny portret");
  assert.equal(enemyAbilities(common).length,active(id).category===4?2:1,id+" ma opisy zdolności");
  for(const [rank,count] of [["uncommon",1],["rare",2]]){
    const variant=createEnemyVariant({id,round:6,rank,random:createRunPrng(5112026)});
    assert.equal(variant.rank,rank);
    assert.equal(variant.bonuses.length,count);
    assert.equal(new Set(variant.bonuses.map(bonus=>bonus.stat)).size,count);
    assert.equal(variant.image,common.image);
    assert.deepEqual(enemyAbilities(variant),enemyAbilities(common));
  }
}

// --- Rzut rzadkości: 80 / 16 / 4, deterministycznie ---
const rng=createRunPrng(2024);
const tally={common:0,uncommon:0,rare:0};
for(let i=0;i<40000;i++)tally[rollEnemyRank(settings,rng)]++;
assert(Math.abs(tally.common/40000-.80)<.01&&Math.abs(tally.uncommon/40000-.16)<.01&&Math.abs(tally.rare/40000-.04)<.006,JSON.stringify(tally));
assert.equal(rollEnemyRank(settings,()=>0),"common");
assert.equal(rollEnemyRank(settings,()=>.7999),"common");
assert.equal(rollEnemyRank(settings,()=>.80),"uncommon");
assert.equal(rollEnemyRank(settings,()=>.9599),"uncommon");
assert.equal(rollEnemyRank(settings,()=>.96),"rare");
assert.equal(rollEnemyRank(settings,()=>.999999),"rare");
assert(!["elite","boss"].includes(rollEnemyRank(settings,()=>.999999)),"elitarny i boss poza losowaniem");

// --- Pule: pula nie przekracza 3, brak identycznych wariantów, wspólny generator jest deterministyczny ---
const generate=(category,seed,round=4)=>generateEnemyOptions({pool:enemies[category-1].filter(enemy=>enemyMinPlayerLevel(enemy)<=1),count:3,random:createRunPrng(seed),settings,limits,scale:base=>scaleEnemy(base,round)});
assert.deepEqual(generate(3,77),generate(3,77),"ten sam seed daje tę samą pulę");
let differs=false,mixed=0;
const earlySpecies=[new Set(),new Set(),new Set()];
for(let seed=1;seed<=600;seed++){
  for(const category of [1,2,3]){
    const pool=generate(category,seed);
    assert.equal(pool.length,3,"każda kategoria daje trzy ścieżki od poziomu 1");
    assert.equal(new Set(pool.map(enemyVariantKey)).size,pool.length,"brak identycznych (id, ranga) w puli");
    assert(pool.every(enemy=>enemy.category===category&&enemyMinPlayerLevel(enemy)<=1));
    for(const enemy of pool)earlySpecies[category-1].add(enemy.id);
    if(new Set(pool.map(enemy=>enemy.id)).size<pool.length)mixed++;
  }
  if(JSON.stringify(generate(1,seed))!==JSON.stringify(generate(1,seed+1)))differs=true;
}
assert(differs&&mixed>0,"pule różnią się między seedami i dopuszczają ten sam bazowy w różnych rzadkościach");
assert.deepEqual(earlySpecies.map(set=>set.size),[4,6,6]);
for(const id of newSpecies.filter(id=>active(id).category<4))
  assert(earlySpecies[active(id).category-1].has(id),id+" dostępny od poziomu 1");
// Przy sztucznej puli dwóch gatunków generator nie wymusza innej rzadkości.
const commonOnly=generateEnemyOptions({pool:enemies[0].slice(0,2),count:3,random:()=>0,settings,limits,scale:base=>scaleEnemy(base,1)});
assert.equal(commonOnly.length,2,"tylko dwa różne zwykłe warianty, brak wymuszania rzadkości");
assert(commonOnly.every(enemy=>enemy.rank==="common"));

// Etap IV: trzy niezależne rzuty, wybrany gatunek zawsze pierwszy i dwie różne opcje kategorii III.
{
  const species=["puffer-toad","minotaur","barrel-demon"];
  assert(species.every(id=>active(id).minPlayerLevel===5&&active(id).spawnChance===13));
  for(const level of [4,5]){
    const counts=new Map(species.map(id=>[id,0]));
    const ranks=new Set();
    state=fresh();Object.assign(state,{level,location:"arena",phase:"main",nickname:"Tester",round:15});
    attachRunRng(state,5112026);
    const random=state.runRng;
    for(let i=0;i<10000;i++){
      advanceEnemyRotation(active("boar"));
      const chosen=state.bonusEnemyId;
      if(!chosen)continue;
      counts.set(chosen,counts.get(chosen)+1);
      enemySetup();
      assert.equal(state.enemyOptions.length,3);
      assert.equal(state.enemyOptions[0].id,chosen);
      assert(state.enemyOptions.slice(1).every(enemy=>enemy.category===3&&enemyMinPlayerLevel(enemy)<=level));
      assert.equal(new Set(state.enemyOptions.map(enemy=>enemy.id)).size,3);
      ranks.add(state.enemy.rank);
      chooseEnemy(1);
      if(counts.get(chosen)===1){
        const saved=saveInspectPayload(saveBuildPayload());
        assert(!saved.error&&saved.restored.enemy===saved.restored.enemyOptions[1]);
        assert.equal(saved.restored.enemyCategory,4);
      }
      const before=random.state();
      advanceEnemyRotation(state.enemy);
      assert.equal(state.enemyCategory,1);
      assert.equal(state.bonusEnemyId,null);
      assert.equal(random.state(),before,"wybór III na etapie IV nie uruchamia kolejnego losowania");
    }
    const total=[...counts.values()].reduce((sum,count)=>sum+count,0);
    if(level===4)assert.equal(total,0);
    else {
      assert(Math.abs(total/10000-(1-.87**3))<.015,JSON.stringify([...counts]));
      assert([...counts.values()].every(count=>Math.abs(count/total-1/3)<.03));
      assert.deepEqual([...ranks].sort(),["common","rare","uncommon"]);
      console.log("PASS: dodatkowa pula IV w "+total+" z 10000 przejść po III");
    }
  }
}

// --- Premie: liczba, pula, wartości, bez powtórzeń ---
const uncommonPool=new Map(settings.bonuses.filter(row=>row.pool==="uncommon").map(row=>[row.stat,row.value]));
const rarePool=new Map(settings.bonuses.filter(row=>row.pool==="rare").map(row=>[row.stat,row.value]));
assert.deepEqual([...uncommonPool],[["hpPercent",15],["damagePercent",10],["armor",3],["speed",.25],["crit",5],["dodgeChance",10],["blockChance",10],["healOnHit",2],["damageReflect",3],["armorPenetration",3]]);
assert.deepEqual([...rarePool],[["hpPercent",25],["damagePercent",15],["armor",3],["speed",.45],["crit",10],["dodgeChance",10],["blockChance",15],["healOnHit",3],["damageReflect",5],["armorPenetration",5],["damageReduction",8]]);
const seenStats={uncommon:new Set(),rare:new Set()};
for(let seed=1;seed<=800;seed++){
  const random=createRunPrng(seed*7+1);
  const scaled=scaleEnemy(active("bull"),3);
  assert.deepEqual(rollEnemyBonuses(settings,"common",scaled,random,limits),[]);
  const one=rollEnemyBonuses(settings,"uncommon",scaled,random,limits);
  assert.equal(one.length,1);assert.equal(one[0].value,uncommonPool.get(one[0].stat));seenStats.uncommon.add(one[0].stat);
  const two=rollEnemyBonuses(settings,"rare",scaled,random,limits);
  assert.equal(two.length,2);assert.notEqual(two[0].stat,two[1].stat,"różne statystyki");
  for(const row of two){assert.equal(row.value,rarePool.get(row.stat));seenStats.rare.add(row.stat)}
}
assert.equal(seenStats.uncommon.size,10);assert.equal(seenStats.rare.size,11,"wszystkie statystyki z równymi wagami są osiągalne");
// Limity: premie bez realnego efektu są wykluczone z losowania.
const capped={...scaleEnemy(active("bat"),1),crit:100,dodgeChance:limits.dodgeChance,blockChance:limits.blockChance,damageReduction:100,damage:0};
for(let seed=1;seed<=400;seed++){
  const row=rollEnemyBonuses(settings,"rare",capped,createRunPrng(seed),limits);
  assert(row.every(bonus=>!["crit","dodgeChance","blockChance","damageReduction","damagePercent"].includes(bonus.stat)),JSON.stringify(row));
}
assert(enemyBonusUseful({...capped,crit:99},"crit",limits)&&!enemyBonusUseful(capped,"crit",limits));

// --- Premie po skalowaniu rundą; katalog nietknięty ---
const bullRound5=scaleEnemy(active("bull"),5);
const rare=createEnemyVariant({id:"bull",round:5,rank:"rare",bonuses:["hpPercent","damagePercent","armor","speed","crit","dodgeChance","blockChance","healOnHit","damageReflect","armorPenetration","damageReduction"]});
assert.equal(rare.hp,Math.floor(bullRound5.hp*1.25));
assert.equal(rare.damage,Math.ceil(bullRound5.damage*1.15));
assert.equal(rare.armor,bullRound5.armor+3);
assert.equal(rare.speed,1.45);
assert.equal(rare.crit,10);assert.equal(rare.dodgeChance,10);assert.equal(rare.blockChance,15);
assert.equal(rare.healOnHit,3);assert.equal(rare.damageReflect,5);assert.equal(rare.armorPenetration,5);assert.equal(rare.damageReduction,8);
assert.equal(rare.id,"bull");assert.equal(rare.rank,"rare");assert.equal(rare.kind,"beast");
const peasant=createEnemyVariant({id:"peasant",round:1,rank:"uncommon",bonuses:["armorPenetration"]});
assert.equal(peasant.armorPenetration,5,"bonus dodaje się do przebicia z umiejętności Wieśniaka");
assert.equal(peasant.ability,"Ignoruje 2 punktów pancerza.","opis zdolności pozostaje bazowy");
assert.throws(()=>createEnemyVariant({id:"bull",rank:"rare",bonuses:["hpPercent","hpPercent"]}));
assert.equal(JSON.stringify(worldCatalog),catalogBefore,"losowanie i premie nie zmieniają katalogu");

// --- Nagrody: mnożniki na podstawę, jednolite zaokrąglanie ---
state=fresh();state.level=1;
const base=scaleEnemy(active("bat"),1);
const reward=rank=>{const enemy=createEnemyVariant({id:"bat",round:1,rank,bonuses:[]});return [enemy.gold,enemyExpReward(enemy)]};
assert.deepEqual(reward("common"),[5,50]);
assert.deepEqual(reward("uncommon"),[6,63],"5 × 1,25 = 6,25 → 6; 50 × 1,25 = 62,5 → 63");
assert.deepEqual(reward("rare"),[8,75],"5 × 1,5 = 7,5 → 8; 50 × 1,5 = 75");
assert.equal(enemyRewardPreview(createEnemyVariant({id:"bat",round:1,rank:"rare",bonuses:[]})).exp,75);
assert.equal(base.gold,5);
assert.equal(enemyRewardRound(2.5),3);assert.equal(enemyRewardRound(1.0000001),1);
// xpBonus wchodzi do podstawy przed mnożnikiem.
assert.equal(enemyExpReward({xpBonus:10,rewardMultiplier:1.5}),90);

// --- Generowanie w grze: pula, zaznaczenie, brak ponownego losowania ---
state=fresh();
Object.assign(state,{classId:"barbarian",subclassId:"berserk",location:"arena",phase:"main",nickname:"Tester",round:3,enemyCategory:2,level:1});
attachRunRng(state,4242);
enemySetup();
const options=state.enemyOptions;
assert(options.length>=1&&options.length<=3&&state.enemy===options[0]&&state.enemyHp===options[0].hp&&state.enemyChoice===0);
assert(options.every(enemy=>enemy.category===2&&["common","uncommon","rare"].includes(enemy.rank)));
const frozen=JSON.stringify(options);
const rngBefore=state.runRng.state();
if(options.length>1){
  assert.equal(chooseEnemy(1),true);
  assert(state.enemy===options[1]&&state.enemyChoice===1&&state.enemyHp===options[1].hp);
  assert.equal(chooseEnemy(0),true);
}
assert.equal(chooseEnemy(9),false);
assert.equal(JSON.stringify(state.enemyOptions),frozen,"zmiana zaznaczenia nie losuje na nowo");
assert.equal(state.runRng.state(),rngBefore,"zmiana zaznaczenia nie zużywa losowań");
changeLocation("town");changeLocation("arena");
assert.equal(JSON.stringify(state.enemyOptions),frozen,"Miasto nie losuje ponownie");

// --- Autozapis puli ---
const payload=saveBuildPayload();
const checked=saveInspectPayload(payload);
assert(!checked.error,checked.error);
assert.equal(JSON.stringify(checked.restored.enemyOptions),frozen,"pula po odtworzeniu");
assert(checked.restored.enemy===checked.restored.enemyOptions[checked.restored.enemyChoice],"zaznaczenie wskazuje opcję puli");
if(options.length>1){
  chooseEnemy(1);
  const second=saveInspectPayload(saveBuildPayload());
  assert(!second.error&&second.restored.enemyChoice===1&&second.restored.enemy===second.restored.enemyOptions[1]);
  chooseEnemy(0);
}
{
  const bad=JSON.parse(payload);
  bad.state.enemyOptions=[...bad.state.enemyOptions,bad.state.enemyOptions[0]];
  assert(saveInspectPayload(JSON.stringify(bad)).error,"powielona opcja odrzucona");
  const forged=JSON.parse(payload);
  forged.state.enemyOptions[0].bonuses=[{stat:"nonsense",value:1}];
  assert(saveInspectPayload(JSON.stringify(forged)).error,"nieznana premia odrzucona");
  const wrongRank=JSON.parse(payload);
  wrongRank.state.enemyOptions[0].rank="legend";
  assert(saveInspectPayload(JSON.stringify(wrongRank)).error,"nieznana ranga odrzucona");
  const legacy=JSON.parse(payload);
  delete legacy.state.enemyOptions;delete legacy.state.enemyChoice;delete legacy.state.huntTargets;
  assert(!saveInspectPayload(JSON.stringify(legacy)).error,"starszy zapis z pojedynczym przeciwnikiem nadal się wczytuje");
}

// --- Walka: zatwierdzenie usuwa pozostałe opcje; nagrody z mnożnikiem; brak punktów za rzadkość ---
state=fresh();
Object.assign(state,{classId:"barbarian",subclassId:"berserk",location:"arena",phase:"main",nickname:"Tester",round:1,enemyCategory:1,level:1,exp:0,gold:0});
attachRunRng(state,99);recalc();state.hp=state.max;
const weak=createEnemyVariant({id:"bat",round:1,rank:"rare",bonuses:["armor","speed"]});
weak.hp=1;
state.enemyOptions=[weak,createEnemyVariant({id:"goblin",round:1,rank:"common",bonuses:[]})];
selectEnemyOption(0);
const points={...state.skillPoints};
const result=await fight({random:()=>.5});
assert.equal(result.outcome,"win");
assert.equal(state.enemyOptions.length,0,"pozostałe opcje usunięte po zatwierdzeniu walki");
assert.equal(state.exp,75,"EXP rzadkiego przeciwnika ×1,5");
assert.equal(state.gold,8,"złoto rzadkiego przeciwnika ×1,5");
assert.deepEqual(state.skillPoints,points,"rzadkość nie daje punktów umiejętności");

// --- Oznaczenie CEL POLOWANIA: tylko z aktywnym celem, wiele kart naraz ---
state=fresh();
Object.assign(state,{classId:"barbarian",subclassId:"berserk"});
const cards=[createEnemyVariant({id:"bat",round:1,rank:"common",bonuses:[]}),createEnemyVariant({id:"monkey",round:1,rank:"uncommon",bonuses:["armor"]}),
  createEnemyVariant({id:"bull",round:1,rank:"uncommon",bonuses:["armor"]})];
const cardHtml=index=>enemyCardHtml(cards[index],index,index===0,3);
assert(cards.every((enemy,index)=>!cardHtml(index).includes("CEL POLOWANIA")),"bez celu brak oznaczenia");
state.huntTargets=[{id:"q1",rank:"uncommon",bonuses:["armor"],label:"Polowanie"}];
assert(!cardHtml(0).includes("CEL POLOWANIA")&&cardHtml(1).includes("CEL POLOWANIA")&&cardHtml(2).includes("CEL POLOWANIA"),"więcej niż jedna pasująca karta");
state.huntTargets=[{id:"q2",enemyId:"bull"}];
assert(!cardHtml(1).includes("CEL POLOWANIA")&&cardHtml(2).includes("hunt-badge"));
assert(cardHtml(1).includes("rank-uncommon")&&cardHtml(1).includes("Niepospolity")&&cardHtml(1).includes("Bestia")&&cardHtml(1).includes("+3 pancerza"));
assert(cardHtml(0).includes("rank-common")&&!cardHtml(0).includes("Premie rzadkości"));
// Cele polowań grupowych: listy rang, rodzajów i znaczników; zwykłe karty też są oznaczane, ramka rzadkości zostaje.
state.huntTargets=[{id:"g1",kinds:["beast"],ranks:["common","uncommon","rare"],label:"Bestie"}];
assert(cards.map((enemy,index)=>cardHtml(index).includes("CEL POLOWANIA")).every(Boolean),"zwykli i niepospolici przedstawiciele rodzaju są oznaczeni");
assert(cardHtml(0).includes("rank-common")&&cardHtml(0).includes("is-hunt-target")&&cardHtml(1).includes("rank-uncommon"),"oznaczenie nie zastępuje ramki rzadkości");
state.huntTargets=[{id:"g2",kinds:["beast"],ranks:["rare"],label:"Rzadkie bestie"}];
assert(cards.every((enemy,index)=>!cardHtml(index).includes("CEL POLOWANIA")),"inna ranga nie jest oznaczana");
state.huntTargets=[{id:"g3",kinds:["human","humanoid"],ranks:["common"]}];
assert(cards.every((enemy,index)=>!cardHtml(index).includes("CEL POLOWANIA")),"inny rodzaj nie jest oznaczany");
state.huntTargets=[{id:"g4",tags:["predator","reptile"],ranks:["common"]}];
assert.equal(enemyHuntMatches(createEnemyVariant({id:"crocodile",round:1,rank:"common",bonuses:[]})).length,1,"znaczniki wymagają wszystkich wskazanych");
assert.equal(enemyHuntMatches(createEnemyVariant({id:"wolf",round:1,rank:"common",bonuses:[]})).length,0,"brak jednego ze znaczników");
state.huntTargets=[{id:"g5",enemyId:"bat",ranks:["common"]},{id:"g6",kinds:["beast"]}];
assert.equal(enemyHuntMatches(cards[0]).length,2,"jedna karta może pasować do kilku celów");
state.huntTargets=[];

assert.equal(JSON.stringify(worldCatalog),catalogBefore,"katalog niezmieniony po całym teście");
})();
`);
test(doc,{scrollTo(){}},callback=>{queueMicrotask(callback);return 0},()=>{},storage,assert).then(()=>console.log("PASS: ścieżki przeciwników, klasyfikacja, rzadkości, premie, nagrody, autozapis i cel polowania"),error=>{console.error(error);process.exit(1)});
