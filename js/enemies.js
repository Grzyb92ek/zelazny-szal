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

// Szansa, że przeciwnik kategorii 4 pojawi się po wygranej z kategorią 3 (losowanie raz na zwycięstwo).
function enemySpawnChance(enemy){return enemy.spawnChance ?? 0}

// Licznik rund (state.round) steruje skalowaniem. Kolejność kategorii trzyma state.enemyCategory.
// Standardowy cykl to 1 → 2 → 3 → 1; po wygranej z kategorią 3 gra może dodać przeciwnika kategorii 4.
function enemySetup() {
  const bonus = state.bonusEnemyId;
  const pool = bonus
    ? enemies[3].filter(enemy => enemy.id === bonus)
    : enemies[(state.enemyCategory ?? 1) - 1].filter(enemy => enemyMinPlayerLevel(enemy) <= state.level);
  state.bonusEnemyId = null;
  state.enemy = pool.length ? scaleEnemy(pool[Math.floor(gameRandom() * pool.length)], state.round) : null;
  state.enemyHp = state.enemy?.hp ?? 0;
}

// Po zwycięstwie: przesuwa cykl kategorii; po kategorii 3 wykonuje jedyne losowanie dodatkowego starcia.
function advanceEnemyRotation(enemy) {
  if (![1, 2, 3, 4].includes(enemy.category)) return;
  state.enemyCategory = enemy.category === 4 ? 1 : enemy.category % 3 + 1;
  if (enemy.category !== 3) return;
  const ready = enemies[3].filter(candidate => enemyMinPlayerLevel(candidate) <= state.level &&
    gameRandom() * 100 < enemySpawnChance(candidate));
  state.bonusEnemyId = ready.length ? ready[Math.floor(gameRandom() * ready.length)].id : null;
}
