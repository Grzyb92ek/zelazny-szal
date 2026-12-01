const assert=require("node:assert/strict");
const {randomUUID}=require("node:crypto");
const {snapshot,createEngine}=require("./engine.cjs");
const {hardware}=require("./config.cjs");
const {campaignConfig,evolutionConfig}=require("./campaign-config.cjs");
const {normalize,player}=require("./strategy.cjs");
const {rarePlanner}=require("./upgrade-planner.cjs");
const {planWheel}=require("./skill-planner.cjs");
const {campaignSummary,campaignTelemetry,campaignResult}=require("./campaign-stats.cjs");
const {runSeries,discover}=require("./campaign-runner.cjs");
const {benchmark,benchmarkConfig}=require("./runner.cjs");
const {saveParity}=require("./storage.cjs");
const {exportReport}=require("./report.cjs");
const {createServer,host}=require("./server.cjs");
const fs=require("node:fs/promises");
const path=require("node:path");

const original=snapshot();
const requests=[];
function browser(input) {
  const nodes=new Map(), memory=new Map();
  function element(){
    return {dataset:{version:"1.8.1"},style:{setProperty(){}},classList:{add(){},remove(){},toggle(){},contains(){return false}},
      value:"",children:[],setAttribute(){},prepend(){},replaceChildren(...children){this.children=children},
      appendChild(child){this.children.push(child);child.parentNode=this},focus(){},remove(){},
      showModal(){this.open=true},close(){this.open=false}};
  }
  return createEngine(input,{
    document:{createElement:element,getElementById(id){if(!nodes.has(id))nodes.set(id,element());return nodes.get(id)}},
    window:{scrollTo(){},addEventListener(){}},setTimeout(callback){queueMicrotask(callback);return 0},clearTimeout(){},
    localStorage:{get length(){return memory.size},key:index=>[...memory.keys()][index],getItem:key=>memory.get(key)??null,
      setItem:(key,value)=>memory.set(key,value),removeItem:key=>memory.delete(key)},
    AbortSignal,crypto:{randomUUID},fetch:async (url,options)=>{requests.push({url,method:options.method});return {ok:true,json:async()=>({rank:1})}}
  });
}
const work=workers=>({profile:"manual",workers:Math.min(workers,hardware.threads)});
const clone=value=>structuredClone(value);

