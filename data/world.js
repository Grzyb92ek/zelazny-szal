// Katalog świata współdzielony przez grę i Game Designer Studio.
const worldCatalog = {
  "enemies": [
    {
      "id": "bat",
      "name": "Nietoperz",
      "icon": "🦇",
      "art": "bat",
      "image": "",
      "category": 1,
      "hp": 30,
      "damage": 5,
      "armor": 0,
      "gold": 5,
      "xpBonus": 0,
      "skill": "lifesteal",
      "power": 10,
      "interval": 4,
      "locationId": "arena",
      "kind": "beast",
      "rank": "common",
      "tags": []
    },
    {
      "id": "goblin",
      "name": "Henio",
      "icon": "👺",
      "art": "goblin",
      "image": "",
      "category": 1,
      "hp": 30,
      "damage": 5,
      "armor": 0,
      "gold": 5,
      "xpBonus": 0,
      "skill": "dodge",
      "power": 10,
      "locationId": "arena",
      "kind": "humanoid",
      "rank": "common",
      "tags": [
        "goblin"
      ]
    },
    {
      "id": "monkey",
      "name": "Małpa",
      "icon": "🐒",
      "art": "monkey",
      "image": "",
      "category": 2,
      "hp": 45,
      "damage": 7,
      "armor": 0,
      "gold": 7,
      "xpBonus": 0,
      "skill": "extra",
      "power": 15,
      "locationId": "arena",
      "kind": "beast",
      "rank": "common",
      "tags": []
    },
    {
      "id": "peasant",
      "name": "Wieśniak",
      "icon": "👨‍🌾",
      "art": "peasant",
      "image": "",
      "category": 2,
      "hp": 45,
      "damage": 7,
      "armor": 0,
      "gold": 7,
      "xpBonus": 0,
      "skill": "pierce",
      "armorPenetration": 2,
      "locationId": "arena",
      "kind": "human",
      "rank": "common",
      "tags": []
    },
    {
      "id": "boar",
      "name": "Dzik",
      "icon": "🐗",
      "art": "boar",
      "image": "",
      "category": 3,
      "hp": 60,
      "damage": 9,
      "armor": 0,
      "gold": 10,
      "xpBonus": 0,
      "skill": "charge",
      "power": 2,
      "locationId": "arena",
      "kind": "beast",
      "rank": "common",
      "tags": []
    },
    {
      "id": "bull",
      "name": "BYK",
      "icon": "🐂",
      "art": "bull",
      "image": "",
      "category": 3,
      "hp": 60,
      "damage": 9,
      "armor": 3,
      "gold": 10,
      "xpBonus": 0,
      "skill": "thick",
      "locationId": "arena",
      "kind": "beast",
      "rank": "common",
      "tags": []
    },
    {
      "id": "crocodile",
      "name": "Krokodyl",
      "icon": "🐊",
      "art": "boar",
      "image": "enemies/crocodile.png",
      "category": 3,
      "hp": 60,
      "damage": 9,
      "armor": 0,
      "gold": 10,
      "xpBonus": 0,
      "skill": "none",
      "locationId": "arena",
      "kind": "beast",
      "rank": "common",
      "tags": [
        "reptile",
        "predator"
      ]
    },
    {
      "id": "thief-elf",
      "name": "Elf Złodziej",
      "icon": "🧝",
      "art": "goblin",
      "image": "enemies/thief_elf.png",
      "category": 3,
      "hp": 60,
      "damage": 5,
      "speed": 1.75,
      "armor": 0,
      "gold": 10,
      "xpBonus": 0,
      "skill": "stealGold",
      "stealChance": 50,
      "stealGold": 2,
      "minPlayerLevel": 3,
      "locationId": "arena",
      "kind": "humanoid",
      "rank": "common",
      "tags": [
        "bandit"
      ]
    },
    {
      "id": "puffer-toad",
      "name": "Ropucha Pucha",
      "icon": "🐸",
      "art": "boar",
      "image": "enemies/puffer_toad.png",
      "category": 4,
      "hp": 80,
      "damage": 8,
      "speed": 1,
      "armor": 0,
      "gold": 20,
      "xpBonus": 0,
      "skill": "none",
      "minPlayerLevel": 5,
      "spawnChance": 13,
      "locationId": "arena",
      "kind": "monster",
      "rank": "common",
      "tags": []
    },
    {
      "id": "wolf",
      "name": "Wilk",
      "icon": "🐺",
      "art": "boar",
      "image": "enemies/wolf.png",
      "category": 1,
      "hp": 32,
      "damage": 5,
      "armor": 0,
      "speed": 1.2,
      "gold": 5,
      "xpBonus": 0,
      "skill": "none",
      "minPlayerLevel": 1,
      "locationId": "arena",
      "kind": "beast",
      "rank": "common",
      "tags": [
        "predator"
      ]
    },
    {
      "id": "skeleton",
      "name": "Szkielet",
      "icon": "💀",
      "art": "peasant",
      "image": "enemies/skeleton.png",
      "category": 1,
      "hp": 30,
      "damage": 5,
      "armor": 1,
      "speed": 1,
      "gold": 5,
      "xpBonus": 0,
      "skill": "none",
      "minPlayerLevel": 1,
      "locationId": "arena",
      "kind": "undead",
      "rank": "common",
      "tags": [],
      "blockChance": 15
    },
    {
      "id": "bandit",
      "name": "Bandyta",
      "icon": "🗡️",
      "art": "peasant",
      "image": "enemies/bandit.png",
      "category": 2,
      "hp": 45,
      "damage": 7,
      "armor": 0,
      "speed": 1.15,
      "gold": 7,
      "xpBonus": 0,
      "skill": "none",
      "minPlayerLevel": 1,
      "locationId": "arena",
      "kind": "human",
      "rank": "common",
      "tags": [
        "bandit"
      ]
    },
    {
      "id": "cultist",
      "name": "Kultysta",
      "icon": "🕯️",
      "art": "peasant",
      "image": "enemies/cultist.png",
      "category": 2,
      "hp": 44,
      "damage": 6,
      "armor": 0,
      "speed": 1,
      "gold": 7,
      "xpBonus": 0,
      "skill": "none",
      "minPlayerLevel": 1,
      "locationId": "arena",
      "kind": "human",
      "rank": "common",
      "tags": [
        "cultist"
      ]
    },
    {
      "id": "goblin-warrior",
      "name": "Goblin Wojownik",
      "icon": "🛡️",
      "art": "goblin",
      "image": "enemies/goblin_warrior.png",
      "category": 2,
      "hp": 45,
      "damage": 7,
      "armor": 1,
      "speed": 1.1,
      "gold": 7,
      "xpBonus": 0,
      "skill": "none",
      "minPlayerLevel": 1,
      "locationId": "arena",
      "kind": "humanoid",
      "rank": "common",
      "tags": [
        "goblin"
      ],
      "blockChance": 10
    },
    {
      "id": "zombie",
      "name": "Zombie",
      "icon": "🧟",
      "art": "peasant",
      "image": "enemies/zombie.png",
      "category": 2,
      "hp": 55,
      "damage": 6,
      "armor": 0,
      "speed": 0.75,
      "gold": 7,
      "xpBonus": 0,
      "skill": "none",
      "minPlayerLevel": 1,
      "locationId": "arena",
      "kind": "undead",
      "rank": "common",
      "tags": []
    },
    {
      "id": "bear",
      "name": "Niedźwiedź",
      "icon": "🐻",
      "art": "boar",
      "image": "enemies/bear.png",
      "category": 3,
      "hp": 75,
      "damage": 9,
      "armor": 2,
      "speed": 0.8,
      "gold": 10,
      "xpBonus": 0,
      "skill": "none",
      "minPlayerLevel": 1,
      "locationId": "arena",
      "kind": "beast",
      "rank": "common",
      "tags": [
        "predator"
      ]
    },
    {
      "id": "orc",
      "name": "Ork",
      "icon": "🔨",
      "art": "goblin",
      "image": "enemies/orc.png",
      "category": 3,
      "hp": 64,
      "damage": 10,
      "armor": 2,
      "speed": 0.9,
      "gold": 10,
      "xpBonus": 0,
      "skill": "none",
      "minPlayerLevel": 1,
      "locationId": "arena",
      "kind": "humanoid",
      "rank": "common",
      "tags": [
        "orc"
      ]
    },
    {
      "id": "ghost",
      "name": "Duch",
      "icon": "👻",
      "art": "bat",
      "image": "enemies/ghost.png",
      "category": 3,
      "hp": 52,
      "damage": 8,
      "armor": 0,
      "speed": 1.1,
      "gold": 10,
      "xpBonus": 0,
      "skill": "none",
      "minPlayerLevel": 1,
      "locationId": "arena",
      "kind": "undead",
      "rank": "common",
      "tags": [
        "specter"
      ],
      "dodgeChance": 20
    },
    {
      "id": "minotaur",
      "name": "Minotaur",
      "icon": "🐂",
      "art": "bull",
      "image": "enemies/minotaur.png",
      "category": 4,
      "hp": 100,
      "damage": 12,
      "armor": 3,
      "speed": 0.85,
      "gold": 20,
      "xpBonus": 0,
      "skill": "none",
      "minPlayerLevel": 5,
      "spawnChance": 13,
      "locationId": "arena",
      "kind": "monster",
      "rank": "common",
      "tags": []
    },
    {
      "id": "barrel-demon",
      "name": "Demon z Beczką",
      "icon": "🍺",
      "art": "goblin",
      "image": "enemies/barrel_demon.png",
      "category": 4,
      "hp": 105,
      "damage": 9,
      "armor": 2,
      "speed": 0.8,
      "gold": 20,
      "xpBonus": 0,
      "skill": "none",
      "minPlayerLevel": 5,
      "spawnChance": 13,
      "locationId": "arena",
      "kind": "demon",
      "rank": "common",
      "tags": []
    }
  ],
  "classes": [
    {
      "id": "barbarian",
      "name": "Barbarzyńca",
      "description": "Mocny wojownik walczący wręcz. Wysokie obrażenia i prosty styl gry.",
      "image": "",
      "hp": 120,
      "armor": 0,
      "dmg": 10,
      "speed": 1,
      "crit": 5,
      "critD": 150,
      "regen": 6,
      "goldBonus": 0,
      "gold": 20,
      "passives": [
        "executioner",
        "bloodlust",
        "berserk"
      ]
    }
  ],
  "quests": [
    {
      "id": "reach-level-three",
      "name": "Początek drogi",
      "description": "Zdobądź doświadczenie potrzebne, by wejść na trzeci poziom.",
      "enabled": true,
      "locationId": "town",
      "availability": "starter",
      "kind": "level",
      "minLevel": 1,
      "minWins": 0,
      "requires": [],
      "weight": 10,
      "limit": 1,
      "abandonable": false,
      "goal": {
        "level": 3
      },
      "rewards": [
        {
          "type": "exp",
          "amount": 50
        }
      ]
    },
    {
      "id": "first-contract",
      "name": "Pierwsze zlecenie",
      "description": "Ukończ swój pierwszy losowy kontrakt z tablicy ogłoszeń.",
      "enabled": true,
      "locationId": "town",
      "availability": "starter",
      "kind": "quests",
      "minLevel": 1,
      "minWins": 0,
      "requires": [],
      "weight": 10,
      "limit": 1,
      "abandonable": false,
      "goal": {
        "count": 1,
        "availability": "random"
      },
      "rewards": [
        {
          "type": "generalPoints",
          "amount": 1
        }
      ]
    },
    {
      "id": "trial-of-courage",
      "name": "Próba odwagi",
      "description": "Ukończ swoją pierwszą próbę bojową.",
      "enabled": true,
      "locationId": "town",
      "availability": "starter",
      "kind": "quests",
      "minLevel": 1,
      "minWins": 0,
      "requires": [],
      "weight": 10,
      "limit": 1,
      "abandonable": false,
      "goal": {
        "count": 1,
        "kind": "trial"
      },
      "rewards": [
        {
          "type": "generalPoints",
          "amount": 1
        }
      ]
    },
    {
      "id": "blood-tax",
      "name": "Podatek od krwi",
      "description": "Miejscy poborcy żądają trzydziestu sztuk złota.",
      "enabled": true,
      "locationId": "town",
      "availability": "level",
      "kind": "gold",
      "minLevel": 3,
      "minWins": 0,
      "requires": [],
      "weight": 10,
      "limit": 1,
      "abandonable": false,
      "goal": {
        "amount": 30
      },
      "rewards": [
        {
          "type": "exp",
          "amount": 100
        }
      ]
    },
    {
      "id": "city-tax",
      "name": "Miejski podatek",
      "description": "Strażnicy miejscy pobierają daninę.",
      "enabled": true,
      "locationId": "town",
      "availability": "random",
      "kind": "gold",
      "minLevel": 2,
      "minWins": 0,
      "requires": [],
      "weight": 10,
      "limit": 1,
      "abandonable": true,
      "goal": {
        "amount": 30
      },
      "rewards": [
        {
          "type": "exp",
          "amount": 75
        }
      ]
    },
    {
      "id": "gold-for-knowledge",
      "name": "Złoto za wiedzę",
      "description": "Uczony mistrz sprzeda wiedzę za sowitą opłatą.",
      "enabled": true,
      "locationId": "town",
      "availability": "random",
      "kind": "gold",
      "minLevel": 3,
      "minWins": 0,
      "requires": [],
      "weight": 10,
      "limit": 1,
      "abandonable": true,
      "goal": {
        "amount": 50
      },
      "rewards": [
        {
          "type": "exp",
          "amount": 150
        }
      ]
    },
    {
      "id": "price-of-power",
      "name": "Cena potęgi",
      "description": "Dawne siły chętnie przyjmą złoty dar.",
      "enabled": true,
      "locationId": "town",
      "availability": "random",
      "kind": "gold",
      "minLevel": 10,
      "minWins": 0,
      "requires": [],
      "weight": 10,
      "limit": 1,
      "abandonable": true,
      "goal": {
        "amount": 250
      },
      "rewards": [
        {
          "type": "generalPoints",
          "amount": 1
        }
      ]
    },
    {
      "id": "medic-supply",
      "name": "Zaopatrzenie medyka",
      "description": "Medyk szuka mikstur dla rannych.",
      "enabled": true,
      "locationId": "town",
      "availability": "random",
      "kind": "items",
      "minLevel": 3,
      "minWins": 0,
      "requires": [],
      "weight": 10,
      "limit": 1,
      "abandonable": true,
      "goal": {
        "itemId": "health-potion",
        "count": 3
      },
      "rewards": [
        {
          "type": "exp",
          "amount": 100
        }
      ]
    },
    {
      "id": "field-hospital",
      "name": "Polowy szpital",
      "description": "Szpital polowy potrzebuje większego zapasu mikstur.",
      "enabled": true,
      "locationId": "town",
      "availability": "random",
      "kind": "items",
      "minLevel": 5,
      "minWins": 0,
      "requires": [],
      "weight": 10,
      "limit": 1,
      "abandonable": true,
      "goal": {
        "itemId": "health-potion",
        "count": 5
      },
      "rewards": [
        {
          "type": "generalPoints",
          "amount": 1
        }
      ]
    },
    {
      "id": "crom-offering",
      "name": "Ofiara dla Croma",
      "description": "Kapłani Croma żądają mikstur jako daru.",
      "enabled": true,
      "locationId": "town",
      "availability": "random",
      "kind": "items",
      "minLevel": 8,
      "minWins": 0,
      "requires": [],
      "weight": 10,
      "limit": 1,
      "abandonable": true,
      "goal": {
        "itemId": "health-potion",
        "count": 10
      },
      "rewards": [
        {
          "type": "subclassPoints",
          "amount": 1
        }
      ]
    },
    {
      "id": "blood-curse",
      "name": "Klątwa krwi",
      "description": "Przez trzy walki rany krwawią mocniej.",
      "enabled": true,
      "locationId": "town",
      "availability": "random",
      "kind": "trial",
      "minLevel": 2,
      "minWins": 0,
      "requires": [],
      "weight": 10,
      "limit": 1,
      "abandonable": false,
      "goal": {
        "battles": 3
      },
      "trial": {
        "modifiers": [
          {
            "side": "player",
            "stat": "damageTaken",
            "percent": 20
          }
        ],
        "rules": []
      },
      "rewards": [
        {
          "type": "exp",
          "amount": 50
        },
        {
          "type": "generalPoints",
          "amount": 1
        }
      ]
    },
    {
      "id": "exhaustion",
      "name": "Wyczerpanie",
      "description": "Przez trzy walki ciało nie odzyskuje sił po bitwie.",
      "enabled": true,
      "locationId": "town",
      "availability": "random",
      "kind": "trial",
      "minLevel": 2,
      "minWins": 0,
      "requires": [],
      "weight": 10,
      "limit": 1,
      "abandonable": false,
      "goal": {
        "battles": 3
      },
      "trial": {
        "modifiers": [],
        "rules": [
          "noPostBattleRegen"
        ]
      },
      "rewards": [
        {
          "type": "exp",
          "amount": 100
        }
      ]
    },
    {
      "id": "abstinence",
      "name": "Abstynencja",
      "description": "Do ukończenia pięciu walk nie wolno sięgać po mikstury.",
      "enabled": true,
      "locationId": "town",
      "availability": "random",
      "kind": "trial",
      "minLevel": 3,
      "minWins": 0,
      "requires": [],
      "weight": 10,
      "limit": 1,
      "abandonable": false,
      "goal": {
        "battles": 5
      },
      "trial": {
        "modifiers": [],
        "rules": [
          "noPotions"
        ]
      },
      "rewards": [
        {
          "type": "exp",
          "amount": 100
        }
      ]
    },
    {
      "id": "iron-hunger",
      "name": "Żelazny głód",
      "description": "Przez trzy walki kupcy odmawiają sprzedaży.",
      "enabled": true,
      "locationId": "town",
      "availability": "random",
      "kind": "trial",
      "minLevel": 2,
      "minWins": 0,
      "requires": [],
      "weight": 10,
      "limit": 1,
      "abandonable": false,
      "goal": {
        "battles": 3
      },
      "trial": {
        "modifiers": [],
        "rules": [
          "noPurchases"
        ]
      },
      "rewards": [
        {
          "type": "exp",
          "amount": 100
        }
      ]
    },
    {
      "id": "weakness",
      "name": "Osłabienie",
      "description": "Przez trzy walki ataki są słabsze.",
      "enabled": true,
      "locationId": "town",
      "availability": "random",
      "kind": "trial",
      "minLevel": 3,
      "minWins": 0,
      "requires": [],
      "weight": 10,
      "limit": 1,
      "abandonable": false,
      "goal": {
        "battles": 3
      },
      "trial": {
        "modifiers": [
          {
            "side": "player",
            "stat": "dmg",
            "percent": -20
          }
        ],
        "rules": []
      },
      "rewards": [
        {
          "type": "generalPoints",
          "amount": 1
        }
      ]
    },
    {
      "id": "heaviness",
      "name": "Ociężałość",
      "description": "Przez trzy walki ruchy są wolniejsze.",
      "enabled": true,
      "locationId": "town",
      "availability": "random",
      "kind": "trial",
      "minLevel": 3,
      "minWins": 0,
      "requires": [],
      "weight": 10,
      "limit": 1,
      "abandonable": false,
      "goal": {
        "battles": 3
      },
      "trial": {
        "modifiers": [
          {
            "side": "player",
            "stat": "speed",
            "percent": -20
          }
        ],
        "rules": []
      },
      "rewards": [
        {
          "type": "generalPoints",
          "amount": 1
        }
      ]
    },
    {
      "id": "brittle-steel",
      "name": "Krucha stal",
      "description": "Przez trzy walki pancerz traci połowę wartości.",
      "enabled": true,
      "locationId": "town",
      "availability": "random",
      "kind": "trial",
      "minLevel": 3,
      "minWins": 0,
      "requires": [],
      "weight": 10,
      "limit": 1,
      "abandonable": false,
      "goal": {
        "battles": 3
      },
      "trial": {
        "modifiers": [
          {
            "side": "player",
            "stat": "armor",
            "percent": -50
          }
        ],
        "rules": []
      },
      "rewards": [
        {
          "type": "exp",
          "amount": 100
        }
      ]
    },
    {
      "id": "beast-fury",
      "name": "Wściekłość bestii",
      "description": "Przez trzy walki wszyscy przeciwnicy biją mocniej.",
      "enabled": true,
      "locationId": "town",
      "availability": "random",
      "kind": "trial",
      "minLevel": 4,
      "minWins": 0,
      "requires": [],
      "weight": 10,
      "limit": 1,
      "abandonable": false,
      "goal": {
        "battles": 3
      },
      "trial": {
        "modifiers": [
          {
            "side": "enemy",
            "stat": "dmg",
            "percent": 20,
            "basis": "base"
          }
        ],
        "rules": []
      },
      "rewards": [
        {
          "type": "generalPoints",
          "amount": 1
        }
      ]
    },
    {
      "id": "unnatural-vitality",
      "name": "Nienaturalna żywotność",
      "description": "Przez trzy walki przeciwnicy mają więcej zdrowia.",
      "enabled": true,
      "locationId": "town",
      "availability": "random",
      "kind": "trial",
      "minLevel": 4,
      "minWins": 0,
      "requires": [],
      "weight": 10,
      "limit": 1,
      "abandonable": false,
      "goal": {
        "battles": 3
      },
      "trial": {
        "modifiers": [
          {
            "side": "enemy",
            "stat": "hp",
            "percent": 40
          }
        ],
        "rules": []
      },
      "rewards": [
        {
          "type": "generalPoints",
          "amount": 1
        }
      ]
    },
    {
      "id": "crom-wrath",
      "name": "Gniew Croma",
      "description": "Jedna walka z przeciwnikiem, którego Crom obdarzył siłą.",
      "enabled": true,
      "locationId": "town",
      "availability": "random",
      "kind": "trial",
      "minLevel": 5,
      "minWins": 0,
      "requires": [],
      "weight": 10,
      "limit": 1,
      "abandonable": false,
      "goal": {
        "battles": 1
      },
      "trial": {
        "modifiers": [
          {
            "side": "enemy",
            "stat": "hp",
            "percent": 50
          },
          {
            "side": "enemy",
            "stat": "dmg",
            "percent": 20,
            "basis": "base"
          }
        ],
        "rules": []
      },
      "rewards": [
        {
          "type": "subclassPoints",
          "amount": 1
        }
      ]
    },
    {
      "id": "trial-of-the-damned",
      "name": "Próba potępionych",
      "description": "Przez trzy walki brak odpoczynku, a rany bolą mocniej.",
      "enabled": true,
      "locationId": "town",
      "availability": "random",
      "kind": "trial",
      "minLevel": 5,
      "minWins": 0,
      "requires": [],
      "weight": 10,
      "limit": 1,
      "abandonable": false,
      "goal": {
        "battles": 3
      },
      "trial": {
        "modifiers": [
          {
            "side": "player",
            "stat": "damageTaken",
            "percent": 15
          }
        ],
        "rules": [
          "noPostBattleRegen"
        ]
      },
      "rewards": [
        {
          "type": "subclassPoints",
          "amount": 1
        }
      ]
    },
    {
      "id": "swamp-dread",
      "name": "Postrach bagien",
      "description": "Na bagnach grasuje niezwykła ropucha. Ktoś musi ją pokonać, zanim wchłonie całą wieś.",
      "enabled": true,
      "locationId": "town",
      "availability": "level",
      "kind": "hunt",
      "minLevel": 5,
      "minWins": 0,
      "requires": [],
      "weight": 10,
      "limit": 1,
      "abandonable": true,
      "goal": {
        "objectives": [
          {
            "id": "toad",
            "label": "Niepospolita Ropucha Pucha",
            "enemyId": "puffer-toad",
            "ranks": [
              "uncommon"
            ],
            "count": 1,
            "freezeBonuses": true
          }
        ]
      },
      "rewards": [
        {
          "type": "generalPoints",
          "amount": 1
        }
      ]
    },
    {
      "id": "hunter",
      "name": "Łowca",
      "description": "Prawdziwy łowca poluje na to, co rzadkie.",
      "enabled": true,
      "locationId": "town",
      "availability": "level",
      "kind": "hunt",
      "minLevel": 7,
      "minWins": 0,
      "requires": [],
      "weight": 10,
      "limit": 1,
      "abandonable": true,
      "goal": {
        "objectives": [
          {
            "id": "rare",
            "label": "Rzadcy przeciwnicy",
            "ranks": [
              "rare"
            ],
            "count": 3
          }
        ]
      },
      "rewards": [
        {
          "type": "generalPoints",
          "amount": 1
        }
      ]
    },
    {
      "id": "boar-plague",
      "name": "Plaga dzików",
      "description": "Dziki niszczą pola. Potrzeba trzech silniejszych osobników z tą samą cechą, aby odstraszyć resztę.",
      "enabled": true,
      "locationId": "town",
      "availability": "random",
      "kind": "hunt",
      "minLevel": 3,
      "minWins": 0,
      "requires": [],
      "weight": 10,
      "limit": 1,
      "abandonable": true,
      "goal": {
        "objectives": [
          {
            "id": "boars",
            "label": "Niepospolite dziki z tą samą cechą",
            "enemyId": "boar",
            "ranks": [
              "uncommon"
            ],
            "count": 3,
            "freezeBonuses": true
          }
        ]
      },
      "rewards": [
        {
          "type": "exp",
          "amount": 150
        }
      ]
    },
    {
      "id": "blood-harvest",
      "name": "Krwawe żniwa",
      "description": "Bandyci, kultyści i inne dwunogie zagrożenia. Policz ich, nim policzą ciebie.",
      "enabled": true,
      "locationId": "town",
      "availability": "random",
      "kind": "hunt",
      "minLevel": 3,
      "minWins": 0,
      "requires": [],
      "weight": 10,
      "limit": 1,
      "abandonable": true,
      "goal": {
        "objectives": [
          {
            "id": "folk",
            "label": "Ludzie i humanoidzi",
            "kinds": [
              "human",
              "humanoid"
            ],
            "ranks": [
              "common",
              "uncommon",
              "rare"
            ],
            "count": 6
          }
        ]
      },
      "rewards": [
        {
          "type": "generalPoints",
          "amount": 1
        }
      ]
    },
    {
      "id": "beast-hunt",
      "name": "Łowy na bestie",
      "description": "Dzikie zwierzęta zagrażają podróżnym.",
      "enabled": true,
      "locationId": "town",
      "availability": "random",
      "kind": "hunt",
      "minLevel": 2,
      "minWins": 0,
      "requires": [],
      "weight": 10,
      "limit": 1,
      "abandonable": true,
      "goal": {
        "objectives": [
          {
            "id": "beasts",
            "label": "Bestie",
            "kinds": [
              "beast"
            ],
            "ranks": [
              "common",
              "uncommon",
              "rare"
            ],
            "count": 3
          }
        ]
      },
      "rewards": [
        {
          "type": "exp",
          "amount": 100
        }
      ]
    },
    {
      "id": "swamp-hunt",
      "name": "Bagienne łowy",
      "description": "Dwa zagrożenia kryją się w mule: drapieżny gad i wielka ropucha.",
      "enabled": true,
      "locationId": "town",
      "availability": "random",
      "kind": "hunt",
      "minLevel": 5,
      "minWins": 0,
      "requires": [],
      "weight": 10,
      "limit": 1,
      "abandonable": true,
      "goal": {
        "objectives": [
          {
            "id": "crocodile",
            "label": "Krokodyl",
            "enemyId": "crocodile",
            "ranks": [
              "common",
              "uncommon",
              "rare"
            ],
            "count": 1
          },
          {
            "id": "toad",
            "label": "Ropucha Pucha",
            "enemyId": "puffer-toad",
            "ranks": [
              "common",
              "uncommon",
              "rare"
            ],
            "count": 1
          }
        ]
      },
      "rewards": [
        {
          "type": "generalPoints",
          "amount": 1
        }
      ]
    },
    {
      "id": "holy-crusade",
      "name": "Święta krucjata",
      "description": "Nieumarli nie zaznają spoczynku, dopóki ktoś im go nie da.",
      "enabled": true,
      "locationId": "town",
      "availability": "random",
      "kind": "hunt",
      "minLevel": 3,
      "minWins": 0,
      "requires": [],
      "weight": 10,
      "limit": 1,
      "abandonable": true,
      "goal": {
        "objectives": [
          {
            "id": "undead",
            "label": "Nieumarli",
            "kinds": [
              "undead"
            ],
            "ranks": [
              "common",
              "uncommon",
              "rare"
            ],
            "count": 5
          }
        ]
      },
      "rewards": [
        {
          "type": "generalPoints",
          "amount": 1
        }
      ]
    },
    {
      "id": "great-hunt",
      "name": "Wielkie polowanie",
      "description": "Tylko rzadkie bestie są warte wielkiego polowania.",
      "enabled": true,
      "locationId": "town",
      "availability": "random",
      "kind": "hunt",
      "minLevel": 5,
      "minWins": 0,
      "requires": [],
      "weight": 10,
      "limit": 1,
      "abandonable": true,
      "goal": {
        "objectives": [
          {
            "id": "rare-beasts",
            "label": "Rzadkie bestie",
            "kinds": [
              "beast"
            ],
            "ranks": [
              "rare"
            ],
            "count": 3
          }
        ]
      },
      "rewards": [
        {
          "type": "subclassPoints",
          "amount": 1
        }
      ]
    },
    {
      "id": "minotaur-head",
      "name": "Głowa Minotaura",
      "description": "Rzadki Minotaur z dwiema niezwykłymi cechami to trofeum, o którym śpiewa się pieśni.",
      "enabled": true,
      "locationId": "town",
      "availability": "random",
      "kind": "hunt",
      "minLevel": 5,
      "minWins": 0,
      "requires": [],
      "weight": 10,
      "limit": 1,
      "abandonable": true,
      "goal": {
        "objectives": [
          {
            "id": "minotaur",
            "label": "Rzadki Minotaur z dwiema premiami",
            "enemyId": "minotaur",
            "ranks": [
              "rare"
            ],
            "count": 1,
            "freezeBonuses": true
          }
        ],
        "tracking": {
          "anyCategory": true,
          "chances": [
            30,
            45,
            60,
            80,
            95,
            100
          ]
        }
      },
      "rewards": [
        {
          "type": "generalPoints",
          "amount": 1
        },
        {
          "type": "exp",
          "amount": 75
        }
      ]
    },
    {
      "id": "rare-boar",
      "name": "Rzadki Dzik",
      "description": "Podobno w lasach żyje dzik większy od byka. Dowiedz się, czy to prawda.",
      "enabled": true,
      "locationId": "town",
      "availability": "random",
      "kind": "hunt",
      "minLevel": 3,
      "minWins": 0,
      "requires": [],
      "weight": 10,
      "limit": 1,
      "abandonable": true,
      "goal": {
        "objectives": [
          {
            "id": "boar",
            "label": "Rzadki Dzik z dwiema premiami",
            "enemyId": "boar",
            "ranks": [
              "rare"
            ],
            "count": 1,
            "freezeBonuses": true
          }
        ]
      },
      "rewards": [
        {
          "type": "exp",
          "amount": 100
        }
      ]
    }
  ],
  "questSettings": {
    "firstPoolWins": 3,
    "poolEveryWins": 3,
    "offerCount": 3,
    "maxActiveContracts": 1,
    "huntTrackChances": [
      35,
      50,
      60,
      80,
      95,
      100
    ],
    "huntForcedRanks": {
      "uncommon": 80,
      "rare": 20
    },
    "huntCategoryFour": true,
    "kindWeights": {
      "trial": 35,
      "hunt": 30,
      "delivery": 20
    }
  },
  "locations": [
    {
      "id": "menu",
      "name": "Menu główne",
      "description": "",
      "icon": "",
      "image": "",
      "type": "menu",
      "enabled": true
    },
    {
      "id": "town",
      "name": "Miasto",
      "description": "",
      "icon": "🏘️",
      "image": "",
      "type": "town",
      "enabled": true
    },
    {
      "id": "arena",
      "name": "Przygoda",
      "description": "",
      "icon": "⚔️",
      "image": "",
      "type": "arena",
      "enabled": true
    }
  ],
  "enemySettings": {
    "pathCount": 3,
    "kinds": [
      {
        "id": "human",
        "name": "Człowiek"
      },
      {
        "id": "humanoid",
        "name": "Humanoid"
      },
      {
        "id": "beast",
        "name": "Bestia"
      },
      {
        "id": "undead",
        "name": "Nieumarły"
      },
      {
        "id": "demon",
        "name": "Demon"
      },
      {
        "id": "monster",
        "name": "Monstrum"
      },
      {
        "id": "construct",
        "name": "Konstrukt"
      },
      {
        "id": "elemental",
        "name": "Żywiołak"
      }
    ],
    "ranks": [
      {
        "id": "common",
        "name": "Zwykły",
        "chance": 80,
        "rewardMultiplier": 1,
        "bonusCount": 0,
        "pool": "",
        "reserved": false
      },
      {
        "id": "uncommon",
        "name": "Niepospolity",
        "chance": 16,
        "rewardMultiplier": 1.25,
        "bonusCount": 1,
        "pool": "uncommon",
        "reserved": false
      },
      {
        "id": "rare",
        "name": "Rzadki",
        "chance": 4,
        "rewardMultiplier": 1.5,
        "bonusCount": 2,
        "pool": "rare",
        "reserved": false
      },
      {
        "id": "elite",
        "name": "Elitarny",
        "chance": 0,
        "rewardMultiplier": 1,
        "bonusCount": 0,
        "pool": "",
        "reserved": true
      },
      {
        "id": "boss",
        "name": "Boss",
        "chance": 0,
        "rewardMultiplier": 1,
        "bonusCount": 0,
        "pool": "",
        "reserved": true
      }
    ],
    "tags": [
      {
        "id": "goblin",
        "name": "Goblin"
      },
      {
        "id": "bandit",
        "name": "Bandyta"
      },
      {
        "id": "reptile",
        "name": "Gad"
      },
      {
        "id": "predator",
        "name": "Drapieżnik"
      },
      {
        "id": "cultist",
        "name": "Kultysta"
      },
      {
        "id": "orc",
        "name": "Ork"
      },
      {
        "id": "specter",
        "name": "Widmo"
      }
    ],
    "bonuses": [
      {
        "id": "uncommon/hpPercent",
        "pool": "uncommon",
        "stat": "hpPercent",
        "value": 15,
        "weight": 1
      },
      {
        "id": "uncommon/damagePercent",
        "pool": "uncommon",
        "stat": "damagePercent",
        "value": 10,
        "weight": 1
      },
      {
        "id": "uncommon/armor",
        "pool": "uncommon",
        "stat": "armor",
        "value": 3,
        "weight": 1
      },
      {
        "id": "uncommon/speed",
        "pool": "uncommon",
        "stat": "speed",
        "value": 0.25,
        "weight": 1
      },
      {
        "id": "uncommon/crit",
        "pool": "uncommon",
        "stat": "crit",
        "value": 5,
        "weight": 1
      },
      {
        "id": "uncommon/dodgeChance",
        "pool": "uncommon",
        "stat": "dodgeChance",
        "value": 10,
        "weight": 1
      },
      {
        "id": "uncommon/blockChance",
        "pool": "uncommon",
        "stat": "blockChance",
        "value": 10,
        "weight": 1
      },
      {
        "id": "uncommon/healOnHit",
        "pool": "uncommon",
        "stat": "healOnHit",
        "value": 2,
        "weight": 1
      },
      {
        "id": "uncommon/damageReflect",
        "pool": "uncommon",
        "stat": "damageReflect",
        "value": 3,
        "weight": 1
      },
      {
        "id": "uncommon/armorPenetration",
        "pool": "uncommon",
        "stat": "armorPenetration",
        "value": 3,
        "weight": 1
      },
      {
        "id": "rare/hpPercent",
        "pool": "rare",
        "stat": "hpPercent",
        "value": 25,
        "weight": 1
      },
      {
        "id": "rare/damagePercent",
        "pool": "rare",
        "stat": "damagePercent",
        "value": 15,
        "weight": 1
      },
      {
        "id": "rare/armor",
        "pool": "rare",
        "stat": "armor",
        "value": 3,
        "weight": 1
      },
      {
        "id": "rare/speed",
        "pool": "rare",
        "stat": "speed",
        "value": 0.45,
        "weight": 1
      },
      {
        "id": "rare/crit",
        "pool": "rare",
        "stat": "crit",
        "value": 10,
        "weight": 1
      },
      {
        "id": "rare/dodgeChance",
        "pool": "rare",
        "stat": "dodgeChance",
        "value": 10,
        "weight": 1
      },
      {
        "id": "rare/blockChance",
        "pool": "rare",
        "stat": "blockChance",
        "value": 15,
        "weight": 1
      },
      {
        "id": "rare/healOnHit",
        "pool": "rare",
        "stat": "healOnHit",
        "value": 3,
        "weight": 1
      },
      {
        "id": "rare/damageReflect",
        "pool": "rare",
        "stat": "damageReflect",
        "value": 5,
        "weight": 1
      },
      {
        "id": "rare/armorPenetration",
        "pool": "rare",
        "stat": "armorPenetration",
        "value": 5,
        "weight": 1
      },
      {
        "id": "rare/damageReduction",
        "pool": "rare",
        "stat": "damageReduction",
        "value": 8,
        "weight": 1
      }
    ]
  }
};
