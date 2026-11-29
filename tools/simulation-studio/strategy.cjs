const {configurationError} = require("./config.cjs");
const {controls:upgradeControls,rarePlanner} = require("./upgrade-planner.cjs");

const statKeys = ["hp","armor","dmg","speed","crit","critD","regen","goldBonus","healOnHit","damageReflect",
  "armorPenetration","critFloor","damageReduction","attackDamageBonus","blockChance","blockPower"];
const actionKeys = ["damage","heal","healPercent","stat","extraAttack","skipAttack","reduceArmor","gold","survive",
  "scaleAttack","ignoreArmor","scaleHitHeal","overflowDamage","reflectFromArmor","dodge","maxHpGain","scaleReward",
  "scaleReflect","scaleHitDamage","damageFromStat","conditionalStat","statFromStat"];
const controls = {risk:[0,1,.5], reserve:[0,100,2], minPurchase:[0,100,.8], buyWeight:[0,3,1],
  potionBuy:[0,1,.7], potionUse:[0,1,.67], potionStock:[0,8,2], rerollGold:[0,100,14], rerollChance:[0,1,.2],
  upgrade:[0,10,2.5], explore:[0,1,.05], skillPriority:[0,3,1],...upgradeControls};
const defaultWeights = {hp:.22,armor:2,dmg:2.5,speed:16,crit:.34,critD:.08,regen:.9,goldBonus:1.4,healOnHit:2.3,
  damageReflect:1.3,armorPenetration:1.8,critFloor:.28,damageReduction:.6,attackDamageBonus:.4,blockChance:.45,blockPower:.12};
const preset = (name,weights={},effects={},settings={}) => ({name,weights:{...defaultWeights,...weights},effects,skills:{},...settings});
const presets = {
  random:preset("Losowa",{},{},{random:true}),
  balanced:preset("Zbalansowana"),
  offensive:preset("Ofensywna",{dmg:4.4,armorPenetration:3.9,armor:.9,hp:.11},{scaleAttack:4,ignoreArmor:3,damageFromStat:4},{risk:.75}),
  defensive:preset("Defensywna",{hp:.55,armor:4,regen:2.4,damageReduction:1.2},{survive:6,healPercent:4,skipAttack:4},{risk:.15,potionUse:.78}),
  berserker:preset("Berserker",{speed:34,crit:1.15,critD:.25,attackDamageBonus:1.15},{extraAttack:6,scaleAttack:3},{risk:.7}),
  vampire:preset("Wampir",{healOnHit:9,speed:23,regen:1},{scaleHitHeal:7,overflowDamage:5,heal:4},{potionUse:.49,risk:.6}),
  thorns:preset("Ciernie",{damageReflect:8,hp:.36,armor:3.2},{reflectFromArmor:7,scaleReflect:7,survive:4},{risk:.25}),
  guardian:preset("Obrońca",{blockChance:2.6,blockPower:.9,armor:3.4,hp:.38,damageReflect:2.2},
    {statFromStat:7,extraAttack:3.5,stat:3,survive:4},{risk:.3}),
  economy:preset("Ekonomiczna",{goldBonus:9,armor:2.3},{gold:7,scaleReward:7,maxHpGain:3},{reserve:9,rerollGold:30,rerollChance:.08,upgrade:5}),
  collector:preset("Kolekcjoner",{hp:.92,armor:4.6,dmg:2.8,speed:44,crit:.9,regen:.35,healOnHit:7,goldBonus:2.8},
    {survive:6,healPercent:4,scaleHitHeal:4,overflowDamage:4,scaleReward:3,skipAttack:4,stat:3},
    {risk:.38,reserve:11,buyWeight:1.4,potionBuy:.95,potionUse:.76,potionStock:4,rerollChance:.58,upgrade:3,
      rarePlanning:.9,rareSynergy:1.1,rareBudget:.86,rarePatience:9,rareSearch:1,rareMinHp:.25,rarePackSlots:1})
};

function numeric(value,min,max,label) {
  if(!Number.isFinite(value)||value<min||value>max)throw configurationError(`Parametr ${label} musi mieścić się w zakresie ${min}–${max}.`);
  return value;
}
function weights(source,keys,max,label,min=0) {
  if(!source||typeof source!=="object"||Array.isArray(source)||Object.keys(source).length>1000)throw configurationError(`Nieprawidłowe wagi ${label}.`);
  return Object.fromEntries(Object.entries(source).sort(([a],[b])=>a.localeCompare(b)).map(([key,value])=>{
    if(key.length>180||!key.length||keys&&!keys.includes(key))throw configurationError(`Nieznana waga ${label}. ${key}`);
    return [key,numeric(value,min,max,key)];
  }));
}
function normalize(id,overrides={}) {
  if(!Object.hasOwn(presets,id))throw configurationError("Nieznana strategia.");
  if(!overrides||typeof overrides!=="object"||Array.isArray(overrides))throw configurationError("Oczekiwano ustawień strategii.");
  const base=presets[id];
  const name=typeof overrides.name==="string"?overrides.name.trim().slice(0,100)||base.name:base.name;
  const inputs=Object.fromEntries(Object.entries(controls).map(([key,[min,max,fallback]])=>
    [key,numeric(overrides[key]??base[key]??fallback,min,max,key)]));
  return {...inputs,name,random:overrides.random===undefined?Boolean(base.random):overrides.random===true,
    weights:{...base.weights,...weights(overrides.weights??{},statKeys,100,"statystyk")},
    effects:{...base.effects,...weights(overrides.effects??{},null,100,"efektów",-50)},skills:weights(overrides.skills??{},null,100,"umiejętności",-50)};
}