async function skillDevelopment() {
  const rank=cost=>({cost});
  const nodes=[
    {id:"a",level:1,links:[{from:"center"}],ranks:[rank(1),rank(2)]},
    {id:"b",level:1,links:[{from:"center"}],ranks:[rank(1),rank(4)]},
    {id:"filler",level:1,links:[{from:"center"}],ranks:[rank(1)]},
    {id:"goal",level:2,requireMode:"any",links:[{from:"a",rank:2},{from:"b",rank:2}],ranks:[rank(1)]}
  ];
  const a={id:"a",rank:2,cost:2}, b={id:"b",rank:2,cost:4}, filler={id:"filler",rank:1,cost:1};
  const wheel={nodes,ranks:{a:1,b:1},points:4};
  const value=action=>action.id==="goal"?20:action.id==="filler"?5:1;
  assert.equal(planWheel(wheel,[a,b,filler],1,3,false,value).action,a,"Tańsza alternatywna ścieżka wymaga drugiej rangi.");
  assert.equal(planWheel({...wheel,points:1},[filler],1,3,false,value).action,undefined,"Zachowaj punkt na następną rangę.");
  assert.equal(planWheel(wheel,[a,b,filler],1,1,false,value).action,filler,"Zerowy horyzont pozostawia bieżący zakup.");
  assert.equal(planWheel({...wheel,ranks:{}},[{...a,rank:1,cost:1},filler],1,3,false,
    (action,steps=[])=>action.id==="goal"&&steps.some(step=>step.id==="a"&&step.rank===2)?20:5).action.id,"a");

  const input=fixture(), script=input.scripts.find(row=>row.name==="data/world.js");
  script.source+=`\nfor(const enemy of worldCatalog.enemies)Object.assign(enemy,{generalPoints:2,subclassPoints:1,exp:30});
    // Jedyne aktywne zadanie: Początek drogi na 2. poziomie z nagrodą punktową (reszta zadań wyłączona, żeby bilans punktów był jednoznaczny).
    for(const quest of worldCatalog.quests.slice(1))quest.enabled=false;
    Object.assign(worldCatalog.quests[0],{goal:{level:2},rewards:[{type:"generalPoints",amount:3},{type:"subclassPoints",amount:2}]});`;
  const choices={general:["og-chciwosc","og-szczescie-hazardzisty","og-odsetki","og-szczescie-hazardzisty","og-targowanie"],
    subclass:["zadza-krwi"]};
  const headless=createEngine(input), visible=browser(input), catalog=headless.catalog();
  assert.throws(()=>headless.prepareCampaign(campaignConfig({opening:{general:["og-odsetki"]}},catalog)),/Nielegalny zakup startowy/);
  assert.throws(()=>headless.prepareCampaign(campaignConfig({opening:{subclass:["zadza-krwi","krwawy-trans"]}},catalog)),/Nielegalny zakup startowy/);
  const config=campaignConfig({opening:choices,strategies:["economy"],maxRounds:5},catalog);
  const execute=async (engine,method)=>{
    const summary=campaignSummary(), meter=campaignTelemetry(summary,1,29,{trace:true});
    const run=await engine[method](engine.prepareCampaign(config),29,player(config.strategies[0].params),meter);
    meter.finish(run);
    assert.equal(run.outcome,"roundLimit");
    return campaignResult(summary,1);
  };
  const report=await execute(headless,"runCampaign");
  assert.deepEqual(clone(report),clone(await execute(visible,"runCampaignBrowser")));
  assert.equal(report.openings.length,1);
  assert.equal(report.openings[0].meanUnspentGeneral,0);
  assert.equal(report.openings[0].meanUnspentSubclass,0);
  assert.match(report.openings[0].label,/Szczęście hazardzisty · r\. 2/);
  assert.equal(report.skillRanks.find(row=>row.id==="og-szczescie-hazardzisty"&&row.rank===2).purchases,1);
  for(const [pool,enemy,quest] of [["general",10,3],["subclass",5,2]]){
    const points=kind=>report.pointSources.filter(row=>row.pool===pool&&row.kind===kind).reduce((sum,row)=>sum+row.points,0);
    assert.equal(points("quest"),quest);
    assert.equal(points("enemy"),enemy);
    assert.equal(points("start")+points("quest")+points("enemy")+points("level"),points("spent")+points("remaining"));
  }
  assert.ok(report.economy.interestGold>0);
  assert.equal(report.effectActivations.find(row=>row.id==="og-odsetki-efekt").gold,report.economy.interestGold);
  assert.ok(report.skills.some(row=>row.pool==="subclass"));
  console.log("PASS: otwarcia 5+1, ścieżki alternatywne i rangi, oszczędzanie punktów, osobne bilanse nagród, odsetki i zgodność z przeglądarką.");
}

function fixture(uncommon=false) {
  const input=clone(original);
  const script=name=>input.scripts.find(item=>item.name===name);
  script("data/world.js").source+=`\nworldCatalog.classes[0].gold=120;
    for(const enemy of worldCatalog.enemies){enemy.hp=12;enemy.damage=4;enemy.skill="none";enemy.gold=8;}`;
  script("data/shop.js").source+=`\nObject.assign(shopCatalog,{offerCount:1,consumableChance:100,
    items:itemCatalog.map(item=>({id:item.id,enabled:["bone-helmet","health-potion"].includes(item.id),weight:1}))});`;
  if(uncommon)script("data/items.js").source+='\nitemCatalog.find(item=>item.id==="bone-helmet").rarity="uncommon";';
  script("data/effects.js").source+=`\neffectCatalog.effects.push({id:"test-use",name:"Próba mikstury",trigger:"onUse",action:"gold",target:"self",chance:50,value:3});
    effectCatalog.assignments.push({kind:"item",sourceId:"health-potion",rarity:"cons",effectId:"test-use"});`;
  return input;
}

