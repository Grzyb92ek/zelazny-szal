// Mechanika zadań. Brak dostępu do DOM: korzystają z niej gra (js/quests-ui.js) i Simulation Studio.
// Cały stan zadań jest w state.quests (czysty JSON), więc trafia do zapisu postępu razem ze stanem gry.
let questBoardFromNotice = false;
let questDefsCache;

function questDefs() {
  const source = worldCatalog.quests;
  if (questDefsCache?.source !== source || questDefsCache.size !== source.length) questDefsCache = {source, size:source.length, list:source.map(normalizeQuest)};
  return questDefsCache.list;
}
const questDef = id => questDefs().find(def => def.id === id);
const questLookup = {item:id => itemCatalog.find(item => item.id === id), enemy:id => worldCatalog.enemies.find(enemy => enemy.id === id), settings:() => enemySettingsOf(worldCatalog)};
const questSettings = () => questSettingsOf(worldCatalog);
const questData = () => state.quests ?? (state.quests = createQuestState());

// Osobny, odtwarzalny strumień losowań zadań: nie zmienia przebiegu walk i sklepu, a jego stan (ziarno i licznik) jest zapisany w state.quests.
function questRandom() {
  const rng = questData().rng;
  // Ziarno z entropii (nie z generatora rozgrywki), więc losowania zadań nie zmieniają ciągu losowań walk i sklepu. Trafia do zapisu.
  if (rng.seed === null) rng.seed = (typeof saveEntropy === "function" ? saveEntropy() : Math.floor(Math.random() * 4294967296)) >>> 0;
  let t = (rng.seed + Math.imul(++rng.n, 0x6D2B79F5)) >>> 0;
  t = Math.imul(t ^ t >>> 15, t | 1);
  t ^= t + Math.imul(t ^ t >>> 7, t | 61);
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
}
function seedQuests(seed) {questData().rng = {seed:seed >>> 0, n:0}}

const questInstance = id => questData().instances[id];
function questList(...states) {
  const q = questData();
  return q.order.map(id => q.instances[id]).filter(inst => !states.length || states.includes(inst.state));
}
const questMoment = () => ({wins:state.wins, level:state.level, round:state.round});
function questNote(type, inst, extra) {
  const defId = inst?.defId ?? extra?.defId;
  actionView.quest?.(type, {type, id:inst?.id, defId, name:defId ? questDef(defId)?.name : undefined, kind:inst?.kind, availability:inst?.availability,
    round:state.round, level:state.level, ...extra});
}
function addQuestInstance(def, init = {}) {
  const q = questData(), id = def.id + "#" + (++q.seq);
  const inst = {id, defId:def.id, availability:def.availability, kind:def.kind, state:"available", offered:questMoment(), progress:{}, rewards:null, ...init};
  // Konfiguracja celów (w tym wylosowane premie) powstaje raz i jest zapisana w instancji: nie da się jej przelosować.
  if (def.kind === "hunt" && !inst.hunt) inst.hunt = {objectives:def.availability === "random" ? questHuntBuild(def) : questHuntConfigFor(def), counter:0};
  q.instances[id] = inst;
  q.order.push(id);
  return inst;
}
function questResolve(ref) {
  if (!ref) return null;
  if (typeof ref === "string") return questInstance(ref) ?? questDef(ref) ?? null;
  return ref.defId ? questInstance(ref.id) ?? null : ref;
}
const questIsInstance = ref => Boolean(ref?.defId);

// ---------- Warunki dostępności ----------
const questUses = def => questData().uses[def.id] ?? 0;
const questDone = defId => questList("completed", "claimed").some(inst => inst.defId === defId);
const questActiveDef = def => questList("active").some(inst => inst.defId === def.id);
function questRequirementsMet(def) {
  return state.level >= def.minLevel && (def.maxLevel === null || state.level <= def.maxLevel) && state.wins >= def.minWins && def.requires.every(questDone);
}

const questRarityList = base => itemRarity(base) === "common" ? ["common", "uncommon", "rare"] : ["uncommon", "rare"];
function questItemAt(base, rarity) {
  if (rarity === "common") return {...base};
  const uncommon = itemRarity(base) === "common" ? promote(base) : {...base};
  return rarity === "uncommon" ? uncommon : rareFromUncommon(uncommon);
}
// Kandydaci do losowych nagród: jak w sklepie pomijane są wyłączone przedmioty i przedmioty już posiadane w wersji rzadkiej.
function questRewardCandidates(reward) {
  return baseItems.filter(base => questRarityList(base).includes(reward.rarity) && (reward.type !== "slotItem" || base.slot === reward.slot) &&
    shopWeight(base) > 0 && (reward.rarity !== "rare" || !owned(base, "rare")));
}

const questKindHandlers = {
  // Losowy kontrakt „osiągnij poziom” z już osiągniętym poziomem byłby natychmiastowy, więc nie jest losowany.
  level:{feasible:def => def.availability !== "random" || def.goal.level > state.level,
    progress:(inst, def) => ({current:Math.min(state.level, def.goal.level), target:def.goal.level, text:"Poziom " + state.level + "/" + def.goal.level}),
    done:(inst, def) => state.level >= def.goal.level},
  quests:{feasible:def => def.goal.count >= 1 && (def.goal.ids ?? []).every(id => questDefs().some(other => other.id === id && other.enabled)),
    progress:(inst, def) => ({current:Math.min(inst.progress.count ?? 0, def.goal.count), target:def.goal.count, text:"Ukończone: " + (inst.progress.count ?? 0) + "/" + def.goal.count}),
    done:(inst, def) => (inst.progress.count ?? 0) >= def.goal.count},
  trial:{feasible:def => def.goal.battles >= 1 && (def.trial.modifiers.length > 0 || def.trial.rules.length > 0),
    progress:(inst, def) => ({current:Math.min(inst.progress.wins ?? 0, def.goal.battles), target:def.goal.battles,
      text:"Pozostało walk: " + Math.max(0, def.goal.battles - (inst.progress.wins ?? 0)) + " z " + def.goal.battles}),
    done:(inst, def) => (inst.progress.wins ?? 0) >= def.goal.battles},
  gold:{feasible:def => def.goal.amount >= 1,
    progress:(inst, def) => ({current:Math.min(state.gold, def.goal.amount), target:def.goal.amount, text:"Posiadane złoto: " + state.gold + "/" + def.goal.amount}),
    done:() => false},
  items:{feasible:def => Boolean(questLookup.item(def.goal.itemId)?.potion) && (questPotionUnits(def.goal.itemId) >= def.goal.count || (healthPotion && shopWeight(healthPotion) > 0)),
    progress:(inst, def) => {
      const have = questPotionUnits(def.goal.itemId);
      return {current:Math.min(have, def.goal.count), target:def.goal.count, text:"Posiadane mikstury: " + have + "/" + def.goal.count};
    },
    done:() => false},
  // Polowanie: cele liczone osobno, postęp tylko za zgodnych przeciwników (js/quests.js, sekcja Polowania).
  hunt:{feasible:def => huntObjectives(def).length > 0 && huntObjectives(def).every(objective => huntBases(objective, [1, 2, 3, 4]).length > 0),
    progress:(inst, def) => {
      const objectives = inst.hunt?.objectives ?? huntObjectives(def);
      const wins = objective => Math.min(inst.progress.objectives?.[objective.id]?.wins ?? 0, objective.count);
      return {current:objectives.reduce((sum, objective) => sum + wins(objective), 0), target:objectives.reduce((sum, objective) => sum + objective.count, 0),
        text:"Polowanie: " + objectives.map(objective => (objective.label || objective.id) + " " + wins(objective) + "/" + objective.count).join(" · ")};
    },
    done:(inst, def) => (inst.hunt?.objectives ?? []).every(objective => huntObjectiveDone(objective, inst.progress))}
};

