const {configurationError} = require("./config.cjs");
const {controls:upgradeControls,rarePlanner} = require("./upgrade-planner.cjs");
const {planWheel} = require("./skill-planner.cjs");
const {questControls,questDecision,huntPathValue} = require("./quest-strategy.cjs");

const statKeys = ["hp","armor","dmg","speed","crit","critD","regen","goldBonus","healOnHit","damageReflect",
  "armorPenetration","critFloor","damageReduction","attackDamageBonus","blockChance","blockPower","dodgeChance","shopDiscount","shopRerolls","damageTaken","maxHpPercent"];
const actionKeys = ["damage","heal","healPercent","stat","extraAttack","skipAttack","reduceArmor","gold","survive",
  "scaleAttack","ignoreArmor","scaleHitHeal","overflowDamage","reflectFromArmor","dodge","maxHpGain","scaleReward",
  "scaleReflect","scaleHitDamage","damageFromStat","conditionalStat","statFromStat","ignoreArmorPercent","statFromGold","goldFromGold","amplifyStat","damagePerStack","damageByOpponentHp","damageByOwnHp"];
const controls = {risk:[0,1,.5], reserve:[0,100,2], minPurchase:[0,100,.8], buyWeight:[0,3,1],
  potionBuy:[0,1,.7], potionUse:[0,1,.67], potionStock:[0,8,2], rerollGold:[0,100,14], rerollChance:[0,1,.2],
  upgrade:[0,10,2.5], explore:[0,1,.05], skillPriority:[0,3,1], skillHorizon:[0,12,4], synergy:[0,3,1],
  savings:[0,2,.6],
  // Wybór ścieżki przeciwnika (0 = bez preferencji: zostaje pierwsza opcja puli): unikanie ryzyka, zgodność z buildem, rzadkość, nagroda.
  pathRisk:[0,10,0], pathFit:[0,10,0], pathRarity:[-10,10,0], pathReward:[0,10,0],...questControls,...upgradeControls};
const defaultWeights = {hp:.22,armor:2,dmg:2.5,speed:16,crit:.34,critD:.08,regen:.9,goldBonus:1.4,healOnHit:2.3,
  damageReflect:1.3,armorPenetration:1.8,critFloor:.28,damageReduction:.6,attackDamageBonus:.4,blockChance:.45,blockPower:.12,dodgeChance:.5,
  shopDiscount:.6,shopRerolls:1,damageTaken:-.4,maxHpPercent:.26};