async function berserkTelemetry(){
  const input=fixture();
  input.scripts.find(row=>row.name==="data/skills.js").source+="\nskillCatalog.settings.subclass.startingPoints=5;";
  input.scripts.find(row=>row.name==="data/world.js").source+=
    "\nfor(const enemy of worldCatalog.enemies)Object.assign(enemy,{hp:130,damage:7});";
  const engine=createEngine(input);
  const config=campaignConfig({count:1,maxRounds:1,seed:29,...work(1),
    opening:{subclass:["sila-w-cierpieniu","krwawa-przemiana","okrzyk-bojowy","rage","wielki-gniew"]}},engine.catalog());
  const report=await runSeries(input,config,{className:"Barbarzyńca",subclassName:"Berserk"});
  assert.equal(report.status,"completed");
  assert.equal(report.results.completed,1);
  const byId=id=>report.results.effectActivations.find(row=>row.id==="berserk-"+id)?.activations;
  assert.equal(byId("okrzyk-bojowy"),1);
  for(const id of ["krwawa-przemiana","rage","wielki-gniew-1","wielki-gniew-2"])
    assert.ok(byId(id)>0,id);
  const rows=report.results.effectActivations;
  const amplified=rows.find(row=>row.id==="berserk-wielki-gniew-1"), rage=rows.find(row=>row.id==="berserk-rage");
  assert.equal(amplified.fightsWithActivation,1);
  assert.ok(amplified.eligibleEvents>=amplified.activations&&amplified.changes["stat:speed:read"]>0);
  assert.ok(rage.attacksWithStacks>0&&rage.stacksOnAttacks>=rage.attacksWithStacks);
  assert.match(exportReport(report,"md"),/Wielki gniew \(wzmocnienie kumulacji\)/);
  assert.match(exportReport(report,"md"),/Wielki gniew \(obrażenia od kumulacji\)/);
}

