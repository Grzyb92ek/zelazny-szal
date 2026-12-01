// Wspólne reguły zadań: gra, Game Designer Studio (walidacja, opisy) i Simulation Studio.
// Brak dostępu do DOM i stanu gry. Definicje zadań są w data/world.js (quests, questSettings).
const questAvailabilities = {starter:"Startowy", standing:"Stały", level:"Poziomowy", random:"Losowy"};
// combat: zadanie ingeruje w walkę lub generowanie przeciwników (wspólny limit: jedno aktywne). noAbandon: nie można go porzucić.
// group: grupa wag losowania kontraktów (questSettings.kindWeights): próby bojowe, polowania i dostawy ekonomiczne.
const questKinds = {
  level:{label:"Osiągnięcie poziomu", implemented:true},
  quests:{label:"Ukończenie innych zadań", implemented:true},
  trial:{label:"Próba bojowa", implemented:true, combat:true, noAbandon:true, group:"trial"},
  gold:{label:"Dostawa złota", implemented:true, delivery:true, group:"delivery"},
  items:{label:"Dostawa przedmiotów użytkowych", implemented:true, delivery:true, group:"delivery"},
  hunt:{label:"Polowanie", implemented:true, combat:true, group:"hunt"}
};
const questKindGroups = {trial:"Próby bojowe", hunt:"Polowania", delivery:"Dostawy ekonomiczne"};
// Rangi biorące udział w polowaniach (aktywne rangi naturalne) i rangi, które tropienie może wymusić (zwykli przeciwnicy nigdy nie są wymuszani).
const questHuntRanks = ["common", "uncommon", "rare"];
const questHuntTrackRanks = ["uncommon", "rare"];
const questRankNames = {common:"Zwykły", uncommon:"Niepospolity", rare:"Rzadki"};
const questStateLabels = {available:"Dostępne", active:"W trakcie", completed:"Ukończone", claimed:"Nagroda odebrana", abandoned:"Porzucone", expired:"Przepadło"};
const questRewardTypes = {
  exp:"EXP", gold:"Złoto", generalPoints:"Punkty koła ogólnego", subclassPoints:"Punkty koła podklasy",
  item:"Konkretny przedmiot", randomItem:"Losowy przedmiot", itemChoice:"Wybór jednego z przedmiotów", slotItem:"Wybór przedmiotu ze slotu", potions:"Mikstury"
};
const questRarities = {common:"pospolity", uncommon:"niepospolity", rare:"rzadki"};
const questSlotNames = {weapon:"broń", armor:"zbroja", helmet:"hełm", amulet:"amulet", trinket:"talizman"};
const questTrialRules = {
  noPostBattleRegen:"Brak regeneracji po walce",
  noPotions:"Blokada używania mikstur",
  noPurchases:"Blokada zakupów"
};
// Utrudnienia procentowe. damageTaken zwiększa wszystkie otrzymywane obrażenia gracza; pozostałe zmieniają statystykę z wspólnego systemu walki.
const questTrialStats = {
  player:{dmg:"Zadawane obrażenia z ataków", armor:"Pancerz", speed:"Szybkość ataku", damageTaken:"Otrzymywane obrażenia"},
  enemy:{dmg:"Obrażenia z ataków przeciwników", hp:"Maksymalne i początkowe HP przeciwników", armor:"Pancerz przeciwników", speed:"Szybkość ataku przeciwników"}
};
const questMaxLevel = 10000;
// huntTrackChances: kolejne szanse osobnego rzutu tropienia (po wyczerpaniu sekwencji obowiązuje ostatnia, czyli 100%).
// huntForcedRanks: względne wagi rang wymuszanych, gdy cel dopuszcza niepospolitych i rzadkich. huntCategoryFour: czy tropienie może wymusić pulę IV.
// kindWeights: względne wagi grup rodzajów kontraktów (próby bojowe, polowania, dostawy ekonomiczne).
const questSettingsDefaults = {firstPoolWins:3, poolEveryWins:3, offerCount:3, maxActiveContracts:1,
  huntTrackChances:[35, 50, 60, 80, 95, 100], huntForcedRanks:{uncommon:80, rare:20}, huntCategoryFour:true,
  kindWeights:{trial:35, hunt:30, delivery:20}};