const statWeightBounds=key=>key==="damageTaken"?[-100,0]:[0,100];
const preset = (name,weights={},effects={},settings={}) => ({name,weights:{...defaultWeights,...weights},effects,skills:{},...settings});
const presets = {
  random:preset("Losowa",{},{},{random:true}),
  balanced:preset("Zbalansowana"),
  offensive:preset("Ofensywna",{dmg:4.4,armorPenetration:3.9,armor:.9,hp:.11},{scaleAttack:4,ignoreArmor:3,damageFromStat:4},{risk:.75,questRisk:.8,huntSafety:1}),
  defensive:preset("Defensywna",{hp:.55,armor:4,regen:2.4,damageReduction:1.2},{survive:6,healPercent:4,skipAttack:4},{risk:.15,potionUse:.78,questRisk:.2,huntSafety:.45}),
  berserker:preset("Berserker",{speed:34,crit:1.15,critD:.25,attackDamageBonus:1.15},{extraAttack:6,scaleAttack:3},{risk:.7,questRisk:.7,huntSafety:.9}),
  vampire:preset("Wampir",{healOnHit:9,speed:23,regen:1},{scaleHitHeal:7,overflowDamage:5,heal:4},{potionUse:.49,risk:.6}),
  thorns:preset("Ciernie",{damageReflect:8,hp:.36,armor:3.2},{reflectFromArmor:7,scaleReflect:7,survive:4},{risk:.25}),
  guardian:preset("Obrońca",{blockChance:2.6,blockPower:.9,armor:3.4,hp:.38,damageReflect:2.2},
    {statFromStat:7,extraAttack:3.5,stat:3,survive:4},{risk:.3}),
  economy:preset("Ekonomiczna",{goldBonus:9,armor:2.3,shopDiscount:1.5,shopRerolls:2},
    {gold:7,goldFromGold:9,statFromGold:6,scaleReward:7,maxHpGain:3},{reserve:9,savings:1.5,rerollGold:30,rerollChance:.08,upgrade:5}),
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
    if(keys===statKeys&&key==="damageTaken")return [key,-Math.abs(numeric(value,-100,100,key))||0];
    return [key,numeric(value,min,max,key)];
  }));
}
function normalize(id,overrides={},defaultOpening={}) {
  if(!Object.hasOwn(presets,id))throw configurationError("Nieznana strategia.");
  if(!overrides||typeof overrides!=="object"||Array.isArray(overrides))throw configurationError("Oczekiwano ustawień strategii.");
  const base=presets[id];
  const name=typeof overrides.name==="string"?overrides.name.trim().slice(0,100)||base.name:base.name;
  const inputs=Object.fromEntries(Object.entries(controls).map(([key,[min,max,fallback]])=>
    [key,numeric(overrides[key]??base[key]??fallback,min,max,key)]));
  const opening=overrides.opening??{};
  if([opening,defaultOpening].some(value=>!value||typeof value!=="object"||Array.isArray(value)))
    throw configurationError("Oczekiwano startowych zakupów z podziałem na pule.");
  const openingLists=Object.fromEntries(["general","subclass"].map(pool=>{
    const ids=opening[pool]??defaultOpening[pool]??[];
    if(!Array.isArray(ids)||ids.length>100||ids.some(id=>typeof id!=="string"||!id||id.length>100))
      throw configurationError("Zakupy startowe muszą być listą identyfikatorów węzłów.");
    return [pool,[...ids]];
  }));
  return {...inputs,name,random:overrides.random===undefined?Boolean(base.random):overrides.random===true,
    weights:{...base.weights,...weights(overrides.weights??{},statKeys,100,"statystyk")},
    effects:{...base.effects,...weights(overrides.effects??{},null,100,"efektów",-50)},
    opening:openingLists,startSkills:weights(overrides.startSkills??{},null,100,"startowych umiejętności",-50),
    skills:weights(overrides.skills??{},null,100,"umiejętności",-50)};
}

const goldEffects=new Set(["goldFromGold","statFromGold"]);
const rarityOrder={common:0,uncommon:1,rare:2,elite:3,boss:4};
// Szacunek starcia z jedną opcją puli na podstawie statystyk postaci i przeciwnika (te same wartości, które widzi gracz na karcie).
// risk: oczekiwane straty HP w stosunku do aktualnego HP, fit: zgodność buildu (przebicie pancerza, pancerz kontra obrażenia, szybkość), reward: złoto + 0,25 EXP.
function assessEnemy(stats,hp,enemy) {
  const crit=Math.min(100,Math.max(stats.crit??0,stats.critFloor??0))/100;
  const critBonus=1+crit*Math.max(0,(stats.critD??150)/100-1);
  const mySpeed=Math.max(.25,stats.speed??1), penetration=stats.armorPenetration??0;
  const hit=Math.max(1,(stats.dmg??1)-Math.max(0,(enemy.armor??0)-penetration))*critBonus*(1+(stats.attackDamageBonus??0)/100);
  const hitChance=Math.max(.05,1-Math.min(75,enemy.dodgeChance??0)/100);
  const duration=Math.max(.5,enemy.hp/Math.max(.1,hit*mySpeed*hitChance*(1-Math.min(90,enemy.damageReduction??0)/100)));
  const block=Math.min(75,stats.blockChance??0)/100*Math.min(80,50+(stats.blockPower??0))/100;
  const blow=Math.max(1,enemy.damage-Math.max(0,(stats.armor??0)-(enemy.armorPenetration??0)))*(1+(enemy.crit??0)/200)*
    (1+(stats.damageTaken??0)/100)*(1-Math.min(100,stats.damageReduction??0)/100)*(1-block);
  const taken=blow*enemy.speed*duration*(1-Math.min(75,stats.dodgeChance??0)/100)-(stats.healOnHit??0)*mySpeed*duration;
  const fit=((enemy.armor>0?Math.min(penetration,enemy.armor)/enemy.armor:0)+Math.min(1,(stats.armor??0)/Math.max(1,enemy.damage))+
    Math.min(2,mySpeed/enemy.speed)/2)/3;
  return {risk:Math.max(0,taken)/Math.max(1,hp),fit,reward:enemy.gold+.25*enemy.exp};
}
const preference=(table,key)=>table&&Object.hasOwn(table,key)?table[key]:undefined;
const skillPreference=(table,scoped,id,rank)=>preference(table,scoped+":"+rank)??preference(table,scoped)??preference(table,id);
// Marginal value for the shopping policy. Actual gold, stats and caps are settled by the game.
function goldPotential(effect,gold) {
  if(gold<(effect.goldMin??0))return 0;
  const raw=effect.action==="goldFromGold"?Math.floor(gold*effect.value/100):
    Math.floor((gold-(effect.goldMin??0))/(effect.goldStep??100))*effect.value;
  return Math.max(0,Math.min(effect.totalCap??Infinity,raw));
}

