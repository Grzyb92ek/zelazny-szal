const {structuredClone} = globalThis;
const {enemyRankIds} = require("../../js/enemy-rules.js");
const complete = new Set(["death","roundLimit"]);
const tables = ["items","combos","enemies","rounds","abilities","paths","acquisition","rareItems","plans","rareEffectPairs","quests",
  "skillRanks","openings","pointSources","effectActivations","enemyRanks","enemyKinds","enemyBonuses","pathOffers","variants","huntTargets"];
// Polowania: próby tropienia, spotkania naturalne i wymuszone, wybory i pominięcia celu, postęp wg rangi, czas blokowania slotu i dodatkowe starcia IV.
const huntTotalKeys = ["huntRolls","huntRollSuccess","huntForced","huntForcedIV","huntCrossCategory","huntNatural","huntTaken","huntSkipped","huntWins","huntWinsCommon","huntWinsUncommon","huntWinsRare",
  "huntFights","huntDeaths","blockRounds","contractBlockRounds","blockedOpen","ivEncounters"];
const questTotalKeys = ["pools","exp","gold","spentGold","generalPoints","subclassPoints","potions","spentPotions","items","levels","accepted","completed","claimed","abandoned",...huntTotalKeys];
const economyKeys = ["earned","spent","unused","battleGold","salesGold","questGold","purchaseGold","rerollGold",
  "stolenGold","startGold","interestGold","stealAttempts","stealSuccesses","stealEmpty","stolenBattles","buy","sell","equip","unequip","promote","merge","reroll","use","accept","claim","deliver","abandon","skill"];
const goldKeys=new Set(["earned","spent","unused","battleGold","salesGold","questGold","purchaseGold","rerollGold","stolenGold","startGold","interestGold"]);
const skillIdentity=({pool,wheel,id})=>[pool??null,wheel??null,id];
const skillKey=skill=>JSON.stringify(skillIdentity(skill));
const skillLabel=({pool,name,rank})=>[pool==="general"?"Ogólne":pool==="subclass"?"Podklasa":null,name,rank&&"r. "+rank].filter(Boolean).join(" · ");
const itemKey = item => item.id+"/"+item.rarity;
const itemLabel = item => item.name+" ["+({common:"posp.",uncommon:"nieposp.",rare:"rzadki",cons:"użytk."}[item.rarity]??item.rarity)+"]";
const bucket = round => round<=4?"1–4":round<=9?"5–9":round<=14?"10–14":round<=19?"15–19":round<=29?"20–29":round<=49?"30–49":"50+";
const sorted = map => [...map].sort(([a],[b])=>String(a).localeCompare(String(b),"en"));
function count(target,key,delta=1){target[key]=(target[key]??0)+delta}
function entry(map,key,labels={}) {
  if(!map.has(key))map.set(key,{...labels});
  return map.get(key);
}
function mergeNumbers(to,from) {
  for(const [key,value] of Object.entries(from)) {
    if(typeof value==="number"&&!["rank","cost"].includes(key))count(to,key,value);
    else to[key]??=value;
  }
}
const cents = value => Math.round(value*100);

function campaignSummary() {
  return {done:0, completed:0, battles:0, attacks:0, bestRound:0, healing:{player:0,enemy:0}, outcomes:{death:0,roundLimit:0,stopped:0},
    economy:Object.fromEntries(economyKeys.map(key=>[key,0])), deathRounds:{}, reachedRounds:{}, levels:{}, scores:{},
    rareCreated:0,rareCounts:{},firstRareRounds:{},planReasons:{},planBlockers:{},
    questTotals:Object.fromEntries(questTotalKeys.map(key=>[key,0])),
    blocks:{playerAttempts:0,playerBlocks:0,playerPrevented:0,enemyAttempts:0,enemyBlocks:0,enemyPrevented:0},playerEffects:{},
    ...Object.fromEntries(tables.map(key=>[key,new Map()])),anomalies:new Map(),trace:null};
}

