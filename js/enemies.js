function activeLocation(type) {
  return worldCatalog.locations.find(location => location.type === type && location.enabled);
}

const enemies = [1, 2, 3, 4].map(category => worldCatalog.enemies.filter(enemy =>
  enemy.category === category && enemy.locationId === activeLocation("arena")?.id
));

function enemyAbilityText(enemy) {
  switch (enemy.skill) {
    case "lifesteal": return "Odzyskuje " + skillAmount(enemy.power) + " HP co " + skillAmount(enemy.interval) + ". trafienie.";
    case "dodge": return skillAmount(enemy.power) + "% szansy na unik.";
    case "extra": return skillAmount(enemy.power) + "% szansy na dodatkowy atak.";
    case "pierce": return "Ignoruje " + skillAmount(enemyArmorPenetration(enemy)) + " punktów pancerza.";
    case "charge": return enemy.power===2?"Pierwszy atak zadaje podwójne obrażenia.":"Obrażenia pierwszego ataku są mnożone przez " + skillAmount(enemy.power) + ".";
    case "thick": return "Gruba skóra zapewnia " + skillAmount(enemy.armor) + " punktów pancerza.";
    case "stealGold": return "Przy ataku: " + skillAmount(enemy.stealChance) + "% szansy na kradzież " + skillAmount(enemy.stealGold) + " złota.";
    default: return "";
  }
}

const enemySkillNames = {lifesteal:"Wampiryzm", dodge:"Unik", extra:"Dodatkowy atak", pierce:"Przebicie pancerza", charge:"Szarża", thick:"Gruba skóra", stealGold:"Kradzież złota"};

// Minimalny poziom gracza wymagany do pojawienia się przeciwnika (domyślnie 1).
function enemyMinPlayerLevel(enemy){return enemy.minPlayerLevel ?? 1}

// Wszystkie zdolności przeciwnika: wbudowana zdolność z jego danych oraz efekty i modyfikatory przypisane w Studio.
function enemyAbilities(enemy) {
  if (!enemy) return [];
  const text = enemy.ability ?? enemyAbilityText(enemy);
  const own = text ? [{name: enemySkillNames[enemy.skill] ?? "Zdolność", description: text}] : [];
  const effects = typeof configuredSourceEffects === "function" ? configuredSourceEffects("enemy", enemy.id) : [];
  return [...own, ...effects.map(effect => ({name: effect.name, description: effectDisplayDescription(effect)}))];
}

function enemyArmorPenetration(enemy) {
  return enemy.armorPenetration ?? (enemy.skill === "pierce" ? enemy.power ?? 0 : 0);
}

function scaleEnemy(enemy, round) {
  const offset = round - 1;
  return {
    ...enemy,
    hp: Math.floor(enemy.hp * (1 + offset * .22)),
    damage: Math.ceil(enemy.damage * (1 + offset * .10)),
    gold: enemy.gold + Math.floor(offset * .5),
    ability: enemyAbilityText(enemy)
  };
}

// Limity statystyk silnika, które respektuje generator premii rzadkości (te same, co w walce).
function enemyBonusLimits() {
  return {crit:100, damageReduction:100, dodgeChance:statLimits.dodgeChance, blockChance:blockRules(effectCatalog).blockChanceMax};
}
const enemySettings = () => enemySettingsOf(worldCatalog);

// Wspólny generator wariantu: id bazowego przeciwnika, runda skalowania, ranga i (opcjonalnie) konkretne premie.
// Bez listy bonuses premie są losowane z puli rangi. Przyszłe questy mogą żądać konkretnego ID, rangi i statystyk.
function createEnemyVariant({id, round = state.round, rank = "common", bonuses, random = gameRandom}) {
  const base = worldCatalog.enemies.find(enemy => enemy.id === id);
  if (!base) throw new Error("Nieznany przeciwnik " + id + ".");
  const settings = enemySettings(), limits = enemyBonusLimits();
  const scaled = scaleEnemy(base, round);
  const chosen = bonuses ? resolveEnemyBonuses(settings, rank, bonuses) : rollEnemyBonuses(settings, rank, scaled, random, limits);
  return buildEnemyVariant(scaled, rank, chosen, settings, limits);
}