async function upgradePlanning() {
  for(const uncommon of [false,true]){
    const input=fixture(uncommon), headless=createEngine(input), visible=browser(input);
    const config=campaignConfig({maxRounds:8},headless.catalog());
    const strategy=normalize("collector",{rarePlanning:1,rarePatience:8,rareBudget:1,rareSearch:1,rareMinHp:0,reserve:0});
    const trace=[[],[]];
    const hooks=index=>({
      trace:(type,state)=>trace[index].push(clone({type,state})),
      observe:(type,data)=>{if(type==="action"&&data.type==="buy"&&data.item.id==="bone-helmet")trace[index].push(clone({type,data}))},
      onRare:data=>trace[index].push(clone({type:"rare",data})),
      onPlan:data=>trace[index].push(clone({type:"plan",data}))
    });
    const left=headless.runCampaign(headless.prepareCampaign(config),21,player(strategy),hooks(0));
    const right=await visible.runCampaignBrowser(visible.prepareCampaign(config),21,player(strategy),hooks(1));
    assert.deepEqual(clone(left),clone(right));
    assert.deepEqual(trace[0],trace[1]);
    const purchases=trace[0].filter(row=>row.type==="action");
    assert.equal(purchases.length,uncommon?2:4,"Legalna liczba opłaconych ofert.");
    assert.ok(purchases.every(row=>row.data.gold===-row.data.price));
    assert.equal(purchases.filter(row=>row.data.promoted).length,uncommon?0:2);
    assert.equal(purchases.filter(row=>row.data.merged).length,1);
    const beforeMerge=trace[0].find(row=>row.type==="buy"&&row.state.backpack.some(entry=>entry?.item.id==="bone-helmet"));
    if(!uncommon)assert.ok(beforeMerge,"Druga para jest przechowywana w plecaku.");
    const start=trace[0].find(row=>row.type==="plan"&&row.data.type==="start");
    assert.equal(start.data.missing,uncommon?2:4);
    assert.ok(trace[0].some(row=>row.type==="plan"&&row.data.reason==="completed"));
    assert.equal(left.state.gear.helmet.rarity,"rare");
    assert.ok(left.state.permanentHpBonus>0);
  }

  const plan=rarePlanner(normalize("collector",{rarePlanning:1,rareBudget:1,rareSearch:1,rarePatience:2,reserve:0}),
    ({item})=>item.dmg??0);
  const target={id:"test",name:"Cel",price:10,missing:2,hasCopy:true,offered:true,requiresSpace:false,probability:.5,
    displaced:[[]],rare:{item:{dmg:28},effects:[]}};
  const buy={type:"buy",item:{id:"test"}}, sell={type:"sell",item:{id:"test"}}, reroll={type:"reroll",price:3}, events=[];
  const state={phase:"main",round:1,hp:100,max:100,gold:80,space:3,potions:1,actions:[buy,sell,reroll],
    upgrades:()=>({options:[target],ownedRare:new Set(),rerolls:2,stats:{},effects:[]})};
  const emit=row=>events.push(row);
  plan.review(state,false,emit);
  assert.ok(plan.modify(buy,0,state)>0);
  assert.equal(plan.modify(sell,5,state),-Infinity);
  assert.equal(plan.modify(reroll,1,state),-Infinity,"Nie przelosowuj, jeśli komponent jest już w sklepie.");
  target.offered=false;state.actions=[sell,reroll];state.round++;
  plan.review(state,false,emit);
  assert.ok(plan.modify(reroll,0,state)>0,"Poszukaj brakującej kopii.");
  plan.afterAction(reroll);
  state.hp=1;
  plan.review(state,true,emit);
  assert.equal(plan.modify(sell,5,state),5,"Zagrożenie znosi ochronę komponentu.");
  assert.equal(events.at(-1).reason,"danger");
  const aggregate=campaignSummary();
  for(const won of [true,false]){
    const stats=campaignTelemetry(aggregate,won?1:2,3);
    const enemy={id:"goblin",name:"Goblin",category:1,skill:"dodge",skillName:"Unik"};
    const effects=[{id:"A",name:"Efekt A",source:"item:a",rare:true},{id:"B",name:"Efekt B",source:"item:b",rare:true}];
    stats.observe("encounter",{round:1,enemy,gear:[],skills:[],effects});
    stats.observe("effect",{side:"enemy",id:"dodge",name:"Unik"});
    stats.observe("effect",{side:"player",...effects[0]});
    if(won)stats.observe("effect",{side:"player",...effects[1]});
    stats.observe("battle",{round:1,enemy,outcome:won?"win":"loss",gold:0});
    stats.finish({outcome:won?"roundLimit":"death",round:1,gold:0,level:1,score:0,wins:Number(won),attacks:0});
  }
  const combined=campaignResult(aggregate,2,2);
  assert.equal(combined.abilities.length,1);
  assert.equal(combined.abilities[0].activations,2);
  assert.equal(combined.rare.synergies[0].winRate,.5);
  assert.equal(combined.rare.synergies[0].winRateWithBoth,1);
  console.log("PASS: dwa i cztery legalne zakupy, przechowanie kopii, połączenie, zgodność planu z przeglądarką, szukanie i porzucenie celu.");
}

function scripted() {
  let stage=0,sold=false;
  const standard=player(normalize("balanced"));
  return (state,random)=>{
    const locate=type=>state.actions.find(a=>a.type===type&&(!a.item||a.item.id==="bone-helmet"));
    if(state.round===1&&state.phase==="main"){
      const steps=["buy","unequip","equip","reroll","buy","reroll","buy"];
      const action=locate(steps[stage]);
      if(action){stage++;return action}
    }
    // Sprzedaż w drugiej rundzie (po zwycięstwie z premią trwałego HP), żeby pokrycie nie zależało od wyborów strategii.
    if(state.round===2&&state.phase==="main"&&!sold){
      const sale=state.actions.find(a=>a.type==="sell"&&a.item?.id!=="bone-helmet");
      if(sale){sold=true;return sale}
    }
    return standard(state,random);
  };
}