const questSettingsRanges = {
  firstPoolWins:["Pierwsza pula po zwycięstwach",1,1000], poolEveryWins:["Nowa pula co ile zwycięstw",1,1000],
  offerCount:["Liczba propozycji w puli",1,10], maxActiveContracts:["Maksymalna liczba aktywnych kontraktów",1,5]
};
const questSettingsComplex = ["huntTrackChances", "huntForcedRanks", "huntCategoryFour", "kindWeights"];

function questPlural(count, one, few, many) {
  const last = count % 10, lastTwo = count % 100;
  return count === 1 ? one : last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14) ? few : many;
}
const questAmount = (count, one, few, many) => count + " " + questPlural(count, one, few, many);

function createQuestState() {
  return {version:1, started:false, seq:0, rng:{seed:null, n:0}, instances:{}, order:[], uses:{}, activeTrial:null, huntRolls:{},
    pool:{generated:0, current:null},
    totals:{exp:0, gold:0, spentGold:0, generalPoints:0, subclassPoints:0, potions:0, items:0, spentPotions:0, levels:0}};
}

const questCombatKind = kind => Boolean(questKinds[kind]?.combat);
// Próby bojowe nie mają porzucenia. Polowania są zadaniami bojowymi, które można porzucić.
const questNoAbandon = kind => Boolean(questKinds[kind]?.noAbandon);
const questKindGroup = kind => questKinds[kind]?.group ?? null;

// ---------- Polowania: cele, dopasowanie i tropienie (wspólne dla gry, Simulation Studio i GDS) ----------
// Cel polowania: {id, label?, enemyId?, kinds?, tags?, categories?, ranks, trackRanks, count, freezeBonuses, bonusCount?, bonuses?}.
// ranks to rangi zaliczające postęp, trackRanks to rangi, które tropienie może wymusić (tylko niepospolita i rzadka). bonuses to zamrożone premie instancji.
function huntObjectives(def) {
  const rows = def?.goal?.objectives ?? [];
  return rows.map((row, index) => {
    const ranks = (row.ranks ?? questHuntRanks).filter(rank => questHuntRanks.includes(rank));
    const trackRanks = (row.trackRanks ?? ranks).filter(rank => questHuntTrackRanks.includes(rank) && ranks.includes(rank));
    return {id:row.id ?? "cel" + (index + 1), label:row.label ?? "", enemyId:row.enemyId ?? null, kinds:[...(row.kinds ?? [])], tags:[...(row.tags ?? [])],
      categories:[...(row.categories ?? [])], ranks, trackRanks, count:row.count ?? 1, freezeBonuses:row.freezeBonuses === true,
      bonuses:row.bonuses ? row.bonuses.map(bonus => ({...bonus})) : null};
  });
}
// Dopasowanie przeciwnika do celu. Cel z zamrożonymi premiami wymaga wszystkich tych statystyk (ID, ranga i premie muszą się zgadzać).
function huntObjectiveMatches(objective, enemy) {
  if (!enemy) return false;
  const rank = enemy.rank ?? "common";
  return huntBaseMatches(objective, enemy) && objective.ranks.includes(rank) &&
    (!objective.bonuses?.length || objective.bonuses.every(bonus => (enemy.bonuses ?? []).some(row => row.stat === bonus.stat)));
}
// Przeciwnik bazowy (bez rangi i premii) może zostać wariantem celu: ID, rodzaj, znaczniki i kategoria.
function huntBaseMatches(objective, base) {
  return (!objective.enemyId || objective.enemyId === base.id) && (!objective.kinds?.length || objective.kinds.includes(base.kind)) &&
    (!objective.tags?.length || objective.tags.every(tag => (base.tags ?? []).includes(tag))) &&
    (!objective.categories?.length || objective.categories.includes(base.category));
}
// Szansa następnej kwalifikującej się próby tropienia: po wyczerpaniu sekwencji obowiązuje jej ostatnia wartość (domyślnie 100%).
function huntTrackChance(settings, counter, tracking) {
  const sequence = tracking?.chances ?? (settings.huntTrackChances?.length ? settings.huntTrackChances : questSettingsDefaults.huntTrackChances);
  return sequence[Math.min(Math.max(0, counter), sequence.length - 1)];
}
function huntTrackChancesValid(chances) {
  return Array.isArray(chances) && chances.length >= 1 && chances.length <= 12 && chances.at(-1) === 100 &&
    chances.every(value => Number.isFinite(value) && value >= 0 && value <= 100);
}
// Ranga wymuszonego wariantu: jedna dozwolona ranga albo losowanie według wag huntForcedRanks (domyślnie 80% niepospolitych, 20% rzadkich).
function huntPickRank(objective, settings, random) {
  const ranks = objective.trackRanks;
  if (ranks.length <= 1) return ranks[0] ?? null;
  const weights = ranks.map(rank => Math.max(0, settings.huntForcedRanks?.[rank] ?? 0));
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  if (total <= 0) return ranks[Math.floor(random() * ranks.length)];
  let roll = random() * total;
  for (let n = 0; n < ranks.length; n++) {
    if (roll < weights[n]) return ranks[n];
    roll -= weights[n];
  }
  return ranks.at(-1);
}
function huntObjectiveDone(objective, progress) {
  return (progress?.objectives?.[objective.id]?.wins ?? 0) >= objective.count;
}