function questPotionUnits(itemId) {
  return state.backpack.reduce((sum, entry) => sum + (entry?.item.potion && entry.item.id === itemId ? entry.count : 0), 0);
}
function questRewardsFeasible(def) {
  return def.rewards.every(reward => !["randomItem", "itemChoice", "slotItem"].includes(reward.type) ||
    questRewardCandidates(reward).length >= (reward.type === "itemChoice" ? 1 : 1)) &&
    def.rewards.every(reward => reward.type !== "item" || itemCatalog.some(item => item.id === reward.itemId));
}
// Zadanie może się pojawić, gdy jest włączone, obsługiwane, wykonalne na tym etapie, nie przekroczono limitu i nie jest już aktywne.
function questCanAppear(def) {
  const handler = questKindHandlers[def.kind];
  return def.enabled && questKinds[def.kind]?.implemented !== false && questUses(def) < def.limit && !questActiveDef(def) &&
    questRequirementsMet(def) && Boolean(handler?.feasible(def)) && questRewardsFeasible(def);
}
const questPosted = def => (def.availability === "standing" || def.availability === "level") && questCanAppear(def);

function questAcceptBlock(def, inst) {
  const q = questData();
  if (state.phase === "combat") return "Nie można przyjmować zadań w trakcie walki.";
  if (def.availability === "random") {
    const current = q.pool.current;
    if (!inst || inst.state !== "available" || !current || !current.offers.includes(inst.id)) return "Ta oferta przepadła.";
    if (current.used) return "Z tej puli wybrano już jeden kontrakt.";
  }
  // Najpierw przyczyna dotycząca walki: dotyczy każdego sposobu udostępniania, także kontraktów.
  if (questCombatKind(def.kind) && q.activeTrial) {
    const active = questInstance(q.activeTrial), name = questDef(active.defId).name;
    // Jedno aktywne zadanie ingerujące w walkę lub generowanie przeciwników: próba bojowa albo polowanie.
    if (active.kind === "hunt") return "Aktywne jest już polowanie: " + name + ". Dokończ je lub porzuć, zanim przyjmiesz zadanie bojowe.";
    return "Aktywna jest już próba bojowa: " + name + ". Dokończ ją, zanim przyjmiesz kolejne takie zadanie.";
  }
  if (def.availability === "random") {
    const active = questList("active").filter(row => row.availability === "random");
    if (active.length >= questSettings().maxActiveContracts) {
      return "Masz już aktywny kontrakt: " + questDef(active[0].defId).name + ". Ukończ go albo porzuć, aby przyjąć następny.";
    }
  }
  if (questActiveDef(def)) return "To zadanie jest już aktywne.";
  if (questUses(def) >= def.limit) return "Limit wystąpień tego zadania został wykorzystany.";
  return null;
}

// ---------- Cykl życia ----------
function questEvaluate(inst, log) {
  if (inst?.state !== "active") return false;
  const def = questDef(inst.defId), handler = questKindHandlers[def.kind];
  if (!handler.done(inst, def)) return false;
  return questComplete(inst, log);
}

function questActivate(inst, def) {
  const q = questData();
  inst.state = "active";
  inst.accepted = questMoment();
  q.uses[def.id] = questUses(def) + 1;
  if (questCombatKind(def.kind)) {
    q.activeTrial = inst.id;
    // Próba działa od razu na aktualnej puli. Polowanie nie przelosowuje puli: oznacza tylko pasujących przeciwników.
    if (def.kind === "trial") syncTrialEnemy();
  }
  questNote("accepted", inst, {uses:q.uses[def.id]});
  questSyncHuntTargets();
  questEvaluate(inst, null);
}

function questStartRun() {
  const q = questData();
  if (q.started) return;
  q.started = true;
  if (q.rng.seed === null) questRandom(), q.rng.n = 0;
  for (const def of questDefs()) {
    if (!def.enabled || def.availability !== "starter" || questKinds[def.kind]?.implemented === false || questUses(def) >= def.limit) continue;
    if (questCombatKind(def.kind) && q.activeTrial) continue;
    const inst = addQuestInstance(def);
    questNote("offered", inst, {});
    questActivate(inst, def);
  }
  questRefreshPosted();
}

// Zadania stałe i poziomowe liczą się jako „pojawiły się” przy pierwszej dostępności na tablicy.
function questRefreshPosted() {
  const q = questData();
  if (!q.started) return;
  q.seen ??= {};
  for (const def of questDefs()) {
    if (!q.seen[def.id] && questPosted(def)) {
      q.seen[def.id] = true;
      if (def.kind === "hunt") questHuntConfigFor(def);
      questNote("offered", null, {defId:def.id, kind:def.kind, availability:def.availability});
    }
  }
}