function thornsEquipment() {
  const input=fixture();
  const source=name=>input.scripts.find(script=>script.name===name);
  const helmets=["horned-helmet","bone-helmet"];
  source("data/items.js").source+=`\n
    for(const [id,stats] of ${JSON.stringify([[helmets[0],{armor:5,crit:0}],[helmets[1],{armor:0,dmg:0,damageReflect:2.2}]])})
      Object.assign(itemCatalog.find(item=>item.id===id),stats);`;
  source("data/shop.js").source+=`\n
    Object.assign(shopCatalog,{offerCount:2,consumableChance:0,rerolls:0});
    for(const row of shopCatalog.items)row.enabled=${JSON.stringify(helmets)}.includes(row.id);`;
  source("data/effects.js").source+=`\n
    for(const [item,stat] of ${JSON.stringify([[helmets[0],"damageReflect"],[helmets[1],"armor"]])}){
      const id="test-"+item;
      effectCatalog.effects.push({id,name:id,trigger:"onHit",action:"damageFromStat",sourceStat:stat,target:"opponent",value:100});
      effectCatalog.assignments.push({kind:"item",sourceId:item,rarity:"common",effectId:id});
    }`;
  const engine=createEngine(input);
  const config=campaignConfig({maxRounds:1},engine.catalog());
  const strategy=player(normalize("thorns"));
  const equipped=[];
  let purchases=0;
  const result=engine.runCampaign(engine.prepareCampaign(config),12345,(view,random)=>{
    if(purchases<helmets.length){
      const buy=view.actions.find(action=>action.type==="buy"&&action.item.id===helmets[purchases]);
      assert.ok(buy,"Oba hełmy są dostępne w sklepie.");
      purchases++;
      return buy;
    }
    return strategy({...view,actions:view.actions.filter(action=>action.type==="equip"||action.type==="unequip")},random);
  },{observe:(type,row)=>{if(type==="action"&&row.type==="equip")equipped.push(row.item.id)}});
  assert.equal(result.outcome,"roundLimit",JSON.stringify(equipped));
  assert.deepEqual(equipped,[helmets[1]],"Lepszy zestaw nie powinien oddać miejsca gorszemu.");
  console.log("PASS: Ciernie wymieniają hełm raz i przechodzą do walki.");
}

async function parity() {
  const mixed=fixture();
  const modes=[{input:original,maxRounds:25,seeds:Array.from({length:64},(_,i)=>12345+i)},
    {input:mixed,maxRounds:10,seeds:[0,1,2,3]}];
  const mismatches=[], coverage={action:new Set(),outcome:new Set(),states:new Set()};
  let comparisons=0;
  for(const mode of modes){
    const headless=createEngine(mode.input), visible=browser(mode.input);
    for(const seed of mode.seeds){
      comparisons++;
      const config=campaignConfig({maxRounds:mode.maxRounds},headless.catalog());
      const policy=mode.input===mixed?scripted:()=>player(normalize("balanced"));
      const traces=[[],[]], combat=[[],[]];
      const hooks=index=>({trace:(type,state)=>traces[index].push(clone({type,...state})),
        battleTrace:(type,data)=>combat[index].push(clone({type,...data})),observe:(type,data)=>{
          if(index===0&&type==="action"){coverage.action.add(data.type);if(data.promoted)coverage.action.add("promote");if(data.merged)coverage.action.add("merge");}
        }});
      try{
        const sizeBefore=requests.length;
        const left=headless.runCampaign(headless.prepareCampaign(config),seed,policy(),hooks(0));
        assert.equal(requests.length,sizeBefore,"Headless nie wywołuje transportu rankingu.");
        // Browser records the same ordered mechanical events through the actual fight entry point.
        const right=await visible.runCampaignBrowser(visible.prepareCampaign(config),seed,policy(),hooks(1));
        assert.ok(["death","roundLimit"].includes(left.outcome),left.message);
        assert.deepEqual(clone(left),clone(right),"Wynik rozgrywki");
        assert.deepEqual(traces[0],traces[1],"Stan po decyzjach i walkach");
        assert.deepEqual(combat[0],combat[1],"Kolejność zdarzeń walki");
        coverage.outcome.add(left.outcome);
        if(left.state.permanentHpBonus>0)coverage.states.add("trwałe HP");
        if(left.level>1)coverage.states.add("awans");
        if(left.state.level>1&&Object.values(left.state.quests.defs).some(row=>row.claimed>0))coverage.states.add("ukończony quest");
      }catch(error){mismatches.push({seed,message:error.message.slice(0,500)})}
    }
  }
  for(const [area,commands] of Object.entries({action:["buy","sell","equip","unequip","reroll","use","skill","accept","claim","promote","merge"],
    outcome:["death","roundLimit"],states:["trwałe HP","awans","ukończony quest"]})) {
    for(const key of commands)if(!coverage[area].has(key))mismatches.push({seed:"—",message:"Brak w pokryciu: "+key});
  }
  const evidence={...original.meta,comparisons,mismatches,coverage:Object.fromEntries(Object.entries(coverage).map(([key,value])=>[key,[...value].sort()]))};
  await saveParity(evidence,"campaign");
  assert.equal(mismatches.length,0,JSON.stringify(mismatches));
  assert.ok(requests.some(row=>row.method==="POST")&&requests.every(row=>row.url.endsWith("/global-ranking")));
  console.log(`PASS: ${comparisons} pełnych rozgrywek, jednakowy ślad decyzji, walk i stan, ranking tylko w przeglądarce.`);
}