const questRankGenitive = {common:"zwykłych", uncommon:"niepospolitych", rare:"rzadkich"};
// Opis celu dla gracza. lookup: {enemy(id)→przeciwnik, settings()→ustawienia przeciwników}. Premie opisuje funkcja bonusText.
function huntObjectiveText(objective, lookup, bonusText) {
  const settings = lookup?.settings?.();
  const nameOf = (list, id) => list?.find(row => row.id === id)?.name ?? id;
  const who = objective.enemyId ? (lookup?.enemy?.(objective.enemyId)?.name ?? objective.enemyId) :
    objective.kinds.length ? "rodzaj: " + objective.kinds.map(id => nameOf(settings?.kinds, id)).join(" lub ") : "dowolny przeciwnik";
  const parts = [questAmount(objective.count, "zwycięstwo", "zwycięstwa", "zwycięstw") + " · " + who];
  if (objective.tags.length) parts.push("znacznik: " + objective.tags.map(id => nameOf(settings?.tags, id)).join(", "));
  if (objective.categories.length) parts.push("kategoria: " + objective.categories.map(category => ["I", "II", "III", "IV"][category - 1]).join(" lub "));
  parts.push(objective.ranks.length === questHuntRanks.length ? "każda aktywna ranga" : "ranga: " + objective.ranks.map(rank => nameOf(settings?.ranks, rank)).join(" lub "));
  if (objective.bonuses?.length) parts.push("wymagane premie: " + objective.bonuses.map(bonus => bonusText ? bonusText(bonus) : bonus.stat).join(", "));
  else if (objective.freezeBonuses) parts.push("premie zostaną wylosowane przy udostępnieniu zadania");
  return parts.join(" · ");
}
function huntNothingTrackedText(objective) {
  return objective.trackRanks.length ? "" : "Ten cel pojawi się wyłącznie naturalnie.";
}

// Uzupełnia pola domyślne. Stare zadania (level, gold) stają się stałym zadaniem poziomowym z nagrodą w złocie.
function normalizeQuest(row) {
  const legacy = row.kind === undefined;
  const availability = row.availability ?? "standing";
  const kind = row.kind ?? "level";
  const combat = questCombatKind(kind);
  const goal = row.goal ?? (legacy ? {level:row.level ?? 1} : {});
  // Stary schemat: złoto oraz punkty obu kół (generalPoints, subclassPoints) stają się nagrodami.
  const rewards = row.rewards ?? (legacy ? [row.gold && {type:"gold", amount:row.gold}, row.generalPoints && {type:"generalPoints", amount:row.generalPoints},
    row.subclassPoints && {type:"subclassPoints", amount:row.subclassPoints}].filter(Boolean) : []);
  return {
    ...row, availability, kind, goal, rewards,
    description: row.description ?? "",
    enabled: row.enabled !== false,
    locationId: row.locationId ?? null,
    minLevel: row.minLevel ?? 1,
    maxLevel: row.maxLevel ?? null,
    minWins: row.minWins ?? 0,
    requires: row.requires ?? [],
    weight: row.weight ?? 10,
    limit: row.limit ?? 1,
    abandonable: row.abandonable ?? (kind === "hunt" || (availability === "random" && !combat)),
    trial: row.trial ?? (kind === "trial" ? {modifiers:[], rules:[]} : undefined)
  };
}