function campaignTelemetry(total,index,seed,{detail=true,trace=false}={}) {
  const equipped=new Map(), acquisition=new Map(), combos=new Map(), route=[], diagnoses=new Map(), log=trace?[]:null;
  // Zadania zajmujące slot (kontrakt losowy albo zadanie bojowe): od przyjęcia do ukończenia, porzucenia lub końca rozgrywki.
  const held=new Map();
  const outcome = {bestRound:0,omitted:0};
  let current,rareCount=0,firstRare,plan,startGold=0,opening;
  const noteItem = (item,key,n=1) => {if(item) count(entry(total.items,itemKey(item),{id:item.id,name:item.name,rarity:item.rarity}),key,n)};
  const first = (item,round) => {if(item&&!acquisition.has(itemKey(item)))acquisition.set(itemKey(item),{...item,round})};
  const observeCombo = (kind,list,round) => {
    const ordered=list.slice().sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
    const key=JSON.stringify([kind,...ordered.map(({id})=>id)]);
    const row=entry(combos,key,{kind,labels:ordered.map(({name})=>name).join(" + "),first:round,exposure:0});
    row.exposure++;
  };
  function battleEffect(key,name,kind,activated) {
    if(!current)return;
    const known=entry(current.effects,key,{name,kind,activated:false});
    if(activated)known.activated=true;
  }
  const effectKey = effect => JSON.stringify([effect.source,effect.id]);
  function playerEffect(data){
    const row=entry(total.effectActivations,effectKey(data),{id:data.id,name:data.name,source:data.source,changes:{}});
    row.action??=data.action;
    row.trigger??=data.trigger;
    return row;
  }
  function points(kind,id,amounts) {
    for(const [pool,value] of Object.entries(amounts??{})){
      if(!value)continue;
      const row=entry(total.pointSources,JSON.stringify([kind,id,pool]),{kind,id,pool});
      count(row,"points",value);count(row,"events");
    }
  }
  function onOpening({skills,points:remaining,subclassId}) {
    const ordered=[...skills].sort((a,b)=>skillKey(a).localeCompare(skillKey(b),"en"));
    const key=JSON.stringify([subclassId,...ordered.map(skill=>[...skillIdentity(skill),skill.rank])]);
    opening={key,subclassId,nodes:ordered.map(skill=>({...skill})),label:ordered.map(skillLabel).join(" + ")||"Bez zakupów",
      unspentGeneral:remaining.general,unspentSubclass:remaining.subclass};
  }
  const opponent = enemy => entry(total.enemies,enemy.id,{name:enemy.name,categoryLabel:String(enemy.category)});
  function onRare({round,item}) {
    total.rareCreated++;rareCount++;
    firstRare??=round;
    const row=entry(total.rareItems,item.id,{id:item.id,name:item.name});
    count(row,"created");count(row,"sumRound",round);
  }
  function onPlan(data) {
    if(data.type==="start"){
      plan={id:data.id,name:data.name};
      count(entry(total.plans,data.id,plan),"started");
    }else if(data.type==="progress"&&plan?.id===data.id){
      plan.blocker=data.reason;
    }else if(data.type==="end"){
      concludePlan(data.reason,plan?.blocker);
    }
    if(log)noteTrace("planUlepszenia",{plan:data});
  }
  function concludePlan(reason,blocker) {
    if(!plan)return;
    const row=entry(total.plans,plan.id,{id:plan.id,name:plan.name});
    if(reason==="completed")count(row,"completed");
    else{
      count(row,"unmet");
      count(total.planReasons,reason);
      if(blocker)count(total.planBlockers,blocker);
    }
    plan=null;
  }
  function observe(type,data) {
    if(type==="start"){startGold=data.gold;points("start",null,data.points)}
    else if(type==="offers"){
      for(const item of data.items)noteItem(item,"offered");
    }else if(type==="action"){
      count(total.economy,data.type);
      if(data.gold>0)count(total.economy,"earned",cents(data.gold));
      if(data.gold<0)count(total.economy,"spent",cents(-data.gold));
      if(data.type==="buy"){
        noteItem(data.item,"bought");noteItem(data.upgrade,"upgraded");first(data.upgrade??data.item,data.round);
        if(data.promoted)count(total.economy,"promote");
        if(data.merged)count(total.economy,"merge");
        count(total.economy,"purchaseGold",cents(data.price));
      }
      if(data.type==="sell"){noteItem(data.item,"sold");count(total.economy,"salesGold",cents(data.gold))}
      if(data.type==="use")noteItem(data.item,"used");
      if(data.type==="reroll")count(total.economy,"rerollGold",cents(data.price));
      if(data.type==="claim"){
        count(total.economy,"questGold",cents(data.gold));points("quest",data.id,data.pointReward);
      }
      if(data.type==="skill"){
        const {pool,wheel,id,name,rank,cost}=data;
        const row=entry(total.skillRanks,JSON.stringify([skillKey(data),rank]),{pool,wheel,id,name,rank,cost});
        count(row,"purchases");
        points("spent",null,{[pool]:cost});
        route.push(skillLabel(data));
      }
      const previous=new Map();
      for(const item of data.previousGear)previous.set(itemKey(item),(previous.get(itemKey(item))??0)+1);
      for(const item of data.gear) {
        const key=itemKey(item), available=previous.get(key)??0;
        if(available)previous.set(key,available-1);
        else noteItem(item,"equipped");
      }
    }else if(type==="quest"){
      const totals=total.questTotals;
      if(data.type==="pool"){count(totals,"pools");return}
      if(!data.defId)return;
      const row=entry(total.quests,data.defId,{id:data.defId,name:data.name??data.defId,kind:data.kind,availability:data.availability});
      row.kind??=data.kind;row.availability??=data.availability;
      const key={offered:"offered",accepted:"accepted",completed:"completed",claimed:"claimed",abandoned:"abandoned",expired:"expired",delivered:"delivered"}[data.type];
      if(key)count(row,key);
      const release=()=>{
        const hold=held.get(data.id);
        if(!hold)return;
        held.delete(data.id);
        count(row,"blockRounds",data.round-hold.round);count(totals,"blockRounds",data.round-hold.round);
        if(hold.random)count(totals,"contractBlockRounds",data.round-hold.round);
      };
      if(data.type==="accepted"){
        count(totals,"accepted");count(row,"acceptRound",data.round);count(row,"acceptLevel",data.level);
        // Slot zajmują tylko kontrakty losowe i zadania bojowe (próby, polowania); zadania startowe i poziomowe działają równolegle.
        if(data.availability==="random"||data.kind==="hunt"||data.kind==="trial")held.set(data.id,{round:data.round,defId:data.defId,random:data.availability==="random"});
      }
      if(data.type==="completed"){
        count(totals,"completed");count(row,"completeRound",data.round);count(row,"winsToComplete",data.winsSinceAccept??0);
        release();
      }
      if(data.type==="abandoned"){count(totals,"abandoned");release()}
      if(data.type==="huntRoll"){count(totals,"huntRolls");count(row,"huntRolls");if(data.success){count(totals,"huntRollSuccess");count(row,"huntRollSuccess")}}
      if(data.type==="huntMatch"){count(totals,"huntNatural");count(row,"huntNatural")}
      if(data.type==="huntForced"){
        count(totals,"huntForced");count(row,"huntForced");
        if(data.category===4&&data.poolCategory===4)count(totals,"huntForcedIV");
        if(data.category!==data.replacedCategory){count(totals,"huntCrossCategory");count(row,"huntCrossCategory")}
      }
      if(data.type==="huntChoice"){const field=data.taken?"huntTaken":"huntSkipped";count(totals,field);count(row,field)}
      if(data.type==="huntProgress"){
        const field="huntWins"+data.rank.charAt(0).toUpperCase()+data.rank.slice(1);
        for(const target of [totals,row]){count(target,"huntWins");count(target,field)}
      }
      if(data.type==="delivered"){
        if(data.gold<0){count(row,"spentGold",cents(-data.gold));count(totals,"spentGold",cents(-data.gold))}
        if(data.potions){count(row,"spentPotions",data.potions);count(totals,"spentPotions",data.potions)}
      }
      if(data.type==="claimed"){
        count(totals,"claimed");
        for(const [field,amount] of [["exp",data.exp],["gold",data.gold],["generalPoints",data.generalPoints],["subclassPoints",data.subclassPoints],
            ["potions",data.potions],["levels",data.levels],["items",data.items?.length??0]]){
          if(!amount)continue;
          count(row,field,field==="gold"?cents(amount):amount);
          count(totals,field,field==="gold"?cents(amount):amount);
        }
      }
    }else if(type==="encounter"){
      current={effects:new Map(),activePlayer:new Set(),activatedRows:new Set(),rarePairs:[],enemy:data.enemy,trial:data.trial??null,hunt:data.hunt??null,huntTarget:Boolean(data.huntTarget)};
      if(data.enemy.skillName)battleEffect("ability:"+data.enemy.skill,data.enemy.skillName,"ability",false);
      const items=data.gear.map(item=>({id:itemKey(item),name:itemLabel(item)}));
      const effects=[...new Map(data.effects.map(effect=>[effect.id,effect])).values()];
      if(data.effects.some(effect=>effect.rare)){
        const sources=[...new Map(data.effects.map(effect=>[effectKey(effect),effect])).entries()].sort(([a],[b])=>a<b?-1:a>b?1:0);
        for(let i=0;i<sources.length;i++)for(let j=i+1;j<sources.length;j++){
          const [a,left]=sources[i], [b,right]=sources[j];
          if(!left.rare&&!right.rare)continue;
          const label=effect=>effect.name+(effect.rare?" [rzadki]":"");
          const key=JSON.stringify([a,b]);
          current.rarePairs.push({a,b,key,label:label(left)+" + "+label(right)});
          observeCombo("rareEffectPair",[{id:a,name:label(left)},{id:b,name:label(right)}],data.round);
        }
      }
      for(const item of data.gear) {
        noteItem(item,"rounds");
        const key=itemKey(item);
        const row=entry(equipped,key,{item,first:data.round,rounds:0});
        row.rounds++;
      }
      for(let i=0;i<items.length;i++){
        for(let j=i+1;j<items.length;j++){
          observeCombo("pair",[items[i],items[j]],data.round);
          for(let k=j+1;k<items.length;k++)observeCombo("trio",[items[i],items[j],items[k]],data.round);
        }
        for(const skill of data.skills)observeCombo("itemSkill",[items[i],{id:skillKey(skill),name:skillLabel({...skill,rank:null})}],data.round);
      }
      for(let i=0;i<effects.length;i++)for(let j=i+1;j<effects.length;j++)observeCombo("effectPair",[effects[i],effects[j]],data.round);
      if(items.length>=2)observeCombo("build",items,data.round);
      const byPool={general:[],subclass:[]};
      for(const skill of data.skills){
        const key=skillKey(skill), row={id:key,name:skillLabel({...skill,rank:null})};
        observeCombo("skill",[row],data.round);
        if(byPool[skill.pool])byPool[skill.pool].push(row);
        if(data.subclassId)observeCombo("subclassSkill",[{id:data.subclassId,name:data.subclassName??data.subclassId},row],data.round);
        count(entry(total.skillRanks,JSON.stringify([key,skill.rank]),skill),"encounters");
      }
      for(const general of byPool.general)for(const subclass of byPool.subclass)observeCombo("wheelPair",[general,subclass],data.round);
      outcome.bestRound=Math.max(outcome.bestRound,data.round);
    }else if(type==="block"){
      count(total.blocks,data.side+"Attempts");
      if(data.blocked){count(total.blocks,data.side+"Blocks");count(total.blocks,data.side+"Prevented",cents(data.prevented))}
    }else if(type==="consumed"){
      if(data.side==="player"){
        count(total.playerEffects,data.name+" (wykorzystana premia)");
        count(playerEffect(data),"consumed");
      }
    }else if(type==="heal"){
      count(total.healing,data.side,cents(data.amount));
    }else if(type==="effectEligible"){
      if(data.side==="player")count(playerEffect(data),"eligibleEvents");
    }else if(type==="attackStacks"){
      if(data.side==="player"){
        const row=playerEffect(data);
        count(row,"attacksWithStacks");count(row,"stacksOnAttacks",data.stacks);
      }
    }else if(type==="effectContribution"){
      if(data.side==="player")for(const [key,value] of Object.entries(data.changes))
        count(playerEffect(data).changes,key,cents(value));
    }else if(type==="effect"){
      if(data.side==="player"){
        count(total.playerEffects,data.name);
        const row=playerEffect(data);
        count(row,"activations");
        current?.activatedRows.add(row);
        for(const [key,value] of Object.entries(data.changes??{}))if(value)count(row.changes,key,cents(value));
        if(data.stat&&data.value!==undefined)count(row.changes,"stat:"+data.stat,cents(data.value));
        if(data.action==="goldFromGold"){
          const gold=cents(data.changes?.gold??0);
          count(row,"goldCents",gold);count(total.economy,"interestGold",gold);
        }
      }
      if(data.side==="enemy"){
        const intrinsic=current?.enemy.skill===data.id&&current.enemy.skillName===data.name;
        battleEffect((intrinsic?"ability:":"effect:")+data.id,data.name,intrinsic?"ability":"effect",true);
      }else if(current?.rarePairs.length)current.activePlayer.add(effectKey(data));
    }
    else if(type==="guard")diagnoses.set("guard:"+data.kind,(diagnoses.get("guard:"+data.kind)??0)+1);
    else if(type==="paths"){
      // Pula ścieżek: ile opcji pokazano i które rzadkości wybrano.
      count(entry(total.pathOffers,String(data.options.length),{size:String(data.options.length)}),"rounds");
      for(const [index,option] of data.options.entries()){
        const row=entry(total.enemyRanks,option.rank,{rank:option.rank,name:option.rankName});
        count(row,"offered");
        if(index===data.chosen)count(row,"chosen");
      }
    }
    else if(type==="battle"){
      for(const row of current?.activatedRows??[])count(row,"fightsWithActivation");
      points("enemy",data.enemy.id,data.points);
      points("level",null,data.levelPoints);
      total.battles++;
      const lost=["loss","doubleDeath"].includes(data.outcome);
      // Warianty przeciwników (ID i ranga), w tym rzadki Minotaur: spotkania i porażki niezależnie od polowań.
      const variantRow=entry(total.variants,data.enemy.id+":"+(data.enemy.rank??"common"),{id:data.enemy.id,name:data.enemy.name,rank:data.enemy.rank??"common",
        rankName:data.enemy.rankName,categoryLabel:String(data.enemy.category)});
      count(variantRow,"encounters");count(variantRow,lost?"losses":data.outcome==="win"?"wins":"interrupted");
      if(data.poolCategory===4)count(total.questTotals,"ivEncounters");
      // Ryzyko polowań: walki podczas aktywnego polowania i porażki w nich, a osobno walki z oznaczonym celem.
      if(current?.hunt){
        const huntRow=entry(total.quests,current.hunt,{id:current.hunt,name:current.hunt});
        count(huntRow,"huntFights");count(total.questTotals,"huntFights");
        if(lost){count(huntRow,"huntDeaths");count(total.questTotals,"huntDeaths")}
      }
      if(current?.huntTarget){
        const targetRow=entry(total.huntTargets,data.enemy.id+":"+(data.enemy.rank??"common"),{id:data.enemy.id,name:data.enemy.name,rank:data.enemy.rank??"common",rankName:data.enemy.rankName});
        count(targetRow,"encounters");count(targetRow,lost?"losses":data.outcome==="win"?"wins":"interrupted");
      }
      // Ryzyko prób: walki rozegrane pod utrudnieniami i porażki w tych walkach.
      if(current?.trial){
        const trialRow=entry(total.quests,current.trial,{id:current.trial,name:current.trial});
        count(trialRow,"trialFights");
        if(["loss","doubleDeath"].includes(data.outcome))count(trialRow,"trialDeaths");
      }
      const foe=opponent(data.enemy), round=entry(total.rounds,data.round+"/"+data.enemy.category,
        {roundLabel:String(data.round),categoryLabel:String(data.enemy.category)});
      // Klasyfikacja przeciwnika: osobne statystyki rangi (rzadkości), rodzaju i dodatkowych statystyk wariantu.
      const rankRow=entry(total.enemyRanks,data.enemy.rank??"common",{rank:data.enemy.rank??"common",name:data.enemy.rankName});
      const kindRow=entry(total.enemyKinds,data.enemy.kind??"none",{kind:data.enemy.kind??"none",name:data.enemy.kindName??"Bez rodzaju"});
      const bonusRows=(data.enemy.bonuses??[]).map(stat=>entry(total.enemyBonuses,stat,{stat}));
      for(const row of [foe,round,rankRow,kindRow,...bonusRows]){
        count(row,"encounters");
        count(row,data.outcome==="win"?"wins":["loss","doubleDeath"].includes(data.outcome)?"losses":"interrupted");
      }
      for(const row of [rankRow,kindRow]){count(row,"rewardCents",cents(data.reward??0));count(row,"exp",data.exp??0)}
      // Nagroda i kradzież są księgowane osobno, więc kradzież nie zaniża przychodu z walki.
      const reward=data.reward??Math.max(0,data.gold);
      if(reward>0){count(total.economy,"earned",cents(reward));count(total.economy,"battleGold",cents(reward))}
      if(data.stolen>0){count(total.economy,"stolenGold",cents(data.stolen));count(total.economy,"stolenBattles")}
      if(data.stealAttempts)count(total.economy,"stealAttempts",data.stealAttempts);
      if(data.stealSuccesses){
        count(total.economy,"stealSuccesses",data.stealSuccesses);
        if(!data.stolen)count(total.economy,"stealEmpty",data.stealSuccesses);
      }
      for(const [key,effect] of current?.effects??[]){
        const row=entry(total.abilities,data.enemy.id+"/"+key,{name:effect.name,enemy:data.enemy.name,kind:effect.kind});
        count(row,"observations");
        if(effect.activated)count(row,"activations");
        if(["loss","doubleDeath"].includes(data.outcome))count(row,"losses");
      }
      if(["win","loss","doubleDeath"].includes(data.outcome))for(const pair of current?.rarePairs??[]){
        const row=entry(total.rareEffectPairs,pair.key,{label:pair.label});
        count(row,"encounters");if(data.outcome==="win")count(row,"wins");
        if(current.activePlayer.has(pair.a)&&current.activePlayer.has(pair.b)){
          count(row,"bothActivated");if(data.outcome==="win")count(row,"winsWithBoth");
        }
      }
      current=null;
    }
  }
  function noteTrace(type,state) {
    if(log.length<800)log.push(structuredClone({type,...state}));
    else outcome.omitted++;
  }
  function anomaly(code,message,countValue=1){
    const row=entry(total.anomalies,code,{count:0,samples:[]});
    row.count+=countValue;
    if(row.samples.length<12)row.samples.push({index,seed,message});
  }
  function finish(run) {
    total.done++;
    total.attacks+=run.attacks;
    if(!detail)total.battles+=run.wins+(run.outcome==="death"?1:0);
    count(total.outcomes,run.outcome);
    concludePlan(run.outcome,plan?.blocker);
    // Zadania, które na końcu rozgrywki były w toku lub nadal czekały na przyjęcie, liczą się jako niewykonane lub pominięte.
    // Zadania nadal trzymające slot na końcu rozgrywki blokowały go do ostatniej rundy.
    for(const hold of held.values()){
      const target=entry(total.quests,hold.defId,{id:hold.defId,name:hold.defId});
      count(target,"blockRounds",run.round-hold.round);count(target,"blockedOpen");
      count(total.questTotals,"blockRounds",run.round-hold.round);count(total.questTotals,"blockedOpen");
      if(hold.random)count(total.questTotals,"contractBlockRounds",run.round-hold.round);
    }
    held.clear();
    for(const [defId,row] of Object.entries(run.quests?.defs??{})){
      const target=entry(total.quests,defId,{id:defId,name:defId});
      count(target,"unfinished",row.active);count(target,"ignored",row.available);
      if(run.outcome==="death")count(target,"activeAtDeath",row.active);
      if(row.accepted)count(target,"runsWithAccept");
    }
    if(complete.has(run.outcome)){
      total.completed++;
      total.bestRound=Math.max(total.bestRound,run.round);
      count(total.reachedRounds,run.round);
      count(total.levels,run.level);count(total.scores,run.score);
      if(run.outcome==="death")count(total.deathRounds,run.round);
      count(total.rareCounts,rareCount);
      if(firstRare!==undefined)count(total.firstRareRounds,firstRare);
      count(total.economy,"unused",cents(run.gold));
      count(total.economy,"startGold",cents(startGold));
      const mark = (row,exposure=0,firstRound=0) => {
        count(row,"runs");count(row,"sumRound",run.round);count(row,"capped",Number(run.outcome==="roundLimit"));
        count(row,"exposure",exposure);count(row,"firstRound",firstRound);
      };
      if(detail)points("remaining",null,run.points);
      if(opening){
        const {key,label,subclassId,nodes,unspentGeneral,unspentSubclass}=opening;
        const row=entry(total.openings,key,{key,label,subclassId,nodes});
        count(row,"runs");count(row,"sumRound",run.round);count(row,"capped",Number(run.outcome==="roundLimit"));
        count(row,"sumScore",run.score);count(row,"unspentGeneral",unspentGeneral);count(row,"unspentSubclass",unspentSubclass);
      }
      for(const [key,data] of equipped){
        const row=entry(total.items,key,{id:data.item.id,name:data.item.name,rarity:data.item.rarity});
        mark(row,data.rounds,data.first);
        const acquired=acquisition.get(key);
        if(acquired){
          const label=bucket(acquired.round);
          mark(entry(total.acquisition,key+"/"+label,{id:acquired.id,name:acquired.name,rarity:acquired.rarity,bucket:label}),data.rounds,acquired.round);
        }
      }
      for(const [key,data] of combos)mark(entry(total.combos,key,{kind:data.kind,labels:data.labels}),data.exposure,data.first);
      if(route.length)mark(entry(total.paths,route.join("/"),{path:route.join(" → ")}));
    }else if(run.outcome!=="stopped")anomaly(run.outcome,run.message);
    for(const [kind,n] of diagnoses)anomaly(kind,undefined,n);
    if(log)total.trace={index,seed,steps:log,omitted:outcome.omitted,run};
  }
  return {observe:detail?observe:undefined,trace:trace?noteTrace:undefined,onRare,onPlan,onOpening,finish};
}