async function determinism() {
  const engine=createEngine(original), catalog=engine.catalog();
  const config=campaignConfig({count:110,maxRounds:18,strategies:["balanced","random","collector"],traceIndex:3,...work(1)},catalog);
  const build={className:"Barbarzyńca",subclassName:"Berserk"};
  const one=await runSeries(original,config,build);
  const several=await runSeries(original,{...config,...work(4)},build);
  assert.deepEqual(one.results,several.results);
  assert.deepEqual(one.groups.map(x=>x.results),several.groups.map(x=>x.results));
  assert.equal(one.results.completed,330);
  assert.equal(one.results.unstarted,0);
  assert.deepEqual(one.results.anomalies,{});
  assert.equal(one.results.rare.created,one.results.economy.merge);
  assert.equal(one.results.rare.distribution.n,330);
  assert.equal(one.results.rare.withRare,one.results.rare.firstRound.n);
  assert.equal(one.results.openings.reduce((sum,row)=>sum+row.runs,0),330);
  assert.ok(one.results.synergies.full.wheelPair.length>0);
  assert.equal(one.results.rare.plans.reduce((n,row)=>n+row.started-(row.completed??0)-(row.unmet??0),0),0);
  const abilityKeys=one.results.abilities.map(row=>row.enemy+"/"+row.name);
  assert.equal(abilityKeys.length,new Set(abilityKeys).size);
  assert.ok(one.results.abilities.some(row=>row.kind==="ability"&&row.activations>0&&row.observations>=row.activations));
  assert.ok(exportReport(one,"ai").length<exportReport(one,"md").length);
  assert.match(exportReport(one,"csv"),/Histogram/);
  const measured=await benchmark(original,{...config,traceIndex:null},build,benchmarkConfig(36,2,1),{candidates:[...new Set([1,work(4).workers])]});
  assert.ok(measured.rows.every(row=>row.valid&&row.mismatches===0));
  assert.equal(new Set(measured.rows.flatMap(row=>row.measurements.map(x=>x.fingerprint))).size,1);
  const prepare=engine.prepareCampaign(config);
  assert.equal(engine.runCampaign(prepare,4,()=>({type:"buy",index:999})).outcome,"transaction");
  const bounded=engine.prepareCampaign({...config,maxActions:1});
  assert.equal(engine.runCampaign(bounded,4,player(normalize("balanced"))).outcome,"actionLimit");
  const protocol=evolutionConfig({population:5,generations:2,runs:8,holdout:8,finalists:2,elites:1});
  const x=await discover(original,config,build,protocol,catalog);
  assert.equal(x.validations.length,2);
  assert.ok(new Set(x.generations[1].ranking.map(row=>row.origin)).has("losowa"));
  assert.equal(x.generations[0].ranking[0].id,x.generations[1].ranking.find(row=>row.origin==="elita").id);
  assert.ok(x.generations.every(row=>row.diversity>0));
  assert.ok(x.generations[1].ranking.some(row=>row.origin==="potomek"&&Number.isFinite(row.params.rarePlanning)));
  assert.ok(x.generations[1].ranking.some(row=>row.origin==="potomek"&&Object.hasOwn(row.params.startSkills,"general/og-brutalnosc:2")));
  const descendant=x.generations[1].ranking.find(row=>row.origin==="potomek");
  assert.ok(x.generations.flatMap(row=>row.ranking).every(row=>row.params.weights.damageTaken<=0));
  assert.equal(normalize("balanced",descendant.params).weights.damageTaken,descendant.params.weights.damageTaken);
  assert.ok(Object.hasOwn(descendant.params.skills,"berserk/wielki-gniew:1"));
  assert.ok(Object.hasOwn(descendant.params.effects,"amplifyStat"));
  assert.ok(Object.hasOwn(descendant.params.effects,"damagePerStack"));
  assert.ok(x.generations[0].ranking.every(row=>row.training.openings.length>0));
  assert.ok(Array.from({length:8},(_,i)=>(x.trainingSeed+i)>>>0).every(seed=>!Array.from({length:8},(_,i)=>(x.holdoutSeed+i)>>>0).includes(seed)));
  assert.ok(JSON.parse(exportReport(x,"strategies")).length);
  const cancel=new AbortController();
  let saved;
  const stopped=await discover(original,{...config,...work(4)},build,protocol,catalog,{signal:cancel.signal,onCheckpoint:value=>{
    saved=clone(value);
    if(value.generations.length===1)cancel.abort();
  }});
  assert.equal(stopped.status,"stopped");
  assert.equal(saved.generations.length,1);
  const resumed=await discover(original,{...config,...work(4)},build,protocol,catalog,{resume:saved});
  assert.deepEqual(x.generations,resumed.generations);
  assert.deepEqual(x.validations,resumed.validations);
  console.log("PASS: 330 kampanii deterministycznych na 1 i 4 workerach, anomalie, selekcja i różnorodność, niezależne seedy oraz wznowienie.");
}

