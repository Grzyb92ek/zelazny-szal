const controls = {
  rarePlanning:[0,1,0], rareSynergy:[0,4,1], rareBudget:[0,1,.55], rarePatience:[1,20,6],
  rareSearch:[0,1,.65], rareMinHp:[0,1,.40], rarePackSlots:[0,6,1]
};

// Estimate value from current visible equipment and skills. Combat effects still resolve in the game engine.
function synergy(entry,context) {
  const {item,effects}=entry, active=context.effects;
  const healing=context.stats.healOnHit+(item.healOnHit??0);
  const armor=context.stats.armor+(item.armor??0);
  const reflect=context.stats.damageReflect+(item.damageReflect??0);
  const crit=Math.min(100,context.stats.crit+(item.crit??0));
  const block=(context.stats.blockChance??0)+(item.blockChance??0);
  let score=0;
  for(const effect of effects){
    if(["scaleHitHeal","overflowDamage"].includes(effect.action))score+=Math.min(10,healing)*.85;
    if(effect.action==="reflectFromArmor")score+=Math.min(14,armor)*.55;
    if(effect.action==="scaleReflect")score+=Math.min(12,reflect)*.65;
    if(effect.criticalOnly||effect.trigger==="onCrit")score+=crit*.085;
    if(effect.action==="damageFromStat")score+=Math.min(12,Math.max(0,(context.stats[effect.stat]??0)+(item[effect.stat]??0)))*.7;
    if(effect.trigger==="onHit"&&effect.every)score+=Math.max(0,context.stats.speed+(item.speed??0)-1)*1.5;
    if(effect.action==="statFromStat")score+=Math.min(effect.totalCap??14,Math.max(0,(context.stats[effect.sourceStat]??0)+(item[effect.sourceStat]??0))*effect.value/100)*.3;
    if(effect.trigger==="onBlock")score+=Math.min(60,block)*.12;
  }
  if(item.healOnHit&&active.some(effect=>["scaleHitHeal","overflowDamage"].includes(effect.action)))score+=item.healOnHit*.8;
  if(item.armor&&active.some(effect=>effect.action==="reflectFromArmor"))score+=item.armor*.55;
  if(item.damageReflect&&active.some(effect=>effect.action==="scaleReflect"))score+=item.damageReflect*.65;
  if(item.crit&&active.some(effect=>effect.criticalOnly||effect.trigger==="onCrit"))score+=item.crit*.25;
  if(item.blockChance&&active.some(effect=>effect.trigger==="onBlock"))score+=item.blockChance*.12;
  if(item.armor&&active.some(effect=>effect.action==="statFromStat"&&effect.sourceStat==="armor"))score+=item.armor*.3;
  return score;
}

