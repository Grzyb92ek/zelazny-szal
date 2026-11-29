(() => {
  const quiet = Object.freeze({});
  const labels = {win:"Zwycięstwo", loss:"Porażka", doubleDeath:"Jednoczesna śmierć"};
  const activeEnemies = enemies.flat();
  const equipmentRarities = item => (itemRarity(item) === "common" ? ["common"] : []).concat("uncommon", "rare");

  function catalog() {
    return {
      classes: worldCatalog.classes.map(({id, name, passives}) => ({id, name, passives})),
      subclasses: worldCatalog.classes.flatMap(profile => subclassesFor(profile.id)).map(({id, name, classId, wheelId}) => ({id, name, classId, wheelId})),
      wheels: skillCatalog.wheels.map(({id, nodes, links}) => ({id, nodes: nodes.map(({id, name, cost, level}) => ({id, name, cost, level})), links})),
      items: baseItems.map(item => ({id:item.id, name:item.name, slot:item.slot, two:Boolean(item.two), rarities:equipmentRarities(item)})),
      enemies: activeEnemies.map(({id, name, category}) => ({id, name, category})),
      effects: [...effectCatalog.effects.map(({id,name})=>({id,name})),
        ...modifierCatalog.map(({effect})=>({id:"advanced:"+effect.id,name:effect.name??effect.id}))],
      slots: Object.fromEntries(Object.entries(slots).map(([id, [name]]) => [id,name])),
      rarities: itemRarityLabels,
      passives: passives.map(({id, name}) => ({id, name})),
      points: skillCatalog.settings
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
      gold: build.profile.gold, skillPoints: build.points, passive: build.passive,
      unlockedSkills: new Set(config.skills), enemy: {...build.enemy}, enemyHp: build.enemy.hp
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
    const wheel = skillCatalog.wheels.find(({id}) => id === subclass?.wheelId);
    let points = skillCatalog.settings.startingPoints + (config.level - 1) * skillCatalog.settings.pointsPerLevel;
    const learned = new Set();
    let remaining = [...config.skills];
    while (remaining.length) {
      const ready = remaining.filter(id => wheel?.nodes.some(node => node.id === id && node.level <= config.level && skillPrerequisites(wheel,node,learned)));
      requireValue(ready.length, "Wybrane umiejętności wymagają wyższego poziomu lub innych węzłów koła.");
      for (const id of ready) {
        points -= wheel.nodes.find(node => node.id === id).cost;
        learned.add(id);
      }
      remaining = remaining.filter(id => !learned.has(id));
    }
    requireValue(points >= 0, "Za mało punktów umiejętności na tym poziomie.");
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
    const build = {config, profile, points, passive, equipment, enemy:scaleEnemy(enemyBase,config.round)};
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
      stats:build.stats, initialHp:build.config.hp ?? build.stats.hp, skillPoints:build.points,
      equipment:build.equipment.map(([slot, item]) => ({slot:slots[slot][0], id:item.id, name:item.name, rarity:itemRarityLabels[itemRarity(item)]})),
      skills:(skillCatalog.wheels.find(wheel => wheel.id === skillCatalog.subclasses.find(row => row.id === build.config.subclassId)?.wheelId)?.nodes ?? [])
        .filter(({id}) => build.config.skills.includes(id)).map(({id,name}) => ({id,name})), enemy:build.enemy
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
      phase: state.phase, exp: state.exp, level: state.level, skillPoints: state.skillPoints,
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
      const {level,skillPoints,permanentHpBonus} = state;
      state.phase="combat";
      const steps = battleSteps(report,()=>true,{view:quiet,random,observe:monitor,trace,checkpoint});
      let step;
      do {step=steps.next()} while(!step.done);
      for (const value of [state.hp,state.enemyHp,state.max,state.gold,...Object.values(report)]) {
        if (!Number.isFinite(value)) throw {code:"invalidStat",message:"Nieskończona lub nieliczbowa wartość wyniku walki."};
      }
      return {outcome:step.value.outcome,report,turns,events,hp:state.hp,enemyHp:state.enemyHp,
        maxHpGain:state.permanentHpBonus-permanentHpBonus, levelGain:state.level-level, skillPoints:state.skillPoints-skillPoints,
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
