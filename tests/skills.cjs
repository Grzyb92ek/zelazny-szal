// Koła umiejętności: rangi, koszty, ścieżki od centrum, ANY/ALL, wymagana ranga, cykle i dwie niezależne pule punktów.
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const root=path.resolve(__dirname,"..");
const rules=require("../js/skill-rules.js");

// ---------- Czyste reguły (bez gry) ----------
{
  const node=(id,extra={})=>({id,name:id,cost:1,level:1,requireMode:"all",modifiers:{},effects:[],...extra});
  const wheel={rings:[],nodes:[
    node("a",{maxRank:3,rankCosts:[2]}),
    node("b",{requireMode:"any"}),node("c",{requireMode:"any"}),            // b i c tworzą cykl
    node("d"),node("e",{requireMode:"any"})],
  links:[{from:"center",to:"a"},{from:"a",to:"b",minRank:2},{from:"c",to:"b"},{from:"b",to:"c"},
    {from:"a",to:"c",minRank:3},{from:"a",to:"d"},{from:"b",to:"d"},{from:"d",to:"e"}]};
  const [a]=wheel.nodes;
  assert.deepEqual([1,2,3].map(rank=>rules.skillRankCost(a,rank)),[1,2,2],"koszt pierwszej rangi, potem rankCosts z powtórzeniem ostatniej");
  assert.equal(rules.skillTotalCost(a),5);
  assert.equal(rules.skillRankCost(wheel.nodes[1],1),1);
  assert.equal(rules.skillMaxRank(wheel.nodes[1]),1,"węzeł bez maxRank jest jednorazowy");
  const status=(ranks,context)=>rules.skillStatus(wheel,new Map(Object.entries(ranks)),context);
  assert.deepEqual(["a","b","c","d","e"].map(id=>status({}).get(id).status),["available","locked","locked","locked","locked"]);
  let result=status({a:1});
  assert.equal(result.get("a").status,"progress");
  assert.equal(result.get("b").status,"locked","wymagana ranga 2 nie jest spełniona jedną rangą");
  result=status({a:2});
  assert.equal(result.get("b").status,"available");
  assert.equal(result.get("c").status,"locked","c wymaga rangi 3 albo węzła b");
  assert.equal(result.get("d").status,"locked","ALL: d wymaga a i b");
  result=status({a:2,b:1});
  assert.equal(result.get("c").status,"available","boczne połączenie b → c");
  assert.equal(result.get("d").status,"available");
  assert.equal(status({a:3}).get("a").status,"maxed");
  assert.equal(status({a:3}).get("c").status,"available","alternatywna droga: pełna ranga a");
  // Cykl b ↔ c bez drogi od centrum nie otwiera niczego i nie zapętla obliczeń.
  result=status({b:1,c:1});
  assert.equal(result.get("b").rank,0);
  assert.equal(result.get("c").rank,0);
  assert.equal(rules.skillConnected(wheel,new Map([["b",1],["c",1],["a",1]])).size,1,"tylko węzły połączone z centrum liczą się jako rozwinięte");
  // Koszt, poziom i możliwość wydawania wpływają tylko na canBuy.
  assert.equal(status({a:1},{points:1}).get("a").canBuy,false,"druga ranga kosztuje 2");
  assert.equal(status({a:1},{points:2}).get("a").canBuy,true);
  assert.equal(status({a:1},{points:2,spendable:false}).get("a").canBuy,false);
  assert.equal(status({},{points:5,level:0}).get("a").canBuy,false);
  assert.equal(status({a:3},{points:99}).get("a").canBuy,false,"maksymalna ranga");
  assert.equal(status({a:9}).get("a").rank,3,"ranga nie przekracza maksimum");
  // Zgodność ze starym formatem: Set odblokowanych węzłów oznacza rangę 1.
  assert.equal(rules.skillPrerequisites({links:[{from:"center",to:"x"},{from:"x",to:"y"}]},{id:"y",requireMode:"all"},new Set(["x"])),true);
  assert.equal(rules.skillPrerequisites({links:[{from:"x",to:"y"}]},{id:"y",requireMode:"all"},new Set()),false);
  assert.equal(rules.skillPrerequisites({links:[]},{id:"y",requireMode:"any"},new Set()),false,"węzeł bez poprzedników jest nieosiągalny");
  // Linki stanu połączeń.
  const info=id=>result.get(id);
  result=status({a:2});
  assert.deepEqual(wheel.links.slice(0,2).map(link=>rules.skillLinkState(link,info)),["active","open"]);
  assert.equal(rules.skillLinkState({from:"a",to:"c",minRank:3},info),"locked");
  // Pule punktów: start + nagroda co N awansów.
  const settings={general:{startingPoints:5,pointsPerGrant:1,levelsPerGrant:1},subclass:{startingPoints:1,pointsPerGrant:1,levelsPerGrant:3}};
  assert.deepEqual([1,2,3,4,5,6,7].map(level=>rules.skillPointsAtLevel(settings,"subclass",level)),[1,1,1,2,2,2,3]);
  assert.deepEqual([1,2,5].map(level=>rules.skillPointsAtLevel(settings,"general",level)),[5,6,9]);
  assert.equal(rules.skillPointsGranted(settings,"subclass",2,7),2);
  assert.deepEqual(rules.skillRankModifiers({modifiers:{hp:4,regen:.5}},3),{hp:12,regen:1.5});
  // Nagrody punktowe: domyślnie 0, tylko nieujemne liczby całkowite.
  assert.deepEqual(rules.skillRewardPoints({}),{general:0,subclass:0});
  assert.deepEqual(rules.skillRewardPoints({generalPoints:2,subclassPoints:3}),{general:2,subclass:3});
  assert.deepEqual(rules.skillRewardPoints({generalPoints:-1,subclassPoints:1.5}),{general:0,subclass:0});
  assert.equal(rules.skillRewardText({generalPoints:2}),"punkty ogólne +2");
  assert.equal(rules.skillRewardText({generalPoints:1,subclassPoints:4}),"punkty ogólne +1 · punkty podklasy +4");
  assert.equal(rules.skillRewardText({}),"");
  console.log("PASS: reguły rang, kosztów, ANY/ALL, wymaganej rangi, cykli i pul punktów");
}