function questSettingsOf(catalog) {
  const own = catalog?.questSettings ?? {};
  return {...questSettingsDefaults, ...own, huntForcedRanks:{...questSettingsDefaults.huntForcedRanks, ...(own.huntForcedRanks ?? {})},
    kindWeights:{...questSettingsDefaults.kindWeights, ...(own.kindWeights ?? {})}};
}

// Numer puli należnej po danej liczbie zwycięstw (0 = jeszcze żadnej). Pule nie kumulują się, więc liczy się tylko najnowsza.
function questDuePool(settings, wins) {
  return wins >= settings.firstPoolWins ? Math.floor((wins - settings.firstPoolWins) / settings.poolEveryWins) + 1 : 0;
}

function questItemName(lookup, id) {
  return lookup?.item?.(id)?.name ?? id;
}

function questGoalText(quest, lookup) {
  const goal = quest.goal ?? {};
  switch (quest.kind) {
    case "level": return "Osiągnij poziom " + goal.level + ".";
    case "quests": {
      const what = goal.kind ? "próbę bojową" : goal.availability === "random" ? "losowy kontrakt" : "zadanie";
      const plural = goal.kind ? ["próbę bojową", "próby bojowe", "prób bojowych"] : goal.availability === "random" ? ["losowy kontrakt", "losowe kontrakty", "losowych kontraktów"] :
        ["zadanie", "zadania", "zadań"];
      return "Ukończ " + (goal.count === 1 ? what : questAmount(goal.count, ...plural)) + ".";
    }
    case "trial": return "Wygraj " + questAmount(goal.battles, "walkę", "walki", "walk") + " w czasie próby.";
    case "gold": return "Oddaj " + goal.amount + " złota.";
    case "items": return "Oddaj " + questAmount(goal.count, "miksturę", "mikstury", "mikstur") + (goal.itemId && goal.itemId !== "health-potion" ? " (" + questItemName(lookup, goal.itemId) + ")" : "") + ".";
    case "hunt": {
      const objectives = huntObjectives(quest);
      const total = objectives.reduce((sum, objective) => sum + objective.count, 0);
      return "Polowanie: " + questAmount(objectives.length, "cel", "cele", "celów") + ", łącznie " + questAmount(total, "zwycięstwo", "zwycięstwa", "zwycięstw") + ".";
    }
    default: return "";
  }
}

function questModifierText(modifier) {
  const sign = modifier.percent > 0 ? "+" : "−";
  const value = sign + Math.abs(modifier.percent) + "%";
  if (modifier.side === "player") {
    if (modifier.stat === "damageTaken") return value + " otrzymywanych obrażeń";
    if (modifier.stat === "dmg") return value + " zadawanych obrażeń z ataków";
    if (modifier.stat === "armor") return value + " aktualnego pancerza";
    if (modifier.stat === "speed") return value + " szybkości ataku";
  }
  if (modifier.stat === "hp") return "Przeciwnicy: " + value + " maks. i początkowego HP";
  if (modifier.stat === "dmg") return "Przeciwnicy: " + value + " " + (modifier.basis === "current" ? "obrażeń z ataków" : "bazowych obrażeń z ataków");
  if (modifier.stat === "armor") return "Przeciwnicy: " + value + " pancerza";
  return "Przeciwnicy: " + value + " szybkości ataku";
}

// Lista utrudnień próby do pokazania graczowi (bez żargonu technicznego).
function questHardships(quest) {
  const trial = quest.trial ?? {};
  const rules = (trial.rules ?? []).map(rule => ({noPostBattleRegen:"Brak regeneracji po walce", noPotions:"Używanie mikstur zablokowane",
    noPurchases:"Zakupy zablokowane"}[rule]));
  return [...(trial.modifiers ?? []).map(questModifierText), ...rules].filter(Boolean);
}

