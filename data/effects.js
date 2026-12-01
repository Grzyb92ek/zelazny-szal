// Katalog efektów współdzielony przez grę i Game Designer Studio.
const effectCatalog = {
  "effects": [
    {
      "id": "lepki-jezyk",
      "name": "Lepki język",
      "trigger": "onBattleStart",
      "action": "stat",
      "target": "opponent",
      "stat": "speed",
      "value": -0.4,
      "duration": "battle",
      "stack": false,
      "feedbackText": "LICK 👅"
    },
    {
      "id": "rozlupanie",
      "name": "Rozłupanie",
      "trigger": "onHit",
      "action": "reduceArmor",
      "target": "opponent",
      "value": 1,
      "duration": "battle",
      "stack": true,
      "maxStacks": 0
    },
    {
      "id": "szal-bojowy",
      "name": "Szał bojowy",
      "trigger": "onCrit",
      "action": "stat",
      "target": "self",
      "stat": "speed",
      "value": 0.1,
      "duration": "battle",
      "stack": true,
      "maxStacks": 0
    },
    {
      "id": "ogluszenie",
      "name": "Ogłuszenie",
      "trigger": "onHit",
      "action": "skipAttack",
      "target": "opponent",
      "every": 3
    },
    {
      "id": "podwojne-ciecie",
      "name": "Podwójne cięcie",
      "trigger": "onHit",
      "action": "extraAttack",
      "target": "self",
      "chance": 20
    },
    {
      "id": "krwawa-uczta",
      "name": "Krwawa uczta",
      "trigger": "beforeHitHeal",
      "action": "scaleHitHeal",
      "target": "self",
      "value": 2,
      "conditionTarget": "self",
      "conditionUnit": "percent",
      "conditionValue": 50,
      "conditionAbove": false,
      "conditionStrict": true
    },
    {
      "id": "kontratak",
      "name": "Kontratak",
      "trigger": "onDamaged",
      "action": "extraAttack",
      "target": "self",
      "chance": 15,
      "hitOnly": true
    },
    {
      "id": "zelazne-ciernie",
      "name": "Żelazne ciernie",
      "trigger": "beforeReflect",
      "action": "reflectFromArmor",
      "target": "self",
      "value": 50
    },
    {
      "id": "instynkt-przetrwania",
      "name": "Instynkt przetrwania",
      "trigger": "beforeIncomingAttack",
      "action": "dodge",
      "target": "self",
      "chance": 10
    },
    {
      "id": "zywe-korzenie",
      "name": "Żywe korzenie",
      "trigger": "onDamaged",
      "action": "healPercent",
      "target": "self",
      "value": 5,
      "every": 5,
      "hitOnly": true
    },
    {
      "id": "brutalna-szarza",
      "name": "Brutalna szarża",
      "trigger": "onAttack",
      "action": "scaleAttack",
      "target": "self",
      "value": 2,
      "limit": 1
    },
    {
      "id": "moc-umarlych",
      "name": "Moc umarłych",
      "trigger": "onVictory",
      "action": "maxHpGain",
      "target": "self",
      "value": 3,
      "runCap": 30
    },
    {
      "id": "niepowstrzymana-furia",
      "name": "Niepowstrzymana furia",
      "trigger": "onAttack",
      "action": "scaleAttack",
      "target": "self",
      "value": 1.3,
      "conditionTarget": "self",
      "conditionUnit": "percent",
      "conditionValue": 30,
      "conditionAbove": false,
      "conditionStrict": true
    },
    {
      "id": "krwawa-ofiara",
      "name": "Krwawa ofiara",
      "trigger": "onHitHealOverflow",
      "action": "overflowDamage",
      "target": "opponent",
      "value": 1
    },
    {
      "id": "drugie-zycie",
      "name": "Drugie życie",
      "trigger": "onDamaged",
      "action": "healPercent",
      "target": "self",
      "value": 20,
      "limit": 1,
      "nonLethalOnly": true,
      "conditionTarget": "self",
      "conditionUnit": "percent",
      "conditionValue": 25,
      "conditionAbove": false,
      "conditionStrict": true,
      "conditionCrossing": true
    },
    {
      "id": "laska-croma",
      "name": "Łaska Croma",
      "trigger": "beforeAttackDamage",
      "action": "ignoreArmor",
      "target": "self",
      "criticalOnly": true
    },
    {
      "id": "przebudzenie-run",
      "name": "Przebudzenie run",
      "trigger": "onCrit",
      "action": "stat",
      "target": "self",
      "stat": "critD",
      "value": 5,
      "duration": "battle",
      "stack": true,
      "maxStacks": 0
    },
    {
      "id": "przyspieszenie",
      "name": "Przyspieszenie",
      "trigger": "onAttack",
      "action": "extraAttack",
      "target": "self",
      "every": 6
    },
    {
      "id": "oszukac-smierc",
      "name": "Oszukać śmierć",
      "trigger": "onDamaged",
      "action": "survive",
      "target": "self",
      "limit": 1,
      "healPercent": 25,
      "hitOnly": true
    },
    {
      "id": "chciwosc",
      "name": "Chciwość",
      "trigger": "onVictory",
      "action": "scaleReward",
      "target": "self",
      "value": 2,
      "chance": 20
    },
    {
      "id": "krucha-niesmiertelnosc",
      "name": "Krucha nieśmiertelność",
      "trigger": "onDamaged",
      "action": "stat",
      "target": "self",
      "stat": "armor",
      "value": 1,
      "every": 3,
      "hitOnly": true,
      "duration": "battle",
      "stack": true,
      "maxStacks": 10
    },
    {
      "id": "kosciane-odlamki",
      "name": "Kościane odłamki",
      "trigger": "onDamaged",
      "action": "damage",
      "target": "opponent",
      "value": 8,
      "criticalOnly": true,
      "hitOnly": true
    },
    {
      "id": "korona-cierpienia",
      "name": "Korona cierpienia",
      "trigger": "beforeReflect",
      "action": "scaleReflect",
      "target": "self",
      "value": 2,
      "conditionTarget": "self",
      "conditionUnit": "percent",
      "conditionValue": 50,
      "conditionAbove": false,
      "conditionStrict": true
    },
    {
      "id": "zwierzeca-wytrzymalosc",
      "name": "Zwierzęca wytrzymałość",
      "trigger": "onBattleStart",
      "action": "stat",
      "target": "self",
      "stat": "damageReduction",
      "value": 20,
      "duration": "turns",
      "turns": 3
    },
    {
      "id": "zasadzka",
      "name": "Zasadzka",
      "trigger": "onDodge",
      "action": "stat",
      "target": "self",
      "stat": "critFloor",
      "value": 100,
      "duration": "battle",
      "clearOn": "afterAttackRoll"
    },
    {
      "id": "miazdzenie",
      "name": "Miażdżenie",
      "trigger": "onCrit",
      "action": "stat",
      "target": "opponent",
      "stat": "dmg",
      "value": -1,
      "totalCap": 5,
      "duration": "battle",
      "stack": true,
      "maxStacks": 0
    },
    {
      "id": "rozrywajace-kolce",
      "name": "Rozrywające kolce",
      "trigger": "onDamaged",
      "action": "stat",
      "target": "self",
      "stat": "damageReflect",
      "value": 2,
      "totalCap": 10,
      "hitOnly": true,
      "duration": "battle",
      "stack": true,
      "maxStacks": 0
    },
    {
      "id": "precyzyjny-ostrzal",
      "name": "Precyzyjny ostrzał",
      "trigger": "onHit",
      "action": "stat",
      "target": "self",
      "stat": "crit",
      "value": 5,
      "nonCriticalOnly": true,
      "clearOn": "onCrit",
      "duration": "battle",
      "stack": true,
      "maxStacks": 0
    },
    {
      "id": "mistrz-ostrza",
      "name": "Mistrz ostrza",
      "trigger": "beforeAttackDamage",
      "action": "scaleHitDamage",
      "target": "self",
      "value": 1.5,
      "every": 3
    },
    {
      "id": "stalowa-determinacja",
      "name": "Stalowa determinacja",
      "trigger": "onDamaged",
      "action": "stat",
      "target": "self",
      "stat": "armor",
      "value": 5,
      "duration": "battle",
      "limit": 1,
      "nonLethalOnly": true,
      "conditionCrossing": true,
      "conditionTarget": "self",
      "conditionUnit": "percent",
      "conditionValue": 50,
      "conditionAbove": false,
      "conditionStrict": true
    },
    {
      "id": "zniwiarz-dusz",
      "name": "Żniwiarz dusz",
      "trigger": "onVictory",
      "action": "stat",
      "target": "self",
      "stat": "dmg",
      "value": 1,
      "totalCap": 10,
      "duration": "permanent",
      "stack": true,
      "maxStacks": 0
    },
    {
      "id": "lekkosc-ruchu",
      "name": "Lekkość ruchu",
      "trigger": "onDodge",
      "action": "stat",
      "target": "self",
      "stat": "speed",
      "value": 0.2,
      "totalCap": 1,
      "duration": "battle",
      "stack": true,
      "maxStacks": 0
    },
    {
      "id": "przeszywajace-uderzenie",
      "name": "Przeszywające uderzenie",
      "trigger": "onHit",
      "action": "damageFromStat",
      "target": "opponent",
      "stat": "armorPenetration",
      "value": 100
    },
    {
      "id": "krwawy-trans",
      "name": "Krwawy trans",
      "trigger": "onCrit",
      "action": "heal",
      "target": "self",
      "value": 5,
      "conditionTarget": "self",
      "conditionUnit": "percent",
      "conditionValue": 50,
      "conditionAbove": false,
      "conditionStrict": true
    },
    {
      "name": "Berserkerski szał",
      "trigger": "beforeAttackDamage",
      "action": "damageByOwnHp",
      "target": "self",
      "value": 5,
      "startPercent": 70,
      "stepPercent": 10,
      "id": "berserkerski-szal"
    },
    {
      "name": "Nieokiełznana furia",
      "trigger": "onHit",
      "action": "extraAttack",
      "target": "self",
      "chance": 25,
      "conditionTarget": "self",
      "conditionUnit": "percent",
      "conditionValue": 30,
      "conditionAbove": false,
      "conditionStrict": true,
      "id": "nieokielznana-furia"
    },
    {
      "id": "egzekutor",
      "name": "Egzekutor",
      "trigger": "onAttack",
      "action": "scaleAttack",
      "target": "self",
      "value": 1.25,
      "conditionTarget": "opponent",
      "conditionUnit": "percent",
      "conditionValue": 25,
      "conditionAbove": false,
      "conditionStrict": true
    },
    {
      "id": "pogarda-dla-bolu",
      "name": "Pogarda dla bólu",
      "trigger": "onDamaged",
      "action": "stat",
      "target": "self",
      "stat": "dmg",
      "value": 1,
      "duration": "battle",
      "stack": true,
      "maxStacks": 0,
      "totalCap": 10,
      "hitOnly": true
    },
    {
      "id": "ostatni-szal",
      "name": "Ostatni szał",
      "trigger": "onDamaged",
      "action": "stat",
      "target": "self",
      "stat": "attackDamageBonus",
      "value": 20,
      "healPercent": 15,
      "duration": "battle",
      "limit": 1,
      "nonLethalOnly": true,
      "conditionCrossing": true,
      "conditionTarget": "self",
      "conditionUnit": "percent",
      "conditionValue": 20,
      "conditionAbove": false,
      "conditionStrict": true
    },
    {
      "id": "zelazna-garda",
      "name": "Żelazna garda",
      "trigger": "whileCondition",
      "action": "statFromStat",
      "target": "self",
      "stat": "blockChance",
      "sourceStat": "armor",
      "value": 100,
      "totalCap": 20
    },
    {
      "id": "riposta",
      "name": "Riposta",
      "trigger": "onBlock",
      "action": "stat",
      "target": "self",
      "stat": "dmg",
      "value": 5,
      "duration": "battle",
      "stack": false,
      "clearOn": "onHit"
    },
    {
      "id": "og-miazdzacy-cios-efekt",
      "name": "Miażdżący cios",
      "trigger": "onHit",
      "action": "skipAttack",
      "target": "opponent",
      "chance": 5,
      "rankScale": "chance"
    },
    {
      "id": "og-blyskawiczne-uderzenie-efekt",
      "name": "Błyskawiczne uderzenie",
      "trigger": "onHit",
      "action": "extraAttack",
      "target": "self",
      "chance": 5,
      "rankScale": "chance"
    },
    {
      "id": "og-skupienie-efekt",
      "name": "Skupienie",
      "trigger": "onHit",
      "action": "stat",
      "target": "self",
      "value": 2,
      "stat": "crit",
      "nonCriticalOnly": true,
      "clearOn": "onCrit",
      "duration": "battle",
      "stack": true,
      "maxStacks": 5
    },
    {
      "id": "og-szczescie-hazardzisty-efekt",
      "name": "Szczęście hazardzisty",
      "trigger": "onVictory",
      "action": "scaleReward",
      "target": "self",
      "value": 2,
      "chance": 10,
      "rankScale": "chance"
    },
    {
      "id": "og-rozbrojenie-efekt",
      "name": "Rozbrojenie",
      "trigger": "onStun",
      "action": "stat",
      "target": "opponent",
      "value": -1,
      "stat": "dmg",
      "duration": "battle",
      "stack": true,
      "maxStacks": 5
    },
    {
      "id": "og-brutalna-egzekucja-efekt",
      "name": "Brutalna egzekucja",
      "trigger": "beforeAttackDamage",
      "action": "scaleHitDamage",
      "target": "self",
      "value": 1.15,
      "conditionTarget": "opponent",
      "conditionUnit": "percent",
      "conditionValue": 30,
      "conditionStrict": true,
      "conditionAbove": false
    },
    {
      "id": "og-natarcie-efekt",
      "name": "Natarcie",
      "trigger": "onBattleStart",
      "action": "stat",
      "target": "self",
      "value": 0.5,
      "stat": "speed",
      "duration": "turns",
      "turns": 3
    },
    {
      "id": "og-kontratak-efekt",
      "name": "Kontratak",
      "trigger": "onDodge",
      "action": "extraAttack",
      "target": "self",
      "chance": 20
    },
    {
      "id": "og-zabojcza-seria-efekt",
      "name": "Zabójcza seria",
      "trigger": "onCrit",
      "action": "stat",
      "target": "self",
      "value": 5,
      "stat": "critD",
      "duration": "battle",
      "stack": true,
      "maxStacks": 10
    },
    {
      "id": "og-bezwzglednosc-efekt",
      "name": "Bezwzględność",
      "trigger": "beforeAttackDamage",
      "action": "ignoreArmorPercent",
      "target": "self",
      "value": 25,
      "criticalOnly": true,
      "rankScale": "value"
    },
    {
      "id": "og-przetrwanie-efekt",
      "name": "Przetrwanie",
      "trigger": "onDamaged",
      "action": "healPercent",
      "target": "self",
      "value": 10,
      "limit": 1,
      "nonLethalOnly": true,
      "conditionTarget": "self",
      "conditionUnit": "percent",
      "conditionValue": 25,
      "conditionStrict": true,
      "conditionCrossing": true,
      "conditionAbove": false
    },
    {
      "id": "og-nieustepliwosc-efekt",
      "name": "Nieustępliwość",
      "trigger": "onBlock",
      "action": "stat",
      "target": "self",
      "value": 1,
      "stat": "armor",
      "duration": "battle",
      "stack": true,
      "maxStacks": 5
    },
    {
      "id": "og-hartowana-stal-efekt",
      "name": "Hartowana stal",
      "trigger": "whileCondition",
      "action": "statFromStat",
      "target": "self",
      "value": 25,
      "stat": "damageReflect",
      "sourceStat": "armor",
      "totalCap": 5
    },
    {
      "id": "og-odsetki-efekt",
      "name": "Odsetki",
      "trigger": "onVictory",
      "action": "goldFromGold",
      "target": "self",
      "value": 10,
      "totalCap": 5,
      "unscaledReward": true
    },
    {
      "id": "og-bojowy-rytm-efekt",
      "name": "Bojowy rytm",
      "trigger": "beforeAttackDamage",
      "action": "scaleHitDamage",
      "target": "self",
      "value": 1.5,
      "every": 5
    },
    {
      "id": "og-taniec-ostrzy-efekt",
      "name": "Taniec ostrzy",
      "trigger": "onCrit",
      "action": "stat",
      "target": "self",
      "value": 0.05,
      "stat": "speed",
      "duration": "battle",
      "stack": true,
      "maxStacks": 10
    },
    {
      "id": "og-krwawa-precyzja-efekt",
      "name": "Krwawa precyzja",
      "trigger": "onCrit",
      "action": "heal",
      "target": "self",
      "value": 2,
      "rankScale": "value"
    },
    {
      "id": "og-obrona-zycia-efekt",
      "name": "Obrona życia",
      "trigger": "onBlock",
      "action": "heal",
      "target": "self",
      "value": 3,
      "rankScale": "value"
    },
    {
      "id": "og-zlota-zbroja-efekt",
      "name": "Złota zbroja",
      "trigger": "whileCondition",
      "action": "statFromGold",
      "target": "self",
      "value": 1,
      "stat": "armor",
      "goldStep": 10,
      "totalCap": 5
    },
    {
      "id": "og-najemnik-efekt",
      "name": "Najemnik",
      "trigger": "whileCondition",
      "action": "statFromGold",
      "target": "self",
      "value": 1,
      "stat": "dmg",
      "goldStep": 10,
      "totalCap": 5
    },
    {
      "id": "berserk-krwawa-przemiana",
      "name": "Krwawa przemiana",
      "target": "self",
      "trigger": "whileCondition",
      "action": "statFromStat",
      "stat": "healOnHit",
      "sourceStat": "regen",
      "value": 20,
      "consumeSource": true,
      "sourceCost": 40
    },
    {
      "id": "berserk-okrzyk-bojowy",
      "name": "Okrzyk bojowy",
      "target": "opponent",
      "trigger": "onBattleStart",
      "action": "skipAttack",
      "skips": 2
    },
    {
      "id": "berserk-rage",
      "name": "Rage",
      "target": "self",
      "trigger": "onDamaged",
      "action": "stat",
      "stat": "speed",
      "value": 0.05,
      "duration": "attacks",
      "attacks": 3,
      "stack": true,
      "maxStacks": 5,
      "sharedDuration": true
    },
    {
      "id": "berserk-wielki-gniew-1",
      "name": "Wielki gniew",
      "target": "self",
      "trigger": "whileCondition",
      "action": "amplifyStat",
      "stat": "speed",
      "value": 100,
      "sourceEffectId": "berserk-rage"
    },
    {
      "id": "berserk-wielki-gniew-2",
      "name": "Wielki gniew",
      "target": "self",
      "trigger": "onDamaged",
      "action": "damagePerStack",
      "stat": "speed",
      "value": 1,
      "sourceEffectId": "berserk-rage"
    },
    {
      "id": "berserk-zadza-krwi",
      "name": "Żądza krwi",
      "trigger": "beforeAttackDamage",
      "action": "damageByOpponentHp",
      "target": "self",
      "tiers": [
        {
          "hp": 70,
          "bonus": 5
        },
        {
          "hp": 50,
          "bonus": 10
        },
        {
          "hp": 25,
          "bonus": 15
        }
      ]
    },
    {
      "id": "wolf-hunt-frenzy",
      "name": "Szał polowania",
      "trigger": "onHit",
      "action": "stat",
      "target": "self",
      "stat": "speed",
      "value": 0.1,
      "duration": "battle",
      "stack": true,
      "totalCap": 0.3,
      "maxStacks": 0
    },
    {
      "id": "skeleton-bone-guard",
      "name": "Kościana garda",
      "trigger": "onBlock",
      "action": "stat",
      "target": "self",
      "stat": "armor",
      "value": 1,
      "duration": "battle",
      "stack": true,
      "totalCap": 3,
      "maxStacks": 0
    },
    {
      "id": "bandit-dirty-fighting",
      "name": "Brudna walka",
      "trigger": "onHit",
      "action": "reduceArmor",
      "target": "opponent",
      "value": 1,
      "chance": 20,
      "duration": "battle",
      "stack": true,
      "maxStacks": 0
    },
    {
      "id": "cultist-curse",
      "name": "Klątwa",
      "trigger": "onBattleStart",
      "action": "stat",
      "target": "opponent",
      "stat": "dmg",
      "value": -3,
      "duration": "battle"
    },
    {
      "id": "goblin-riposte",
      "name": "Goblinia riposta",
      "trigger": "onBlock",
      "action": "stat",
      "target": "self",
      "stat": "dmg",
      "value": 3,
      "duration": "battle",
      "clearOn": "onHit"
    },
    {
      "id": "zombie-undead",
      "name": "Nieumarły",
      "trigger": "onDamaged",
      "action": "survive",
      "target": "self",
      "healPercent": 15,
      "limit": 1,
      "hitOnly": true
    },
    {
      "id": "bear-wounded-frenzy",
      "name": "Szał rannej bestii",
      "trigger": "beforeAttackDamage",
      "action": "scaleHitDamage",
      "target": "self",
      "value": 1.25,
      "conditionTarget": "self",
      "conditionUnit": "percent",
      "conditionValue": 50,
      "conditionAbove": false,
      "conditionStrict": true
    },
    {
      "id": "orc-crushing-blow",
      "name": "Miażdżący cios",
      "trigger": "beforeAttackDamage",
      "action": "scaleHitDamage",
      "target": "self",
      "value": 1.4,
      "every": 3
    },
    {
      "id": "ghost-spectral-strike",
      "name": "Widmowe uderzenie",
      "trigger": "beforeAttackDamage",
      "action": "ignoreArmorPercent",
      "target": "self",
      "value": 50
    },
    {
      "id": "minotaur-ram-damage",
      "name": "Rogaty taran",
      "trigger": "onAttack",
      "action": "scaleAttack",
      "target": "self",
      "value": 1.65,
      "limit": 1
    },
    {
      "id": "minotaur-ram-stun",
      "name": "Ogłuszenie taranem",
      "trigger": "onHit",
      "action": "skipAttack",
      "target": "opponent",
      "limit": 1
    },
    {
      "id": "demon-drunken-heal",
      "name": "Pijacki amok",
      "trigger": "onDamaged",
      "action": "heal",
      "target": "self",
      "value": 8,
      "every": 3,
      "hitOnly": true
    },
    {
      "id": "demon-drunken-speed",
      "name": "Przyspieszenie w amoku",
      "trigger": "onDamaged",
      "action": "stat",
      "target": "self",
      "stat": "speed",
      "value": 0.1,
      "duration": "battle",
      "stack": true,
      "totalCap": 0.4,
      "every": 3,
      "hitOnly": true,
      "maxStacks": 0
    }
  ],
  "assignments": [
    {
      "kind": "item",
      "sourceId": "iron-axe",
      "rarity": "rare",
      "effectId": "rozlupanie"
    },
    {
      "kind": "item",
      "sourceId": "dagger",
      "rarity": "rare",
      "effectId": "szal-bojowy"
    },
    {
      "kind": "item",
      "sourceId": "two-handed-hammer",
      "rarity": "rare",
      "effectId": "ogluszenie"
    },
    {
      "kind": "item",
      "sourceId": "katana",
      "rarity": "rare",
      "effectId": "podwojne-ciecie"
    },
    {
      "kind": "item",
      "sourceId": "item-5fc6a397-6fc9-429b-b39c-52b6818968e8",
      "rarity": "rare",
      "effectId": "krwawa-uczta"
    },
    {
      "kind": "item",
      "sourceId": "shield",
      "rarity": "rare",
      "effectId": "kontratak"
    },
    {
      "kind": "item",
      "sourceId": "chainmail",
      "rarity": "rare",
      "effectId": "zelazna-garda"
    },
    {
      "kind": "item",
      "sourceId": "leather-armor",
      "rarity": "rare",
      "effectId": "instynkt-przetrwania"
    },
    {
      "kind": "item",
      "sourceId": "druid-armor",
      "rarity": "rare",
      "effectId": "zywe-korzenie"
    },
    {
      "kind": "item",
      "sourceId": "horned-helmet",
      "rarity": "rare",
      "effectId": "brutalna-szarza"
    },
    {
      "kind": "item",
      "sourceId": "bone-helmet",
      "rarity": "rare",
      "effectId": "moc-umarlych"
    },
    {
      "kind": "item",
      "sourceId": "amulet",
      "rarity": "rare",
      "effectId": "niepowstrzymana-furia"
    },
    {
      "kind": "item",
      "sourceId": "blood-amulet",
      "rarity": "rare",
      "effectId": "krwawa-ofiara"
    },
    {
      "kind": "item",
      "sourceId": "regeneration-amulet",
      "rarity": "rare",
      "effectId": "drugie-zycie"
    },
    {
      "kind": "item",
      "sourceId": "crom-amulet",
      "rarity": "rare",
      "effectId": "laska-croma"
    },
    {
      "kind": "item",
      "sourceId": "runic-ring",
      "rarity": "rare",
      "effectId": "przebudzenie-run"
    },
    {
      "kind": "item",
      "sourceId": "speed-stone",
      "rarity": "rare",
      "effectId": "przyspieszenie"
    },
    {
      "kind": "item",
      "sourceId": "lucky-bone",
      "rarity": "rare",
      "effectId": "oszukac-smierc"
    },
    {
      "kind": "item",
      "sourceId": "coin-purse",
      "rarity": "rare",
      "effectId": "chciwosc"
    },
    {
      "kind": "item",
      "sourceId": "item-9ab573b6-0234-496b-a608-a8ff010e306a",
      "rarity": "rare",
      "effectId": "krucha-niesmiertelnosc"
    },
    {
      "kind": "item",
      "sourceId": "item-cd764661-4f69-4cdd-864f-5293e9eac829",
      "rarity": "rare",
      "effectId": "kosciane-odlamki"
    },
    {
      "kind": "item",
      "sourceId": "item-aeab9963-d3ff-4b5a-bab5-08fd1ccdc149",
      "rarity": "rare",
      "effectId": "korona-cierpienia"
    },
    {
      "kind": "item",
      "sourceId": "item-7fe4d519-d4ff-496d-af76-29e58db1935a",
      "rarity": "rare",
      "effectId": "zwierzeca-wytrzymalosc"
    },
    {
      "kind": "item",
      "sourceId": "item-c9e49356-a509-438e-bcd6-13dc970cc46b",
      "rarity": "rare",
      "effectId": "zasadzka"
    },
    {
      "kind": "item",
      "sourceId": "item-4a1b3bf1-6bf4-4943-90d9-e1c888098c72",
      "rarity": "rare",
      "effectId": "miazdzenie"
    },
    {
      "kind": "item",
      "sourceId": "item-c09f7139-f55c-4d8b-be22-4a631a6390f1",
      "rarity": "rare",
      "effectId": "rozrywajace-kolce"
    },
    {
      "kind": "item",
      "sourceId": "item-ca1099b6-4a49-42b8-8db7-788ef7038a73",
      "rarity": "rare",
      "effectId": "precyzyjny-ostrzal"
    },
    {
      "kind": "item",
      "sourceId": "item-3332abb7-6836-4ad2-a282-01e01325d70e",
      "rarity": "rare",
      "effectId": "riposta"
    },
    {
      "kind": "item",
      "sourceId": "item-c76b9db1-8b47-448a-a7a8-5a071e2cb8a9",
      "rarity": "rare",
      "effectId": "stalowa-determinacja"
    },
    {
      "kind": "item",
      "sourceId": "item-661b29e0-7d4b-4c29-801c-e05d92f3964e",
      "rarity": "rare",
      "effectId": "zniwiarz-dusz"
    },
    {
      "kind": "item",
      "sourceId": "item-4412500a-03be-4f03-9eec-010c0e155211",
      "rarity": "rare",
      "effectId": "lekkosc-ruchu"
    },
    {
      "kind": "item",
      "sourceId": "item-15144ae5-6890-475f-a429-3d796b4bb40c",
      "rarity": "rare",
      "effectId": "przeszywajace-uderzenie"
    },
    {
      "kind": "enemy",
      "sourceId": "crocodile",
      "effectId": "ogluszenie"
    },
    {
      "kind": "enemy",
      "sourceId": "puffer-toad",
      "effectId": "lepki-jezyk"
    },
    {
      "kind": "enemy",
      "sourceId": "wolf",
      "effectId": "wolf-hunt-frenzy"
    },
    {
      "kind": "enemy",
      "sourceId": "skeleton",
      "effectId": "skeleton-bone-guard"
    },
    {
      "kind": "enemy",
      "sourceId": "bandit",
      "effectId": "bandit-dirty-fighting"
    },
    {
      "kind": "enemy",
      "sourceId": "cultist",
      "effectId": "cultist-curse"
    },
    {
      "kind": "enemy",
      "sourceId": "goblin-warrior",
      "effectId": "goblin-riposte"
    },
    {
      "kind": "enemy",
      "sourceId": "zombie",
      "effectId": "zombie-undead"
    },
    {
      "kind": "enemy",
      "sourceId": "bear",
      "effectId": "bear-wounded-frenzy"
    },
    {
      "kind": "enemy",
      "sourceId": "orc",
      "effectId": "orc-crushing-blow"
    },
    {
      "kind": "enemy",
      "sourceId": "ghost",
      "effectId": "ghost-spectral-strike"
    },
    {
      "kind": "enemy",
      "sourceId": "minotaur",
      "effectId": "minotaur-ram-damage"
    },
    {
      "kind": "enemy",
      "sourceId": "minotaur",
      "effectId": "minotaur-ram-stun"
    },
    {
      "kind": "enemy",
      "sourceId": "barrel-demon",
      "effectId": "demon-drunken-heal"
    },
    {
      "kind": "enemy",
      "sourceId": "barrel-demon",
      "effectId": "demon-drunken-speed"
    }
  ],
  "rules": {
    "blockChanceMax": 75,
    "blockPowerBase": 50,
    "blockPowerMax": 80
  }
};