function questNoteCompletion(done, log) {
  const doneDef = questDef(done.defId);
  for (const inst of questList("active")) {
    const def = questDef(inst.defId);
    if (inst.id === done.id || def.kind !== "quests") continue;
    const goal = def.goal;
    if ((goal.availability && goal.availability !== done.availability) || (goal.kind && goal.kind !== doneDef.kind) || (goal.ids && !goal.ids.includes(done.defId))) continue;
    inst.progress.count = (inst.progress.count ?? 0) + 1;
    questEvaluate(inst, log);
  }
}

// Wynik losowania nagród jest zapisywany w chwili ukończenia i nie zmienia się przy ponownym otwarciu okna, zmianie lokacji ani odświeżeniu.
function questResolveRewards(def, inst) {
  inst.rewards = def.rewards.map(reward => {
    const row = {...reward};
    if (reward.type === "randomItem") {
      const options = questRewardCandidates(reward);
      row.resolved = options.length ? {itemId:options[Math.floor(questRandom() * options.length)].id, rarity:reward.rarity} : null;
    } else if (reward.type === "itemChoice" || reward.type === "slotItem") {
      const options = questRewardCandidates(reward);
      const wanted = reward.count === 0 ? Math.min(8, options.length) : Math.min(reward.count ?? 3, options.length);
      row.options = [];
      while (row.options.length < wanted) {
        const pick = options.splice(Math.floor(questRandom() * options.length), 1)[0];
        row.options.push({itemId:pick.id, rarity:reward.rarity});
      }
    }
    return row;
  });
}

function questComplete(inst, log) {
  if (inst.state !== "active") return false;
  const q = questData(), def = questDef(inst.defId);
  inst.state = "completed";
  inst.completed = questMoment();
  questResolveRewards(def, inst);
  if (q.activeTrial === inst.id) {
    q.activeTrial = null;
    if (def.kind === "trial") syncTrialEnemy();
  }
  questSyncHuntTargets();
  questNote("completed", inst, {winsSinceAccept:inst.completed.wins - (inst.accepted?.wins ?? inst.completed.wins)});
  log?.((def.kind === "trial" ? "Próba ukończona · " : def.kind === "hunt" ? "Polowanie ukończone · " : "Quest ukończony · ") + def.name + (def.kind === "trial" ? " — utrudnienia zdjęte" : ""), true);
  questNoteCompletion(inst, log);
  questRefreshPosted();
  return true;
}

function questAfterLevel(log) {
  for (const inst of questList("active")) if (questDef(inst.defId).kind === "level") questEvaluate(inst, log);
  questRefreshPosted();
}

// Walki liczone są po pełnym rozliczeniu zwycięstwa (nagrody, regeneracja, EXP, awanse), więc utrudnienia obowiązują do samego końca.
function questAfterVictory(startedTrial, log, enemy) {
  const q = questData();
  if (!q.started) return;
  const inst = q.activeTrial && q.instances[q.activeTrial];
  if (inst && inst.state === "active" && startedTrial === inst.id && inst.kind === "hunt") questHuntVictory(inst, enemy, log);
  else if (inst && inst.state === "active" && startedTrial === inst.id) {
    inst.progress.wins = (inst.progress.wins ?? 0) + 1;
    const def = questDef(inst.defId);
    if (!questEvaluate(inst, log)) log?.("Próba: " + def.name + " · pozostało walk: " + Math.max(0, def.goal.battles - inst.progress.wins), true);
  }
  questSyncPool(log);
  questRefreshPosted();
}

// ---------- Losowe kontrakty ----------
function questWeightedPick(list) {
  const total = list.reduce((sum, def) => sum + def.weight, 0);
  if (total <= 0) return null;
  let roll = questRandom() * total;
  return list.find(def => (roll -= def.weight) < 0) ?? list.at(-1);
}

// Najpierw grupa rodzajów (próby bojowe, polowania, dostawy ekonomiczne) według względnych wag, znormalizowanych do grup z kwalifikującymi się definicjami;
// potem definicja z tej grupy według jej wagi. Rodzaje spoza grup (bez wagi) losują się jak dotąd po wadze definicji.
function questPickFromGroups(list, settings) {
  const groups = [...new Set(list.map(def => questKindGroup(def.kind)))];
  const weights = groups.map(group => group === null ? 0 : Math.max(0, settings.kindWeights?.[group] ?? 0));
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  if (total <= 0) return questWeightedPick(list);
  let roll = questRandom() * total, index = 0;
  for (; index < groups.length - 1; index++) {
    if (roll < weights[index]) break;
    roll -= weights[index];
  }
  const members = list.filter(def => questKindGroup(def.kind) === groups[index]);
  return questWeightedPick(members.length ? members : list);
}

function questDrawContracts() {
  const settings = questSettings();
  const candidates = questDefs().filter(def => def.availability === "random" && def.weight > 0 && questCanAppear(def));
  const chosen = [];
  while (chosen.length < settings.offerCount && candidates.length) {
    const kinds = new Set(chosen.map(def => questKindGroup(def.kind) ?? def.kind));
    // Najpierw grupy, których w puli jeszcze nie ma (preferowane trzy różne rodzaje); przy braku różnorodności pula uzupełnia się kolejnymi różnymi definicjami.
    const fresh = candidates.filter(def => !kinds.has(questKindGroup(def.kind) ?? def.kind));
    const pick = questPickFromGroups(fresh.length ? fresh : candidates, settings);
    if (!pick) break;
    chosen.push(pick);
    candidates.splice(candidates.indexOf(pick), 1);
  }
  return chosen;
}

function questSyncPool(log) {
  const q = questData(), pool = q.pool;
  const due = questDuePool(questSettings(), state.wins);
  if (due <= pool.generated) return false;
  pool.generated = due;
  // Nieprzyjęta pula przepada: pule nie kumulują się.
  for (const id of pool.current?.offers ?? []) {
    const old = q.instances[id];
    if (old?.state === "available") {
      old.state = "expired";
      old.expiredReason = "replaced";
      questNote("expired", old, {reason:"replaced"});
    }
  }
  const offers = questDrawContracts().map(def => {
    const inst = addQuestInstance(def, {pool:due});
    questNote("offered", inst, {pool:due});
    return inst.id;
  });
  pool.current = {index:due, wins:state.wins, used:false, offers};
  questNote("pool", null, {pool:due, size:offers.length});
  if (offers.length) log?.("Na tablicy ogłoszeń pojawiły się nowe kontrakty.", true);
  return true;
}