async function apiTests(){
  const server=createServer(), owned=[];
  let experiment;
  await new Promise((resolve,reject)=>{server.once("error",reject);server.listen(0,host,resolve)});
  const origin=`http://${host}:${server.address().port}`;
  const get=route=>fetch(origin+route);
  const post=(route,data)=>fetch(origin+route,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});
  async function finish(){
    for(let attempt=0;attempt<200;attempt++){
      const job=await (await get("/api/job")).json();
      if(job.id)owned.push(job.id);
      if(job.status==="completed")return job;
      assert.notEqual(job.status,"error",job.error);
      await new Promise(resolve=>setTimeout(resolve,30));
    }
    assert.fail("Przekroczono czas testu HTTP");
  }
  try{
    assert.equal((await get("/campaign-ui.js")).status,200);
    assert.equal((await post("/api/campaign",{config:{count:0}})).status,400);
    assert.equal((await post("/api/campaign",{config:{count:12,maxRounds:8,opening:{general:["og-celnosc","og-celnosc"]},...work(2)}})).status,202);
    const full=await finish();
    const report=await (await get(`/api/report/${full.id}?format=ai`)).text();
    assert.match(report,/Porównanie strategii/);
    assert.match(report,/Konfiguracje startowe przed pierwszą walką/);
    const options={config:{maxRounds:5,...work(2)},evolution:{population:4,generations:1,runs:4,holdout:4,elites:1,finalists:1}};
    assert.equal((await post("/api/evolution",options)).status,202);
    const evolved=await finish();experiment=evolved.experimentId;
    assert.ok((await (await get("/api/experiments")).json()).some(row=>row.id===experiment));
    assert.ok(JSON.parse(await (await get(`/api/report/${evolved.id}?format=strategies`)).text()).length);
    assert.equal((await get("/api/experiment/"+experiment)).status,200);
    assert.equal((await post("/api/evolution",{resume:experiment,moreGenerations:1})).status,202);
    await finish();
    assert.equal((await (await get("/api/experiment/"+experiment)).json()).generations.length,2);
    console.log("PASS: HTTP, skrót dla AI, eksport strategii, zapis i kontynuacja eksperymentu.");
  }finally{
    await new Promise(resolve=>server.close(resolve));
    for(const id of new Set(owned))await fs.unlink(path.join(__dirname,".local","reports",id+".json"));
    if(experiment)await fs.unlink(path.join(__dirname,".local","experiments",experiment+".json"));
  }
}

(async()=>{thornsEquipment();await skillDevelopment();await berserkTelemetry();await parity();await upgradePlanning();await determinism();await apiTests()})().catch(error=>{console.error(error);process.exitCode=1});