function player(strategy) {
  const weight = (stats={},enemy) => statKeys.reduce((sum,key)=>{
    // Blok zmniejsza obrażenia procentowo, więc rośnie na wartości przy silnych ciosach. Siła bloku bez szansy jest mało warta.
    const contextual=key==="armorPenetration"&&enemy?.armor===0 ? .4 : key==="armor"&&enemy?.damage>40 ? .68 :
      ["blockChance","blockPower"].includes(key)&&enemy?.damage>40 ? 1.35 : 1;
    return sum+(stats[key]??0)*(strategy.weights[key]??0)*contextual;
  },0);
  const hpSamples=Array.from({length:20},(_,index)=>(index+.5)/20);
  const fxValue = (effects=[],state={},stats={}) => {
    if(!effects.length)return 0;
    const active=state.context?.();
    const average=fn=>hpSamples.reduce((sum,hp)=>sum+fn(hp),0)/hpSamples.length;
    return effects.reduce((sum,effect)=>{
      const {action,stat,sourceStat,sourceEffectId,conditionTarget,value=0}=effect;
      const max=conditionTarget==="opponent"?state.enemy?.hp:state.max;
      const uptime=conditionTarget?average(hp=>{
        const measure=effect.conditionUnit==="percent"?hp*100:hp*(max??100);
        const difference=(measure-effect.conditionValue)*(effect.conditionAbove?1:-1);
        return Number(effect.conditionStrict?difference>0:difference>=0);
      }):1;
      const source=[...effects,...(active?.effects??[])].find(row=>row.stack&&row.stat===stat&&
        (!sourceEffectId||row.id===sourceEffectId||row.id==="advanced:"+sourceEffectId));
      // Szacunkowa liczba warstw na potrzeby zakupów. Symulacja rozlicza każdą walkę wspólnym silnikiem.
      const stacks=row=>Math.min(row.maxStacks||Infinity,row.totalCap?row.totalCap/Math.abs(row.value):Infinity,row.attacks??3);
      const weighted=amount=>weight({[stat]:amount},state.enemy);
      let estimate=1.5;
      if(action==="stat"||action==="conditionalStat")estimate=weighted(value)*(effect.stack?stacks(effect):1);
      if(action==="stat"&&effect.healPercent)estimate+=(state.max??100)*effect.healPercent/100*(strategy.weights.hp??0);
      if(action==="heal"&&conditionTarget)estimate=value*(strategy.weights.hp??0)*2;
      if(action==="scaleAttack"&&conditionTarget)estimate=(value-1)*100*(strategy.weights.attackDamageBonus??0);
      if(action==="statFromStat"){
        const converted=Math.min(effect.totalCap??Infinity,Math.max(0,(active?.stats[sourceStat]??0)+(stats[sourceStat]??0))*value/100);
        estimate=weighted(converted)-(effect.consumeSource?weight({[sourceStat]:effect.sourceCost!==undefined?Math.max(0,(active?.stats[sourceStat]??0)+(stats[sourceStat]??0))*effect.sourceCost/100:converted},state.enemy):0);
      }
      if(action==="amplifyStat")estimate=source?weighted(source.value*stacks(source)*value/100):0;
      if(action==="damagePerStack")estimate=source?-value*stacks(source)*(strategy.weights.hp??0)*(2-strategy.risk):0;
      if(action==="skipAttack")estimate=(effect.skips??1)*1.5;
      if(action==="damageByOwnHp"||action==="damageByOpponentHp")
        estimate=average(hp=>active?.damageHpBonus?.(effect,hp*100,100)??0)*(strategy.weights.attackDamageBonus??0);
      const preferenceBonus=(preference(strategy.effects,effect.id)??preference(strategy.effects,action)??1.5)-1.5;
      return sum+(estimate+preferenceBonus)*uptime*(effect.chance??100)/100/Math.sqrt(effect.every??1);
    },0);
  };
  function synergies(stats={},effects=[],state) {
    if(!state?.context || !strategy.synergy)return 0;
    const active=state.context(), current=active.stats;
    const triggers={onCrit:Math.max(current.crit??0,current.critFloor??0)/25,onBlock:(current.blockChance??0)/25,
      onDodge:(current.dodgeChance??0)/25,onReflect:(current.damageReflect??0)/5};
    const feeds={crit:"onCrit",critFloor:"onCrit",blockChance:"onBlock",dodgeChance:"onDodge",damageReflect:"onReflect",
      healOnHit:"onHitHeal"};
    const fromEffects=effects.reduce((sum,effect)=>sum+(triggers[effect.trigger]??0)+
      (effect.sourceStat&&effect.action!=="statFromStat"?Math.min(4,(current[effect.sourceStat]??0)*Math.abs(effect.value)/100):0)+
      (goldEffects.has(effect.action)?Math.min(6,goldPotential(effect,Math.max(state.gold,strategy.reserve))):0),0);
    const fromStats=active.effects.reduce((sum,effect)=>sum+Object.entries(stats).reduce((gain,[stat,amount])=>
      gain+(effect.action==="statFromStat"&&effect.sourceStat===stat?
        fxValue([effect],state,{[stat]:amount})-fxValue([effect],state):
        effect.sourceStat===stat||feeds[stat]===effect.trigger?Math.abs(amount)*.12:0),0),0);
    return strategy.synergy*(fromEffects+fromStats);
  }
  const item = (entry,enemy,state) => weight(entry.item,enemy)+fxValue(entry.effects,state,entry.item)+synergies(
    Object.fromEntries(statKeys.filter(key=>entry.item?.[key]).map(key=>[key,entry.item[key]])),entry.effects,state)+Number(entry.item?.rarity==="rare")*.5;
  const loadoutValue=(context,state)=>{
    const projected={...state,max:context.max,context:()=>context};
    return context.gear.reduce((sum,gear)=>sum+weight(gear,state.enemy)+Number(gear.rarity==="rare")*.5,0)+
      fxValue(context.effects,projected)+synergies({},context.effects,projected);
  };
  const bestLoss = (alternatives,enemy,state) => Math.min(...alternatives.map(list=>list.reduce((sum,entry)=>sum+item(entry,enemy,state),0)));
  const planner=strategy.rarePlanning>0?rarePlanner(strategy,item):null;
  const decide=(state,random,observePlan) => {
    const {actions,hp,max,enemy,gold,potions,space}=state;
    const purchases=actions.filter(action=>action.type==="skill");
    const wheels=purchases.length&&state.skills?.();
    if(wheels&&state.opening)for(const [pool,wheel] of Object.entries(wheels)){
      const index=Object.values(wheel.ranks).reduce((sum,rank)=>sum+rank,0);
      const id=strategy.opening?.[pool]?.[index];
      if(id){
        const purchase=purchases.find(action=>action.pool===pool&&action.id===id);
        if(!purchase)throw Object.assign(new Error(`Nielegalny zakup startowy ${pool}: ${id}.`),{code:"configuration"});
        return purchase;
      }
    }
    if(wheels&&(state.opening||!strategy.random)){
      const plans=Object.entries(wheels).map(([pool,wheel])=>{
        const value=(action,prerequisites=[])=>{
          if(strategy.random)return random()*10;
          const scoped=wheel.id+"/"+action.id;
          const custom=(state.opening?skillPreference(strategy.startSkills,scoped,action.id,action.rank):undefined)??
            skillPreference(strategy.skills,scoped,action.id,action.rank);
          const effects=action.effects??[], before=action.previousEffects??[];
          const base=state.context?.();
          const projected=prerequisites.length&&base?{
            ...base,stats:{...base.stats},
            effects:base.effects.filter(effect=>!prerequisites.some(step=>step.effects.some(row=>row.id===effect.id)))
          }:null;
          if(projected){
            for(const step of prerequisites)for(const [stat,amount] of Object.entries(step.stats))
              projected.stats[stat]=(projected.stats[stat]??0)+amount;
            const latest=new Map(prerequisites.map(step=>[step.id,step.effects]));
            projected.effects.push(...[...latest.values()].flat());
          }
          const valuationState=projected?{...state,context:()=>projected}:state;
          const magnitude=effects.reduce((sum,effect,index)=>{
            const previous=before[index];
            if(!previous||["stat","conditionalStat","statFromStat","amplifyStat","damagePerStack","skipAttack","damageByOwnHp","damageByOpponentHp"].includes(effect.action))return sum;
            return sum+["value","chance","maxStacks","totalCap"].reduce((gain,key)=>
              gain+Math.abs((effect[key]??0)-(previous[key]??0))/(1+Math.abs(previous[key]??0)),0);
          },0);
          return 2+strategy.skillPriority*(weight(action.stats,enemy)+fxValue(effects,valuationState,action.stats)-fxValue(before,valuationState)+magnitude+
            synergies(action.stats,effects,valuationState)-synergies({},before,valuationState)+(custom??0));
        };
        return planWheel(wheel,purchases.filter(action=>action.pool===pool),state.level,
          state.level+strategy.skillHorizon,state.opening,value);
      }).filter(plan=>plan?.action).sort((a,b)=>b.score-a.score);
      if(plans.length&&(state.opening||plans[0].score>0))return plans[0].action;
    }
    // Zadania: odbiór zawsze, dostawa po opłacalnej decyzji, przyjęcie lub pominięcie kontraktu wg wartości nagród, kosztu i ryzyka.
    const quest=questDecision(state,actions,strategy,random,entry=>item(entry,enemy),target=>assessEnemy(state.context?.().stats??{},state.hp,target).risk);
    if(quest)return quest;
    const hpRatio=hp/max, damageTaken=state.context?.().stats.damageTaken??0;
    const incoming=Math.max(1,((enemy?.damage??1)-state.armor)*(1+damageTaken/100));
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
    // Mikstury potrzebne do aktywnej dostawy zostają w plecaku, o ile życie nie jest zagrożone.
    if(availablePotion&&needsHeal&&max-hp>=Math.min(availablePotion.heal*.7,max*.15)&&(urgent||potions>(state.potionNeed??0)))return availablePotion;
    planner?.review(state,urgent,observePlan);
    const savings=state.context?.().effects.filter(effect=>goldEffects.has(effect.action))??[];
    const equipmentGains=new Map();
    if(state.projectEquipment&&actions.some(action=>action.type==="equip"||action.type==="unequip")){
      // Każdy zestaw jest oceniany z własnymi statystykami i efektami, więc zamiana i jej odwrotność mają przeciwne wyniki.
      const current=loadoutValue(state.context(),state);
      for(const action of actions)if(action.type==="equip"||action.type==="unequip")
        equipmentGains.set(action,loadoutValue(state.projectEquipment(action),state)-current);
    }

    let greatest=0, choice=null;
    for(const action of actions) {
      let value=0;
      if(action.type==="equip")value=((equipmentGains.get(action)??0)-.25)*1.9;
      if(action.type==="buy") {
        if(action.item.potion) {
          if(potions<strategy.potionStock&&(hpRatio<strategy.potionBuy||urgent||potions===0)) {
            value=(urgent?35:hpRatio<strategy.potionBuy?9:2)+Math.min(max-hp,action.heal)*.1-action.price*.18;
          }
          // Aktywna dostawa mikstur: kupujemy brakujące sztuki, o ile starcza złota.
          if(potions<(state.potionNeed??0))value=Math.max(value,6-action.price*.18);
        }else {
          const gain=item(action,enemy,state)-(action.previous?item(action.previous,enemy,state):bestLoss(action.alternatives,enemy,state));
          value=(gain+(action.upgrade?strategy.upgrade*(action.merge?1.7:1):0)
            +Number(action.equippedNow)*2)*strategy.buyWeight-action.price*.23-strategy.minPurchase;
        }
        if(gold-action.price < strategy.reserve && !(action.item.potion&&urgent))value-=(strategy.reserve-gold+action.price)*.48;
      }
      if(action.type==="sell"&&!action.item.potion) {
        const useful=actions.some(other=>other.type==="equip"&&other.index===action.index&&
          equipmentGains.get(other)>.25);
        const expectedUpgrade=state.displayedOffers.some(offer=>offer.id===action.item.id);
        if(!useful&&!expectedUpgrade)value=space===0?3.5:space<3?1+action.price*.12:-1;
      }
      // Explicitly free a negative-value equipped item when its slot is usable without it.
      if(action.type==="unequip"&&equipmentGains.get(action)>.6&&space>0)value=1.5;
      if(action.type==="reroll"&&gold>=strategy.rerollGold&&gold-action.price>=strategy.reserve&&
        random()<strategy.rerollChance*(planner?1-strategy.rarePlanning*.8:1))value=.65-action.price*.12;
      if(planner)value=planner.modify(action,value,state);
      if(!urgent&&["buy","reroll"].includes(action.type)){
        const after=gold-action.price;
        value-=strategy.savings*savings.reduce((loss,effect)=>
          loss+goldPotential(effect,gold)-goldPotential(effect,after),0);
      }
      if(value>0&&strategy.explore>0)value*=1+(random()-.5)*strategy.explore*1.5;
      if(value>greatest){greatest=value;choice=action}
    }
    return choice;
  };
  // Wybór ścieżki: losowa strategia losuje opcję, pozostałe ważą ryzyko, zgodność z buildem, rzadkość i nagrodę. Remis wybiera pierwszą opcję.
  decide.chooseEnemy=(view,random)=>{
    const options=view.options;
    if(options.length<2)return 0;
    if(strategy.random)return Math.floor(random()*options.length);
    const huntable=strategy.huntFocus>0&&options.some(option=>option.hunt);
    if(!strategy.pathRisk&&!strategy.pathFit&&!strategy.pathRarity&&!strategy.pathReward&&!huntable)return 0;
    const rows=options.map(option=>({option,...assessEnemy(view.stats,view.hp,option)}));
    const best=Math.max(1,...rows.map(row=>row.reward));
    // Oznaczona karta zyskuje wartość realizacji celu, chyba że walka grozi zbyt wysokim ryzykiem (wtedy cel jest pomijany).
    const huntValue=huntPathValue(view);
    let choice=0,top=-Infinity;
    for(const [index,row] of rows.entries()){
      const hunt=row.option.hunt?(row.risk>strategy.huntSafety?-100:strategy.huntFocus*huntValue):0;
      const score=strategy.pathFit*row.fit-strategy.pathRisk*Math.min(3,row.risk)+strategy.pathRarity*(rarityOrder[row.option.rank]??0)+strategy.pathReward*row.reward/best+hunt;
      if(score>top+1e-9){top=score;choice=index}
    }
    return choice;
  };
  if(planner){decide.upgradePlanning=true;decide.afterAction=planner.afterAction}
  return decide;
}

module.exports={presets,statKeys,statWeightBounds,actionKeys,controls,normalize,player,skillPreference};