// ---------- Gra na prawdziwych danych ----------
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
// Reguły rang i dróg sprawdzamy na własnym kole testowym o id "general": zatwierdzone koło ogólne z data/skills.js
// ma osobny test (tests/general-wheel.cjs), więc ten test nie zależy od jego węzłów ani wartości.
{
  const make=(id,fields={})=>({id,name:id,icon:"x",description:"",image:"",cost:1,level:1,x:0,y:0,ringId:"inner",requireMode:"all",
    modifiers:{},effects:[],...fields});
  const fixture={id:"general",name:"Koło testowe",rings:[{id:"inner",radius:140}],nodes:[
    make("krzepa",{maxRank:5,rankCosts:[1,2,2,3],modifiers:{hp:4}}),
    make("mocny-cios",{maxRank:2,modifiers:{dmg:1}}),
    make("twarda-skora",{modifiers:{armor:1}}),
    make("zelazna-wola",{level:2,requireMode:"any",effects:["stalowa-determinacja"]}),
    make("zniwiarz",{requireMode:"any"}),
    make("zahartowanie",{requireMode:"any"})
  ],links:[
    {from:"center",to:"krzepa"},{from:"center",to:"mocny-cios"},{from:"center",to:"twarda-skora"},
    {from:"krzepa",to:"zelazna-wola",minRank:3},{from:"mocny-cios",to:"zelazna-wola",minRank:2},
    {from:"twarda-skora",to:"zniwiarz"},{from:"zniwiarz",to:"zahartowanie"},{from:"zahartowanie",to:"zniwiarz"}
  ]};
  const index=skillCatalog.wheels.findIndex(wheel=>wheel.id==="general");
  if(index>=0)skillCatalog.wheels[index]=fixture;else skillCatalog.wheels.push(fixture);
}
const general=skillWheelFor("general");
assert.ok(general&&general.id===skillCatalog.settings.generalWheelId,"koło ogólne jest skonfigurowane w katalogu");
function run(level=1){
  state=fresh();
  Object.assign(state,{classId:"barbarian",subclassId:"berserk",phase:"main",location:"arena",level});
  recalc();state.hp=state.max;
  return state;
}

