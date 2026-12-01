(() => {
  const quiet = Object.freeze({});
  const labels = {win:"Zwycięstwo", loss:"Porażka", doubleDeath:"Jednoczesna śmierć"};
  const activeEnemies = enemies.flat();
  const equipmentRarities = item => (itemRarity(item) === "common" ? ["common"] : []).concat("uncommon", "rare");

  // Użycie wzmocnienia warstwy jest ciągłe. Rejestruj początek po odczycie bojowym,
  // wykorzystując wyłącznie warunki i wartość warstwy rozstrzygnięte przez silnik.
  const activeAmplifiers=new WeakMap();
  const readStat=battleStat, readLayer=effectiveLayerValue, checkCondition=effectConditionPasses;
  let observedLayers, checkedAmplifiers;
  effectConditionPasses=function(effect,...args){
    const passes=checkCondition(effect,...args);
    if(checkedAmplifiers&&passes&&effect.value&&effect.action==="amplifyStat")checkedAmplifiers.add(effect);
    return passes;
  };
  effectiveLayerValue=function(layer){
    if(!observedLayers||!layer.stacking||observedLayers.side!==layer.side||observedLayers.stat!==layer.stat)
      return readLayer(layer);
    const previous=checkedAmplifiers;
    checkedAmplifiers=new Set();
    try {
      const value=readLayer(layer);
      const percent=[...checkedAmplifiers].reduce((sum,effect)=>sum+effect.value,0);
      for(const effect of checkedAmplifiers){
        const remaining=percent-effect.value;
        const without=remaining?num(layer.value*(1+remaining/100)):layer.value;
        observedLayers.gains.set(effect,(observedLayers.gains.get(effect)??0)+value-without);
      }
      return value;
    } finally {checkedAmplifiers=previous}
  };
  battleStat=function(side,stat,mechanical=true){
    const battle=battleEffects, observe=mechanical&&!battle?.ended?battle?.runtime?.observe:null;
    if(!observe||!battle.instances[side].some(({effect})=>effect.action==="amplifyStat"&&effect.stat===stat))
      return readStat(side,stat,mechanical);
    const previous=observedLayers, gains=new Map();
    observedLayers={side,stat,gains};
    let value;
    try {value=readStat(side,stat,mechanical)} finally {observedLayers=previous}
    if(!activeAmplifiers.has(battle))activeAmplifiers.set(battle,new Map());
    const history=activeAmplifiers.get(battle), key=side+":"+stat, prior=history.get(key);
    const used=new Set();
    history.set(key,used);
    if(gains.size)for(const instance of battle.instances[side]){
      if(!gains.has(instance.effect))continue;
      const identity=battleEffectIdentity(instance,side), gain=num(gains.get(instance.effect));
      observe("effectEligible",identity);
      if(!gain)continue;
      used.add(instance.effect);
      if(!prior?.has(instance.effect))observe("effect",{...identity,active:true,stat,value:gain});
      observe("effectContribution",{...identity,changes:{["stat:"+stat+":read"]:gain}});
    }
    return value;
  };

  function catalog() {
    return {
      classes: worldCatalog.classes.map(({id, name, passives}) => ({id, name, passives})),
      subclasses: worldCatalog.classes.flatMap(profile => subclassesFor(profile.id)).map(({id, name, classId, wheelId}) => ({id, name, classId, wheelId})),
      wheels: skillCatalog.wheels.map(({id, name, nodes, links}) => ({id, name, nodes: nodes.map(({id, name, cost, level, maxRank, rankCosts, requireMode}) =>
        ({id, name, cost, level, requireMode, maxRank: maxRank ?? 1, rankCosts: rankCosts ?? []})), links})),
      items: baseItems.map(item => ({id:item.id, name:item.name, slot:item.slot, two:Boolean(item.two), rarities:equipmentRarities(item)})),
      enemies: activeEnemies.map(({id, name, category, kind, rank, tags}) => ({id, name, category, kind: kind ?? null, rank: rank ?? "common", tags: tags ?? []})),
      enemySettings: (settings => ({pathCount: settings.pathCount, kinds: settings.kinds.map(({id, name}) => ({id, name})),
        ranks: settings.ranks.map(({id, name, chance, rewardMultiplier, bonusCount, pool, reserved}) => ({id, name, chance, rewardMultiplier, bonusCount, pool, reserved})),
        tags: settings.tags.map(({id, name}) => ({id, name})), bonuses: settings.bonuses.map(row => ({...row}))}))(enemySettings()),
      effects: [...effectCatalog.effects.map(({id,name,action})=>({id,name,action})),
        ...modifierCatalog.map(({effect})=>({id:"advanced:"+effect.id,name:effect.name??effect.id,action:effect.action}))],
      slots: Object.fromEntries(Object.entries(slots).map(([id, [name]]) => [id,name])),
      rarities: itemRarityLabels,
      passives: passives.map(({id, name}) => ({id, name})),
      points: skillCatalog.settings,
      quests: questDefs().map(({id, name, kind, availability, enabled, minLevel}) => ({id, name, kind, availability, enabled, minLevel})),
      questSettings: questSettings()
    };
  }

  function requireValue(valid, message) {
    if (!valid) throw Object.assign(new Error(message), {code:"configuration"});
  }

  function setup(build) {
    const config = build.config;
    state = fresh();
    battleEffects = null;
    pending = null;
    Object.assign(state, {
      classId: config.classId, subclassId: config.subclassId, level: config.level,
      exp: config.exp, round: config.round, location: "arena", phase: "main",
      gold: config.gold ?? build.profile.gold, skillPoints: build.points, passive: build.passive,
      skillRanks: build.ranks, enemy: {...build.enemy}, enemyHp: build.enemy.hp
    });
    for (const [slot, item] of build.equipment) setEquipment({...item},slot);
    recalc();
    state.hp = config.hp === null ? state.max : num(config.hp);
  }

  function prepare(config) {
    const profile = worldCatalog.classes.find(({id}) => id === config.classId);
    requireValue(profile, "Klasy nie ma w aktualnym katalogu.");
    const available = subclassesFor(profile.id);
    const subclass = available.find(({id}) => id === config.subclassId);
    requireValue(subclass || (!available.length && config.subclassId === null), "Wybierz dostępną podklasę tej klasy.");
    // Każde koło ma własną pulę i własną listę (powtórzenie ID oznacza kolejną rangę węzła).
    const points = {}, ranks = {};
    for (const pool of skillPools) {
      const wheel = skillCatalog.wheels.find(({id}) => id === (pool === "general" ? skillCatalog.settings.generalWheelId : subclass?.wheelId));
      const learned = new Map();
      let left = skillPointsAtLevel(skillCatalog.settings, pool, config.level);
      const remaining = [...(pool === "general" ? config.generalSkills : config.skills)];
      while (remaining.length) {
        const index = remaining.findIndex(id => {
          const node = wheel?.nodes.find(entry => entry.id === id), rank = learned.get(id) ?? 0;
          return node && rank < skillMaxRank(node) && node.level <= config.level && (rank > 0 || skillPrerequisites(wheel,node,learned));
        });
        requireValue(index >= 0, "Wybrane umiejętności wymagają wyższego poziomu, innych węzłów koła albo przekraczają maksymalną rangę.");
        const [id] = remaining.splice(index,1), node = wheel.nodes.find(entry => entry.id === id), rank = learned.get(id) ?? 0;
        left -= skillRankCost(node,rank + 1);
        learned.set(id,rank + 1);
      }
      requireValue(left >= 0, "Za mało punktów umiejętności na tym poziomie (" + skillPoolNames[pool].toLowerCase() + ").");
      points[pool] = left;
      ranks[pool] = learned;
    }
    const enemyBase = activeEnemies.find(({id}) => id === config.enemyId);
    requireValue(enemyBase, "Przeciwnika nie ma w aktywnej arenie.");
    const passive = config.passiveId ? passives.find(({id}) => id === config.passiveId) : null;
    requireValue(!config.passiveId || (passive && profile.passives?.includes(passive.id)), "Pasywka jest niedostępna dla tej klasy.");
    const equipment = [];
    for (const [slot, chosen] of Object.entries(config.gear)) {
      const item = baseItems.find(({id}) => id === chosen.id);
      requireValue(item && Object.hasOwn(slots,slot) && (item.slot === "weapon" ? hands.includes(slot) : item.slot === slot), `Przedmiot nie pasuje do miejsca ${slots[slot]?.[0] ?? slot}.`);
      requireValue(equipmentRarities(item).includes(chosen.rarity), `Ta rzadkość nie występuje dla ${item.name}.`);
      requireValue(!item.two || (slot === "left" && !config.gear.right), "Broń dwuręczna zajmuje oba miejsca. Wybierz ją w lewej ręce.");
      equipment.push([slot, chosen.rarity === "common" ? item : chosen.rarity === "rare" ? rareFromUncommon(promote(item)) : promote(item)]);
    }
    // Pojedynczy przeciwnik: domyślnie zwykły; ranga i konkretne premie są jawne (bez losowania), przez ten sam generator wariantów co gra.
    const rank = enemySettings().ranks.find(({id}) => id === config.enemyRank);
    requireValue(rank && !rank.reserved, "Nieznana albo zarezerwowana ranga przeciwnika.");
    let enemy;
    try {enemy = createEnemyVariant({id:enemyBase.id, round:config.round, rank:rank.id, bonuses:config.enemyBonuses});}
    catch (error) {requireValue(false, error.message);}
    const build = {config, profile, points, ranks, passive, equipment, enemy};
    setup(build);
    build.stats = Object.fromEntries(Object.keys(characterStatLabels).map(key => [key,key === "hp" ? state.max : state[key]]));
    for (const [key,value] of Object.entries(build.stats)) requireValue(Number.isFinite(value), `Nieprawidłowa statystyka postaci ${key}.`);
    requireValue(Number.isFinite(state.enemyHp) && state.enemyHp > 0, "Nieprawidłowe HP przeciwnika po skalowaniu.");
    requireValue(config.hp === null || config.hp <= state.max, `Początkowe HP przekracza maksimum postaci (${state.max}).`);
    requireValue(config.exp < xpNeed(), "Początkowy EXP musi być poniżej progu awansu.");
    return build;
  }

  function describe(build) {
    return {
      className:build.profile.name, subclassName:skillCatalog.subclasses.find(row => row.id === build.config.subclassId)?.name ?? null,
      stats:build.stats, initialHp:build.config.hp ?? build.stats.hp, initialGold:build.config.gold ?? build.profile.gold, skillPoints:{...build.points},
      equipment:build.equipment.map(([slot, item]) => ({slot:slots[slot][0], id:item.id, name:item.name, rarity:itemRarityLabels[itemRarity(item)]})),
      skills:skillPools.flatMap(pool => (skillCatalog.wheels.find(wheel => wheel.id === (pool === "general" ? skillCatalog.settings.generalWheelId : skillCatalog.subclasses.find(row => row.id === build.config.subclassId)?.wheelId))?.nodes ?? [])
        .filter(({id}) => build.ranks[pool].has(id)).map(({id,name}) => ({id,name,pool,rank:build.ranks[pool].get(id)}))), enemy:build.enemy
    };
  }

  function finalState() {
    // Instance IDs used by the game are transient. Normalize them to equipment slots for trace comparison.
    const keys = new Map();
    for (const [slot,item] of Object.entries(state.gear)) if (item && !keys.has(effectGearKey(item))) keys.set(effectGearKey(item),`gear:${slot}`);
    const stableKey = key => key.replace(/gear:\d+/g, id => keys.get(id) ?? id);
    const entries = map => Array.from(map, ([key,value]) => [stableKey(key),value]);
    return {
      hp: state.hp, enemyHp: state.enemyHp, max: state.max, enemy: {...state.enemy}, dead: state.dead, wins: state.wins,
      phase: state.phase, exp: state.exp, level: state.level, skillPoints: totalSkillPoints(),
      gold: state.gold, goldCarry: state.goldCarry, permanentHpBonus: state.permanentHpBonus,
      permanentEffects: state.permanentEffects.map(layer => ({...layer,key:stableKey(layer.key),until:Number.isFinite(layer.until)?layer.until:null})),
      effectRunTotals: entries(state.effectRunTotals), effectRunUses: entries(state.effectRunUses),
      permanentHpSources: entries(state.permanentHpSources), preparedEffects: state.preparedEffects,
      scoreSaved: state.scoreSaved, runId: state.runId
    };
  }

  function battle(config, random, {observe, trace=false, stop}={}) {
    const report = battleReport();
    let turns=0, events=0;
    const checkpoint = kind => {
      if (stop?.()) throw {code:"stopped"};
      if (kind === "turn") {
        if (turns >= config.maxTurns) throw {code:"turnLimit"};
        turns++;
      } else {
        if (events >= config.maxEvents) throw {code:"eventLimit"};
        events++;
      }
    };
    const monitor = (type, details) => {
      if (type === "invalidStat") throw {code:"invalidStat", message:`${details.side}.${details.stat} = ${String(details.value)}`};
      observe?.(type,details);
    };
    try {
      const {level,permanentHpBonus} = state, skillPoints = totalSkillPoints(), goldStart = state.gold;
      state.phase="combat";
      const steps = battleSteps(report,()=>true,{view:quiet,random,observe:monitor,trace,checkpoint});
      let step;
      do {step=steps.next()} while(!step.done);
      for (const value of [state.hp,state.enemyHp,state.max,state.gold,...Object.values(report)]) {
        if (!Number.isFinite(value)) throw {code:"invalidStat",message:"Nieskończona lub nieliczbowa wartość wyniku walki."};
      }
      return {outcome:step.value.outcome,report,turns,events,hp:state.hp,enemyHp:state.enemyHp,goldStart,goldEnd:state.gold,
        maxHpGain:state.permanentHpBonus-permanentHpBonus, levelGain:state.level-level, skillPoints:totalSkillPoints()-skillPoints,
        permanentLayers:state.permanentEffects.length, ...(trace?{state:finalState()}:null)};
    } catch (error) {
      const outcome = ["turnLimit","eventLimit","stopped","invalidStat"].includes(error?.code) ? error.code : "engineError";
      return {outcome,turns,events,report,hp:state?.hp,enemyHp:state?.enemyHp,
        message:error?.message ?? (outcome === "engineError" ? String(error) : undefined), ...(trace&&state?.enemy?{state:finalState()}:null)};
    } finally {
      battleEffects = null;
    }
  }

  function run(build, seed, options={}) {
    try {
      setup(build);
      options.fixture?.(state,{effectCatalog, modifierCatalog});
      return battle(build.config,seededRandom(seed),options);
    } catch (error) {
      return {outcome:"engineError",turns:0,events:0,report:battleReport(),message:error?.message ?? String(error)};
    }
  }

  async function runBrowser(build,seed,observe,fixture) {
    setup(build);
    fixture?.(state,{effectCatalog, modifierCatalog});
    const result = await fight({random:seededRandom(seed),observe});
    return {...result,label:labels[result.outcome],state:finalState()};
  }

  return {catalog,prepare,describe,run,runBrowser,battle,finalState};
})()