function player(strategy) {
  const weight = (stats={},enemy) => statKeys.reduce((sum,key)=>{
    // Blok zmniejsza obrażenia procentowo, więc rośnie na wartości przy silnych ciosach. Siła bloku bez szansy jest mało warta.
    const contextual=key==="armorPenetration"&&enemy?.armor===0 ? .4 : key==="armor"&&enemy?.damage>40 ? .68 :
      ["blockChance","blockPower"].includes(key)&&enemy?.damage>40 ? 1.35 : 1;
    return sum+(stats[key]??0)*(strategy.weights[key]??0)*contextual;
  },0);
  const preference=(table,key)=>Object.hasOwn(table,key)?table[key]:undefined;
  const fxValue = effects => (effects??[]).reduce((sum,effect)=>sum+((preference(strategy.effects,effect.id)??preference(strategy.effects,effect.action)??1.5)*(effect.chance??100)/100)/Math.sqrt(effect.every??1),0);
  const item = (entry,enemy) => weight(entry.item,enemy)+fxValue(entry.effects)+Number(entry.item?.rarity==="rare")*.5;
  const bestLoss = (alternatives,enemy) => Math.min(...alternatives.map(list=>list.reduce((sum,entry)=>sum+item(entry,enemy),0)));
  const planner=strategy.rarePlanning>0?rarePlanner(strategy,item):null;
  const decide=(state,random,observePlan) => {
    const {actions,hp,max,enemy,gold,potions,space}=state;
    const quest=actions.find(action=>["claim","accept"].includes(action.type));
    if(quest)return quest;
    const hpRatio=hp/max, incoming=Math.max(1,(enemy?.damage??1)-state.armor);
    const urgent=hp<=incoming*(2-strategy.risk*.65);
    if(strategy.random) {
      let available=actions.filter(action=>action.type!=="unequip"&&!(action.type==="sell"&&action.item.potion&&hpRatio<.65));
      const potion=available.find(action=>action.type==="use");
      if(potion&&hpRatio<.38&&random()<.85)return potion;
      if(planner){
        planner.review(state,urgent,observePlan);
        let planned=0, selected=null;
        available=available.filter(action=>{
          const score=planner.modify(action,0,state);
          if(score>planned){selected=action;planned=score}
          return score!==-Infinity&&!(action.type==="sell"&&score<0);
        });
        if(selected&&random()<strategy.rarePlanning)return selected;
      }
      return available.length&&random()<.66?available[Math.floor(random()*available.length)]:null;
    }
    const needsHeal=hpRatio < strategy.potionUse || hp<=incoming*(1.3-strategy.risk*.65);
    const availablePotion=actions.find(action=>action.type==="use");
    if(availablePotion&&needsHeal&&max-hp>=Math.min(availablePotion.heal*.7,max*.15))return availablePotion;
    planner?.review(state,urgent,observePlan);

    let greatest=0, choice=null;
    for(const action of actions) {
      let value=0;
      if(action.type==="skill")value=(2+weight(action.stats,enemy)+fxValue(action.effects)+(preference(strategy.skills,action.id)??0))*strategy.skillPriority+14;
      if(action.type==="equip")value=(item(action,enemy)-action.lost.reduce((sum,entry)=>sum+item(entry,enemy),0)-.25)*1.9;
      if(action.type==="buy") {
        if(action.item.potion) {
          if(potions<strategy.potionStock&&(hpRatio<strategy.potionBuy||urgent||potions===0)) {
            value=(urgent?35:hpRatio<strategy.potionBuy?9:2)+Math.min(max-hp,action.heal)*.1-action.price*.18;
          }
        }else {
          const gain=item(action,enemy)-(action.previous?item(action.previous,enemy):bestLoss(action.alternatives,enemy));
          value=(gain+(action.upgrade?strategy.upgrade*(action.merge?1.7:1):0)
            +Number(action.equippedNow)*2)*strategy.buyWeight-action.price*.23-strategy.minPurchase;
        }
        if(gold-action.price < strategy.reserve && !(action.item.potion&&urgent))value-=(strategy.reserve-gold+action.price)*.48;
      }
      if(action.type==="sell"&&!action.item.potion) {
        const useful=actions.some(other=>other.type==="equip"&&other.index===action.index&&
          item(other,enemy)>other.lost.reduce((sum,entry)=>sum+item(entry,enemy),0)+.25);
        const expectedUpgrade=state.displayedOffers.some(offer=>offer.id===action.item.id);
        if(!useful&&!expectedUpgrade)value=space===0?3.5:space<3?1+action.price*.12:-1;
      }
      // Explicitly free a negative-value equipped item when its slot is usable without it.
      if(action.type==="unequip"&&item(action,enemy)<-.6&&space>0)value=1.5;
      if(action.type==="reroll"&&gold>=strategy.rerollGold&&gold-action.price>=strategy.reserve&&
        random()<strategy.rerollChance*(planner?1-strategy.rarePlanning*.8:1))value=.65;
      if(planner)value=planner.modify(action,value,state);
      if(value>0&&strategy.explore>0)value*=1+(random()-.5)*strategy.explore*1.5;
      if(value>greatest){greatest=value;choice=action}
    }
    return choice;
  };
  if(planner){decide.upgradePlanning=true;decide.afterAction=planner.afterAction}
  return decide;
}

module.exports={presets,statKeys,actionKeys,controls,normalize,player};