// Start: 5 punktów ogólnych i 1 punkt podklasy; osobne rangi obu kół.
run();
assert.deepEqual({...state.skillPoints},{general:5,subclass:1});
assert.equal(skillCatalog.settings.general.levelsPerGrant,1);
assert.equal(skillCatalog.settings.subclass.levelsPerGrant,3);

// Węzeł wielorangowy: +4 HP za rangę, 5 rang, razem +20 HP; koszt rośnie wg rankCosts.
state.skillPoints.general=9;
const baseHp=state.max;
const krzepa=general.nodes.find(node=>node.id==="krzepa");
assert.equal(krzepa.maxRank,5);assert.equal(krzepa.modifiers.hp,4);
const costs=[];
for(let rank=1;rank<=5;rank++){
  const before=state.skillPoints.general;
  assert.ok(unlockSkill("krzepa","general"),"ranga "+rank);
  costs.push(before-state.skillPoints.general);
  assert.equal(state.skillRanks.general.get("krzepa"),rank);
  assert.equal(state.max,baseHp+4*rank,"premia rośnie o 4 HP za rangę");
  assert.equal(state.hp,state.max,"zdobyte HP są od razu dostępne");
}
assert.deepEqual(costs,[1,1,2,2,3]);
assert.equal(state.skillPoints.general,0);
assert.equal(state.max,baseHp+20);
assert.ok(!unlockSkill("krzepa","general"),"nie można przekroczyć maksymalnej rangi");
// Premie nie nakładają się wielokrotnie przy przeliczeniach.
for(let i=0;i<5;i++)recalc();
assert.equal(state.max,baseHp+20);
assert.equal(state.skillPoints.subclass,1,"koło ogólne nie wydaje punktów podklasy");

// Zablokowane bez ścieżki od centrum, wymagana ranga i alternatywna droga (ANY).
run(2);
state.skillPoints.general=30;
const statuses=()=>skillStatuses("general");
assert.equal(statuses().get("zelazna-wola").status,"locked");
assert.ok(!unlockSkill("zelazna-wola","general"),"brak ścieżki od centrum");
unlockSkill("krzepa","general");unlockSkill("krzepa","general");
assert.ok(!unlockSkill("zelazna-wola","general"),"Krzepa wymaga 3 rang, mamy 2");
unlockSkill("krzepa","general");
assert.equal(statuses().get("zelazna-wola").status,"available");
assert.ok(unlockSkill("zelazna-wola","general"),"droga przez Krzepę (ranga 3)");
run(2);state.skillPoints.general=30;
unlockSkill("mocny-cios","general");
assert.equal(statuses().get("zelazna-wola").status,"locked");
unlockSkill("mocny-cios","general");
assert.ok(unlockSkill("zelazna-wola","general"),"alternatywna droga przez Mocny cios (ranga 2)");
// Efekt specjalny węzła działa raz, niezależnie od liczby rang poprzedników.
assert.equal(playerEquipmentEffects().filter(({effect})=>effect.id==="stalowa-determinacja").length,1);
// Poziom ogranicza węzeł mimo spełnionych wymagań.
run(1);state.skillPoints.general=30;
unlockSkill("krzepa","general");unlockSkill("krzepa","general");unlockSkill("krzepa","general");
assert.equal(statuses().get("zelazna-wola").canBuy,false,"minimalny poziom 2");

// Cykle (połączenia boczne): Zahartowanie ↔ Żniwiarz.
run(2);state.skillPoints.general=40;
assert.ok(!unlockSkill("zniwiarz","general")&&!unlockSkill("zahartowanie","general"));
unlockSkill("twarda-skora","general");
assert.ok(unlockSkill("zniwiarz","general"),"jedna ścieżka od centrum wystarcza w trybie ANY");
assert.ok(unlockSkill("zahartowanie","general"),"połączenie boczne w drugą stronę");
assert.equal(statuses().get("zniwiarz").status,"maxed");