// Nazwa z rangą wariantu (zwykły bez dopisku), np. w nagłówku walki.
function enemyDisplayName(enemy) {
  const rank = enemy.rank && enemy.rank !== "common" ? enemyRankOf(enemySettings(), enemy.rank).name : "";
  return rank ? enemy.name + " (" + rank + ")" : enemy.name;
}

// Wybór aktywnego przeciwnika z puli: state.enemy zawsze wskazuje zaznaczoną opcję.
function selectEnemyOption(index) {
  const option = state.enemyOptions?.[index];
  state.enemyChoice = option ? index : 0;
  state.enemy = option ?? null;
  state.enemyHp = option?.hp ?? 0;
}
// Opcje do pokazania: pula; dla starszych stanów bez puli pojedynczy przeciwnik.
function enemyChoices() {
  return state.enemyOptions?.length ? state.enemyOptions : state.enemy ? [state.enemy] : [];
}
function chooseEnemy(index) {
  if (state.phase !== "main" || !state.enemyOptions?.[index]) return false;
  selectEnemyOption(index);
  return true;
}

// Statystyki opcji liczą się dla jej przeciwnika, a nie dla aktualnie zaznaczonego (podgląd kart, strategie symulacji).
function withPreviewEnemy(enemy, read) {
  const prior = state.enemy;
  state.enemy = enemy;
  try {return read()} finally {state.enemy = prior}
}

// Cele polowania ustawia przyszła mechanika questów: {id, enemyId?, rank?, kind?, tag?, bonuses?}.
// Karta jest oznaczana tylko wtedy, gdy pasuje do co najmniej jednego aktywnego celu (może ich być więcej).
function enemyHuntMatches(enemy, targets = state.huntTargets ?? []) {
  return targets.filter(target =>
    (target.enemyId === undefined || target.enemyId === enemy.id) &&
    (target.rank === undefined || target.rank === enemy.rank) &&
    (target.kind === undefined || target.kind === enemy.kind) &&
    (target.tag === undefined || (enemy.tags ?? []).includes(target.tag)) &&
    (target.bonuses ?? []).every(stat => (enemy.bonuses ?? []).some(row => row.stat === stat)));
}
// Przewidywane podstawowe nagrody (przed premiami gracza): to samo rozliczenie, które stosuje walka.
function enemyRewardPreview(enemy) {
  return {gold: enemy.gold, exp: enemyExpReward(enemy)};
}

// Licznik rund (state.round) steruje skalowaniem. Kolejność kategorii trzyma state.enemyCategory.
// Standardowy cykl to 1 → 2 → 3 → 1; po wygranej z kategorią 3 gra może dodać przeciwnika kategorii 4.
// Pula ścieżek (do settings.pathCount opcji) powstaje raz: zmiana zaznaczenia, Miasto i odświeżenie jej nie losują ponownie.
function enemySetup() {
  const featured = state.bonusEnemyId && enemies[3].find(enemy => enemy.id === state.bonusEnemyId);
  const category = featured ? 3 : state.enemyCategory ?? 1;
  const pool = enemies[category - 1].filter(enemy => enemyMinPlayerLevel(enemy) <= state.level);
  state.bonusEnemyId = null;
  if (featured) state.enemyCategory = 4;
  const settings = enemySettings();
  state.enemyOptions = generateEnemyOptions({pool, featured, count: settings.pathCount, random: gameRandom, settings,
    limits: enemyBonusLimits(), scale: base => scaleEnemy(base, state.round)});
  // Utrudnienia aktywnej próby działają na wygenerowanych wariantach, bez ponownego losowania puli.
  questAdjustEnemies();
  selectEnemyOption(0);
}

// Po zwycięstwie: przesuwa cykl kategorii; po kategorii 3 wykonuje jedyne losowanie dodatkowego starcia.
function advanceEnemyRotation(enemy) {
  if (![1, 2, 3, 4].includes(enemy.category)) return;
  // Cała pula dodatkowa jest etapem IV, także po wyborze jednego z przeciwników III.
  if (state.enemyCategory === 4 || enemy.category === 4) {
    state.enemyCategory = 1;
    return;
  }
  state.enemyCategory = enemy.category % 3 + 1;
  if (enemy.category !== 3) return;
  const eligible = enemies[3].filter(candidate => enemyMinPlayerLevel(candidate) <= state.level);
  state.bonusEnemyId = rollBonusEnemy(eligible, gameRandom)?.id ?? null;
}