function mergeCampaign(to,part) {
  for(const key of ["done","completed","battles","attacks","rareCreated"])to[key]+=part[key];
  to.bestRound=Math.max(to.bestRound,part.bestRound);
  for(const key of ["outcomes","economy","deathRounds","reachedRounds","levels","scores","rareCounts","firstRareRounds","planReasons","planBlockers","blocks","playerEffects","healing","questTotals"])mergeNumbers(to[key],part[key]);
  for(const table of tables)for(const [key,row] of part[table]){
    const target=entry(to[table],key);
    if(table==="effectActivations")mergeNumbers(target.changes??={},row.changes);
    mergeNumbers(target,row);
  }
  for(const [key,row] of part.anomalies){
    const target=entry(to.anomalies,key,{count:0,samples:[]});
    target.count+=row.count;
    target.samples=target.samples.concat(row.samples).sort((a,b)=>a.index-b.index).slice(0,12);
  }
  to.trace??=part.trace;
}

function distribution(hist) {
  const rows=Object.entries(hist).map(([value,n])=>[Number(value),n]).sort((a,b)=>a[0]-b[0]);
  const n=rows.reduce((sum,row)=>sum+row[1],0), sum=rows.reduce((total,[value,count])=>total+value*count,0);
  function valueAt(index) {
    for(const [value,count] of rows){index-=count;if(index<=0)return value}
    return null;
  }
  const mean=n?sum/n:null;
  const variance=n?rows.reduce((total,[value,count])=>total+(value-mean)**2*count,0)/n:null;
  return {n,mean,sd:variance===null?null:Math.sqrt(variance),median:n?(valueAt(Math.floor((n+1)/2))+valueAt(Math.ceil((n+1)/2)))/2:null,
    p10:n?valueAt(Math.ceil(.1*n)):null,p90:n?valueAt(Math.ceil(.9*n)):null,p95:n?valueAt(Math.ceil(.95*n)):null,histogram:rows};
}