// Dwa koła są niezależne: punkty, rangi i węzły.
run();
assert.ok(unlockSkill("zadza-krwi"),"węzeł podklasy wydaje punkt podklasy");
assert.deepEqual({...state.skillPoints},{general:5,subclass:0});
assert.ok(!unlockSkill("krwawy-trans"),"bez punktów podklasy");
assert.ok(unlockSkill("krzepa"),"bez wskazanej puli znajduje węzeł koła ogólnego");
assert.deepEqual({...state.skillPoints},{general:4,subclass:0});
assert.deepEqual(ownedSkills().map(({pool,node,rank})=>pool+":"+node.id+":"+rank).sort(),["general:krzepa:1","subclass:zadza-krwi:1"]);

// Węzły jednorazowe (starego formatu) zachowują się jak dawniej.
const old=skillWheelFor("subclass").nodes[0];
assert.equal(old.maxRank,undefined);
assert.equal(skillStatuses("subclass").get(old.id).max,1);
assert.equal(skillStatuses("subclass").get(old.id).status,"maxed");

// Awans: +1 punkt ogólny co poziom, +1 punkt podklasy co trzeci awans.
run();
const seen=[];
for(let level=2;level<=7;level++){
  state.exp=xpNeed();awardSkillLevels(()=>{});
  seen.push(state.skillPoints.general+"/"+state.skillPoints.subclass);
}
assert.deepEqual(seen,["6/1","7/1","8/2","9/2","10/2","11/3"]);
run();state.exp=xpNeed()+50*3+1;awardSkillLevels(()=>{});
assert.equal(state.level,3);assert.deepEqual({...state.skillPoints},{general:7,subclass:1},"kilka poziomów naraz");

// Własne ustawienia puli (GDS): inna nagroda i odstęp.
const savedRules=JSON.stringify(skillCatalog.settings);
Object.assign(skillCatalog.settings.subclass,{startingPoints:0,pointsPerGrant:2,levelsPerGrant:2});
run();state.skillPoints.subclass=skillCatalog.settings.subclass.startingPoints;
for(let level=2;level<=5;level++){state.exp=xpNeed();awardSkillLevels(()=>{})}
assert.equal(state.skillPoints.subclass,4);
Object.assign(skillCatalog.settings,JSON.parse(savedRules));

// Syntetyczny graf: cykl bez drogi od centrum, tryb ALL i wymagana ranga w grze.
const synthetic={id:"synthetic",name:"Test",rings:[{id:"inner",radius:150}],nodes:[],links:[]};
const make=(id,extra)=>({id,name:id,description:"",image:"",icon:"",cost:1,level:1,x:0,y:0,ringId:"inner",requireMode:"all",modifiers:{dmg:1},effects:[],...extra});
synthetic.nodes.push(make("a",{maxRank:2}),make("b",{requireMode:"any"}),make("c",{requireMode:"any"}),make("d"));
synthetic.links.push({from:"center",to:"a"},{from:"a",to:"b",minRank:2},{from:"c",to:"b"},{from:"b",to:"c"},{from:"a",to:"d"},{from:"c",to:"d"});
skillCatalog.wheels.push(synthetic);
const generalId=skillCatalog.settings.generalWheelId;
skillCatalog.settings.generalWheelId="synthetic";
run();state.skillPoints.general=20;
state.skillRanks.general.set("c",1); // wpis bez ścieżki od centrum (np. po zmianie katalogu)
assert.ok(!unlockSkill("d","general"),"węzeł odłączony od centrum nie otwiera kolejnych");
assert.ok(!unlockSkill("b","general"),"b wymaga rangi 2 węzła a");
unlockSkill("a","general");
assert.ok(!unlockSkill("b","general"),"jedna ranga to za mało");
unlockSkill("a","general");
assert.ok(unlockSkill("b","general"));
assert.ok(unlockSkill("d","general"),"ALL: a i połączony c");
skillCatalog.settings.generalWheelId=generalId;
skillCatalog.wheels.pop();

