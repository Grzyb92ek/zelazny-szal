// Katalog podklas i kół współdzielony przez grę i Game Designer Studio.
const skillCatalog = {
  "settings": {
    "general": {
      "startingPoints": 5,
      "pointsPerGrant": 1,
      "levelsPerGrant": 1
    },
    "subclass": {
      "startingPoints": 1,
      "pointsPerGrant": 1,
      "levelsPerGrant": 3
    },
    "generalWheelId": "general"
  },
  "subclasses": [
    {
      "id": "berserk",
      "classId": "barbarian",
      "name": "Berserk",
      "description": "",
      "image": "subclasses/berserk.png",
      "medallion": "",
      "enabled": true,
      "wheelId": "berserk",
      "modifiers": {},
      "effects": []
    }
  ],
  "wheels": [
    {
      "id": "berserk",
      "name": "Koło Berserka",
      "rings": [
        {
          "id": "inner",
          "radius": 150
        },
        {
          "id": "outer",
          "radius": 250
        }
      ],
      "nodes": [
        {
          "id": "zadza-krwi",
          "name": "Żądza krwi",
          "icon": "🩸",
          "description": "",
          "image": "",
          "cost": 1,
          "level": 1,
          "x": 0,
          "y": -150,
          "ringId": "inner",
          "requireMode": "all",
          "modifiers": {},
          "effects": [
            "berserk-zadza-krwi"
          ]
        },
        {
          "id": "krwawy-trans",
          "name": "Krwawy trans",
          "icon": "🫀",
          "description": "",
          "image": "",
          "cost": 1,
          "level": 1,
          "x": 0,
          "y": -250,
          "ringId": "outer",
          "requireMode": "all",
          "modifiers": {},
          "effects": [
            "krwawy-trans"
          ]
        },
        {
          "id": "berserkerski-szal",
          "name": "Berserkerski szał",
          "icon": "🔥",
          "description": "",
          "image": "",
          "cost": 1,
          "level": 1,
          "x": 150,
          "y": 0,
          "ringId": "inner",
          "requireMode": "all",
          "modifiers": {},
          "effects": [
            "berserkerski-szal"
          ]
        },
        {
          "id": "nieokielznana-furia",
          "name": "Nieokiełznana furia",
          "icon": "⚡",
          "description": "",
          "image": "",
          "cost": 1,
          "level": 1,
          "x": 250,
          "y": 0,
          "ringId": "outer",
          "requireMode": "all",
          "modifiers": {},
          "effects": [
            "nieokielznana-furia"
          ]
        },
        {
          "id": "brutalna-sila",
          "name": "Brutalna siła",
          "icon": "⚒",
          "description": "",
          "image": "",
          "cost": 1,
          "level": 1,
          "x": 0,
          "y": 150,
          "ringId": "inner",
          "requireMode": "all",
          "modifiers": {
            "dmg": 3,
            "armorPenetration": 2
          },
          "effects": []
        },
        {
          "id": "egzekutor",
          "name": "Egzekutor",
          "icon": "🪓",
          "description": "",
          "image": "",
          "cost": 1,
          "level": 1,
          "x": 0,
          "y": 250,
          "ringId": "outer",
          "requireMode": "all",
          "modifiers": {},
          "effects": [
            "egzekutor"
          ]
        },
        {
          "id": "pogarda-dla-bolu",
          "name": "Pogarda dla bólu",
          "icon": "🛡",
          "description": "",
          "image": "",
          "cost": 1,
          "level": 1,
          "x": -150,
          "y": 0,
          "ringId": "inner",
          "requireMode": "all",
          "modifiers": {},
          "effects": [
            "pogarda-dla-bolu"
          ]
        },
        {
          "id": "ostatni-szal",
          "name": "Ostatni szał",
          "icon": "💢",
          "description": "",
          "image": "",
          "cost": 1,
          "level": 1,
          "x": -250,
          "y": 0,
          "ringId": "outer",
          "requireMode": "all",
          "modifiers": {},
          "effects": [
            "ostatni-szal"
          ]
        },
        {
          "id": "sila-w-cierpieniu",
          "name": "Siła w cierpieniu",
          "icon": "⚒",
          "ringId": "inner",
          "x": 106,
          "y": -106,
          "cost": 1,
          "maxRank": 1,
          "level": 1,
          "requireMode": "all",
          "modifiers": {
            "attackDamageBonus": 30,
            "damageTaken": 10
          },
          "effects": [],
          "description": "",
          "image": "skills/berserk_strength_in_pain.png"
        },
        {
          "id": "krwawa-przemiana",
          "name": "Krwawa przemiana",
          "icon": "🩸",
          "ringId": "outer",
          "x": 177,
          "y": -177,
          "cost": 1,
          "maxRank": 1,
          "level": 1,
          "requireMode": "all",
          "modifiers": {},
          "effects": [
            "berserk-krwawa-przemiana"
          ],
          "description": "",
          "image": "skills/berserk_blood_conversion.png"
        },
        {
          "id": "okrzyk-bojowy",
          "name": "Okrzyk bojowy",
          "icon": "📣",
          "ringId": "inner",
          "x": 106,
          "y": 106,
          "cost": 1,
          "maxRank": 1,
          "level": 1,
          "requireMode": "all",
          "modifiers": {},
          "effects": [
            "berserk-okrzyk-bojowy"
          ],
          "description": "",
          "image": "skills/berserk_cry_icon.png"
        },
        {
          "id": "rage",
          "name": "Rage",
          "icon": "🔥",
          "ringId": "inner",
          "x": -106,
          "y": 106,
          "cost": 1,
          "maxRank": 1,
          "level": 1,
          "requireMode": "all",
          "modifiers": {},
          "effects": [
            "berserk-rage"
          ],
          "description": "",
          "image": "skills/berserk_rage_icon.png"
        },
        {
          "id": "wielki-gniew",
          "name": "Wielki gniew",
          "icon": "💥",
          "ringId": "outer",
          "x": -177,
          "y": 177,
          "cost": 1,
          "maxRank": 1,
          "level": 1,
          "requireMode": "all",
          "modifiers": {},
          "effects": [
            "berserk-wielki-gniew-1",
            "berserk-wielki-gniew-2"
          ],
          "description": "",
          "image": "skills/berserk_great_wrath.png"
        }
      ],
      "links": [
        {
          "from": "center",
          "to": "zadza-krwi"
        },
        {
          "from": "zadza-krwi",
          "to": "krwawy-trans"
        },
        {
          "from": "center",
          "to": "berserkerski-szal"
        },
        {
          "from": "berserkerski-szal",
          "to": "nieokielznana-furia"
        },
        {
          "from": "center",
          "to": "brutalna-sila"
        },
        {
          "from": "brutalna-sila",
          "to": "egzekutor"
        },
        {
          "from": "center",
          "to": "pogarda-dla-bolu"
        },
        {
          "from": "pogarda-dla-bolu",
          "to": "ostatni-szal"
        },
        {
          "from": "center",
          "to": "sila-w-cierpieniu"
        },
        {
          "from": "sila-w-cierpieniu",
          "to": "krwawa-przemiana"
        },
        {
          "from": "center",
          "to": "okrzyk-bojowy"
        },
        {
          "from": "center",
          "to": "rage"
        },
        {
          "from": "rage",
          "to": "wielki-gniew"
        }
      ]
    },
    {
      "id": "general",
      "name": "Koło ogólne",
      "rings": [
        {
          "id": "inner",
          "radius": 140
        },
        {
          "id": "middle",
          "radius": 270
        },
        {
          "id": "outer",
          "radius": 415
        }
      ],
      "nodes": [
        {
          "id": "og-brutalnosc",
          "name": "Brutalność",
          "maxRank": 3,
          "modifiers": {
            "dmg": 1
          },
          "effects": [],
          "icon": "⚔",
          "description": "",
          "image": "",
          "cost": 1,
          "level": 1,
          "requireMode": "any",
          "ringId": "inner",
          "x": 0,
          "y": -140
        },
        {
          "id": "og-zwinnosc",
          "name": "Zwinność",
          "maxRank": 3,
          "modifiers": {
            "speed": 0.05
          },
          "effects": [],
          "icon": "ϟ",
          "description": "",
          "image": "",
          "cost": 1,
          "level": 1,
          "requireMode": "any",
          "ringId": "inner",
          "x": 121,
          "y": -70
        },
        {
          "id": "og-celnosc",
          "name": "Celność",
          "maxRank": 3,
          "modifiers": {
            "crit": 1
          },
          "effects": [],
          "icon": "◎",
          "description": "",
          "image": "",
          "cost": 1,
          "level": 1,
          "requireMode": "any",
          "ringId": "inner",
          "x": 121,
          "y": 70
        },
        {
          "id": "og-hart-ciala",
          "name": "Hart ciała",
          "maxRank": 3,
          "modifiers": {
            "hp": 6
          },
          "effects": [],
          "icon": "♥",
          "description": "",
          "image": "",
          "cost": 1,
          "level": 1,
          "requireMode": "any",
          "ringId": "inner",
          "x": 0,
          "y": 140
        },
        {
          "id": "og-wytrzymalosc",
          "name": "Wytrzymałość",
          "maxRank": 3,
          "modifiers": {
            "armor": 1
          },
          "effects": [],
          "icon": "⬟",
          "description": "",
          "image": "",
          "cost": 1,
          "level": 1,
          "requireMode": "any",
          "ringId": "inner",
          "x": -121,
          "y": 70
        },
        {
          "id": "og-chciwosc",
          "name": "Chciwość",
          "maxRank": 3,
          "modifiers": {
            "goldBonus": 1
          },
          "effects": [],
          "icon": "◆",
          "description": "",
          "image": "",
          "cost": 1,
          "level": 1,
          "requireMode": "any",
          "ringId": "inner",
          "x": -121,
          "y": -70
        },
        {
          "id": "og-przebijajace-ciosy",
          "name": "Przebijające ciosy",
          "maxRank": 1,
          "modifiers": {
            "armorPenetration": 2
          },
          "effects": [],
          "icon": "⚔",
          "description": "",
          "image": "",
          "cost": 1,
          "level": 1,
          "requireMode": "any",
          "ringId": "middle",
          "x": -61,
          "y": -263
        },
        {
          "id": "og-miazdzacy-cios",
          "name": "Miażdżący cios",
          "maxRank": 2,
          "modifiers": {},
          "effects": [
            "og-miazdzacy-cios-efekt"
          ],
          "icon": "⚔",
          "description": "",
          "image": "",
          "cost": 1,
          "level": 1,
          "requireMode": "any",
          "ringId": "middle",
          "x": 61,
          "y": -263
        },
        {
          "id": "og-blyskawiczne-uderzenie",
          "name": "Błyskawiczne uderzenie",
          "maxRank": 2,
          "modifiers": {},
          "effects": [
            "og-blyskawiczne-uderzenie-efekt"
          ],
          "icon": "ϟ",
          "description": "",
          "image": "",
          "cost": 1,
          "level": 1,
          "requireMode": "any",
          "ringId": "middle",
          "x": 197,
          "y": -184
        },
        {
          "id": "og-instynkt",
          "name": "Instynkt",
          "maxRank": 5,
          "modifiers": {
            "dodgeChance": 2
          },
          "effects": [],
          "icon": "ϟ",
          "description": "",
          "image": "",
          "cost": 1,
          "level": 1,
          "requireMode": "any",
          "ringId": "middle",
          "x": 258,
          "y": -79
        },
        {
          "id": "og-skupienie",
          "name": "Skupienie",
          "maxRank": 1,
          "modifiers": {},
          "effects": [
            "og-skupienie-efekt"
          ],
          "icon": "◎",
          "description": "",
          "image": "",
          "cost": 1,
          "level": 1,
          "requireMode": "any",
          "ringId": "middle",
          "x": 258,
          "y": 79
        },
        {
          "id": "og-zabojcza-precyzja",
          "name": "Zabójcza precyzja",
          "maxRank": 3,
          "modifiers": {
            "critD": 10
          },
          "effects": [],
          "icon": "◎",
          "description": "",
          "image": "",
          "cost": 1,
          "level": 1,
          "requireMode": "any",
          "ringId": "middle",
          "x": 197,
          "y": 184
        },
        {
          "id": "og-zadza-krwi",
          "name": "Żądza krwi",
          "maxRank": 2,
          "modifiers": {
            "healOnHit": 1
          },
          "effects": [],
          "icon": "♥",
          "description": "",
          "image": "",
          "cost": 1,
          "level": 1,
          "requireMode": "any",
          "ringId": "middle",
          "x": 61,
          "y": 263
        },
        {
          "id": "og-odnowa",
          "name": "Odnowa",
          "maxRank": 3,
          "modifiers": {
            "regen": 3
          },
          "effects": [],
          "icon": "♥",
          "description": "",
          "image": "",
          "cost": 1,
          "level": 1,
          "requireMode": "any",
          "ringId": "middle",
          "x": -61,
          "y": 263
        },
        {
          "id": "og-garda",
          "name": "Garda",
          "maxRank": 3,
          "modifiers": {
            "blockChance": 3
          },
          "effects": [],
          "icon": "⬟",
          "description": "",
          "image": "",
          "cost": 1,
          "level": 1,
          "requireMode": "any",
          "ringId": "middle",
          "x": -197,
          "y": 184
        },
        {
          "id": "og-ciernie",
          "name": "Ciernie",
          "maxRank": 3,
          "modifiers": {
            "damageReflect": 1
          },
          "effects": [],
          "icon": "⬟",
          "description": "",
          "image": "",
          "cost": 1,
          "level": 1,
          "requireMode": "any",
          "ringId": "middle",
          "x": -258,
          "y": 79
        },
        {
          "id": "og-szczescie-hazardzisty",
          "name": "Szczęście hazardzisty",
          "maxRank": 2,
          "modifiers": {},
          "effects": [
            "og-szczescie-hazardzisty-efekt"
          ],
          "icon": "◆",
          "description": "",
          "image": "",
          "cost": 1,
          "level": 1,
          "requireMode": "any",
          "ringId": "middle",
          "x": -258,
          "y": -79
        },
        {
          "id": "og-targowanie",
          "name": "Targowanie",
          "maxRank": 1,
          "modifiers": {
            "shopDiscount": 10
          },
          "effects": [],
          "icon": "◆",
          "description": "",
          "image": "",
          "cost": 1,
          "level": 1,
          "requireMode": "any",
          "ringId": "middle",
          "x": -197,
          "y": -184
        },
        {
          "id": "og-rozbrojenie",
          "name": "Rozbrojenie",
          "maxRank": 1,
          "modifiers": {},
          "effects": [
            "og-rozbrojenie-efekt"
          ],
          "icon": "⚔",
          "description": "",
          "image": "",
          "cost": 1,
          "level": 1,
          "requireMode": "any",
          "ringId": "outer",
          "x": 93,
          "y": -404
        },
        {
          "id": "og-brutalna-egzekucja",
          "name": "Brutalna egzekucja",
          "maxRank": 1,
          "modifiers": {},
          "effects": [
            "og-brutalna-egzekucja-efekt"
          ],
          "icon": "⚔",
          "description": "",
          "image": "",
          "cost": 1,
          "level": 1,
          "requireMode": "any",
          "ringId": "outer",
          "x": -93,
          "y": -404
        },
        {
          "id": "og-natarcie",
          "name": "Natarcie",
          "maxRank": 1,
          "modifiers": {},
          "effects": [
            "og-natarcie-efekt"
          ],
          "icon": "ϟ",
          "description": "",
          "image": "",
          "cost": 1,
          "level": 1,
          "requireMode": "any",
          "ringId": "outer",
          "x": 304,
          "y": -283
        },
        {
          "id": "og-kontratak",
          "name": "Kontratak",
          "maxRank": 1,
          "modifiers": {},
          "effects": [
            "og-kontratak-efekt"
          ],
          "icon": "ϟ",
          "description": "",
          "image": "",
          "cost": 1,
          "level": 1,
          "requireMode": "any",
          "ringId": "outer",
          "x": 397,
          "y": -121
        },
        {
          "id": "og-zabojcza-seria",
          "name": "Zabójcza seria",
          "maxRank": 1,
          "modifiers": {},
          "effects": [
            "og-zabojcza-seria-efekt"
          ],
          "icon": "◎",
          "description": "",
          "image": "",
          "cost": 1,
          "level": 1,
          "requireMode": "any",
          "ringId": "outer",
          "x": 397,
          "y": 121
        },
        {
          "id": "og-bezwzglednosc",
          "name": "Bezwzględność",
          "maxRank": 2,
          "modifiers": {},
          "effects": [
            "og-bezwzglednosc-efekt"
          ],
          "icon": "◎",
          "description": "",
          "image": "",
          "cost": 1,
          "level": 1,
          "requireMode": "any",
          "ringId": "outer",
          "x": 304,
          "y": 283
        },
        {
          "id": "og-silny-organizm",
          "name": "Silny organizm",
          "maxRank": 3,
          "modifiers": {
            "maxHpPercent": 5
          },
          "effects": [],
          "icon": "♥",
          "description": "",
          "image": "",
          "cost": 1,
          "level": 1,
          "requireMode": "any",
          "ringId": "outer",
          "x": -93,
          "y": 404
        },
        {
          "id": "og-przetrwanie",
          "name": "Przetrwanie",
          "maxRank": 1,
          "modifiers": {},
          "effects": [
            "og-przetrwanie-efekt"
          ],
          "icon": "♥",
          "description": "",
          "image": "",
          "cost": 1,
          "level": 1,
          "requireMode": "any",
          "ringId": "outer",
          "x": 93,
          "y": 404
        },
        {
          "id": "og-nieustepliwosc",
          "name": "Nieustępliwość",
          "maxRank": 1,
          "modifiers": {},
          "effects": [
            "og-nieustepliwosc-efekt"
          ],
          "icon": "⬟",
          "description": "",
          "image": "",
          "cost": 1,
          "level": 1,
          "requireMode": "any",
          "ringId": "outer",
          "x": -304,
          "y": 283
        },
        {
          "id": "og-hartowana-stal",
          "name": "Hartowana stal",
          "maxRank": 1,
          "modifiers": {},
          "effects": [
            "og-hartowana-stal-efekt"
          ],
          "icon": "⬟",
          "description": "",
          "image": "",
          "cost": 1,
          "level": 1,
          "requireMode": "any",
          "ringId": "outer",
          "x": -397,
          "y": 121
        },
        {
          "id": "og-kupiecki-instynkt",
          "name": "Kupiecki instynkt",
          "maxRank": 1,
          "modifiers": {
            "shopRerolls": 1
          },
          "effects": [],
          "icon": "◆",
          "description": "",
          "image": "",
          "cost": 1,
          "level": 1,
          "requireMode": "any",
          "ringId": "outer",
          "x": -304,
          "y": -283
        },
        {
          "id": "og-odsetki",
          "name": "Odsetki",
          "maxRank": 1,
          "modifiers": {},
          "effects": [
            "og-odsetki-efekt"
          ],
          "icon": "◆",
          "description": "",
          "image": "",
          "cost": 1,
          "level": 1,
          "requireMode": "any",
          "ringId": "outer",
          "x": -397,
          "y": -121
        },
        {
          "id": "og-bojowy-rytm",
          "name": "Bojowy rytm",
          "maxRank": 1,
          "modifiers": {},
          "effects": [
            "og-bojowy-rytm-efekt"
          ],
          "icon": "ϟ",
          "description": "",
          "image": "",
          "cost": 1,
          "level": 1,
          "requireMode": "any",
          "ringId": "outer",
          "x": 207,
          "y": -359
        },
        {
          "id": "og-taniec-ostrzy",
          "name": "Taniec ostrzy",
          "maxRank": 1,
          "modifiers": {},
          "effects": [
            "og-taniec-ostrzy-efekt"
          ],
          "icon": "◎",
          "description": "",
          "image": "",
          "cost": 1,
          "level": 1,
          "requireMode": "any",
          "ringId": "outer",
          "x": 415,
          "y": 0
        },
        {
          "id": "og-krwawa-precyzja",
          "name": "Krwawa precyzja",
          "maxRank": 2,
          "modifiers": {},
          "effects": [
            "og-krwawa-precyzja-efekt"
          ],
          "icon": "♥",
          "description": "",
          "image": "",
          "cost": 1,
          "level": 1,
          "requireMode": "any",
          "ringId": "outer",
          "x": 207,
          "y": 359
        },
        {
          "id": "og-obrona-zycia",
          "name": "Obrona życia",
          "maxRank": 3,
          "modifiers": {},
          "effects": [
            "og-obrona-zycia-efekt"
          ],
          "icon": "⬟",
          "description": "",
          "image": "",
          "cost": 1,
          "level": 1,
          "requireMode": "any",
          "ringId": "outer",
          "x": -208,
          "y": 359
        },
        {
          "id": "og-zlota-zbroja",
          "name": "Złota zbroja",
          "maxRank": 1,
          "modifiers": {},
          "effects": [
            "og-zlota-zbroja-efekt"
          ],
          "icon": "◆",
          "description": "",
          "image": "",
          "cost": 1,
          "level": 1,
          "requireMode": "any",
          "ringId": "outer",
          "x": -415,
          "y": 0
        },
        {
          "id": "og-najemnik",
          "name": "Najemnik",
          "maxRank": 1,
          "modifiers": {},
          "effects": [
            "og-najemnik-efekt"
          ],
          "icon": "⚔",
          "description": "",
          "image": "",
          "cost": 1,
          "level": 1,
          "requireMode": "any",
          "ringId": "outer",
          "x": -208,
          "y": -359
        }
      ],
      "links": [
        {
          "from": "center",
          "to": "og-brutalnosc"
        },
        {
          "from": "og-brutalnosc",
          "to": "og-przebijajace-ciosy"
        },
        {
          "from": "og-przebijajace-ciosy",
          "to": "og-brutalnosc"
        },
        {
          "from": "og-brutalnosc",
          "to": "og-miazdzacy-cios"
        },
        {
          "from": "og-miazdzacy-cios",
          "to": "og-brutalnosc"
        },
        {
          "from": "center",
          "to": "og-zwinnosc"
        },
        {
          "from": "og-zwinnosc",
          "to": "og-blyskawiczne-uderzenie"
        },
        {
          "from": "og-blyskawiczne-uderzenie",
          "to": "og-zwinnosc"
        },
        {
          "from": "og-zwinnosc",
          "to": "og-instynkt"
        },
        {
          "from": "og-instynkt",
          "to": "og-zwinnosc"
        },
        {
          "from": "center",
          "to": "og-celnosc"
        },
        {
          "from": "og-celnosc",
          "to": "og-skupienie"
        },
        {
          "from": "og-skupienie",
          "to": "og-celnosc"
        },
        {
          "from": "og-celnosc",
          "to": "og-zabojcza-precyzja"
        },
        {
          "from": "og-zabojcza-precyzja",
          "to": "og-celnosc"
        },
        {
          "from": "center",
          "to": "og-hart-ciala"
        },
        {
          "from": "og-hart-ciala",
          "to": "og-zadza-krwi"
        },
        {
          "from": "og-zadza-krwi",
          "to": "og-hart-ciala"
        },
        {
          "from": "og-hart-ciala",
          "to": "og-odnowa"
        },
        {
          "from": "og-odnowa",
          "to": "og-hart-ciala"
        },
        {
          "from": "center",
          "to": "og-wytrzymalosc"
        },
        {
          "from": "og-wytrzymalosc",
          "to": "og-garda"
        },
        {
          "from": "og-garda",
          "to": "og-wytrzymalosc"
        },
        {
          "from": "og-wytrzymalosc",
          "to": "og-ciernie"
        },
        {
          "from": "og-ciernie",
          "to": "og-wytrzymalosc"
        },
        {
          "from": "center",
          "to": "og-chciwosc"
        },
        {
          "from": "og-chciwosc",
          "to": "og-szczescie-hazardzisty"
        },
        {
          "from": "og-szczescie-hazardzisty",
          "to": "og-chciwosc"
        },
        {
          "from": "og-chciwosc",
          "to": "og-targowanie"
        },
        {
          "from": "og-targowanie",
          "to": "og-chciwosc"
        },
        {
          "from": "og-miazdzacy-cios",
          "to": "og-blyskawiczne-uderzenie"
        },
        {
          "from": "og-blyskawiczne-uderzenie",
          "to": "og-miazdzacy-cios"
        },
        {
          "from": "og-instynkt",
          "to": "og-skupienie"
        },
        {
          "from": "og-skupienie",
          "to": "og-instynkt"
        },
        {
          "from": "og-zabojcza-precyzja",
          "to": "og-zadza-krwi"
        },
        {
          "from": "og-zadza-krwi",
          "to": "og-zabojcza-precyzja"
        },
        {
          "from": "og-odnowa",
          "to": "og-garda"
        },
        {
          "from": "og-garda",
          "to": "og-odnowa"
        },
        {
          "from": "og-targowanie",
          "to": "og-przebijajace-ciosy"
        },
        {
          "from": "og-przebijajace-ciosy",
          "to": "og-targowanie"
        },
        {
          "from": "og-przebijajace-ciosy",
          "to": "og-brutalna-egzekucja"
        },
        {
          "from": "og-brutalna-egzekucja",
          "to": "og-przebijajace-ciosy"
        },
        {
          "from": "og-miazdzacy-cios",
          "to": "og-rozbrojenie"
        },
        {
          "from": "og-rozbrojenie",
          "to": "og-miazdzacy-cios"
        },
        {
          "from": "og-blyskawiczne-uderzenie",
          "to": "og-natarcie"
        },
        {
          "from": "og-natarcie",
          "to": "og-blyskawiczne-uderzenie"
        },
        {
          "from": "og-instynkt",
          "to": "og-kontratak"
        },
        {
          "from": "og-kontratak",
          "to": "og-instynkt"
        },
        {
          "from": "og-skupienie",
          "to": "og-zabojcza-seria"
        },
        {
          "from": "og-zabojcza-seria",
          "to": "og-skupienie"
        },
        {
          "from": "og-zabojcza-precyzja",
          "to": "og-bezwzglednosc"
        },
        {
          "from": "og-bezwzglednosc",
          "to": "og-zabojcza-precyzja"
        },
        {
          "from": "og-zadza-krwi",
          "to": "og-przetrwanie"
        },
        {
          "from": "og-przetrwanie",
          "to": "og-zadza-krwi"
        },
        {
          "from": "og-odnowa",
          "to": "og-silny-organizm"
        },
        {
          "from": "og-silny-organizm",
          "to": "og-odnowa"
        },
        {
          "from": "og-garda",
          "to": "og-nieustepliwosc"
        },
        {
          "from": "og-nieustepliwosc",
          "to": "og-garda"
        },
        {
          "from": "og-ciernie",
          "to": "og-hartowana-stal"
        },
        {
          "from": "og-hartowana-stal",
          "to": "og-ciernie"
        },
        {
          "from": "og-szczescie-hazardzisty",
          "to": "og-odsetki"
        },
        {
          "from": "og-odsetki",
          "to": "og-szczescie-hazardzisty"
        },
        {
          "from": "og-targowanie",
          "to": "og-kupiecki-instynkt"
        },
        {
          "from": "og-kupiecki-instynkt",
          "to": "og-targowanie"
        },
        {
          "from": "og-brutalna-egzekucja",
          "to": "og-rozbrojenie"
        },
        {
          "from": "og-rozbrojenie",
          "to": "og-brutalna-egzekucja"
        },
        {
          "from": "og-natarcie",
          "to": "og-kontratak"
        },
        {
          "from": "og-kontratak",
          "to": "og-natarcie"
        },
        {
          "from": "og-zabojcza-seria",
          "to": "og-bezwzglednosc"
        },
        {
          "from": "og-bezwzglednosc",
          "to": "og-zabojcza-seria"
        },
        {
          "from": "og-przetrwanie",
          "to": "og-silny-organizm"
        },
        {
          "from": "og-silny-organizm",
          "to": "og-przetrwanie"
        },
        {
          "from": "og-nieustepliwosc",
          "to": "og-hartowana-stal"
        },
        {
          "from": "og-hartowana-stal",
          "to": "og-nieustepliwosc"
        },
        {
          "from": "og-odsetki",
          "to": "og-kupiecki-instynkt"
        },
        {
          "from": "og-kupiecki-instynkt",
          "to": "og-odsetki"
        },
        {
          "from": "og-rozbrojenie",
          "to": "og-bojowy-rytm"
        },
        {
          "from": "og-bojowy-rytm",
          "to": "og-rozbrojenie"
        },
        {
          "from": "og-bojowy-rytm",
          "to": "og-natarcie"
        },
        {
          "from": "og-natarcie",
          "to": "og-bojowy-rytm"
        },
        {
          "from": "og-kontratak",
          "to": "og-taniec-ostrzy"
        },
        {
          "from": "og-taniec-ostrzy",
          "to": "og-kontratak"
        },
        {
          "from": "og-taniec-ostrzy",
          "to": "og-zabojcza-seria"
        },
        {
          "from": "og-zabojcza-seria",
          "to": "og-taniec-ostrzy"
        },
        {
          "from": "og-bezwzglednosc",
          "to": "og-krwawa-precyzja"
        },
        {
          "from": "og-krwawa-precyzja",
          "to": "og-bezwzglednosc"
        },
        {
          "from": "og-krwawa-precyzja",
          "to": "og-przetrwanie"
        },
        {
          "from": "og-przetrwanie",
          "to": "og-krwawa-precyzja"
        },
        {
          "from": "og-silny-organizm",
          "to": "og-obrona-zycia"
        },
        {
          "from": "og-obrona-zycia",
          "to": "og-silny-organizm"
        },
        {
          "from": "og-obrona-zycia",
          "to": "og-nieustepliwosc"
        },
        {
          "from": "og-nieustepliwosc",
          "to": "og-obrona-zycia"
        },
        {
          "from": "og-hartowana-stal",
          "to": "og-zlota-zbroja"
        },
        {
          "from": "og-zlota-zbroja",
          "to": "og-hartowana-stal"
        },
        {
          "from": "og-zlota-zbroja",
          "to": "og-odsetki"
        },
        {
          "from": "og-odsetki",
          "to": "og-zlota-zbroja"
        },
        {
          "from": "og-kupiecki-instynkt",
          "to": "og-najemnik"
        },
        {
          "from": "og-najemnik",
          "to": "og-kupiecki-instynkt"
        },
        {
          "from": "og-najemnik",
          "to": "og-brutalna-egzekucja"
        },
        {
          "from": "og-brutalna-egzekucja",
          "to": "og-najemnik"
        }
      ]
    }
  ]
};