function questRewardText(reward, lookup) {
  switch (reward.type) {
    case "exp": return reward.amount + " EXP";
    case "gold": return reward.amount + " złota";
    case "generalPoints": return questAmount(reward.amount, "punkt", "punkty", "punktów") + " koła ogólnego";
    case "subclassPoints": return questAmount(reward.amount, "punkt", "punkty", "punktów") + " koła podklasy";
    case "item": return questItemName(lookup, reward.itemId) + " (" + questRarities[reward.rarity] + ")";
    case "randomItem": return "losowy przedmiot: " + questRarities[reward.rarity];
    case "itemChoice": return "wybór 1 z " + (reward.count ?? 3) + " przedmiotów: " + questRarities[reward.rarity];
    case "slotItem": return "wybór przedmiotu (" + questSlotNames[reward.slot] + ", " + questRarities[reward.rarity] + ")";
    case "potions": return questAmount(reward.amount, "mikstura", "mikstury", "mikstur");
    default: return "";
  }
}

function questRewardsText(quest, lookup) {
  const parts = (quest.rewards ?? []).map(reward => questRewardText(reward, lookup)).filter(Boolean);
  return parts.length ? "Nagroda: " + parts.join(", ") : "Brak nagrody";
}

// Walidacja jednej definicji. context: {ids:Set wszystkich ID zadań, items:Map ID→przedmiot albo null, isDefined:ID zadań do wymagań}.
function validateQuestDefinition(row, context = {}) {
  const errors = [];
  const fail = message => errors.push(message);
  const integer = (value, min, max) => Number.isSafeInteger(value) && value >= min && value <= max;
  const quest = normalizeQuest(row);
  if (!Object.hasOwn(questAvailabilities, quest.availability)) fail("nieznany sposób udostępniania.");
  if (!Object.hasOwn(questKinds, quest.kind)) {fail("nieznany rodzaj zadania.");return errors}
  if (!questKinds[quest.kind].implemented && quest.enabled) fail("ten rodzaj zadania nie jest jeszcze obsługiwany, zadanie musi pozostać niedostępne.");
  if (!integer(quest.minLevel, 1, questMaxLevel)) fail("minimalny poziom musi być liczbą całkowitą od 1 do " + questMaxLevel + ".");
  if (quest.maxLevel !== null && (!integer(quest.maxLevel, 1, questMaxLevel) || quest.maxLevel < quest.minLevel)) fail("maksymalny poziom nie może być niższy od minimalnego.");
  if (!integer(quest.minWins, 0, 100000)) fail("minimalna liczba zwycięstw musi być liczbą całkowitą od 0 do 100000.");
  if (!Number.isFinite(quest.weight) || quest.weight < 0 || quest.weight > 10000) fail("waga losowania musi mieścić się w zakresie 0–10000.");
  if (!integer(quest.limit, 1, 1000)) fail("limit wystąpień musi być liczbą całkowitą od 1 do 1000.");
  if (typeof quest.abandonable !== "boolean") fail("możliwość porzucenia musi być wartością logiczną.");
  if (questNoAbandon(quest.kind) && quest.abandonable) fail("prób bojowych nie można porzucić.");
  if (!Array.isArray(quest.requires) || quest.requires.length > 20 || quest.requires.some(id => typeof id !== "string" || id === quest.id ||
      (context.ids && !context.ids.has(id)))) fail("wcześniejsze zadania muszą wskazywać inne istniejące zadania.");
  if (quest.availability === "starter" && (quest.requires.length || quest.minLevel > 1 || quest.minWins > 0)) fail("zadanie startowe nie może mieć wymagań.");
  const goal = quest.goal;
  if (!goal || typeof goal !== "object" || Array.isArray(goal)) {fail("brak warunku ukończenia.");return errors}
  const goalKeys = {level:["level"], quests:["count", "availability", "kind", "ids"], trial:["battles"], gold:["amount"], items:["itemId", "count"], hunt:["objectives", "tracking"]}[quest.kind];
  if (Object.keys(goal).some(key => !goalKeys.includes(key))) fail("nieznane pole warunku ukończenia.");
  if (quest.kind === "level" && !integer(goal.level, 1, questMaxLevel)) fail("warunek poziomu musi być liczbą całkowitą od 1 do " + questMaxLevel + ".");
  if (quest.kind === "quests") {
    if (!integer(goal.count, 1, 1000)) fail("liczba zadań do ukończenia musi być z zakresu 1–1000.");
    if (goal.availability !== undefined && !Object.hasOwn(questAvailabilities, goal.availability)) fail("nieznany sposób udostępniania w warunku.");
    if (goal.kind !== undefined && !Object.hasOwn(questKinds, goal.kind)) fail("nieznany rodzaj zadania w warunku.");
    if (goal.ids !== undefined && (!Array.isArray(goal.ids) || goal.ids.some(id => typeof id !== "string" || (context.ids && !context.ids.has(id))))) fail("warunek wskazuje nieistniejące zadania.");
  }
  if (quest.kind === "trial" && !integer(goal.battles, 1, 100)) fail("liczba walk próby musi być z zakresu 1–100.");
  if (quest.kind === "hunt") {
    validateHuntObjectives(goal.objectives, context, fail, integer);
    const tracking = goal.tracking;
    if (tracking !== undefined) {
      if (!tracking || typeof tracking !== "object" || Array.isArray(tracking) ||
          Object.keys(tracking).some(key => !["anyCategory", "chances"].includes(key))) fail("nieprawidłowa konfiguracja tropienia (tracking).");
      else {
        if (tracking.anyCategory !== undefined && typeof tracking.anyCategory !== "boolean") fail("tropienie w każdej kategorii (anyCategory) musi być wartością logiczną.");
        if (tracking.chances !== undefined && !huntTrackChancesValid(tracking.chances)) fail("szanse polowania (chances) to lista od 1 do 12 liczb 0–100, której ostatnia wartość wynosi 100.");
      }
    }
  }
  if (quest.kind === "gold" && !integer(goal.amount, 1, 1000000)) fail("kwota dostawy musi być liczbą całkowitą od 1 do 1 000 000.");
  if (quest.kind === "items") {
    if (!integer(goal.count, 1, 1000)) fail("liczba przedmiotów do oddania musi być z zakresu 1–1000.");
    const item = context.items?.get(goal.itemId);
    if (typeof goal.itemId !== "string" || (context.items && !item)) fail("dostawa wskazuje nieistniejący przedmiot.");
    else if (item && !item.potion) fail("dostawa obejmuje wyłącznie przedmioty użytkowe, nie wyposażenie.");
  }
  if (quest.kind === "trial") {
    const trial = quest.trial;
    if (!trial || typeof trial !== "object" || Object.keys(trial).some(key => !["modifiers", "rules"].includes(key))) fail("nieprawidłowa konfiguracja próby.");
    else {
      if (!Array.isArray(trial.modifiers) || trial.modifiers.length > 12) fail("lista utrudnień jest nieprawidłowa.");
      for (const modifier of Array.isArray(trial.modifiers) ? trial.modifiers : []) {
        const stats = questTrialStats[modifier?.side];
        if (!modifier || typeof modifier !== "object" || !stats || !Object.hasOwn(stats, modifier.stat) || !Number.isFinite(modifier.percent) ||
            modifier.percent < -90 || modifier.percent > 1000 || modifier.percent === 0 || (modifier.basis !== undefined && !["base", "current"].includes(modifier.basis)) ||
            Object.keys(modifier).some(key => !["side", "stat", "percent", "basis"].includes(key))) {
          fail("nieprawidłowe utrudnienie próby.");
          break;
        }
      }
      if (!Array.isArray(trial.rules) || trial.rules.some(rule => !Object.hasOwn(questTrialRules, rule)) || new Set(trial.rules).size !== trial.rules.length) fail("nieznana reguła próby.");
      if (!trial.modifiers?.length && !trial.rules?.length) fail("próba musi mieć co najmniej jedno utrudnienie.");
    }
  } else if (row.trial !== undefined) fail("utrudnienia dotyczą wyłącznie prób bojowych.");
  if (!Array.isArray(quest.rewards) || quest.rewards.length > 12) {fail("lista nagród jest nieprawidłowa.");return errors}
  for (const reward of quest.rewards) {
    const type = reward?.type;
    if (!reward || typeof reward !== "object" || !Object.hasOwn(questRewardTypes, type)) {fail("nieznany typ nagrody.");continue}
    const allowed = {exp:["amount"], gold:["amount"], generalPoints:["amount"], subclassPoints:["amount"], potions:["amount"], item:["itemId", "rarity"],
      randomItem:["rarity"], itemChoice:["rarity", "count"], slotItem:["rarity", "slot", "count"]}[type];
    if (Object.keys(reward).some(key => key !== "type" && !allowed.includes(key))) fail("nagroda „" + type + "” ma nieznane pole.");
    if (["exp", "gold", "generalPoints", "subclassPoints", "potions"].includes(type) && !integer(reward.amount, 1, 1000000)) fail("ilość nagrody „" + type + "” musi być liczbą całkowitą od 1 do 1 000 000.");
    if (["item", "randomItem", "itemChoice", "slotItem"].includes(type) && !Object.hasOwn(questRarities, reward.rarity)) fail("nagroda „" + type + "” wymaga rzadkości.");
    if (type === "item") {
      const item = context.items?.get(reward.itemId);
      if (typeof reward.itemId !== "string" || (context.items && (!item || item.potion))) fail("nagroda wskazuje nieistniejący przedmiot wyposażenia.");
    }
    if (type === "slotItem" && !Object.hasOwn(questSlotNames, reward.slot)) fail("nagroda ze slotu wymaga slotu wyposażenia.");
    if (["itemChoice", "slotItem"].includes(type) && reward.count !== undefined && !integer(reward.count, type === "slotItem" ? 0 : 2, 8)) fail("liczba propozycji nagrody musi być z zakresu " + (type === "slotItem" ? "0 (wszystkie)–8" : "2–8") + ".");
  }
  if (quest.availability === "random" && !quest.rewards.length) fail("kontrakt losowy musi mieć nagrodę.");
  return errors;
}