// ---------- Tablica ogłoszeń ----------
function questBoardModel() {
  const q = questData(), current = q.pool.current;
  const contracts = (current?.offers ?? []).map(id => q.instances[id]).filter(inst => inst.state === "available").map(inst => {
    const def = questDef(inst.defId);
    return {inst, def, block:questAcceptBlock(def, inst)};
  });
  const posted = questDefs().filter(questPosted).map(def => ({inst:null, def, block:questAcceptBlock(def, null)}));
  return {contracts, posted, poolUsed:Boolean(current?.used), poolIndex:current?.index ?? 0};
}
function questHasAcceptable() {
  const board = questBoardModel();
  return [...board.contracts, ...board.posted].some(entry => !entry.block);
}

function openQuestBoardFromNotice() {
  if (actionView.questOpen() || !canChangeLocation() || !questHasAcceptable()) return;
  questBoardFromNotice = true;
  actionView.openQuest();
}

function acceptQuest(ref) {
  if ((state.location !== "town" && !questBoardFromNotice) || !actionView.questOpen()) return;
  const target = questResolve(ref);
  if (!target) return;
  const def = questIsInstance(target) ? questDef(target.defId) : target, existing = questIsInstance(target) ? target : null;
  if (def.availability === "random" ? !existing : !questPosted(def)) return;
  if (questAcceptBlock(def, existing)) return;
  const q = questData(), inst = existing ?? addQuestInstance(def);
  if (def.availability === "random") {
    q.pool.current.used = true;
    // Po przyjęciu jednego kontraktu pozostałe propozycje przepadają.
    for (const id of q.pool.current.offers) {
      const other = q.instances[id];
      if (other !== inst && other.state === "available") {
        other.state = "expired";
        other.expiredReason = "chosen";
        questNote("expired", other, {reason:"chosen"});
      }
    }
  }
  questActivate(inst, def);
  questBoardFromNotice = false;
  actionView.closeQuest();
  return inst;
}

function abandonQuest(ref) {
  const inst = questResolve(ref);
  if (!questIsInstance(inst) || inst.state !== "active") return;
  const def = questDef(inst.defId);
  if (!def.abandonable || questNoAbandon(def.kind)) return;
  const q = questData();
  inst.state = "abandoned";
  inst.abandoned = questMoment();
  if (q.activeTrial === inst.id) q.activeTrial = null;
  // Porzucone polowanie zdejmuje oznaczenia i przyszły wpływ tropienia, ale nie rusza już wygenerowanych przeciwników.
  // Zadanie stałe lub poziomowe wraca na tablicę z tą samą, zapisaną konfiguracją; kontrakt losowy pozostaje wykorzystany.
  if (def.kind === "hunt" && def.availability !== "random") q.uses[def.id] = Math.max(0, questUses(def) - 1);
  questSyncHuntTargets();
  questNote("abandoned", inst, {});
  actionView.render?.();
  return inst;
}

// ---------- Dostawy ----------
const questAtLog = () => (state.location === "menu" || state.location === "arena") && canChangeLocation();

function questDeliveryBlock(inst) {
  const def = questDef(inst.defId);
  if (inst.state !== "active" || !questKinds[def.kind].delivery) return "To zadanie nie wymaga dostawy.";
  if (def.kind === "gold" && state.gold < def.goal.amount) return "Brakuje złota: potrzebujesz " + def.goal.amount + ", masz " + state.gold + ".";
  if (def.kind === "items") {
    const have = questPotionUnits(def.goal.itemId);
    if (have < def.goal.count) return "Brakuje mikstur: potrzebujesz " + def.goal.count + ", masz " + have + ".";
  }
  return null;
}

function deliverQuest(ref) {
  const inst = questResolve(ref);
  if (!questIsInstance(inst) || !questAtLog() || questDeliveryBlock(inst)) return;
  const def = questDef(inst.defId), q = questData(), inventory = new Map(), result = {gold:0, inventory};
  if (def.kind === "gold") {
    state.gold -= def.goal.amount;
    q.totals.spentGold += def.goal.amount;
    result.gold = -def.goal.amount;
  } else {
    let remaining = def.goal.count;
    state.backpack.forEach((entry, index) => {
      if (!entry?.item.potion || entry.item.id !== def.goal.itemId || remaining <= 0) return;
      const taken = Math.min(remaining, entry.count);
      state.backpack[index] = entry.count > taken ? {...entry, count:entry.count - taken} : null;
      remaining -= taken;
    });
    q.totals.spentPotions += def.goal.count;
    inventory.set(def.goal.itemId, -def.goal.count);
  }
  inst.delivered = questMoment();
  questNote("delivered", inst, {gold:result.gold, potions:def.kind === "items" ? def.goal.count : 0});
  questComplete(inst, null);
  actionView.render?.();
  return result;
}

// ---------- Nagrody ----------
function questInventorySnapshot() {
  return {gear:{...state.gear}, backpack:state.backpack.map(entry => entry && {...entry})};
}
function questInventoryRestore(snapshot) {
  Object.assign(state.gear, snapshot.gear);
  state.backpack.splice(0, state.backpack.length, ...snapshot.backpack);
}

// Przyznanie przedmiotu przez zwykłe reguły ekwipunku: wolny slot, plecak, ulepszenie duplikatu pospolitego i łączenie niepospolitych w rzadki.
function questGrantItem(item) {
  const duplicate = itemRarity(item) === "common" ? owned(item, "common") : undefined;
  let upgrade;
  if (duplicate) {
    const upgraded = promote(duplicate);
    upgrade = {upgraded, slots:replaceInventoryItem(duplicate, upgraded)};
  } else {
    const acquired = {...item};
    const slot = emptyEquipmentSlot(item);
    if (slot !== undefined) setEquipment(acquired, slot);
    else if (!storeInBackpack(acquired, backpackDestination(item))) return null;
  }
  const merged = mergeUncommonItems(item.id);
  upgrade = merged ?? upgrade;
  return {promoted:Boolean(duplicate), merged:Boolean(merged), upgrade};
}

function questRewardItem(entry) {
  const base = baseItems.find(item => item.id === entry.itemId) ?? itemCatalog.find(item => item.id === entry.itemId);
  if (!base || base.potion) return null;
  return questItemAt(base, questRarityList(base).includes(entry.rarity) ? entry.rarity : questRarityList(base)[0]);
}

function questChoicePending(inst) {
  return (inst.rewards ?? []).flatMap((reward, index) => reward.options ? [index] : []);
}

