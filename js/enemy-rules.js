// Reguły przeciwników: klasyfikacja (rodzaj, ranga, znaczniki), losowe rzadkości i wspólny generator wariantów.
// Moduł nie ma zależności od DOM ani od stanu gry. Używają go gra, Simulation Studio i Game Designer Studio (CLI),
// więc losowanie i premie są liczone w jednym miejscu. Ustawienia pochodzą z worldCatalog.enemySettings (GDS).
const enemyKindIds = ["human","humanoid","beast","undead","demon","monster","construct","elemental"];
const enemyRankIds = ["common","uncommon","rare","elite","boss"];
// Rangi zarezerwowane nie biorą udziału w naturalnym losowaniu i nie mają jeszcze własnych mechanik.
const enemyReservedRanks = ["elite","boss"];
// Statystyki, które rzadkość może dodać przeciwnikowi. Pole value z ustawień to wartość premii.
const enemyBonusStats = {
  hpPercent:{label:"Maks. HP",unit:"%",field:"hp"},
  damagePercent:{label:"Obrażenia",unit:"%",field:"damage"},
  armor:{label:"Pancerz",unit:"",field:"armor"},
  speed:{label:"Szybkość",unit:"",field:"speed"},
  crit:{label:"Szansa na krytyk",unit:" p.p.",field:"crit",limit:"crit"},
  dodgeChance:{label:"Szansa na unik",unit:" p.p.",field:"dodgeChance",limit:"dodgeChance"},
  blockChance:{label:"Szansa na blok",unit:" p.p.",field:"blockChance",limit:"blockChance"},
  healOnHit:{label:"HP przy trafieniu",unit:"",field:"healOnHit"},
  damageReflect:{label:"Odbicie obrażeń",unit:"",field:"damageReflect"},
  armorPenetration:{label:"Przebicie pancerza",unit:"",field:"armorPenetration"},
  damageReduction:{label:"Redukcja obrażeń",unit:" p.p.",field:"damageReduction",limit:"damageReduction"}
};
const enemyDefaultLimits = {crit:100,damageReduction:100,dodgeChance:75,blockChance:75};

const defaultEnemySettings = {
  pathCount:3,
  kinds:[
    {id:"human",name:"Człowiek"},{id:"humanoid",name:"Humanoid"},{id:"beast",name:"Bestia"},{id:"undead",name:"Nieumarły"},
    {id:"demon",name:"Demon"},{id:"monster",name:"Monstrum"},{id:"construct",name:"Konstrukt"},{id:"elemental",name:"Żywiołak"}
  ],
  ranks:[
    {id:"common",name:"Zwykły",chance:80,rewardMultiplier:1,bonusCount:0,pool:"",reserved:false},
    {id:"uncommon",name:"Niepospolity",chance:16,rewardMultiplier:1.25,bonusCount:1,pool:"uncommon",reserved:false},
    {id:"rare",name:"Rzadki",chance:4,rewardMultiplier:1.5,bonusCount:2,pool:"rare",reserved:false},
    {id:"elite",name:"Elitarny",chance:0,rewardMultiplier:1,bonusCount:0,pool:"",reserved:true},
    {id:"boss",name:"Boss",chance:0,rewardMultiplier:1,bonusCount:0,pool:"",reserved:true}
  ],
  tags:[
    {id:"goblin",name:"Goblin"},{id:"bandit",name:"Bandyta"},{id:"reptile",name:"Gad"},{id:"predator",name:"Drapieżnik"}
  ],
  bonuses:[
    ...[["hpPercent",15],["damagePercent",10],["armor",3],["speed",.25],["crit",5],["dodgeChance",10],["blockChance",10],
      ["healOnHit",2],["damageReflect",3],["armorPenetration",3]].map(([stat,value])=>({id:"uncommon/"+stat,pool:"uncommon",stat,value,weight:1})),
    ...[["hpPercent",25],["damagePercent",15],["armor",3],["speed",.45],["crit",10],["dodgeChance",10],["blockChance",15],
      ["healOnHit",3],["damageReflect",5],["armorPenetration",5],["damageReduction",8]].map(([stat,value])=>({id:"rare/"+stat,pool:"rare",stat,value,weight:1}))
  ]
};