// Cele polowania. context: {enemies:Map ID→przeciwnik (bazowy), settings:ustawienia przeciwników (rodzaje, rangi, znaczniki)}.
function validateHuntObjectives(objectives, context, fail, integer) {
  if (!Array.isArray(objectives) || !objectives.length || objectives.length > 6) {fail("polowanie wymaga od 1 do 6 celów (goal.objectives).");return}
  const ids = new Set(), objectiveKeys = ["id", "label", "enemyId", "kinds", "tags", "categories", "ranks", "trackRanks", "count", "freezeBonuses"];
  const list = (value, allowed, name, max = 8) => {
    if (value === undefined) return true;
    if (!Array.isArray(value) || value.length > max || new Set(value).size !== value.length || value.some(entry => typeof entry !== "string" || (allowed && !allowed.includes(entry)))) {
      fail("cel polowania: nieprawidłowa lista „" + name + "”.");
      return false;
    }
    return true;
  };
  for (const objective of objectives) {
    if (!objective || typeof objective !== "object" || Array.isArray(objective)) {fail("cel polowania musi być obiektem.");continue}
    const label = "cel „" + objective.id + "”: ";
    const invalidFilters = [
      objective.kinds, objective.tags, objective.categories, objective.ranks, objective.trackRanks
    ].some(value => value !== undefined && !Array.isArray(value));
    if (Object.keys(objective).some(key => !objectiveKeys.includes(key))) fail(label + "nieznane pole celu.");
    if (typeof objective.id !== "string" || !/^[a-z0-9_-]{1,24}$/.test(objective.id) || ids.has(objective.id)) fail("cel polowania wymaga unikalnego ID (małe litery, cyfry, - i _, do 24 znaków).");
    ids.add(objective.id);
    if (objective.label !== undefined && (typeof objective.label !== "string" || objective.label.length > 80)) fail(label + "opis celu może mieć do 80 znaków.");
    if (!integer(objective.count, 1, 100)) fail(label + "liczba zwycięstw musi być z zakresu 1–100.");
    const settings = context.settings;
    if (objective.enemyId !== undefined && (typeof objective.enemyId !== "string" || (context.enemies && !context.enemies.has(objective.enemyId)))) fail(label + "nieznany przeciwnik.");
    list(objective.kinds, settings?.kinds?.map(row => row.id), "kinds");
    list(objective.tags, settings?.tags?.map(row => row.id), "tags");
    if (objective.categories !== undefined && (!Array.isArray(objective.categories) || objective.categories.some(value => !integer(value, 1, 4)))) fail(label + "kategorie muszą być liczbami 1–4.");
    const ranksOk = objective.ranks === undefined || (Array.isArray(objective.ranks) && objective.ranks.length > 0 && list(objective.ranks, questHuntRanks, "ranks"));
    if (!ranksOk) fail(label + "rangi zaliczające postęp: co najmniej jedna z " + questHuntRanks.join(", ") + ".");
    const ranks = ranksOk ? (objective.ranks ?? questHuntRanks) : questHuntRanks;
    if (list(objective.trackRanks, questHuntTrackRanks, "trackRanks") && (objective.trackRanks ?? []).some(rank => !ranks.includes(rank))) fail(label + "rangi tropienia muszą należeć do rang zaliczających postęp.");
    if (objective.freezeBonuses !== undefined && typeof objective.freezeBonuses !== "boolean") fail(label + "zamrożenie premii musi być wartością logiczną.");
    if (objective.freezeBonuses) {
      const rank = ranks.length === 1 ? settings?.ranks?.find(row => row.id === ranks[0]) : null;
      if (!objective.enemyId || ranks.length !== 1 || ranks[0] === "common" || (settings && !(rank?.bonusCount > 0))) fail(label + "zamrożone premie wymagają konkretnego przeciwnika i jednej rangi z premiami (niepospolitej lub rzadkiej).");
    };
    if (context.enemies && !invalidFilters) {
      const matching = [...context.enemies.values()].some(base => huntBaseMatches(objective, base));
      if (!matching) fail(label + "żaden przeciwnik z katalogu nie spełnia warunków celu.");
    }
  }
}

