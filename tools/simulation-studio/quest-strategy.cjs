// Decyzje autonomicznego gracza o zadaniach: przyjęcie lub pominięcie, dostawa, odbiór, porzucenie i wybór nagrody.
// Wartości są w tych samych jednostkach co wycena przedmiotów w strategy.cjs (1 złoto ≈ 0,23).
const goldValue = .23;
const pointValue = 22;
const potionValue = 3;

// Parametry strategii: nastawienie na ryzyko prób, waga nagród, waga kosztu alternatywnego dostaw i zapas złota po dostawie.
const questControls = {questRisk:[0,1,.5], questReward:[0,3,1], questCost:[0,3,1], questReserve:[0,100,10],
  // Polowania: waga realizacji celu przy wyborze ścieżki (0 = ignoruje oznaczenia), najwyższe ryzyko walki z celem (oczekiwane obrażenia / HP)
  // i liczba rund, po których strategia porzuca polowanie bez wyraźnego postępu.
  huntFocus:[0,10,2], huntSafety:[0,3,.7], huntPatience:[1,80,18]};

// Jeden poziom kosztuje 50 × (poziom + 1) EXP i daje punkt umiejętności, więc EXP traci na wartości wraz z poziomem.
const expValue = level => pointValue / (50 * (level + 1));

// Wartość samej nagrody: EXP przeliczony na postęp poziomu, punkty obu kół, złoto, mikstury i przedmioty (najlepszy z wyboru).
function rewardValue(action, state, itemValue) {
  const r = action.rewards;
  let total = r.exp * expValue(state.level) + (r.generalPoints + r.subclassPoints) * pointValue + r.gold * goldValue + r.potions * potionValue;
  total += (action.rewardItems ?? []).reduce((sum, entry) => sum + Math.max(0, itemValue(entry)) * .6, 0);
  for (const options of action.choiceItems ?? []) total += Math.max(0, ...options.map(entry => Math.max(0, itemValue(entry)) * .6));
  return total;
}

// Nominalna wartość nagrody polowania za jedno zwycięstwo (EXP, punkty obu kół, złoto, mikstury), wspólna dla przyjęcia i wyboru ścieżki.
function huntWinValue(rewards, level, left) {
  const total = rewards.exp * expValue(level) + (rewards.generalPoints + rewards.subclassPoints) * pointValue + rewards.gold * goldValue + rewards.potions * potionValue;
  return total / Math.max(1, left);
}
// Znormalizowana wartość wyboru oznaczonej karty (0–1,5): tyle samo przy wyborze, co przy ocenie, czy warto polować.
function huntPathValue(view) {
  return view.hunt?.left ? Math.min(1.5, huntWinValue(view.hunt.rewards, view.level, view.hunt.left) / 15) : 0;
}
const huntRankDanger = {common:1, uncommon:1.2, rare:1.6};
// Groźność jednej walki z celem rośnie z rangą i kategorią (przeciwnicy IV są najgroźniejsi).
function huntDanger(objective, level) {
  const bases = objective.bases.filter(base => base.minLevel <= level);
  const category = bases.length ? bases.reduce((sum, base) => sum + base.category, 0) / bases.length : 3;
  return (1 + (category - 1) * .55) * Math.max(...objective.ranks.map(rank => huntRankDanger[rank] ?? 1));
}
// Koszt polowania: groźność pozostałych walk i dłuższe oczekiwanie na cele z wymaganymi premiami.
function huntCost(action, state, strategy) {
  let cost = 0;
  for (const objective of action.hunt.objectives) {
    const left = Math.max(0, objective.count - objective.wins);
    cost += left * (huntDanger(objective, state.level) * 1.6 * (1.7 - strategy.questRisk) + (objective.frozen ? .8 : 0) + .4);
  }
  return cost;
}
// Mnożniki rangi nakładane na przeciwnika bazowego przy ocenie ryzyka (przybliżenie premii rzadkości: HP i obrażenia).
const huntRankScale = {common:{hp:1, damage:1}, uncommon:{hp:1.15, damage:1.1}, rare:{hp:1.25, damage:1.15}};
// Najłatwiejszy dopuszczalny wariant celu: gracz może wybrać dowolnego zgodnego przeciwnika i rangę, więc liczy się najniższe ryzyko
// (oczekiwana strata HP / HP). riskOf(przeciwnik) to ocena strategii z jej własnych statystyk.
function huntBestRisk(objective, level, riskOf) {
  let best = Infinity;
  for (const base of objective.bases) {
    if (base.minLevel > level || !base.stats) continue;
    for (const rank of objective.ranks) {
      const scale = huntRankScale[rank] ?? huntRankScale.common;
      best = Math.min(best, riskOf({...base.stats, hp:base.stats.hp * scale.hp, damage:Math.ceil(base.stats.damage * scale.damage)}));
    }
  }
  return best;
}
const huntProgressShare = action => {
  const total = action.hunt.objectives.reduce((sum, objective) => sum + objective.count, 0);
  return total ? action.hunt.objectives.reduce((sum, objective) => sum + Math.min(objective.wins, objective.count), 0) / total : 1;
};

