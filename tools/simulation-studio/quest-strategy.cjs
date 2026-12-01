// Decyzje autonomicznego gracza o zadaniach: przyjęcie lub pominięcie, dostawa, odbiór, porzucenie i wybór nagrody.
// Wartości są w tych samych jednostkach co wycena przedmiotów w strategy.cjs (1 złoto ≈ 0,23).
const goldValue = .23;
const pointValue = 22;
const potionValue = 3;

// Parametry strategii: nastawienie na ryzyko prób, waga nagród, waga kosztu alternatywnego dostaw i zapas złota po dostawie.
const questControls = {questRisk:[0,1,.5], questReward:[0,3,1], questCost:[0,3,1], questReserve:[0,100,10]};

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
function questDecision(state, actions, strategy, random, value) {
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
  const stuck = actions.find(action => action.type === "abandon" && action.age >= 14 && action.cost.potions && state.potions < action.cost.potions);
  if (stuck) return stuck;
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

module.exports = {questControls, questDecision, rewardValue, hardshipCost};