function enemySettingsOf(catalog){
  const settings=catalog?.enemySettings??defaultEnemySettings;
  return settings;
}
function enemyRankOf(settings,id){
  return settings.ranks.find(rank=>rank.id===id)??settings.ranks.find(rank=>rank.id==="common")??settings.ranks[0];
}
function enemyKindOf(settings,id){return settings.kinds.find(kind=>kind.id===id)}
function enemyTagsOf(settings,enemy){
  return (enemy.tags??[]).map(id=>settings.tags.find(tag=>tag.id===id)??{id,name:id});
}
// Rangi biorące udział w losowaniu: niezarezerwowane i z dodatnią szansą.
function naturalEnemyRanks(settings){
  return settings.ranks.filter(rank=>!rank.reserved&&rank.chance>0);
}
// Jeden rzut rzadkości: szanse są normalizowane do sumy wszystkich rang naturalnych (domyślnie 80/16/4).
function rollEnemyRank(settings,random){
  const ranks=naturalEnemyRanks(settings);
  const total=ranks.reduce((sum,rank)=>sum+rank.chance,0);
  if(!ranks.length||total<=0)return enemyRankOf(settings,"common").id;
  let roll=random()*total;
  for(const rank of ranks){
    if(roll<rank.chance)return rank.id;
    roll-=rank.chance;
  }
  return ranks[ranks.length-1].id;
}

// Premia ma realny efekt, dopóki statystyka nie osiągnęła limitu silnika.
function enemyBonusUseful(enemy,stat,limits=enemyDefaultLimits){
  const info=enemyBonusStats[stat];
  if(!info)return false;
  if(stat==="damagePercent")return enemy.damage>0;
  if(info.limit)return (enemy[info.field]??0)<limits[info.limit];
  return true;
}
function enemyBonusPool(settings,rank){
  const id=typeof rank==="string"?rank:rank.id;
  const definition=enemyRankOf(settings,id);
  return definition.pool?settings.bonuses.filter(row=>row.pool===definition.pool&&row.weight>0):[];
}
// Losuje bonusCount różnych statystyk z puli rangi (wagi z ustawień, bez powtórzeń, bez premii bez efektu).
function rollEnemyBonuses(settings,rankId,enemy,random,limits=enemyDefaultLimits){
  const rank=enemyRankOf(settings,rankId);
  const candidates=enemyBonusPool(settings,rank).filter(row=>enemyBonusUseful(enemy,row.stat,limits));
  const chosen=[];
  for(let n=0;n<(rank.bonusCount??0)&&candidates.length;n++){
    const total=candidates.reduce((sum,row)=>sum+row.weight,0);
    let roll=random()*total,index=0;
    for(;index<candidates.length-1;index++){
      if(roll<candidates[index].weight)break;
      roll-=candidates[index].weight;
    }
    const [row]=candidates.splice(index,1);
    chosen.push({stat:row.stat,value:row.value});
  }
  return chosen;
}
// Konkretne premie zleconą z zewnątrz (np. przez przyszłe questy): tekst z nazwą statystyki albo {stat,value}.
function resolveEnemyBonuses(settings,rankId,specs=[]){
  const rank=enemyRankOf(settings,rankId);
  const seen=new Set();
  return specs.map(spec=>{
    const stat=typeof spec==="string"?spec:spec.stat;
    if(!enemyBonusStats[stat]||seen.has(stat))throw new Error("Nieprawidłowa lub powtórzona premia przeciwnika: "+stat);
    seen.add(stat);
    const value=typeof spec==="object"&&Number.isFinite(spec.value)?spec.value:
      settings.bonuses.find(row=>row.pool===rank.pool&&row.stat===stat)?.value;
    if(!Number.isFinite(value))throw new Error("Brak wartości premii "+stat+" dla rangi "+rank.id+".");
    return {stat,value};
  });
}
// Premie nakładane są na przeciwnika po skalowaniu rundą; zwracana jest kopia, katalog zostaje nietknięty.
function applyEnemyBonuses(enemy,bonuses,limits=enemyDefaultLimits){
  const result={...enemy};
  for(const {stat,value} of bonuses){
    const info=enemyBonusStats[stat];
    if(!info)continue;
    if(stat==="hpPercent")result.hp=Math.floor(result.hp*(1+value/100));
    else if(stat==="damagePercent")result.damage=Math.ceil(result.damage*(1+value/100));
    else if(stat==="armorPenetration")result.armorPenetration=Math.round((enemyBasePenetration(result)+value)*100)/100;
    else if(stat==="speed")result.speed=Math.round(((result.speed??1)+value)*100)/100;
    // Limity (krytyk, unik, blok, redukcja) egzekwuje silnik walki; tu zapisujemy samą premię.
    else result[info.field]=Math.round(((result[info.field]??0)+value)*100)/100;
  }
  return result;
}
function enemyBasePenetration(enemy){
  return enemy.armorPenetration??(enemy.skill==="pierce"?enemy.power??0:0);
}
// Jednolite zaokrąglanie nagród przeciwnika w grze, podglądzie i symulacji.
function enemyRewardRound(value){return Math.round(Math.round(value*1e6)/1e6)}
function enemyRewardValue(base,multiplier=1){return enemyRewardRound(base*multiplier)}

