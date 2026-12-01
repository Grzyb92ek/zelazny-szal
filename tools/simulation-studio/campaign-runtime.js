const campaign = (() => {
  const battleQuiet = Object.freeze({});
  const compactItem = item => item && ({id:item.id,name:item.name,rarity:itemRarity(item)});
  let boardOpen = false;
  const quiet = {render:recalc, questOpen:()=>boardOpen, openQuest:()=>{boardOpen=true}, closeQuest:()=>{boardOpen=false}};

  function prepareCampaign(config) {
    const profile = worldCatalog.classes.find(row=>row.id===config.classId);
    if(!profile) throw Object.assign(new Error("Nieznana klasa."),{code:"configuration"});
    const options = subclassesFor(profile.id);
    const subclass = options.find(row=>row.id===config.subclassId) ?? null;
    if(!subclass && (options.length || config.subclassId)) throw Object.assign(new Error("Wybierz dostępną podklasę."),{code:"configuration"});
    const arena = activeLocation("arena");
    if(!arena || !activeLocation("menu")) {
      throw Object.assign(new Error("Pełna rozgrywka wymaga aktywnego menu i areny."),{code:"configuration"});
    }
    for(const {params} of config.strategies??[]){
      for(const pool of skillPools){
        const wheel=skillCatalog.wheels.find(row=>row.id===(pool==="general"?skillCatalog.settings.generalWheelId:subclass?.wheelId));
        const ranks=new Map();
        let points=skillPointsAtLevel(skillCatalog.settings,pool,1);
        for(const id of params.opening?.[pool]??[]){
          const info=wheel&&skillStatus(wheel,ranks,{points,level:1}).get(id);
          if(!info?.canBuy)throw Object.assign(new Error(`Nielegalny zakup startowy ${pool}: ${id} (następna ranga).`),{code:"configuration"});
          ranks.set(id,info.rank+1);points-=info.cost;
        }
      }
    }
    return {config,profile,subclass};
  }

  function offerSlots(item) {return item.slot==="weapon"?(item.two?["left"]:hands):[item.slot]}
  const itemEffects=new Map();
  function effectsFor(item) {
    const rarity=itemRarity(item),key=rarity+":"+item.id;
    if(!itemEffects.has(key))itemEffects.set(key,configuredSourceEffects("item",item.id,rarity));
    return itemEffects.get(key);
  }
  function itemValue(item) {return {item,effects:effectsFor(item)}}
  let upgradeCatalog,fullShopWeight;
  function upgradeOptions() {
    if(!upgradeCatalog){
      upgradeCatalog=new Map(baseItems.map(item=>[item.id,{base:item,price:shopPrice(item),weight:shopWeight(item),
        rare:itemValue(rareFromUncommon(promote(item)))}]));
      fullShopWeight=[...upgradeCatalog.values()].reduce((sum,{weight})=>sum+weight,0);
    }
    const gear=equipped(), held=new Map(), ownedRare=new Set(), offered=new Set();
    for(const item of [...gear,...state.backpack.flatMap(entry=>entry&&!entry.item.potion?[entry.item]:[])]){
      if(itemRarity(item)==="rare")ownedRare.add(item.id);
      else{
        const progress=held.get(item.id)??{common:0,uncommon:0};
        progress[itemRarity(item)]++;
        held.set(item.id,progress);
      }
    }
    for(const item of state.offers)if(!item.potion)offered.add(item.id);
    let poolWeight=fullShopWeight;
    for(const id of ownedRare)poolWeight-=upgradeCatalog.get(id)?.weight??0;
    const options=[];
    for(const id of new Set([...held.keys(),...offered])){
      const spec=upgradeCatalog.get(id);
      if(!spec?.weight||ownedRare.has(id))continue;
      const {base,price,weight,rare}=spec;
      const {common=0,uncommon=0}=held.get(id)??{};
      // Each common pair promotes once. Authored uncommon offers already count as a pair.
      const commonOffer=itemRarity(base)==="common";
      const missing=commonOffer?4-common-2*uncommon:2-uncommon;
      if(missing<=0)continue;
      const equippedCopy=gear.find(item=>item.id===id);
      const requiresSpace=!(commonOffer&&common>0)&&emptyEquipmentSlot(base)===undefined;
      options.push({id,name:base.name,price,missing,hasCopy:common+uncommon>0,offered:offered.has(id),requiresSpace,
        probability:1-(1-weight/poolWeight)**shopCatalog.offerCount,rare,
        displaced:equippedCopy?[[itemValue(equippedCopy)]]:offerSlots(base).map(slot=>equipmentChange(base,slot).displaced.map(itemValue))});
    }
    return {options,ownedRare,rerolls:remainingRerolls(),rerollPrice:shopCatalog.rerollCost,
      stats:{armor:state.armor,speed:state.speed,crit:Math.max(state.crit,state.critFloor),healOnHit:state.healOnHit,
        damageReflect:state.damageReflect,armorPenetration:state.armorPenetration,dmg:state.dmg,attackDamageBonus:state.attackDamageBonus,
        blockChance:state.blockChance,blockPower:state.blockPower,dodgeChance:state.dodgeChance,damageTaken:state.damageTaken},
      effects:playerEquipmentEffects().map(({effect})=>effect)};
  }
  const wheelPlans=new WeakMap();
  function wheelPlan(wheel){
    if(!wheelPlans.has(wheel))wheelPlans.set(wheel,wheel.nodes.map(node=>({
      id:node.id,level:node.level,requireMode:node.requireMode,
      links:wheel.links.filter(link=>link.to===node.id).map(link=>({from:link.from,rank:skillLinkMinRank(link)})),
      ranks:Array.from({length:skillMaxRank(node)},(_,index)=>({
        cost:skillRankCost(node,index+1),stats:skillRankModifiers(node,1),
        effects:definedEffectInstances(node,"skill",wheel.id,index+1).map(({effect})=>effect),
        previousEffects:index?definedEffectInstances(node,"skill",wheel.id,index).map(({effect})=>effect):[]
      }))
    })));
    return wheelPlans.get(wheel);
  }

  // Wartości przedmiotów z nagród (wyliczone, nie zapisane) do wyceny przez strategię.
  function enrichQuestAction(action) {
    const valueOf=entry=>{const reward=questRewardItem(entry);return reward?itemValue(reward):null};
    return {...action,rewardItems:action.rewards.items.filter(entry=>!entry.random).map(valueOf).filter(Boolean),
      choiceItems:action.rewards.choices.map(list=>list.map(valueOf).filter(Boolean)),chosenItems:(action.chosen??[]).map(valueOf).filter(Boolean)};
  }
  function candidates() {
    const result = [];
    result.push(...questActionCandidates().map(enrichQuestAction));
    for(const {pool,wheel,node,rank,cost} of skillPurchases()) {
      result.push({type:"skill",id:node.id,pool,wheel:wheel.id,name:node.name,rank:rank+1,...wheelPlan(wheel).find(row=>row.id===node.id).ranks[rank],cost});
    }
    if(state.phase!=="main")return result;
    for(const [index,entry] of state.backpack.entries()) {
      if(!entry)continue;
      const {item,count}=entry;
      if(item.potion && canUsePotion())result.push({type:"use",index,heal:item.heal,count,...itemValue(item)});
      result.push({type:"sell",index,price:salePrice(item),count,...itemValue(item)});
      if(item.potion)continue;
      for(const slot of offerSlots(item)) {
        const {displaced,free}=equipmentChange(item,slot,index);
        if(displaced.length<=free.length)result.push({type:"equip",index,slot,lost:displaced.map(itemValue),...itemValue(item)});
      }
    }
    for(const [slot,item] of Object.entries(state.gear)) {
      if(item && (!item.two || slot==="left") && backpackDestination(item)>=0) {
        result.push({type:"unequip",slot,...itemValue(item)});
      }
    }
    for(const [index,item] of questRule("noPurchases")?[]:state.offers.entries()) {
      const price=shopPrice(item);
      const duplicate=shopUpgrade(item);
      const equippedNow=emptyEquipmentSlot(item)!==undefined;
      if(price>state.gold||itemRarity(item)==="rare"||owned(item,"rare")||(!equippedNow&&!duplicate&&backpackDestination(item)<0))continue;
      const merge=Boolean(!item.potion&&inventoryMatches(item.id,"uncommon").length&&(duplicate||itemRarity(item)==="uncommon"));
      let projection=duplicate?promote(duplicate):item;
      if(merge)projection=rareFromUncommon(projection);
      const alternatives = item.potion ? [] : offerSlots(item).map(slot=>equipmentChange(item,slot).displaced.map(itemValue));
      result.push({type:"buy",index,price,heal:item.heal,upgrade:Boolean(duplicate||merge),merge,equippedNow,
        previous:duplicate?itemValue(duplicate):null,alternatives,...itemValue(projection)});
    }
    if(canReroll())result.push({type:"reroll",price:shopCatalog.rerollCost});
    return result;
  }

  function inventoryUnits() {
    const counts = new Map();
    const add=(item,count)=>counts.set(item.id,(counts.get(item.id)??0)+count);
    for(const item of equipped())add(item,1);
    for(const entry of state.backpack)if(entry)add(entry.item,entry.count);
    return counts;
  }

  function auditInventory(before,itemId,delta,extra) {
    if(itemId&&delta)before.set(itemId,(before.get(itemId)??0)+delta);
    for(const [id,change] of extra??[])before.set(id,(before.get(id)??0)+change);
    const after=inventoryUnits();
    for(const id of new Set([...before.keys(),...after.keys()])) {
      if((before.get(id)??0)!==(after.get(id)??0))fault("inventory",id);
    }
    const gear=equipped(), pack=state.backpack.filter(Boolean);
    if(gear.some(item=>pack.some(entry=>entry.item===item))||new Set(pack.map(({item})=>item)).size!==pack.length||
      pack.some(({item,count})=>!Number.isSafeInteger(count)||count<1||(!item.potion&&count!==1))||
      (gear.some(item=>item.two) && state.gear.left!==state.gear.right))fault("inventory","Niespójne miejsca lub stosy.");
  }

  function fault(code,message) {throw Object.assign(new Error(message),{code})}
  const equipState=()=>equipped().map(compactItem);
  const offers=()=>state.offers.map(compactItem);

  function act(action,emit,onRare) {
    const units=inventoryUnits(), gold=state.gold, previousGear=emit?equipState():null;
    let result, item, price, delta=0, pointReward;
    const entry=state.backpack[action.index];
    switch(action.type) {
      case "buy":
        item=state.offers[action.index];price=item&&shopPrice(item);result=buy(action.index);
        if(result)delta=1-Number(result.promoted)-Number(result.merged);
        break;
      case "sell": item=entry?.item;price=item&&salePrice(item);result=sellBackpackItem(action.index,entry);delta=-1;break;
      case "use": item=entry?.item;result=useBackpackItem(action.index,entry);delta=-1;break;
      case "equip": item=entry?.item;result=equipBackpackItem(action.index,entry,action.slot);break;
      case "unequip": item=state.gear[action.slot];result=unequipItem(action.slot);break;
      case "reroll": price=shopCatalog.rerollCost;result=reroll();break;
      case "skill": result=unlockSkill(action.id,action.pool);break;
      case "accept": openQuestBoardFromNotice();result=acceptQuest(action.id);break;
      case "deliver": result=deliverQuest(action.id);price=result?.gold;break;
      case "abandon": result=abandonQuest(action.id);break;
      case "claim": {
        const before={...state.skillPoints};
        result=claimQuest(action.id,action.picks);price=result?.gold;
        pointReward=Object.fromEntries(skillPools.map(pool=>[pool,state.skillPoints[pool]-before[pool]]));break;
      }
      default: fault("transaction","Nieznana akcja "+action.type);
    }
    if(!result)fault("transaction","Odrzucona akcja "+action.type);
    auditInventory(units,item?.id,delta,result.inventory);
    const change=state.gold-gold;
    const expected=({buy:-price,sell:price,reroll:-price,claim:price,deliver:price})[action.type];
    if(expected!==undefined&&Math.abs(change-expected)>1e-8)fault("transaction","Rozbieżność złota "+action.type);
    emit?.("action",{round:state.round,type:action.type,id:action.id,pool:action.pool,wheel:action.wheel,name:action.name,rank:action.rank,
      cost:action.cost,pointReward,item:compactItem(item),price,gold:change,previousGear,gear:equipState(),
      upgrade:compactItem(result.upgrade),promoted:result.promoted,merged:result.merged});
    if(result.merged)onRare?.({round:state.round,item:compactItem(result.upgrade)});
    for(const rare of result.rares??[])onRare?.({round:state.round,item:compactItem(rare)});
    if(action.type==="reroll")emit?.("offers",{round:state.round,items:offers()});
  }

  function view(planning,opening) {
    const enemy=state.enemy;
    let context;
    const equipmentContext=()=>({
      gear:equipped(),max:state.max,
      stats:Object.fromEntries(Object.keys(characterStatLabels).map(key=>[key,battleStat("player",key,false)])),
      effects:playerEquipmentEffects().map(({effect})=>effect),
      damageHpBonus
    });
    function projectEquipment(action) {
      const current=state;
      const {item,slot}=action;
      const affected=action.type==="equip"?equipmentChange(item,slot,action.index).affected:item.two?hands:[slot];
      state={...current,gear:{...current.gear}};
      try{
        for(const key of affected)state.gear[key]=null;
        if(action.type==="equip")setEquipment(item,slot);
        recalc();
        return equipmentContext();
      }finally{state=current}
    }
    return {round:state.round,phase:state.phase,level:state.level,hp:state.hp,max:state.max,gold:state.gold,opening,
      skills:()=>Object.fromEntries(availableSkillPools().map(pool=>{
        const wheel=skillWheelFor(pool);
        return [pool,{id:wheel.id,points:state.skillPoints[pool],ranks:Object.fromEntries(state.skillRanks[pool]),nodes:wheelPlan(wheel),
          canOpen:(id,rankOf)=>skillPrerequisites(wheel,wheel.nodes.find(node=>node.id===id),
            new Map(wheel.nodes.map(node=>[node.id,rankOf(node.id)])))}];
      })),
      context:()=>context??=equipmentContext(),projectEquipment,
      enemy:enemy?{id:enemy.id,hp:enemy.hp,damage:enemy.damage,armor:enemy.armor,category:enemy.category}:null,
      armor:battleStat("player","armor"),damage:battleStat("player","dmg"),regen:battleStat("player","regen"),
      displayedOffers:state.offers.map(item=>({id:item.id,price:shopPrice(item),potion:Boolean(item.potion)})),
      potions:state.backpack.reduce((n,entry)=>n+(entry?.item.potion?entry.count:0),0),potionNeed:questPotionNeed(),
      potionPrice:healthPotion?shopPrice(healthPotion):8,regen:battleStat("player","regen"),armorStat:battleStat("player","armor"),
      space:state.backpack.filter(entry=>!entry).length,actions:candidates(),...(planning?{upgrades:upgradeOptions}:null)};
  }

  // Opis opcji ścieżki dla strategii: te same wartości walki, które widzi gracz na kartach (battleStat przeciwnika).
  // Aktywne polowanie dla strategii: ile zwycięstw zostało i jaka jest nagroda (wspólne reguły gry, bez własnego algorytmu tropienia).
  function huntView() {
    const inst=questHuntActive();
    if(!inst)return null;
    const left=inst.hunt.objectives.reduce((sum,objective)=>sum+Math.max(0,objective.count-(inst.progress.objectives?.[objective.id]?.wins??0)),0);
    return {id:inst.defId,left,rewards:questRewardSummary(questDef(inst.defId).rewards),counter:inst.hunt.counter??0};
  }
  function enemyChoiceView() {
    return {round:state.round,hp:state.hp,max:state.max,level:state.level,hunt:huntView(),
      stats:Object.fromEntries(Object.keys(characterStatLabels).map(key=>[key,battleStat("player",key)])),
      options:state.enemyOptions.map((enemy,index)=>({index,id:enemy.id,name:enemy.name,category:enemy.category,rank:enemy.rank??"common",
        kind:enemy.kind??null,tags:[...(enemy.tags??[])],bonuses:(enemy.bonuses??[]).map(row=>row.stat),rewardMultiplier:enemy.rewardMultiplier??1,
        hunt:enemyHuntMatches(enemy).length>0,
        skill:enemy.skill,hp:enemy.hp,gold:enemy.gold,exp:enemyExpReward(enemy),
        ...withPreviewEnemy(enemy,()=>({damage:battleStat("enemy","dmg"),armor:battleStat("enemy","armor"),speed:Math.max(.25,battleStat("enemy","speed")),
          crit:battleStat("enemy","crit"),dodgeChance:battleStat("enemy","dodgeChance"),blockChance:battleStat("enemy","blockChance"),
          armorPenetration:battleStat("enemy","armorPenetration"),damageReflect:battleStat("enemy","damageReflect"),
          healOnHit:battleStat("enemy","healOnHit"),damageReduction:battleStat("enemy","damageReduction")}))}))};
  }
  const pathBrief=enemy=>({id:enemy.id,name:enemy.name,category:enemy.category,rank:enemy.rank??"common",hunt:enemyHuntMatches(enemy).length>0,rankName:enemyRankOf(enemySettings(),enemy.rank??"common").name,kind:enemy.kind??null,
    gold:enemy.gold,exp:enemyExpReward(enemy)});

  function checkStats() {
    for(const key of ["hp","max","gold","exp","level",...Object.keys(characterStatLabels)]) {
      if(!Number.isFinite(state[key])||(["hp","max","gold","exp","level"].includes(key)&&state[key]<0))fault("invalidStat",key);
    }
    for(const pool of skillPools)if(!Number.isFinite(state.skillPoints[pool])||state.skillPoints[pool]<0)fault("invalidStat","skillPoints."+pool);
  }

  function publicState() {
    const {scoreSaved,runId,...finish}=single.finalState();
    return {...finish,skillPointsByPool:{...state.skillPoints},round:state.round,location:state.location,gear:Object.fromEntries(Object.entries(state.gear).map(([slot,item])=>[slot,compactItem(item)])),
      backpack:state.backpack.map(entry=>entry&&{item:compactItem(entry.item),count:entry.count}),offers:offers(),rerolls:state.rerollsUsed,
      skills:ownedSkills().map(({pool,node,rank})=>({pool,id:node.id,rank})),quests:questSummary(),score:scoreParts().score};
  }

  function* campaignSteps(build,seed,decision,options,browser) {
    const {config,profile,subclass}=build;
    const emit=options.observe, trace=options.trace;
    const notePlan=options.onPlan;
    const random=seededRandom(seed), decideRandom=seededRandom((seed^0x9E3779B9)>>>0);
    const priorView=actionView, priorRandom=runRandom;
    let attacks=0, currentFight, preparation, cash, opening=true;
    try {
      runRandom=random;
      boardOpen=false;questBoardFromNotice=false;battleEffects=null;pending=null;
      state=fresh();
      // Osobny strumień losowań zadań wynika z ziarna rozgrywki, więc nie zmienia losowań walk i sklepu.
      seedQuests((seed^0xC0DE5EED)>>>0);
      // Zdarzenia zadań trafiają do telemetrii także w trybie przeglądarkowym (te same raporty w obu trybach).
      if(browser)actionView={...browserActions,quest:(type,data)=>emit?.("quest",data)};
      if(browser){
        showName();$("nickname").value="Test Studio";confirmName();
        $("classChoice").value=profile.id;startGame();
        if(state.phase==="subclass")chooseSubclass(subclass);
      }else{
        actionView={...quiet,effectRuntime:{view:battleQuiet,random},quest:(type,data)=>emit?.("quest",data)};
        state.phase="select";
        selectRunClass(profile);
        chooseSubclass(subclass);
      }
      changeLocation("arena");
      if(state.location!=="arena")fault("engineError","Nie udało się wejść na arenę.");
      emit?.("start",{gold:state.gold,points:{...state.skillPoints}});emit?.("offers",{round:state.round,items:offers()});
      trace?.("start",publicState());
      const planning=Boolean(decision.upgradePlanning);
      function prepare() {
        preparation=0;
        while(true){
          if(options.stop?.())fault("stopped","Zatrzymano.");
          const choice=decision(view(planning,opening),decideRandom,notePlan);
          if(!choice)break;
          if(++preparation>config.maxActions)fault("actionLimit","Przekroczono limit decyzji przygotowania.");
          act(choice,emit,options.onRare);
          decision.afterAction?.(choice);
          checkStats();
          trace?.(choice.type,publicState());
        }
      }
      for(;;){
        prepare();
        checkStats();
        if(!state.enemy)fault("engineError","Brak przeciwnika.");
        const skills=(emit||(opening&&options.onOpening))&&ownedSkills().map(({pool,wheel,node:{id,name},rank})=>({pool,wheel:wheel.id,id,name,rank}));
        if(opening){
          options.onOpening?.({skills,points:{...state.skillPoints},subclassId:subclass?.id??null});
          opening=false;
        }
        // Wybór ścieżki: strategia dostaje opcje z puli i zatwierdza jedną; bez decyzji zostaje pierwsza.
        if(state.enemyOptions.length>1){
          const options=state.enemyOptions.map(pathBrief);
          const picked=decision.chooseEnemy?.(enemyChoiceView(),decideRandom)??0;
          if(!Number.isInteger(picked)||!chooseEnemy(picked))fault("transaction","Odrzucony wybór przeciwnika "+picked);
          emit?.("paths",{round:state.round,options,chosen:picked});
        }
        const poolCategory=state.enemyCategory;
        const enemy={id:state.enemy.id,name:state.enemy.name,category:state.enemy.category,skill:state.enemy.skill,
          skillName:enemySkillNames[state.enemy.skill],rank:state.enemy.rank??"common",rankName:enemyRankOf(enemySettings(),state.enemy.rank??"common").name,
          kind:state.enemy.kind??null,kindName:enemyKindOf(enemySettings(),state.enemy.kind)?.name??null,tags:[...(state.enemy.tags??[])],
          bonuses:(state.enemy.bonuses??[]).map(row=>row.stat),rewardMultiplier:state.enemy.rewardMultiplier??1};
        if(emit){
          const rareSources=new Set(equipped().filter(item=>itemRarity(item)==="rare").map(item=>"item:"+item.id));
          const equipment=playerEquipmentEffects().map(({effect,source})=>({id:effect.id,name:effect.name,source,rare:rareSources.has(source)}));
          const prepared=state.preparedEffects.flatMap(({id})=>configuredSourceEffects("item",id,"cons").filter(row=>row.trigger!=="onUse")
            .map(effect=>({id:effect.id,name:effect.name,source:"item:"+id})));
          const effects=[...equipment,...prepared];
          emit("encounter",{round:state.round,enemy,gear:equipState(),skills,subclassId:subclass?.id??null,subclassName:subclass?.name,effects,trial:questTrial()?.defId??null,hunt:questHuntActive()?.defId??null,huntTarget:enemyHuntMatches(state.enemy).length>0});
        }
        cash=state.gold;
        // Zatwierdzenie walki usuwa pozostałe opcje (przeglądarkowy tryb robi to w fight()). Wybór lub pominięcie celu polowania trafia do telemetrii.
        questHuntNoteChoice(state.enemyOptions,state.enemy);
        state.enemyOptions=[];
        let encounterAttacks=0, settledReport;
        const observe=(type,data)=>{
          if(type==="strike")encounterAttacks++;
          if(type==="skip")encounterAttacks--;
          if(type==="finish")settledReport=data;
          if(["effect","guard","block","consumed","effectEligible","effectContribution","attackStacks","heal"].includes(type))emit?.(type,data);
          options.battleTrace?.(type,data);
        };
        const beforeLevel=state.level;
        currentFight=yield {random,observe};
        attacks+=encounterAttacks;
        const fightReport=settledReport??currentFight.report??{};
        emit?.("battle",{round:state.round,enemy,poolCategory,outcome:currentFight.outcome,gold:state.gold-cash,reward:fightReport.reward??0,exp:fightReport.exp??0,stolen:fightReport.stolen??0,
          stealAttempts:fightReport.stealAttempts??0,stealSuccesses:fightReport.stealSuccesses??0,
          points:{general:fightReport.generalPoints??0,subclass:fightReport.subclassPoints??0},
          levelPoints:Object.fromEntries(skillPools.map(pool=>[pool,skillPointsGranted(skillCatalog.settings,pool,beforeLevel,state.level)])),
          level:state.level,hp:state.hp,attacks:encounterAttacks});
        trace?.("battle",publicState());
        if(currentFight.outcome!=="win"){
          if(!["loss","doubleDeath"].includes(currentFight.outcome))fault(currentFight.outcome,currentFight.message);
          return {outcome:"death",round:state.round,level:state.level,score:scoreParts().score,gold:state.gold,wins:state.wins,attacks,quests:questSummary(),
            doubleDeath:currentFight.outcome==="doubleDeath",points:{...state.skillPoints},...(trace?{state:publicState()}:null)};
        }
        prepare();
        if(state.round>=config.maxRounds)return {outcome:"roundLimit",round:state.round,level:state.level,score:scoreParts().score,
          gold:state.gold,wins:state.wins,attacks,quests:questSummary(),points:{...state.skillPoints},...(trace?{state:publicState()}:null)};
        if(!nextRound())fault("engineError","Nie udało się kontynuować po zwycięstwie.");
        emit?.("offers",{round:state.round,items:offers()});
        trace?.("continue",publicState());
      }
    }catch(error){
      return {outcome:error?.code??"engineError",message:error?.message??String(error),round:state.round,level:state.level,
        score:scoreParts().score,gold:state.gold,wins:state.wins,attacks};
    }finally{
      actionView=priorView;runRandom=priorRandom;battleEffects=null;
    }
  }

  function runCampaign(build,seed,decision,options={}) {
    const steps=campaignSteps(build,seed,decision,options,false);
    let step=steps.next();
    while(!step.done) {
      const {random,observe}=step.value;
      step=steps.next(single.battle(build.config,random,{observe,stop:options.stop,trace:Boolean(options.battleTrace)}));
    }
    return step.value;
  }

  async function runCampaignBrowser(build,seed,decision,options={}) {
    const steps=campaignSteps(build,seed,decision,options,true);
    let step=steps.next();
    while(!step.done)step=steps.next(await fight(step.value));
    return step.value;
  }
  return {prepareCampaign,runCampaign,runCampaignBrowser};
})();