// Atomowe rozliczenie: najpierw przedmioty i mikstury (mogą się nie zmieścić), potem wartości, które zawsze się udają.
// W razie braku miejsca stan ekwipunku wraca do poprzedniego, a nagroda zostaje do odebrania.
function claimQuest(ref, picks = {}, {dryRun = false} = {}) {
  const inst = questResolve(ref);
  if (!questIsInstance(inst) || inst.state !== "completed" || inst.claiming) return false;
  if (!dryRun && !questAtLog()) return false;
  const plan = inst.rewards ?? [];
  const choices = questChoicePending(inst);
  if (choices.some(index => !Number.isInteger(picks[index]) || !plan[index].options[picks[index]])) return false;
  const q = questData(), snapshot = questInventorySnapshot();
  const result = {gold:0, exp:0, generalPoints:0, subclassPoints:0, potions:0, items:[], inventory:new Map(), upgrades:[], rares:[], levels:0, full:false};
  const bump = (id, delta) => result.inventory.set(id, (result.inventory.get(id) ?? 0) + delta);
  inst.claiming = true;
  try {
    plan.forEach((reward, index) => {
      if (result.full) return;
      const entry = reward.type === "item" ? reward : reward.type === "randomItem" ? reward.resolved : reward.options ? reward.options[picks[index]] : null;
      if (entry) {
        const item = questRewardItem(entry);
        const granted = item && questGrantItem(item);
        if (!granted) {result.full = true;return}
        result.items.push({id:item.id, rarity:itemRarity(item), name:item.name});
        if (granted.merged) result.rares.push(granted.upgrade.upgraded);
        bump(item.id, 1 - Number(granted.promoted) - Number(granted.merged));
        if (granted.upgrade) result.upgrades.push(granted.upgrade);
      } else if (reward.type === "potions") {
        for (let n = 0; n < reward.amount; n++) {
          if (!storeInBackpack({...healthPotion}, backpackDestination(healthPotion))) {result.full = true;return}
        }
        result.potions += reward.amount;
        bump(healthPotion.id, reward.amount);
      }
    });
    if (result.full || dryRun) {
      questInventoryRestore(snapshot);
      return result.full ? false : result;
    }
    for (const reward of plan) {
      if (reward.type === "gold") result.gold += reward.amount;
      if (reward.type === "exp") result.exp += reward.amount;
      if (reward.type === "generalPoints") result.generalPoints += reward.amount;
      if (reward.type === "subclassPoints") result.subclassPoints += reward.amount;
    }
    inst.state = "claimed";
    inst.claimedAt = questMoment();
    state.gold += result.gold;
    // Punkty obu kół przez wspólny, jednorazowy mechanizm (klucz zapisany w state.skillRewardKeys, więc przetrwa zapis i wczytanie).
    const granted = grantSkillPoints({generalPoints:result.generalPoints, subclassPoints:result.subclassPoints}, "quest:" + inst.id);
    result.generalPoints = granted?.general ?? 0;
    result.subclassPoints = granted?.subclass ?? 0;
    const before = state.level;
    if (result.exp) {
      state.exp += result.exp;
      awardSkillLevels(null);
    }
    result.levels = state.level - before;
    for (const key of ["gold", "exp", "generalPoints", "subclassPoints", "potions"]) q.totals[key] += result[key];
    q.totals.items += result.items.length;
    q.totals.levels += result.levels;
    questNote("claimed", inst, {gold:result.gold, exp:result.exp, generalPoints:result.generalPoints, subclassPoints:result.subclassPoints,
      potions:result.potions, items:result.items, levels:result.levels});
    questRefreshPosted();
  } finally {
    inst.claiming = false;
  }
  actionView.render?.();
  if (result.generalPoints || result.subclassPoints) actionView.skillPoints?.();
  for (const upgrade of result.upgrades) actionView.upgrade?.(upgrade.upgraded, upgrade.slots);
  if (result.levels > 0) actionView.levelUp?.();
  return result;
}

// Powód zablokowania odbioru (pusty tekst, gdy nic nie stoi na przeszkodzie). Używany przez interfejs i strategie symulacji.
function questClaimBlock(inst, picks) {
  if (inst.state !== "completed") return "Nagroda została już odebrana.";
  if (!questAtLog()) return "Nagrodę odbierzesz poza walką, w menu głównym lub w przygodzie.";
  const defaults = Object.fromEntries(questChoicePending(inst).map(index => [index, 0]));
  return claimQuest(inst, picks ?? defaults, {dryRun:true}) ? "" : "Brak miejsca w plecaku. Zwolnij miejsce, aby odebrać nagrodę.";
}

// ---------- Utrudnienia prób ----------
// Aktywne zadanie bojowe zajmuje jeden wspólny slot (activeTrial: próba bojowa albo polowanie). Utrudnienia i banery prób dotyczą wyłącznie prób.
const questCombatActive = () => state.quests?.activeTrial ? state.quests.instances[state.quests.activeTrial] : null;
const questTrial = () => {const inst = questCombatActive();return inst?.kind === "trial" ? inst : null};
const questHuntActive = () => {const inst = questCombatActive();return inst?.kind === "hunt" && inst.state === "active" ? inst : null};
const questTrialDef = () => {const inst = questTrial();return inst && questDef(inst.defId)};
const questRule = rule => Boolean(questTrialDef()?.trial?.rules.includes(rule));
function questRuleReason(rule, verb) {
  const def = questTrialDef();
  return def?.trial?.rules.includes(rule) ? verb + " – aktywna próba " + def.name : "";
}
function questStatFactor(side, key, basis) {
  const def = state.quests?.activeTrial ? questTrialDef() : null;
  if (!def) return 1;
  let factor = 1;
  for (const modifier of def.trial.modifiers) {
    if (modifier.side === side && modifier.stat === key && (modifier.basis ?? "current") === basis) factor *= 1 + modifier.percent / 100;
  }
  return factor;
}
// Utrudnienie „otrzymywane obrażenia” dodaje punkty procentowe do wspólnej statystyki damageTaken gracza.
function questDamageTakenAdd(side) {
  const def = side === "player" && state.quests?.activeTrial ? questTrialDef() : null;
  return def ? def.trial.modifiers.reduce((sum, modifier) => sum + (modifier.side === "player" && modifier.stat === "damageTaken" ? modifier.percent : 0), 0) : 0;
}