// Wariant to przeciwnik już przeskalowany rundą, z rangą, premiami i mnożnikiem nagród. ID zostaje bazowe.
function buildEnemyVariant(scaled,rankId,bonuses,settings,limits=enemyDefaultLimits){
  const rank=enemyRankOf(settings,rankId);
  const base=applyEnemyBonuses(scaled,bonuses,limits);
  const multiplier=rank.rewardMultiplier??1;
  return {...base,rank:rank.id,bonuses:bonuses.map(row=>({...row})),rewardMultiplier:multiplier,
    gold:enemyRewardValue(scaled.gold,multiplier)};
}
// Opis premii dla gracza (polskie liczby, bez identyfikatorów).
function enemyBonusText(bonus){
  const value=String(Math.round(bonus.value*100)/100).replace(".",",");
  const text={
    hpPercent:"+"+value+"% maks. HP",damagePercent:"+"+value+"% obrażeń",armor:"+"+value+" pancerza",speed:"+"+value+" szybkości",
    crit:"+"+value+" p.p. szansy na krytyk",dodgeChance:"+"+value+" p.p. szansy na unik",blockChance:"+"+value+" p.p. szansy na blok",
    healOnHit:"+"+value+" HP przy trafieniu",damageReflect:"+"+value+" odbicia",armorPenetration:"+"+value+" przebicia pancerza",
    damageReduction:"+"+value+" p.p. redukcji obrażeń"
  }[bonus.stat];
  return text??bonus.stat;
}
function enemyVariantKey(enemy){return enemy.id+":"+(enemy.rank??"common")}
function enemyVariantSignature(enemy){
  return enemyVariantKey(enemy)+":"+(enemy.bonuses??[]).map(row=>row.stat+"="+row.value).sort().join(",");
}

// Każdy dostępny gatunek IV ma osobny rzut. Spośród trafionych wybieramy jeden z równą szansą.
function rollBonusEnemy(pool,random){
  const ready=pool.filter(enemy=>!enemyReservedRanks.includes(enemy.rank)&&random()*100<(enemy.spawnChance??0));
  return ready.length?ready[Math.floor(random()*ready.length)]:null;
}

// Wspólny generator puli wyborów: dla każdego miejsca osobny rzut rzadkości, potem losowy bazowy przeciwnik,
// którego nie ma jeszcze w tej puli w tej samej rzadkości. Gdy katalog nie daje wolnego przeciwnika, miejsce zostaje puste
// (bez wymuszania rzadkości), więc pula bywa krótsza niż pathCount.
// Przy dodatkowym starciu pierwsze miejsce zajmuje wylosowany przeciwnik IV, a pozostałe różne gatunki z puli III.
// scale(base) zwraca przeciwnika przeskalowanego rundą.
function generateEnemyOptions({pool,count,random,settings,scale,limits=enemyDefaultLimits,featured}){
  const options=[],used=new Set();
  const natural=pool.filter(enemy=>!enemyReservedRanks.includes(enemy.rank));
  for(let slot=0;slot<count;slot++){
    const rankId=rollEnemyRank(settings,random);
    const key=enemy=>featured?enemy.id:enemy.id+":"+rankId;
    const free=featured&&slot===0?[featured]:natural.filter(enemy=>!used.has(key(enemy)));
    if(!free.length)continue;
    const base=free[Math.floor(random()*free.length)];
    const scaled=scale(base);
    const bonuses=rollEnemyBonuses(settings,rankId,scaled,random,limits);
    used.add(key(base));
    options.push(buildEnemyVariant(scaled,rankId,bonuses,settings,limits));
  }
  return options;
}

if(typeof module!=="undefined"&&module.exports)module.exports={
  enemyKindIds,enemyRankIds,enemyReservedRanks,enemyBonusStats,enemyDefaultLimits,defaultEnemySettings,enemySettingsOf,enemyRankOf,
  enemyKindOf,enemyTagsOf,naturalEnemyRanks,rollEnemyRank,enemyBonusUseful,enemyBonusPool,rollEnemyBonuses,resolveEnemyBonuses,
  applyEnemyBonuses,enemyRewardRound,enemyRewardValue,buildEnemyVariant,enemyBonusText,enemyVariantKey,enemyVariantSignature,rollBonusEnemy,generateEnemyOptions
};
