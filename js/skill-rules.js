const skillRoot = "center";
// Dwie niezależne pule rozwoju: koło ogólne (wspólne dla wszystkich) i koło podklasy.
const skillPools = ["general","subclass"];
const skillPoolNames = {general:"Koło ogólne",subclass:"Koło podklasy"};
const characterStatLabels = {hp:"Maks. HP",
  ...(typeof module!=="undefined"&&module.exports?require("./effect-rules.js").extraCharacterStats:extraCharacterStats),
  ...(typeof module!=="undefined"&&module.exports?require("./effect-rules.js").effectStats:effectStats)};
const skillNodeIds = (wheel,id) => wheel.links.filter(link=>link.to===id).map(link=>link.from);

// `ranks` to Map(id → ranga) albo Set odblokowanych węzłów (każdy wpis oznacza rangę 1).
const skillRankOf = (ranks,id) => ranks instanceof Map?(ranks.get(id)??0):ranks.has(id)?1:0;
const skillMaxRank = node => node.maxRank??1;
const skillLinkMinRank = link => link.minRank??1;

// Koszt zakupu rangi `rank` (liczonej od 1). Pole rankCosts opisuje rangi od drugiej; ostatnia wartość obowiązuje dla dalszych.
function skillRankCost(node,rank){
  const costs=node.rankCosts??[];
  return rank<=1||!costs.length?node.cost:costs[Math.min(rank-2,costs.length-1)];
}

function skillTotalCost(node,rank=skillMaxRank(node)){
  let total=0;
  for(let step=1;step<=rank;step++)total+=skillRankCost(node,step);
  return total;
}

// Węzeł jest odblokowany, gdy wystarczy ANY albo ALL poprzedników, a każdy z nich ma wymaganą rangę (domyślnie 1).
function skillPrerequisites(wheel,node,ranks){
  const links=wheel.links.filter(link=>link.to===node.id);
  if(!links.length)return false;
  const met=link=>link.from===skillRoot||skillRankOf(ranks,link.from)>=skillLinkMinRank(link);
  return node.requireMode==="any"?links.some(met):links.every(met);
}

// Węzły z rangą, do których prowadzi poprawna ścieżka od centrum (cykle grafu nie zapętlają obliczeń).
function skillConnected(wheel,ranks){
  const connected=new Map(),owned=wheel.nodes.filter(node=>skillRankOf(ranks,node.id)>0);
  for(let progress=true;progress;){
    progress=false;
    for(const node of owned){
      if(connected.has(node.id)||!skillPrerequisites(wheel,node,connected))continue;
      connected.set(node.id,Math.min(skillRankOf(ranks,node.id),skillMaxRank(node)));
      progress=true;
    }
  }
  return connected;
}

// Stan każdego węzła: locked, available, progress (rozwijany) albo maxed; canBuy uwzględnia punkty, poziom i możliwość wydawania.
function skillStatus(wheel,ranks,{points=Infinity,level=Infinity,spendable=true}={}){
  const connected=skillConnected(wheel,ranks),result=new Map();
  for(const node of wheel.nodes){
    const max=skillMaxRank(node),rank=connected.get(node.id)??0;
    const open=rank>0||(node.level<=level&&skillPrerequisites(wheel,node,connected));
    const cost=rank<max?skillRankCost(node,rank+1):null;
    const status=rank>=max?"maxed":rank>0?"progress":open?"available":"locked";
    result.set(node.id,{rank,max,status,cost,canBuy:rank<max&&open&&node.level<=level&&spendable&&points>=cost});
  }
  return result;
}

// Stan połączenia: active (oba końce rozwinięte), open (można rozwinąć cel) albo locked.
function skillLinkState(link,info){
  const from=link.from===skillRoot?{rank:Infinity}:info(link.from),to=info(link.to);
  if(!to||!from||from.rank<skillLinkMinRank(link))return "locked";
  if(to.rank>0)return "active";
  return to.status==="available"?"open":"locked";
}