// Szacowany koszt utrudnień próby w wartości „strat”: rośnie z liczbą walk i skalą modyfikatorów.
function hardshipCost(action, state) {
  let perBattle = 0;
  for (const modifier of action.modifiers) {
    const size = Math.abs(modifier.percent) / 100;
    if (modifier.side === "player" && modifier.stat === "damageTaken") perBattle += size * 30;
    else if (modifier.side === "player" && modifier.stat === "dmg") perBattle += size * 24;
    else if (modifier.side === "player" && modifier.stat === "speed") perBattle += size * 24;
    else if (modifier.side === "player" && modifier.stat === "armor") perBattle += size * (4 + state.armor * 1.5);
    else if (modifier.stat === "dmg") perBattle += size * 28;
    else if (modifier.stat === "hp") perBattle += size * 22;
    else perBattle += size * 10;
  }
  for (const rule of action.rules) {
    if (rule === "noPostBattleRegen") perBattle += .5 + state.regen * .3;
    if (rule === "noPotions") perBattle += state.potions ? 3.5 : .8;
    if (rule === "noPurchases") perBattle += state.gold >= 10 ? 4 : 1;
  }
  return perBattle * action.battles;
}

// Mikstury trafiają do sklepu rzadko (około jedna na dwie rundy), więc dostawę przyjmujemy tylko wtedy, gdy brakuje najwyżej jednej–dwóch sztuk.
function affordable(action, state, strategy) {
  const {gold, potions} = action.cost;
  if (gold) return state.gold >= gold;
  if (potions) return potions - state.potions <= 1 + Math.floor(strategy.questRisk * 2) && state.gold >= state.potionPrice;
  return true;
}

// Zwraca wybraną akcję dotyczącą zadań albo null (brak decyzji lub pominięcie ofert).
function questDecision(state, actions, strategy, random, value, riskOf) {
  const claims = actions.filter(action => action.type === "claim");
  if (claims.length) {
    // Odbiór zawsze: wybór opcji nagrody według wartości przedmiotu.
    let best = claims[0], bestScore = -Infinity;
    for (const action of claims) {
      const chosen = (action.chosenItems ?? []).reduce((sum, entry) => sum + value(entry), 0);
      if (chosen > bestScore) {best = action;bestScore = chosen}
    }
    return best;
  }
  const deliver = actions.find(action => action.type === "deliver" && (action.cost.potions || state.gold - action.cost.gold >= 0));
  if (deliver) return deliver;
  const stuck = actions.find(action => action.type === "abandon" && action.age >= 14 &&
    (action.cost.potions > state.potions || action.cost.gold > state.gold));
  if (stuck) return stuck;
  // Polowanie bez wyraźnego postępu po długim czasie blokuje slot zadań bojowych, więc strategia je porzuca.
  const stalled = actions.find(action => action.type === "abandon" && action.hunt && action.age >= strategy.huntPatience && huntProgressShare(action) < .5);
  if (stalled) return stalled;
  const offers = actions.filter(action => action.type === "accept");
  if (!offers.length) return null;
  if (strategy.random) return random() < .5 ? offers[Math.floor(random() * offers.length)] : null;
  let best = null, bestNet = 0;
  for (const action of offers) {
    const reward = rewardValue(action, state, value) * strategy.questReward;
    let cost = 0;
    if (action.cost.gold || action.cost.potions) {
      if (!affordable(action, state, strategy) || (action.cost.gold && state.gold - action.cost.gold < strategy.questReserve)) continue;
      cost = (action.cost.gold * goldValue + action.cost.potions * (potionValue + state.potionPrice * goldValue)) * strategy.questCost;
    } else if (action.hunt) {
      // Polowanie: nie zaczynamy z niskim HP; koszt to groźność pozostałych walk z celami.
      if (state.hp / state.max < .5 + (1 - strategy.questRisk) * .2) continue;
      cost = huntCost(action, state, strategy) * (1.2 - strategy.questRisk * .4);
      if (riskOf) {
        // Cel, którego najłatwiejszy wariant przekracza próg bezpieczeństwa, zostałby pominięty przy wyborze ścieżki, więc polowania nie przyjmujemy.
        let unsafe = false;
        for (const objective of action.hunt.objectives) {
          if (objective.wins >= objective.count) continue;
          const risk = huntBestRisk(objective, state.level, riskOf);
          if (risk > strategy.huntSafety) unsafe = true;
          else if (Number.isFinite(risk)) cost += (objective.count - objective.wins) * Math.min(3, risk) * 6;
        }
        if (unsafe) continue;
      }
    } else {
      // Próba: utrudnienia skalowane nastawieniem na ryzyko; nie wchodzimy w nią z niskim HP.
      const hpRatio = state.hp / state.max;
      if (hpRatio < .55 + (1 - strategy.questRisk) * .2) continue;
      cost = hardshipCost(action, state) * (1.6 - strategy.questRisk);
    }
    const net = reward - cost;
    if (net > bestNet) {best = action;bestNet = net}
  }
  return best;
}

module.exports = {questControls, questDecision, rewardValue, hardshipCost, huntPathValue, huntCost, huntBestRisk};