function rarePlanner(strategy,valueOf) {
  let target, snapshot, chosen;
  const rejected=new Map();
  const strength=strategy.rarePlanning;
  function end(round,emit,reason) {
    if(!target)return;
    if(reason!=="completed")rejected.set(target.id,round+Math.min(3,Math.ceil(strategy.rarePatience/2)));
    emit?.({type:"end",id:target.id,name:target.name,round,reason});
    target=null;
  }
  function review(state,urgent,emit) {
    chosen=null;snapshot=null;
    if(state.phase!=="main"||!state.upgrades)return;
    const context=state.upgrades(), {round,gold,space}=state;
    const dangerous=urgent||state.hp/state.max<strategy.rareMinHp;
    if(target&&context.ownedRare.has(target.id))end(round,emit,"completed");
    if(dangerous){end(round,emit,"danger");return}
    const options=context.options.map(option=>{
      const gearValue=Math.min(...option.displaced.map(list=>list.reduce((sum,entry)=>sum+valueOf(entry,state.enemy,state),0)));
      const finalGain=valueOf(option.rare,state.enemy,state)-gearValue+synergy(option.rare,context)*strategy.rareSynergy;
      const reserve=Math.max(strategy.reserve,state.potions===0?3:0);
      const cost=option.price*option.missing;
      const opportunity=cost*.18+(option.requiresSpace&&space<=strategy.rarePackSlots?2:0);
      const delay=(option.missing-(option.offered?1:0))*(1-option.probability);
      const affordable=option.price===0?1:Math.min(1,(Math.max(0,gold-reserve)+option.price)/Math.max(option.price,cost));
      const progress=option.hasCopy&&finalGain>0?(5-option.missing)*2:0;
      const utility=(finalGain/(1+delay*.32)+progress-opportunity)*(.50+.50*affordable);
      return {...option,utility,reserve,cost};
    });
    const prior=target&&options.find(option=>option.id===target.id);
    if(target){
      if(!prior||prior.utility<=0)end(round,emit,"unprofitable");
      else {
        if(prior.missing<target.missing){target.missing=prior.missing;target.lastProgress=round}
        if(round-target.lastProgress>=strategy.rarePatience)end(round,emit,target.blocker??"timeout");
      }
    }
    const viable=options.filter(x=>x.utility>0&&(rejected.get(x.id)??0)<=round&&
      (x.hasCopy||x.offered&&state.gold>=x.price&&(!x.requiresSpace||space>strategy.rarePackSlots)));
    const best=viable.reduce((first,option)=>!first||option.utility>first.utility||
      option.utility===first.utility&&option.id<first.id?option:first,null);
    if(target&&best&&best.id!==target.id&&best.utility>prior.utility*1.45+5+(prior.hasCopy?3:0))end(round,emit,"switched");
    if(!target&&best){
      target={id:best.id,name:best.name,missing:best.missing,lastProgress:round,searchSpent:0};
      emit?.({type:"start",id:target.id,name:target.name,round,missing:best.missing});
    }
    if(!target)return;
    const goal=target.id===best?.id?best:prior;
    if(!goal)return;
    const purchase=state.actions.find(action=>action.type==="buy"&&action.item.id===goal.id);
    const blocker=goal.offered
      ? goal.requiresSpace&&space===0?"space":!purchase||gold-goal.price<goal.reserve?"gold":"priority"
      : "noOffer";
    if(blocker!==target.blocker){
      target.blocker=blocker;emit?.({type:"progress",id:target.id,reason:blocker,missing:goal.missing,round});
    }
    snapshot={goal,purchase,context};
  }
  function modify(action,score,state) {
    if(!snapshot)return score;
    const {goal,purchase,context}=snapshot;
    const {gold,space}=state;
    const budget=Math.max(0,gold-goal.reserve)*strategy.rareBudget;
    const purchaseRoom=goal.missing===1||goal.hasCopy||!goal.requiresSpace||space>strategy.rarePackSlots;
    if(action.type==="buy"&&!action.item.potion){
      if(action===purchase&&purchaseRoom&&goal.price<=budget){
        // A spare going into the backpack does not replace the equipped copy.
        const investment=strength*(2.8+Math.min(40,goal.utility)*.85+(goal.missing===1?6:0));
        return Math.max(score,investment);
      }
      const reserved=Math.min(goal.cost,budget);
      if(action!==purchase&&goal.hasCopy&&gold-action.price<goal.reserve+reserved)
        return score-strength*Math.min(10,(goal.reserve+reserved-gold+action.price)*.6);
    }
    if(action.type==="sell"&&!action.item.potion){
      if(action.item.id===goal.id)return strength===1?-Infinity:score-strength*(7+Math.min(40,goal.utility));
      if(purchase===undefined&&goal.offered&&goal.requiresSpace&&space===0&&score>0)return score+3*strength;
    }
    if(action.type==="reroll"){
      const cost=action.price;
      const allowance=(goal.price+goal.cost*.7+goal.utility*.4+budget*.14)*strategy.rareSearch;
      const free=gold-goal.reserve-goal.price;
      const affordable=cost<=Math.max(0,free)*strategy.rareBudget;
      if(!goal.offered&&goal.hasCopy&&context.rerolls>0&&strategy.rareSearch>0&&affordable&&target.searchSpent+cost<=allowance&&
        (!goal.requiresSpace||space>0)&&goal.probability*(goal.utility+(4-goal.missing)*2)*strategy.rareSearch>=cost*.34){
        chosen=action;
        return Math.max(score,1+strength*(goal.probability*goal.utility*strategy.rareSearch-cost*.34));
      }
      return -Infinity;
    }
    return score;
  }
  function afterAction(action) {
    if(action===chosen&&target)target.searchSpent+=action.price;
  }
  return {review,modify,afterAction};
}

module.exports={controls,rarePlanner};