// Opisy: ranga, aktualna premia oraz premia i koszt następnej rangi.
run();
const tip=skillTooltip(krzepa,[],2,2);
assert.match(tip,/Ranga 2\\/5 · obecnie: Maksymalne HP \\+8 HP/);
assert.match(tip,/Następna ranga \\(3\\/5\\): Maksymalne HP \\+12 HP\\. Koszt: 2 punkty\\./);
assert.match(skillTooltip(krzepa,[],5,null),/Maksymalna ranga/);
assert.equal(skillTooltip(old,[],1,null),skillDescription(old,[]),"węzeł jednorazowy zachowuje dotychczasowy opis");
// Wspólne przyznawanie: dwie niezależne pule, jednorazowy klucz, brak nagrody = brak zmian.
run();
const before={...state.skillPoints};
assert.equal(grantSkillPoints({},"x"),null);
assert.equal(grantSkillPoints({generalPoints:2,subclassPoints:1},"test:a")?.general,2);
assert.deepEqual({...state.skillPoints},{general:before.general+2,subclass:before.subclass+1});
assert.equal(grantSkillPoints({generalPoints:2,subclassPoints:1},"test:a"),null,"ten sam klucz nie przyznaje punktów drugi raz");
assert.equal(state.skillPoints.general,before.general+2);
// Zadanie: nagroda tylko przy pierwszym odebraniu, widoczna w opisie nagrody.
run(1);
const rewardQuest={id:"q-test",name:"Test",description:"",level:1,gold:3,generalPoints:2,subclassPoints:1,enabled:true,locationId:"town"};
assert.match(questRewardsText(normalizeQuest(rewardQuest),questLookup),/3 złota.*2 punkty koła ogólnego.*1 punkt koła podklasy/);
assert.doesNotMatch(questRewardsText(normalizeQuest({...rewardQuest,generalPoints:0,subclassPoints:0}),questLookup),/punkt/);
const questBefore={...state.skillPoints};
worldCatalog.quests.push(rewardQuest);
const rewardInstance=addQuestInstance(questDef("q-test"));rewardInstance.state="active";questComplete(rewardInstance);
state.location="menu";
assert.ok(claimQuest(rewardInstance));
assert.deepEqual({...state.skillPoints},{general:questBefore.general+2,subclass:questBefore.subclass+1});
assert.ok(!claimQuest(rewardInstance),"odebrane zadanie nie przyznaje punktów ponownie");
assert.equal(state.skillPoints.general,questBefore.general+2);
worldCatalog.quests.pop();
// Przeciwnik: nagroda tylko za wygraną, raport i dziennik.
for(const [wins,expected] of [[true,2],[false,0]]){
  run();state.round=7;
  state.enemy={...worldCatalog.enemies[0],hp:1,damage:wins?0:1000,generalPoints:2,subclassPoints:1};
  state.enemyHp=wins?1:100000;state.hp=wins?state.max:1;
  const startGeneral=state.skillPoints.general,r=battleReport();
  const steps=battleSteps(r,()=>true,{view:{log(){}},random:()=>0.5});
  let step;do{step=steps.next()}while(!step.done);
  assert.equal(r.generalPoints,wins?2:0);assert.equal(r.subclassPoints,wins?1:0);
  assert.equal(state.skillPoints.general-startGeneral-(step.value.leveledUp?1:0)>=0,true);
  if(!wins)assert.equal(state.skillPoints.general,startGeneral,"porażka nie przyznaje nagrody");
}
console.log("PASS: nagrody punktowe zadań i przeciwników");
console.log("PASS: dwie pule punktów, rangi, koszty, ścieżki od centrum, cykle, alternatywne drogi, poziomy i nagrody za awans");
})();
`);
test(doc,{scrollTo(){}},callback=>{queueMicrotask(callback);return 0},()=>{},
  {getItem(){return null},setItem(){}},assert).catch(error=>{console.error(error);process.exitCode=1});