// HP przeciwnika zmienia się na już wygenerowanym wariancie, bez ponownego losowania. Wartość sprzed próby zostaje w trialBaseHp.
function questAdjustEnemy(enemy) {
  if (!enemy) return enemy;
  const factor = questStatFactor("enemy", "hp", "current");
  const base = enemy.trialBaseHp ?? enemy.hp;
  if (factor === 1) {
    if (enemy.trialBaseHp !== undefined) {
      enemy.hp = enemy.trialBaseHp;
      delete enemy.trialBaseHp;
    }
  } else {
    enemy.trialBaseHp = base;
    enemy.hp = Math.floor(base * factor);
  }
  return enemy;
}
// Wszystkie warianty puli wyboru (state.enemyOptions) i zaznaczony przeciwnik (to ten sam obiekt) dostają premię HP bez ponownego losowania.
function questAdjustEnemies() {
  const options = state.enemyOptions ?? [];
  for (const option of options) questAdjustEnemy(option);
  if (state.enemy && !options.includes(state.enemy)) questAdjustEnemy(state.enemy);
}
function syncTrialEnemy() {
  if (state.phase !== "main" || !state.enemy) return;
  questAdjustEnemies();
  state.enemyHp = state.enemy.hp;
}

// ---------- Polowania ----------
// Konfiguracja celów (także wylosowane, zamrożone premie) powstaje raz, przy udostępnieniu zadania, i trafia do instancji.
// Wszystkie losowania polowań (premie, rzut tropienia, wybór celu i wariantu) używają zapisanego strumienia zadań (questRandom),
// więc nie zużywają losowań walk i sklepu. Polowania nie przelosowują aktualnej puli przeciwników: wpływają dopiero na następną generację.
const huntClone = value => JSON.parse(JSON.stringify(value));
const huntCategories = [1, 2, 3, 4];
const questHuntTrackingOf = inst => questDef(inst.defId).goal.tracking;
function huntBases(objective, categories) {
  return categories.flatMap(category => enemies[category - 1] ?? []).filter(base => enemyMinPlayerLevel(base) <= state.level && huntBaseMatches(objective, base));
}
function questHuntBuild(def) {
  return huntObjectives(def).map(objective => {
    if (!objective.freezeBonuses) return objective;
    // Premie losuje wspólny generator wariantów według reguł rzadkości; zapisujemy ich statystyki i wartości.
    const variant = createEnemyVariant({id:objective.enemyId, round:state.round, rank:objective.ranks[0], random:questRandom});
    return {...objective, bonuses:variant.bonuses.map(row => ({stat:row.stat, value:row.value}))};
  });
}
// Zadanie stałe lub poziomowe: konfiguracja losowana przy pierwszym udostępnieniu i zapamiętana (ponowne otwarcie tablicy jej nie zmienia).
function questHuntConfigFor(def) {
  const q = questData();
  q.huntRolls ??= {};
  q.huntRolls[def.id] ??= questHuntBuild(def);
  return huntClone(q.huntRolls[def.id]);
}
// Cele do pokazania na karcie: zapisane w instancji, zapamiętane przed przyjęciem albo (gdy jeszcze nie wylosowano) podgląd z definicji.
const questHuntObjectivesOf = (def, inst) => inst?.hunt?.objectives ?? questData().huntRolls?.[def.id] ?? huntObjectives(def);
const huntUnfinished = inst => inst.hunt.objectives.filter(objective => !huntObjectiveDone(objective, inst.progress));
const huntMatching = (inst, enemy) => huntUnfinished(inst).filter(objective => huntObjectiveMatches(objective, enemy));

// Oznaczenia kart: niewykonane cele aktywnego polowania (state.huntTargets, czytane przez enemyHuntMatches).
function questSyncHuntTargets() {
  const inst = state.quests ? questHuntActive() : null;
  state.huntTargets = inst ? huntUnfinished(inst).map(objective => ({id:inst.id + ":" + objective.id, questId:inst.defId, objectiveId:objective.id,
    enemyId:objective.enemyId ?? undefined, kinds:objective.kinds, tags:objective.tags, categories:objective.categories, ranks:objective.ranks, bonuses:(objective.bonuses ?? []).map(bonus => bonus.stat),
    label:objective.label || questDef(inst.defId).name})) : [];
}

// Postęp: wyłącznie za pokonanego przeciwnika zgodnego z niewykonanym celem (ID, rodzaj, znaczniki, ranga i wszystkie zamrożone premie).
// Jedno zwycięstwo zalicza się jednemu celowi; numer zwycięstwa chroni przed podwójnym zaliczeniem.
function questHuntVictory(inst, enemy, log) {
  const progress = inst.progress;
  if ((progress.lastWin ?? -1) >= state.wins) return false;
  progress.lastWin = state.wins;
  const objective = huntMatching(inst, enemy)[0];
  if (objective) {
    const rank = enemy.rank ?? "common";
    const row = (progress.objectives ??= {})[objective.id] ??= {wins:0};
    row.wins++;
    progress.byRank ??= {common:0, uncommon:0, rare:0};
    progress.byRank[rank] = (progress.byRank[rank] ?? 0) + 1;
    questNote("huntProgress", inst, {objective:objective.id, enemyId:enemy.id, rank, wins:row.wins, target:objective.count});
  }
  const def = questDef(inst.defId);
  if (!questEvaluate(inst, log)) {
    if (objective) log?.("Polowanie: " + def.name + " · " + (objective.label || objective.id) + " " + Math.min(progress.objectives[objective.id].wins, objective.count) + "/" + objective.count, true);
  } else questSyncHuntTargets();
  questSyncHuntTargets();
  return Boolean(objective);
}