// Wiersz klasyfikacji przeciwników: starcia, wyniki i średnie nagrody (złoto, EXP) na walkę.
const enemyClass = row => {
  const fights=(row.wins??0)+(row.losses??0);
  return {...row,offered:row.offered??0,chosen:row.chosen??0,encounters:row.encounters??0,wins:row.wins??0,losses:row.losses??0,
    lossRate:fights?(row.losses??0)/fights:null,meanGold:row.encounters?(row.rewardCents??0)/100/row.encounters:null,
    meanExp:row.encounters?(row.exp??0)/row.encounters:null};
};
const withEffectiveness = row => row.runs?{...row,meanRound:row.sumRound/row.runs,cappedRate:row.capped/row.runs,
  meanFirstRound:row.firstRound/row.runs,meanExposure:row.exposure/row.runs}:row;
// Wskaźniki złota liczone z sum rozgrywek. Początek i koniec obejmują tylko zakończone rozgrywki, nagrody i kradzieże wszystkie spotkania.
function goldLedger(total) {
  const e=total.economy, runs=total.completed, battles=total.battles, ratio=(a,b)=>b?a/b:null;
  const stolen=e.stolenGold/100, rewards=e.battleGold/100, start=e.startGold/100, end=e.unused/100;
  return {runs, battles, startGold:{total:start,mean:ratio(start,runs)}, endGold:{total:end,mean:ratio(end,runs)},
    rewards:{total:rewards,meanPerEncounter:ratio(rewards,battles)}, losses:{stolen,spent:e.spent/100},
    steal:{attempts:e.stealAttempts,successes:e.stealSuccesses,empty:e.stealEmpty,battlesWithTheft:e.stolenBattles,
      successRate:ratio(e.stealSuccesses,e.stealAttempts),stolen,meanStolenPerEncounter:ratio(stolen,battles),
      meanStolenPerRun:ratio(stolen,runs),meanStolenPerSuccess:ratio(stolen,e.stealSuccesses)}};
}
const kindOrder=["level","quests","trial","gold","items","hunt"];
const questRate=(a,b)=>b?a/b:null;
function questRows(total) {
  return [...total.quests.values()].map(row=>({...row,kind:row.kind??null,availability:row.availability??null,
    trialFights:row.trialFights??0,trialDeaths:row.trialDeaths??0,trialDeathRate:questRate(row.trialDeaths??0,row.trialFights??0),
    offered:row.offered??0,accepted:row.accepted??0,completed:row.completed??0,claimed:row.claimed??0,abandoned:row.abandoned??0,expired:row.expired??0,
    unfinished:row.unfinished??0,activeAtDeath:row.activeAtDeath??0,ignored:row.ignored??0,exp:row.exp??0,gold:(row.gold??0)/100,spentGold:(row.spentGold??0)/100,generalPoints:row.generalPoints??0,
    subclassPoints:row.subclassPoints??0,potions:row.potions??0,spentPotions:row.spentPotions??0,items:row.items??0,levels:row.levels??0,
    huntRolls:row.huntRolls??0,huntRollSuccess:row.huntRollSuccess??0,huntForced:row.huntForced??0,huntCrossCategory:row.huntCrossCategory??0,huntNatural:row.huntNatural??0,huntTaken:row.huntTaken??0,
    huntSkipped:row.huntSkipped??0,huntWins:row.huntWins??0,huntFights:row.huntFights??0,huntDeaths:row.huntDeaths??0,huntDeathRate:questRate(row.huntDeaths??0,row.huntFights??0),
    blockRounds:row.blockRounds??0,meanBlockRounds:questRate(row.blockRounds??0,row.accepted??0),blockedOpen:row.blockedOpen??0,
    acceptRate:questRate(row.accepted??0,row.offered??0),completeRate:questRate(row.completed??0,row.accepted??0),
    meanAcceptRound:questRate(row.acceptRound??0,row.accepted??0),meanCompleteRound:questRate(row.completeRound??0,row.completed??0),
    meanWinsToComplete:questRate(row.winsToComplete??0,row.completed??0)}))
    .sort((a,b)=>kindOrder.indexOf(a.kind)-kindOrder.indexOf(b.kind)||a.id.localeCompare(b.id));
}
// Wiersze wariantów i oznaczonych celów: spotkania, wygrane i porażki z wartością ryzyka (odsetek porażek).
const variantRows=map=>[...map.values()].map(row=>({...row,encounters:row.encounters??0,wins:row.wins??0,losses:row.losses??0,
  lossRate:questRate(row.losses??0,(row.wins??0)+(row.losses??0))})).sort((a,b)=>b.encounters-a.encounters||a.id.localeCompare(b.id)||a.rank.localeCompare(b.rank));
