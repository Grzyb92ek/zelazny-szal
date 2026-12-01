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
      "spawnChance": 10,
      "locationId": "arena",
      "kind": "monster",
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
      "name": "Zdobądź 3. poziom",
      "description": "",
      "level": 3,
      "gold": 10,
      "enabled": true,
      "locationId": "town"
    }
  ],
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