// Łączna pula punktów puli (general/subclass) po osiągnięciu poziomu: start + nagrody co `levelsPerGrant` awansów.
function skillPointsAtLevel(settings,pool,level){
  const rule=settings[pool];
  return rule.startingPoints+rule.pointsPerGrant*Math.floor((Math.max(1,level)-1)/rule.levelsPerGrant);
}

function skillPointsGranted(settings,pool,from,to){
  return skillPointsAtLevel(settings,pool,to)-skillPointsAtLevel(settings,pool,from);
}

// Nagrody punktowe zadań i przeciwników: opcjonalne nieujemne liczby całkowite (domyślnie 0).
const skillRewardKeys={general:"generalPoints",subclass:"subclassPoints"};

function skillRewardPoints(source){
  const count=value=>Number.isSafeInteger(value)&&value>0?value:0;
  return {general:count(source?.[skillRewardKeys.general]),subclass:count(source?.[skillRewardKeys.subclass])};
}

function skillRewardText(source){
  const points=skillRewardPoints(source);
  return [points.general&&"punkty ogólne +"+points.general,points.subclass&&"punkty podklasy +"+points.subclass].filter(Boolean).join(" · ");
}

function skillRankModifiers(node,rank){
  return Object.fromEntries(Object.entries(node.modifiers??{}).map(([key,value])=>[key,Number((value*rank).toFixed(2))]));
}

function generateSkillDescription(source,effects=[],rank=1){
  const stats=Object.entries(skillRankModifiers(source,rank)).filter(([,value])=>value);
  return joinDescriptions([...new Set([
    ...stats.map(([key,value])=>describeStatChange(key,value)),
    ...effects.map(effect=>effect.description?.trim()||generateEffectDescription(effect))
  ])]);
}

function skillDescription(source,effects){
  return source.description?.trim()||generateSkillDescription(source,effects);
}

function skillPointWord(count){
  const lastTwo=count%100,last=count%10;
  if(count===1)return "punkt";
  return last>=2&&last<=4&&(lastTwo<12||lastTwo>14)?"punkty":"punktów";
}

// Opis do podpowiedzi węzła. Węzły wielorangowe pokazują rangę, aktualną premię oraz premię i koszt następnej rangi.
function skillTooltip(node,effects,rank=0,nextCost=null){
  const max=skillMaxRank(node),lines=[];
  if(max<=1)return skillDescription(node,effects);
  const custom=node.description?.trim();
  const scaleFor=typeof module!=="undefined"&&module.exports?require("./effect-rules.js").scaleEffectForRank:scaleEffectForRank;
  const scaled=value=>effects.map(effect=>scaleFor(effect,Math.max(1,value)));
  lines.push(custom||generateSkillDescription({modifiers:{}},scaled(rank))||"");
  const stats=value=>generateSkillDescription({modifiers:node.modifiers},[],value)||"Brak premii do statystyk.";
  lines.push("Ranga "+rank+"/"+max+(rank>0?" · obecnie: "+stats(rank):""));
  lines.push(rank<max?"Następna ranga ("+(rank+1)+"/"+max+"): "+stats(rank+1)+" Koszt: "+(nextCost??skillRankCost(node,rank+1))+" "+skillPointWord(nextCost??skillRankCost(node,rank+1))+".":"Maksymalna ranga.");
  if(!custom&&rank<max&&effects.some(effect=>effect.rankScale))lines.push("Efekt na następnej randze: "+generateSkillDescription({modifiers:{}},scaled(rank+1)));
  return lines.filter(Boolean).join("\n");
}

if(typeof module!=="undefined"&&module.exports)module.exports={skillRoot,skillPools,skillPoolNames,skillNodeIds,skillRankOf,skillMaxRank,skillLinkMinRank,
  skillRankCost,skillTotalCost,skillPrerequisites,skillConnected,skillStatus,skillLinkState,skillPointsAtLevel,skillPointsGranted,skillRewardKeys,skillRewardPoints,skillRewardText,skillRankModifiers,
  characterStatLabels};
