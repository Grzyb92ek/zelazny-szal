// Ustawienia zasobów współdzielone przez grę i Asset Studio.
const assetCatalog = {
  "metadata": {},
  "profiles": {},
  "icons": {
    "ui:gameTitle": "ui/logo_swords.png"
  },
  "animations": [
    {
      "frameHeight": 256,
      "path": "effects/berserk_battle_cry.png",
      "fps": 13,
      "columns": 4,
      "frameWidth": 256,
      "state": "battleCry",
      "first": 0,
      "last": 7,
      "loop": false,
      "target": "subclass:berserk",
      "rows": 2
    },
    {
      "frameHeight": 256,
      "path": "effects/berserk_rage_aura.png",
      "fps": 18,
      "columns": 4,
      "frameWidth": 256,
      "state": "rage",
      "first": 0,
      "last": 7,
      "loop": false,
      "target": "subclass:berserk",
      "rows": 2
    }
  ]
};