// Cele, które tropienie może teraz wymusić: niewykonane, z dozwoloną rangą tropienia i przeciwnikiem bazowym w podanych kategoriach.
function huntTrackable(inst, categories) {
  return huntUnfinished(inst).map(objective => ({objective, bases:objective.trackRanks.length ? huntBases(objective, categories) : []})).filter(row => row.bases.length);
}
// Jeden osobny rzut tropienia: tylko gdy w tych kategoriach jest dostępny niewykonany cel (inaczej bez rzutu i bez zmiany licznika).
// Sukces zeruje licznik i wybiera cel, przeciwnika oraz rangę; porażka zwiększa licznik.
function questHuntRoll(inst, categories) {
  const available = huntTrackable(inst, categories);
  if (!available.length) return null;
  const settings = questSettings(), hunt = inst.hunt;
  const chance = huntTrackChance(settings, hunt.counter, questHuntTrackingOf(inst));
  const success = questRandom() * 100 < chance;
  questNote("huntRoll", inst, {success, chance, counter:hunt.counter, categories:[...categories]});
  if (!success) {
    hunt.counter++;
    return null;
  }
  hunt.counter = 0;
  const {objective, bases} = available[Math.floor(questRandom() * available.length)];
  const rank = huntPickRank(objective, settings, questRandom);
  return {objective, rank, base:bases[Math.floor(questRandom() * bases.length)]};
}
// Podmiana jednej karty wariantem celu z zachowaniem unikalności puli (ID i ranga; w puli IV także samo ID).
function questHuntInstall(inst, options, spec, anyCategory = false) {
  const {objective, base, rank} = spec;
  const variant = createEnemyVariant({id:base.id, round:state.round, rank, bonuses:objective.bonuses?.length ? objective.bonuses : undefined, random:questRandom});
  const ivPool = options.some(card => card.category === 4);
  const duplicate = options.findIndex(card => ivPool ? card.id === variant.id : enemyVariantKey(card) === enemyVariantKey(variant));
  const matchingSlots = options.flatMap((card, index) => card.category === variant.category ? [index] : []);
  const slots = anyCategory && !matchingSlots.length ? options.map((_, index) => index) : matchingSlots;
  const slot = duplicate >= 0 ? duplicate : slots[Math.floor(questRandom() * slots.length)];
  if (slot === undefined) return null;
  const replacedCategory = options[slot].category;
  options[slot] = variant;
  questNote("huntForced", inst, {objective:objective.id, enemyId:variant.id, rank:variant.rank, slot, category:variant.category,
    poolCategory:state.enemyCategory, replacedCategory, bonuses:variant.bonuses.map(row => row.stat)});
  return {variant, slot};
}
// Tropienie nowej puli (po standardowym losowaniu): karty zgodne z celem blokują dodatkowy rzut, w przeciwnym razie jeden rzut i ewentualna podmiana karty.
function questHuntTrack(options) {
  const inst = questHuntActive();
  if (!inst || !options.length) return null;
  const matches = options.filter(card => huntMatching(inst, card).length);
  if (matches.length) {
    inst.hunt.counter = 0;
    questNote("huntMatch", inst, {cards:matches.map(card => card.id + ":" + (card.rank ?? "common"))});
    return {matched:true};
  }
  if (questHuntTrackingOf(inst)?.anyCategory) {
    const spec = questHuntRoll(inst, huntCategories);
    return spec ? questHuntInstall(inst, options, spec, true) : null;
  }
  const categories = [...new Set(options.map(card => card.category))];
  const allowIv = categories.includes(4) && questHuntCanForceIv(inst);
  const spec = questHuntRoll(inst, categories.filter(category => category !== 4 || allowIv));
  return spec ? questHuntInstall(inst, options, spec) : null;
}
// Pula IV nie powstała naturalnie: polowanie może ją wymusić wyłącznie, gdy żaden niewykonany cel nie jest dostępny w kategoriach I–III.
// Zwraca specyfikację celu do ustawienia na miejscu przeciwnika IV albo null (jeden rzut na okazję).
function questHuntCanForceIv(inst) {
  return !questHuntTrackingOf(inst)?.anyCategory && questSettings().huntCategoryFour && !huntTrackable(inst, [1, 2, 3]).length;
}
function questHuntRollFeatured() {
  const inst = questHuntActive();
  if (!inst || !questHuntCanForceIv(inst)) return null;
  return questHuntRoll(inst, [4]);
}
// Telemetria wyboru: czy gracz zabrał oznaczoną kartę, czy ją pominął.
function questHuntNoteChoice(options, chosen) {
  const inst = questHuntActive();
  if (!inst) return;
  const marked = (options ?? []).filter(card => huntMatching(inst, card).length);
  if (marked.length) questNote("huntChoice", inst, {marked:marked.length, taken:huntMatching(inst, chosen).length > 0, enemyId:chosen?.id, rank:chosen?.rank ?? "common"});
}

const questCategoryNames = {1:"I", 2:"II", 3:"III", 4:"IV"};
// Opis tropienia dla dziennika: licznik, szansa następnej kwalifikującej się próby i kategorie, w których tropienie działa.
function questHuntInfo(inst) {
  const settings = questSettings(), counter = inst.hunt.counter ?? 0;
  const tracking = questHuntTrackingOf(inst);
  const categories = tracking?.anyCategory ? (huntTrackable(inst, huntCategories).length ? huntCategories : []) :
    [1, 2, 3].filter(category => huntTrackable(inst, [category]).length);
  if (!categories.length && questHuntCanForceIv(inst) && huntTrackable(inst, [4]).length) categories.push(4);
  return {counter, chance:huntTrackChance(settings, counter, tracking), categories, trackable:categories.length > 0,
    objectives:inst.hunt.objectives.map(objective => ({...objective, wins:inst.progress.objectives?.[objective.id]?.wins ?? 0, done:huntObjectiveDone(objective, inst.progress)}))};
}
function questHuntSummary() {
  const inst = questHuntActive();
  return inst ? {id:inst.id, defId:inst.defId, counter:inst.hunt.counter ?? 0, byRank:{...(inst.progress.byRank ?? {})}} : null;
}
// Statystyki przeciwnika bazowego przeskalowanego rundą (do oceny ryzyka przez strategie; bez rangi i premii).
function huntBaseStats(base) {
  const scaled = scaleEnemy(base, state.round);
  return {hp:scaled.hp, damage:scaled.damage, armor:scaled.armor ?? 0, speed:scaled.speed ?? 1, crit:scaled.crit ?? 0, dodgeChance:scaled.dodgeChance ?? 0,
    damageReduction:scaled.damageReduction ?? 0, armorPenetration:enemyArmorPenetration(scaled), gold:scaled.gold, exp:enemyExpReward(scaled)};
}
// Opis polowania dla strategii: cele z postępem, rangi i kategorie, w których występują przeciwnicy bazowi.
function questHuntBrief(def, inst) {
  const objectives = questHuntObjectivesOf(def, inst);
  return {objectives:objectives.map(objective => ({id:objective.id, count:objective.count, wins:inst?.progress.objectives?.[objective.id]?.wins ?? 0, ranks:objective.ranks, trackRanks:objective.trackRanks,
    enemyId:objective.enemyId, kinds:objective.kinds, frozen:Boolean(objective.bonuses?.length), bonuses:(objective.bonuses ?? []).map(bonus => bonus.stat),
    bases:[1, 2, 3, 4].flatMap(category => (enemies[category - 1] ?? []).filter(base => huntBaseMatches(objective, base)).map(base => ({id:base.id, category, minLevel:enemyMinPlayerLevel(base), stats:huntBaseStats(base)})))})),
    counter:inst?.hunt?.counter ?? 0, chance:huntTrackChance(questSettings(), inst?.hunt?.counter ?? 0, def.goal.tracking)};
}