function huntSummary(total) {
  const t=total.questTotals, runs=total.completed, per=value=>runs?value/runs:null;
  return {rolls:t.huntRolls,successes:t.huntRollSuccess,forced:t.huntForced,forcedIV:t.huntForcedIV,crossCategory:t.huntCrossCategory,natural:t.huntNatural,taken:t.huntTaken,skipped:t.huntSkipped,
    wins:t.huntWins,winsByRank:{common:t.huntWinsCommon,uncommon:t.huntWinsUncommon,rare:t.huntWinsRare},fights:t.huntFights,deaths:t.huntDeaths,
    deathRate:questRate(t.huntDeaths,t.huntFights),blockRounds:t.blockRounds,contractBlockRounds:t.contractBlockRounds,blockedOpen:t.blockedOpen,ivEncounters:t.ivEncounters,
    perRun:{rolls:per(t.huntRolls),forced:per(t.huntForced),natural:per(t.huntNatural),taken:per(t.huntTaken),skipped:per(t.huntSkipped),wins:per(t.huntWins),
      blockRounds:per(t.blockRounds),contractBlockRounds:per(t.contractBlockRounds),ivEncounters:per(t.ivEncounters)}};
}
function questTotalsResult(total) {
  const t=total.questTotals, runs=total.completed, per=value=>runs?value/runs:null;
  return {pools:t.pools,accepted:t.accepted,completed:t.completed,claimed:t.claimed,abandoned:t.abandoned,
    exp:t.exp,gold:t.gold/100,spentGold:t.spentGold/100,netGold:(t.gold-t.spentGold)/100,generalPoints:t.generalPoints,subclassPoints:t.subclassPoints,
    potions:t.potions,spentPotions:t.spentPotions,items:t.items,levels:t.levels,
    perRun:{pools:per(t.pools),accepted:per(t.accepted),completed:per(t.completed),claimed:per(t.claimed),exp:per(t.exp),netGold:per((t.gold-t.spentGold)/100),
      generalPoints:per(t.generalPoints),subclassPoints:per(t.subclassPoints),levels:per(t.levels)}};
}
function campaignResult(total,count,minGroup=5) {
  const cohorts=distribution(total.reachedRounds);
  const thresholds=[5,10,15,20,30,50];
  for(let round=75;round<=total.bestRound;round+=25)thresholds.push(round);
  const survival=thresholds.map(round=>({round,n:cohorts.histogram.reduce((n,[value,k])=>n+(value>=round?k:0),0),total:total.completed}));
  const combos=sorted(total.combos).map(([key,row])=>({key,...withEffectiveness(row)}));
  const compare=(a,b)=>b.meanRound-a.meanRound||b.runs-a.runs||a.key.localeCompare(b.key);
  const ranked=kind=>combos.filter(row=>row.kind===kind&&row.runs>=minGroup).sort(compare).slice(0,15);
  const rareCutoff=Math.max(minGroup,Math.ceil(total.completed*.05));
  const items=sorted(total.items).map(([,row])=>withEffectiveness(row));
  const lowItems=items.filter(row=>row.runs>=minGroup&&row.meanRound<cohorts.mean).sort((a,b)=>a.meanRound-b.meanRound||b.runs-a.runs).slice(0,12);
  const rarity={};
  for(const row of items)if(row.runs){
    const target=rarity[row.rarity]??={itemRunObservations:0,weightedRounds:0,bought:0,exposure:0};
    target.itemRunObservations+=row.runs;target.weightedRounds+=row.sumRound;target.bought+=row.bought??0;target.exposure+=row.exposure;
  }
  for(const row of Object.values(rarity))row.meanRound=row.weightedRounds/row.itemRunObservations;
  const rareDistribution=distribution(total.rareCounts), firstRare=distribution(total.firstRareRounds);
  const rareSynergies=ranked("rareEffectPair").map(row=>{
    const [,a,b]=JSON.parse(row.key);
    const measured=total.rareEffectPairs.get(JSON.stringify([a,b]))??{};
    return {...row,...measured,winRate:measured.encounters?(measured.wins??0)/measured.encounters:null,
      winRateWithBoth:measured.bothActivated?(measured.winsWithBoth??0)/measured.bothActivated:null};
  });
  return {completed:total.completed,processed:total.done-(total.outcomes.stopped??0),unstarted:count-total.done,
    outcomes:Object.fromEntries(Object.entries(total.outcomes).sort()),maxRound:total.bestRound,battles:total.battles,attacks:total.attacks,
    death:distribution(total.deathRounds),reached:cohorts,levels:distribution(total.levels),scores:distribution(total.scores),survival,
    blocks:Object.fromEntries(Object.entries(total.blocks).map(([key,value])=>[key,key.endsWith("Prevented")?value/100:value])),
    playerEffects:Object.fromEntries(sorted(Object.entries(total.playerEffects))),
    economy:Object.fromEntries(Object.entries(total.economy).map(([key,value])=>[key,goldKeys.has(key)?value/100:value])),
    goldLedger:goldLedger(total),
    questTotals:questTotalsResult(total),hunts:huntSummary(total),variants:variantRows(total.variants),huntTargets:variantRows(total.huntTargets),quests:questRows(total),
    items,rarity,acquisition:sorted(total.acquisition).map(([,row])=>withEffectiveness(row)),
    enemies:sorted(total.enemies).map(([id,row])=>({id,...row,lossRate:(row.losses??0)/Math.max(1,(row.losses??0)+(row.wins??0))})),
    enemyRanks:[...total.enemyRanks].sort(([a],[b])=>enemyRankIds.indexOf(a)-enemyRankIds.indexOf(b)).map(([id,row])=>enemyClass(row)),
    enemyKinds:sorted(total.enemyKinds).map(([id,row])=>enemyClass(row)),
    enemyBonuses:sorted(total.enemyBonuses).map(([id,row])=>enemyClass(row)),
    pathOffers:sorted(total.pathOffers).map(([id,row])=>row),
    rounds:sorted(total.rounds).map(([,row])=>row),
    abilities:sorted(total.abilities).map(([,row])=>({...row,lossRate:(row.losses??0)/row.observations})),
    rare:{created:total.rareCreated,average:rareDistribution.mean,withRare:firstRare.n,
      withRareRate:total.completed?firstRare.n/total.completed:null,distribution:rareDistribution,firstRound:firstRare,
      items:sorted(total.rareItems).map(([,row])=>({...row,meanRound:row.sumRound/row.created})).sort((a,b)=>b.created-a.created||a.id.localeCompare(b.id)),
      plans:sorted(total.plans).map(([,row])=>row).sort((a,b)=>b.started-a.started||a.id.localeCompare(b.id)),
      unmet:Object.fromEntries(sorted(Object.entries(total.planReasons))),blockers:Object.fromEntries(sorted(Object.entries(total.planBlockers))),
      synergies:rareSynergies},
    paths:sorted(total.paths).map(([,row])=>withEffectiveness(row)).sort((a,b)=>b.runs-a.runs||a.path.localeCompare(b.path)),
    openings:sorted(total.openings).map(([,row])=>({...row,meanRound:row.sumRound/row.runs,cappedRate:row.capped/row.runs,meanScore:row.sumScore/row.runs,
      meanUnspentGeneral:row.unspentGeneral/row.runs,meanUnspentSubclass:row.unspentSubclass/row.runs}))
      .sort((a,b)=>b.runs-a.runs||b.meanRound-a.meanRound),
    skillRanks:sorted(total.skillRanks).map(([,row])=>({...row,purchases:row.purchases??0,encounters:row.encounters??0,
      purchaseRate:total.done?(row.purchases??0)/total.done:null}))
      .sort((a,b)=>b.purchases-a.purchases||a.rank-b.rank),
    pointSources:sorted(total.pointSources).map(([,row])=>row),
    effectiveHealing:Object.fromEntries(Object.entries(total.healing).map(([side,value])=>[side,value/100])),
    effectActivations:sorted(total.effectActivations).map(([,row])=>({...row,activations:row.activations??0,consumed:row.consumed??0,
      fightsWithActivation:row.fightsWithActivation??0,eligibleEvents:row.eligibleEvents??0,
      attacksWithStacks:row.attacksWithStacks??0,stacksOnAttacks:row.stacksOnAttacks??0,gold:(row.goldCents??0)/100,
      changes:Object.fromEntries(Object.entries(row.changes).map(([key,value])=>[key,value/100]))}))
      .sort((a,b)=>b.activations-a.activations),
    skills:combos.filter(row=>row.kind==="skill").map(({key,kind,...row})=>{
      const [pool,wheel,id]=JSON.parse(JSON.parse(key)[1]);return {pool,wheel,id,...row};
    })
      .sort((a,b)=>b.runs-a.runs||a.id.localeCompare(b.id)),
    synergies:{minGroup,full:Object.fromEntries(["pair","trio","itemSkill","wheelPair","subclassSkill","effectPair","build","skill","rareEffectPair"]
      .map(kind=>[kind,combos.filter(row=>row.kind===kind&&row.runs>=minGroup).sort(compare)])),pair:ranked("pair"),trio:ranked("trio"),itemSkill:ranked("itemSkill"),
      wheelPair:ranked("wheelPair"),subclassSkill:ranked("subclassSkill"),effectPair:ranked("effectPair"),build:ranked("build"),
      rare:combos.filter(row=>row.kind==="build"&&row.runs>=minGroup&&row.runs<=rareCutoff&&row.meanRound>=cohorts.mean).sort(compare).slice(0,12),
      strong:combos.filter(row=>row.kind==="build"&&row.runs>=minGroup&&row.meanRound>cohorts.mean+Math.max(1,.5*(cohorts.sd??0))).sort(compare).slice(0,12),
      lowItems,lowSkills:combos.filter(row=>row.kind==="skill"&&row.runs>=minGroup&&row.meanRound<cohorts.mean)
        .sort((a,b)=>a.meanRound-b.meanRound||b.runs-a.runs||a.key.localeCompare(b.key)).slice(0,12)},
    anomalies:Object.fromEntries(sorted(total.anomalies)),trace:total.trace};
}

module.exports={campaignSummary,campaignTelemetry,mergeCampaign,campaignResult};