function validateQuestSettings(settings) {
  if (!settings || typeof settings !== "object" || Array.isArray(settings) ||
      Object.keys(settings).some(key => !Object.hasOwn(questSettingsRanges, key) && !questSettingsComplex.includes(key))) {
    return ["Ustawienia zadań muszą być obiektem ze znanymi polami."];
  }
  const errors = Object.entries(questSettingsRanges).flatMap(([key, [name, min, max]]) =>
    Number.isSafeInteger(settings[key]) && settings[key] >= min && settings[key] <= max ? [] : ["ustawienie „" + name + "” musi być liczbą całkowitą od " + min + " do " + max + "."]);
  const chances = settings.huntTrackChances;
  if (chances !== undefined && !huntTrackChancesValid(chances)) {
    errors.push("szanse tropienia (huntTrackChances) to lista od 1 do 12 liczb 0–100, której ostatnia wartość wynosi 100.");
  }
  const forced = settings.huntForcedRanks;
  if (forced !== undefined && (!forced || typeof forced !== "object" || Array.isArray(forced) || Object.keys(forced).some(key => !questHuntTrackRanks.includes(key)) ||
      Object.values(forced).some(value => !Number.isFinite(value) || value < 0 || value > 10000) || !Object.values(forced).some(value => value > 0))) {
    errors.push("proporcje rang wymuszanych (huntForcedRanks) wymagają wag 0–10000 dla rang uncommon i rare, z co najmniej jedną dodatnią.");
  }
  if (settings.huntCategoryFour !== undefined && typeof settings.huntCategoryFour !== "boolean") errors.push("huntCategoryFour musi być wartością logiczną.");
  const weights = settings.kindWeights;
  if (weights !== undefined && (!weights || typeof weights !== "object" || Array.isArray(weights) || Object.keys(weights).some(key => !Object.hasOwn(questKindGroups, key)) ||
      Object.values(weights).some(value => !Number.isFinite(value) || value < 0 || value > 10000))) {
    errors.push("wagi rodzajów (kindWeights) to liczby 0–10000 dla grup: " + Object.keys(questKindGroups).join(", ") + ".");
  }
  return errors;
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {questKindGroups, questHuntRanks, questHuntTrackRanks, questRankNames, questSettingsComplex, questNoAbandon, questKindGroup, huntObjectives,
    huntObjectiveMatches, huntBaseMatches, huntTrackChance, huntPickRank, huntObjectiveDone, huntObjectiveText, huntNothingTrackedText, validateHuntObjectives,
    questAvailabilities, questKinds, questStateLabels, questRewardTypes, questRarities, questSlotNames, questTrialRules, questTrialStats,
    questSettingsDefaults, questSettingsRanges, questMaxLevel, questCombatKind, normalizeQuest, questSettingsOf, questDuePool, questGoalText, questRewardText,
    questRewardsText, questHardships, questModifierText, validateQuestDefinition, validateQuestSettings, createQuestState, questPlural, questAmount};
}