// ---------- Opisy i podsumowania ----------
function questProgress(inst) {
  const def = questDef(inst.defId);
  return questKindHandlers[def.kind].progress(inst, def);
}
function questStatusText(inst) {
  const def = questDef(inst.defId);
  if (inst.state === "active") return questProgress(inst).text;
  return {available:"Dostępne", completed:"Quest ukończony", claimed:"Nagroda odebrana", abandoned:"Porzucone", expired:"Oferta przepadła"}[inst.state];
}
function questCost(def) {
  return def.kind === "gold" ? {gold:def.goal.amount, potions:0} : def.kind === "items" ? {gold:0, potions:def.goal.count} : {gold:0, potions:0};
}
function questCostText(def) {
  const cost = questCost(def);
  return cost.gold ? "Koszt dostawy: " + cost.gold + " złota" : cost.potions ? "Koszt dostawy: " + questAmount(cost.potions, "mikstura", "mikstury", "mikstur") : "";
}

// Podsumowanie nagród do wyceny w strategiach: stała część i przedmioty (dla wyborów lista opcji).
function questRewardSummary(rewards) {
  const total = {exp:0, gold:0, generalPoints:0, subclassPoints:0, potions:0, items:[], choices:[]};
  for (const reward of rewards) {
    if (["exp", "gold", "generalPoints", "subclassPoints", "potions"].includes(reward.type)) total[reward.type] += reward.amount;
    else if (reward.type === "item") total.items.push({itemId:reward.itemId, rarity:reward.rarity});
    else if (reward.type === "randomItem") {
      if (reward.resolved) total.items.push(reward.resolved);
      else total.items.push({random:true, rarity:reward.rarity});
    } else if (reward.options) total.choices.push(reward.options);
    else if (reward.type === "itemChoice" || reward.type === "slotItem") total.choices.push(questRewardCandidates(reward).map(item => ({itemId:item.id, rarity:reward.rarity})));
  }
  return total;
}

// Największa liczba mikstur wymagana przez aktywną dostawę (strategie nie zużywają ich bez potrzeby i dokupują brakujące).
function questPotionNeed() {
  return questList("active").reduce((max, inst) => {
    const def = questDef(inst.defId);
    return def.kind === "items" ? Math.max(max, def.goal.count) : max;
  }, 0);
}

// Lista akcji dla autonomicznego gracza: przyjęcie, odbiór, dostawa, porzucenie. Wspólna logika z grą, bez DOM.
function questActionCandidates() {
  const actions = [], board = questBoardModel();
  const describe = (def, inst) => ({defId:def.id, instanceId:inst?.id ?? null, name:def.name, kind:def.kind, availability:def.availability,
    age:inst?.accepted ? state.round - inst.accepted.round : 0,
    cost:questCost(def), battles:def.kind === "trial" ? def.goal.battles : 0, modifiers:def.trial?.modifiers ?? [], rules:def.trial?.rules ?? [],
    hunt:def.kind === "hunt" ? questHuntBrief(def, inst) : null,
    rewards:questRewardSummary(inst?.rewards ?? def.rewards)});
  for (const {def, inst, block} of [...board.contracts, ...board.posted]) {
    if (!block) actions.push({type:"accept", id:inst?.id ?? def.id, ...describe(def, inst)});
  }
  for (const inst of questList("active", "completed")) {
    const def = questDef(inst.defId);
    if (inst.state === "active") {
      if (questKinds[def.kind].delivery && !questDeliveryBlock(inst)) actions.push({type:"deliver", id:inst.id, ...describe(def, inst)});
      if (def.abandonable && !questNoAbandon(def.kind)) actions.push({type:"abandon", id:inst.id, ...describe(def, inst)});
      continue;
    }
    const pending = questChoicePending(inst);
    const variants = pending.length ? inst.rewards[pending[0]].options.map((option, choice) => ({[pending[0]]:choice})) : [{}];
    for (const picks of variants) {
      if (questClaimBlock(inst, picks)) continue;
      actions.push({type:"claim", id:inst.id, picks, ...describe(def, inst), chosen:pending.map(index => inst.rewards[index].options[picks[index]])});
    }
  }
  return actions;
}

// Ukończone zadania, których nagrody nie da się teraz odebrać z powodu pełnego plecaka (strategia może zwolnić miejsce).
function questClaimsBlockedBySpace() {
  return questList("completed").filter(inst => questAtLog() && !claimQuest(inst, Object.fromEntries(questChoicePending(inst).map(index => [index, 0])), {dryRun:true}));
}

function questSummary() {
  const q = questData(), rows = {};
  for (const inst of questList()) {
    const row = rows[inst.defId] ??= {offered:0, accepted:0, completed:0, claimed:0, abandoned:0, expired:0, active:0, available:0};
    row.offered++;
    if (inst.accepted) row.accepted++;
    if (inst.completed) row.completed++;
    if (inst.state === "claimed") row.claimed++;
    if (inst.state === "abandoned") row.abandoned++;
    if (inst.state === "expired") row.expired++;
    if (inst.state === "active") row.active++;
    if (inst.state === "available") row.available++;
  }
  const active = questList("active");
  return {defs:rows, totals:{...q.totals}, pools:q.pool.generated, activeTrial:q.activeTrial, hunt:questHuntSummary(),
    active:{contracts:active.filter(inst => inst.availability === "random").length, combat:active.filter(inst => questCombatKind(inst.kind)).length, total:active.length}};
}

// Zapis i odczyt postępu (czysty JSON) dla autozapisu rozgrywki.
const questSnapshot = () => JSON.parse(JSON.stringify(questData()));
function questRestore(snapshot) {
  state.quests = {...createQuestState(), ...JSON.parse(JSON.stringify(snapshot))};
  questSyncHuntTargets();
  return state.quests;
}
