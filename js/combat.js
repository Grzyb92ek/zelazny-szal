const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const browserBattleView={
  log:(...args)=>addLog(...args), float:(...args)=>damageFloat(...args),
  refresh:r=>{bars();report(r)}, animate:()=>animatePlayerStrike(),
  callout:(...args)=>{if(typeof battleCallout==="function")battleCallout(...args)},
  sprite:(...args)=>{if(typeof battleSprite==="function")battleSprite(...args)},
  stun:(side,stunned,skips=0)=>{
    const art=$(side==="player"?"playerArt":"enemyArt");
    art.classList.toggle("is-stunned",stunned);
    // Pozostała liczba pominiętych ataków widoczna przy ogłuszonej postaci.
    if(art.dataset){if(stunned)art.dataset.skips=skips;else delete art.dataset.skips}
  },
  cue:(...args)=>{if(typeof battleCue==="function")battleCue(...args)},
  turn:turn=>{$("outcome").textContent="WALKA TRWA · TURA "+turn}
};
const battleView=()=>battleEffects?.runtime?.view??browserBattleView;
const battleObserver=()=>battleEffects?.runtime?.observe;
function observeIntrinsic(side,id,name,action,trigger,changes){
  battleObserver()?.("effect",{side,id,name,action,trigger,changes,
    source:side==="player"?"passive:"+id:"enemy:"+state.enemy.id,
    origin:side==="player"?"Pasywka: "+name:"Przeciwnik: "+state.enemy.name});
}

function animatePlayerStrike(){
  const avatar=$("playerArt");
  avatar.classList.remove("is-attacking");
  void avatar.offsetWidth;
  avatar.classList.add("is-attacking");
}
// Blok działa po uniku, krytyku, pancerzu i przebiciu, a przed redukcją otrzymywanych obrażeń (%).
function attackDamage(raw,armor,penetration,targetHp,hitMultiplier=1,reduction=0,blockPower=0){
  const effectiveArmor=Math.max(0,(armor??0)-(penetration??0));
  const afterArmor=Math.max(1,raw-effectiveArmor)*hitMultiplier;
  const afterBlock=blockPower>0?Math.min(afterArmor,Math.max(1,afterArmor*(1-blockPower/100))):afterArmor;
  return limitedDamage(afterBlock,targetHp,reduction);
}
function rollBlock(side,attack,unblocked,args,critical,random){
  const defender=oppositeEffectSide(side);
  const chance=battleBlockChance(defender);
  if(chance<=0)return unblocked;
  let damage=unblocked;
  if(random()*100<chance){
    const power=battleBlockPower(defender);
    // Zablokowane trafienie zadaje co najmniej 1 obrażenie (o ile trafienie bez bloku zadałoby tyle).
    damage=num(Math.min(unblocked,Math.max(Math.min(1,unblocked),attackDamage(...args,power))));
    attack.block={power,prevented:num(unblocked-damage)};
  }
  battleObserver()?.("block",{side:defender,attacker:side,blocked:Boolean(attack.block),chance,critical,
    power:attack.block?.power??null,prevented:attack.block?.prevented??0});
  return damage;
}
function resolveBattleDamage(side,raw,armor,penetration,hp,attack,reduction,critical,random=Math.random){
  const args=[raw,armor,penetration,hp,attack.hitMultiplier,reduction];
  const unblocked=attackDamage(...args);
  attack.block=null;
  const damage=rollBlock(side,attack,unblocked,args,critical,random);
  const observe=battleObserver();
  if(observe){
    if(!Number.isFinite(raw))observe("invalidStat",{side,stat:"rawDamage",value:raw});
    const withoutArmor=attackDamage(raw,0,0,hp,attack.hitMultiplier,reduction);
    const withoutPenetration=attackDamage(raw,armor,0,hp,attack.hitMultiplier,reduction);
    observe("hit",{side,damage,critical,raw,armor,penetration,ignoredArmor:attack.ignoreArmor||attack.armorRemaining<1,blocked:Boolean(attack.block),
      effectiveArmor:Math.max(0,armor-penetration), prevented:num(withoutArmor-unblocked),
      recovered:num(unblocked-withoutPenetration)});
  }
  return damage;
}
function blockLog(block){
  return block?" · BLOK −"+block.prevented+" (siła "+block.power+"%)":"";
}
// Zablokowany atak nadal jest trafieniem: po zdarzeniach bloku rozliczane są trafienie, obrażenia, leczenie i odbicie.
function settleBlock(defender,attacker,damage,block,critical){
  if(!block)return;
  const view=battleView();
  view.callout?.(defender,"BLOK","block");
  emitBattleEffect(defender,"onBlock",{damage,critical,prevented:block.prevented});
  emitBattleEffect(attacker,"onBlocked",{damage,critical,prevented:block.prevented});
}
function penetrationLog(value){
  return value>0?" · przebicie "+value:"";
}
function settleHitEffects(r,playerAttacks,critical=false){
  const enemy=state.enemy;
  const attacker=playerAttacks?"player":"enemy";
  const defender=oppositeEffectSide(attacker);
  const art=playerAttacks?"playerArt":"enemyArt";
  const hp=effectHp(attacker);
  let current=hp;
  if(hp>0){
    function heal(amount,label,logZero=false){
      const healed=num(Math.min(amount,effectMaxHp(attacker)-current));
      current=num(current+healed);
      if(healed>0||logZero)battleView().log?.(label+": +"+healed+" HP",true);
      return healed;
    }
    if(playerAttacks&&critical&&state.passive?.id==="bloodlust"){
      const healed=heal(3,"Żądza krwi",true);
      observeIntrinsic(attacker,"bloodlust","Żądza krwi","heal","onCrit",{hp:healed,effectiveHealing:healed});
    }
    if(!playerAttacks&&enemy.skill==="lifesteal"&&r.enemyHits%enemy.interval===0){
      const healed=heal(enemy.power,"Wampiryzm",true);
      observeIntrinsic(attacker,"lifesteal","Wampiryzm","heal","onHit",{hp:healed,effectiveHealing:healed});
    }
    let healed=num(current-hp);
    setEffectHp(attacker,current);
    const healing={amount:battleStat(attacker,"healOnHit")};
    if(healing.amount>0)emitBattleEffect(attacker,"beforeHitHeal",{healing});
    current=effectHp(attacker);
    const beforeHitHeal=current;
    const available=Math.max(0,effectMaxHp(attacker)-current);
    if(current>0&&healing.amount>0&&available>0)heal(healing.amount,"Przywracanie zdrowia"+(playerAttacks?"":" — "+enemy.name));
    healed=num(healed+current-beforeHitHeal);
    if(healed>0&&current>0){
      setEffectHp(attacker,current);
      battleObserver()?.("heal",{side:attacker,amount:healed,kind:"hit"});
      battleView().float?.(art,healed,false,true);
      emitBattleEffect(attacker,"onHeal",{healed});
    }
    const overflow=num(Math.max(0,healing.amount-available));
    if(overflow>0&&effectHp(attacker)>0)emitBattleEffect(attacker,"onHitHealOverflow",{overflow});
  }

  const afterHeal=effectHp(attacker);
  const reflection={amount:battleStat(defender,"damageReflect"),multiplier:1};
  if(afterHeal>0)emitBattleEffect(defender,"beforeReflect",{reflection});
  const reflected=limitedDamage(reflection.amount*reflection.multiplier,effectHp(attacker),incomingDamageReduction(attacker));
  if(reflected>0){
    setEffectHp(attacker,num(effectHp(attacker)-reflected));
    const reportKey=playerAttacks?"received":"dealt";
    r[reportKey]=num(r[reportKey]+reflected);
    const reflector=playerAttacks?" — "+enemy.name:"";
    battleObserver()?.("reflect",{side:defender,amount:reflected});
    battleView().log?.("Odbicie obrażeń"+reflector+": "+reflected+" obrażeń",true);
    battleView().float?.(art,reflected,false);
    notifyEffectDamage(attacker,defender,reflected);
  }
}

function effectAttack(side){
  countEffectAttack(side);
  const attack={multiplier:1,hitMultiplier:1,damageBonus:0,ignoreArmor:false,armorRemaining:1,dodged:false};
  emitBattleEffect(side,"onAttack",{attack});
  if(state.hp>0&&state.enemyHp>0)emitBattleEffect(oppositeEffectSide(side),"beforeIncomingAttack",{attack});
  return attack;
}

// Szansa na unik z statystyki dodgeChance. Rzut następuje tylko przy dodatniej szansie, więc nie zmienia kolejności losowań.
function rollDodgeStat(defender,attack,random){
  if(attack.dodged)return false;
  const chance=limitedStat(defender,"dodgeChance");
  if(chance<=0||!(random()*100<chance))return false;
  attack.dodged=true;
  return true;
}

function missedAttack(side){
  battleObserver()?.("dodge",{side});
  battleView().sprite?.(side,"dodge");
  battleView().callout?.(side,"UNIK","dodge");
  battleView().log?.(effectOwnerName(side)+": unik!",true);
  emitBattleEffect(side,"onDodge");
}

function resolveAttackCritical(side,dodged,random){
  const chance=battleCriticalChance(side);
  const critical=!dodged&&(side==="player"||chance>0)&&random()*100<chance;
  emitBattleEffect(side,"afterAttackRoll",{critical,dodged});
  return critical;
}

function playerStrike(r,random=battleEffects?.runtime?.random??Math.random){
  const view=battleView();
  if(effectAttackSkipped("player"))return;
  view.sprite?.("player","attack");
  view.animate?.();
  const attack=effectAttack("player");
  if(state.hp<=0||state.enemyHp<=0){view.refresh?.(r);return}
  const enemy=state.enemy;
  const naturalDodge=!attack.dodged&&enemy.skill==="dodge"&&random()<enemy.power/100;
  if(!naturalDodge)rollDodgeStat("enemy",attack,random);
  const dodged=attack.dodged||naturalDodge;
  const crit=resolveAttackCritical("player",dodged,random);
  if(dodged){
    if(naturalDodge)observeIntrinsic("enemy","dodge","Unik","dodge","beforeIncomingAttack");
    missedAttack("enemy");
    view.refresh?.(r);
    return;
  }
  if(state.hp<=0||state.enemyHp<=0){view.refresh?.(r);return}
  if(crit)view.sprite?.("player","critical");
  emitBattleEffect("player","beforeAttackDamage",{attack,critical:crit});
  if(state.hp<=0||state.enemyHp<=0){view.refresh?.(r);return}
  let damage=battleStat("player","dmg");
  const passive=state.passive?.id;
  if(passive==="berserk"&&state.hp<state.max*.5){
    damage*=1.2;view.log?.("Berserk: +20% DMG",true);
    observeIntrinsic("player","berserk","Berserk","scaleAttack","beforeAttackDamage",{attackMultiplier:.2});
  }
  if(passive==="executioner"&&state.enemyHp<enemy.hp*.25){
    damage*=1.25;view.log?.("Egzekutor: +25% DMG",true);
    observeIntrinsic("player","executioner","Egzekutor","scaleAttack","beforeAttackDamage",{attackMultiplier:.25});
  }
  damage*=attack.multiplier*(1+battleStat("player","attackDamageBonus")/100)*(1+attack.damageBonus/100);
  if(crit){damage=Math.floor(damage*battleStat("player","critD")/100);r.crits++}
  const armor=attack.ignoreArmor?0:num(battleStat("enemy","armor")*attack.armorRemaining), penetration=battleStat("player","armorPenetration");
  const actual=resolveBattleDamage("player",damage,armor,penetration,state.enemyHp,attack,incomingDamageReduction("enemy"),crit,random);
  state.enemyHp=num(state.enemyHp-actual);
  r.dealt=num(r.dealt+actual);
  r.hits++;
  view.log?.(selectedClass().name+": "+actual+" obrażeń"+(crit?" (KRYTYK)":"")+(armor?" · pancerz "+armor:"")+penetrationLog(penetration)+blockLog(attack.block));
  view.float?.("enemyArt",actual,crit);
  settleBlock("enemy","player",actual,attack.block,crit);
  notifyEffectDamage("enemy","player",actual,crit,false,true);
  emitBattleEffect("player","onHit",{damage:actual,critical:crit});
  if(crit)emitBattleEffect("player","onCrit",{damage:actual,critical:true});
  settleHitEffects(r,true,crit);
  checkEffectKill("enemy","player");
  view.refresh?.(r);
}

function applyEnemyHit(r,damage,critical=false,landed=damage>0,block=null){
  if(!landed)return;
  const view=battleView();
  const enemy=state.enemy;
  state.hp=num(state.hp-damage);
  r.received=num(r.received+damage);
  r.enemyHits++;
  // The browser's combat log reads this stat. Keep the read in both modes for conditional modifiers.
  const penetration=battleStat("enemy","armorPenetration");
  view.log?.(enemy.name+": "+damage+" obrażeń"+(critical?" (KRYTYK)":"")+penetrationLog(penetration)+blockLog(block));
  view.float?.("playerArt",damage,critical);
  settleBlock("player","enemy",damage,block,critical);
  notifyEffectDamage("player","enemy",damage,critical,false,true);
  emitBattleEffect("enemy","onHit",{damage,critical});
  if(critical)emitBattleEffect("enemy","onCrit",{damage,critical:true});
  settleHitEffects(r,false,critical);
  checkEffectKill("player","enemy");
  view.refresh?.(r);
}

function enemyStrike(r,random=battleEffects?.runtime?.random??Math.random){
  const view=battleView();
  if(effectAttackSkipped("enemy"))return;
  view.sprite?.("enemy","attack");
  const attack=effectAttack("enemy");
  if(state.hp<=0||state.enemyHp<=0){view.refresh?.(r);return}
  r.enemyAttempts=(r.enemyAttempts??0)+1;
  rollDodgeStat("player",attack,random);
  const crit=resolveAttackCritical("enemy",attack.dodged,random);
  if(attack.dodged){missedAttack("player");view.refresh?.(r);return}
  if(state.hp<=0||state.enemyHp<=0){view.refresh?.(r);return}
  const enemy=state.enemy;
  if(crit)view.sprite?.("enemy","critical");
  emitBattleEffect("enemy","beforeAttackDamage",{attack,critical:crit});
  if(state.hp<=0||state.enemyHp<=0){view.refresh?.(r);return}
  // Kradzież działa przy każdym ataku przeciwnika, który nie został uniknięty. Skradzione złoto przepada.
  if(enemy.skill==="stealGold"){r.stealAttempts=(r.stealAttempts??0)+1}
  if(enemy.skill==="stealGold"&&random()*100<enemy.stealChance){
    r.stealSuccesses=(r.stealSuccesses??0)+1;
    const amount=Math.max(0,Math.min(enemy.stealGold,state.gold));
    state.gold=Math.max(0,state.gold-amount);
    r.stolen=num(r.stolen+amount);
    if(amount>0){
      view.log?.(enemy.name+": kradnie "+amount+" złota!",true);
      view.callout?.("player","-"+amount+" złota","gold");
    }
  }
  let raw=battleStat("enemy","dmg");
  if(enemy.skill==="charge"&&r.enemyAttempts===1){
    raw*=enemy.power;
    observeIntrinsic("enemy","charge","Szarża","scaleAttack","beforeAttackDamage",{attackMultiplier:enemy.power-1});
    view.log?.(enemy.name+": SZARŻA ×"+enemy.power+"!",true);
  }
  raw*=attack.multiplier*(1+battleStat("enemy","attackDamageBonus")/100)*(1+attack.damageBonus/100);
  if(crit)raw=Math.floor(raw*battleStat("enemy","critD")/100);
  applyEnemyHit(r,resolveBattleDamage("enemy",raw,attack.ignoreArmor?0:num(battleStat("player","armor")*attack.armorRemaining),
    battleStat("enemy","armorPenetration"),state.hp,attack,incomingDamageReduction("player"),crit,random),crit,true,attack.block);
}
function bonusAttack(e,random=battleEffects?.runtime?.random??Math.random){return e.skill==="extra"&&random()<e.power/100}
function battleReport(){return {dealt:0,received:0,crits:0,hits:0,enemyHits:0,reward:0,purse:0,healed:0,exp:0,stolen:0,stealAttempts:0,stealSuccesses:0,generalPoints:0,subclassPoints:0}}
function attackBudget(carry,speed){const total=carry+Math.round(speed*100);return {attacks:Math.floor(total/100),carry:total%100}}
function battleStrike(side,r,kind="regular",source){
  battleEffects?.runtime?.checkpoint?.("strike");
  battleObserver()?.("strike",{side,kind,source});
  if(side==="player")playerStrike(r);
  else enemyStrike(r);
  expireAttackLayers(side);
}

// The browser waits at each yield. Local runners advance the same mechanics synchronously.
function* battleSteps(r,active,runtime={}){
  const view=runtime.view??browserBattleView;
  const alive=()=>state.enemyHp>0&&state.hp>0;
  const enemy=state.enemy;
  // Walka liczy się do próby tylko wtedy, gdy rozpoczęła się już po jej aktywacji.
  const trialAtStart=state.quests?.activeTrial??null;
  let turn=0,attackCarry=0,enemyCarry=0;
  beginBattleEffects(r,runtime);
  view.refresh?.(r);
  yield 300;
  yield* effectAttackSteps(r,active);
  while(active()&&alive()){
    runtime.checkpoint?.("turn");
    turn++;
    runtime.observe?.("turn",{turn});
    view.turn?.(turn);
    view.log?.("Tura "+turn,true);
    startEffectTurn("player");
    yield* effectAttackSteps(r,active);
    if(!active())return;
    const budget=attackBudget(attackCarry,Math.max(.25,battleStat("player","speed")));
    attackCarry=budget.carry;
    if(budget.attacks===0&&alive())view.log?.(selectedClass().name+": przygotowuje kolejny atak ("+attackCarry+"/100)");
    for(let a=0;a<budget.attacks&&alive();a++){
      if(!active())return;
      battleStrike("player",r);
      yield 300;
      if(!active())return;
      yield* effectAttackSteps(r,active);
    }
    if(!active())return;
    endEffectTurn("player");
    yield* effectAttackSteps(r,active);
    if(!active())return;
    if(alive()){
      startEffectTurn("enemy");
      yield* effectAttackSteps(r,active);
      if(!active())return;
      const budget=attackBudget(enemyCarry,Math.max(.25,battleStat("enemy","speed")));
      enemyCarry=budget.carry;
      for(let a=0;a<budget.attacks&&alive();a++){
        battleStrike("enemy",r);
        yield 300;
        if(!active())return;
        yield* effectAttackSteps(r,active);
        if(!active())return;
        if(a===0&&alive()&&bonusAttack(enemy)){
          observeIntrinsic("enemy","extra","Dodatkowy atak","extraAttack","legacyBonus");
          view.log?.(enemy.name+": dodatkowy atak!",true);
          secondaryEffectAttack(()=>battleStrike("enemy",r,"bonus"));
          yield 300;
          if(!active())return;
          yield* effectAttackSteps(r,active);
        }
      }
      if(!active())return;
      endEffectTurn("enemy");
      yield* effectAttackSteps(r,active);
    }
    view.refresh?.(r);
  }
  if(!active())return;
  yield 350;
  if(!active())return;
  state.dead=state.hp<=0;
  const outcome=state.dead?(state.enemyHp<=0?"doubleDeath":"loss"):"win";
  view.sprite?.("player",state.dead?"death":"victory");
  view.sprite?.("enemy",state.enemyHp<=0?"death":"victory");
  battleVictoryEffects(!state.dead);
  if(!state.dead){
    state.wins++;
    r.purse=purseReward();
    if(r.purse)view.log?.("Sakiewka: +"+r.purse+" złota",true);
    // Próba blokuje samo leczenie po walce. Statystyka regeneracji zostaje bez zmian dla innych efektów.
    const regenBlocked=questRule("noPostBattleRegen");
    r.healed=regenBlocked?0:num(Math.min(battleStat("player","regen"),state.max-state.hp));
    state.hp=num(state.hp+r.healed);
    view.log?.(regenBlocked?questRuleReason("noPostBattleRegen","Regeneracja zablokowana"):"Regeneracja: +"+r.healed+" HP",true);
    if(r.healed>0){
      runtime.observe?.("heal",{side:"player",amount:r.healed,kind:"regeneration"});
      view.float?.("playerArt",r.healed,false,true);
      emitBattleEffect("player","onHeal",{healed:r.healed});
    }
    r.exp=enemyExpReward(enemy);
    state.exp+=r.exp;
    // Nagroda punktowa przeciwnika (np. bossa); klucz rundy chroni przed podwójnym przyznaniem.
    const points=grantSkillPoints(enemy,"enemy:"+enemy.id+":"+state.round);
    if(points){
      r.generalPoints=points.general;r.subclassPoints=points.subclass;
      view.log?.("Nagroda za przeciwnika: "+skillRewardText(points),true);
    }
  }
  const effectGold=battleEndEffects();
  // Nagrody oznaczone jako niepodlegające mnożnikom (unscaledReward) są doliczane po mnożnikach nagrody.
  const fixedGold=battleEffects.fixedGold;
  const reward=state.dead?effectGold+fixedGold:Math.floor(num((enemy.gold+r.purse+effectGold)*battleEffects.rewardScale))+fixedGold;
  state.gold+=reward-effectGold-fixedGold;
  r.reward=reward;
  if(runtime.observe)removeBattleLayers(()=>true,"battleEnded");
  battleEffects=null;
  const leveledUp=!state.dead&&awardSkillLevels(view.log??null);
  // Po rozliczeniu doświadczenia: rotacja kategorii i jedno losowanie dodatkowego starcia po kategorii 3.
  if(!state.dead)advanceEnemyRotation(enemy);
  // Zadania liczą zwycięstwo dopiero po pełnym rozliczeniu walki (nagrody, regeneracja, EXP, awanse).
  if(!state.dead)questAfterVictory(trialAtStart,view.log??null,enemy);
  state.phase=state.dead?"dead":"result";
  runtime.observe?.("finish",{outcome,turns:turn,hp:state.hp,enemyHp:state.enemyHp,...r});
  return {outcome,turns:turn,leveledUp};
}

async function playBattleSteps(steps){
  let step=steps.next();
  while(!step.done){
    await wait(step.value);
    step=steps.next();
  }
  return step.value;
}

async function fight({random,observe,resumeSeed}={}){
  if(state.location!=="arena"||state.phase!=="main"||pending!==null||!state.enemy)return;
  // Przeglądarka losuje walkę z zapisanego ziarna: po odświeżeniu ta sama walka ma ten sam przebieg (js/save.js).
  let saved=false;
  // Zatwierdzenie walki usuwa pozostałe opcje ścieżek; zapis sprzed starcia zawiera już tylko wybranego przeciwnika.
  const unchosen=state.enemyOptions;
  questHuntNoteChoice(unchosen,state.enemy);
  state.enemyOptions=[];
  if(!random&&typeof beginBattleSave==="function"){
    const seed=beginBattleSave(resumeSeed);
    if(seed===false){state.enemyOptions=unchosen;return}
    if(seed!==null){random=createRunPrng(seed);saved=true}
  }
  state.phase="combat";
  renderLocationLinks();
  const token=++battleToken;
  const active=()=>token===battleToken&&state.phase==="combat";
  $("main").classList.add("hidden");
  syncSkillControls();
  hideEquipmentTooltip();
  $("combat").classList.remove("hidden");
  $("continue").classList.add("hidden");
  $("battleText").replaceChildren();
  $("outcome").textContent="WALKA TRWA";
  const enemy=state.enemy,r=battleReport();
  $("battleTitle").textContent="Runda "+state.round+" – "+enemyDisplayName(enemy);
  $("playerArt").classList.remove("is-attacking","hit");
  renderEnemySprite(enemy.art,enemy.image);
  if(typeof battleSprite==="function")for(const side of ["player","enemy"])battleSprite(side,"idle");
  $("enemyName").textContent=enemyDisplayName(enemy);
  $("enemyAbility").textContent=enemyAbilities(enemy).map(ability=>ability.name+": "+ability.description).join(" ");
  $("battleSubclass").textContent=selectedSubclass()?.name??"";
  window.scrollTo(0,0);
  try{
    const result=await playBattleSteps(battleSteps(r,active,{random,observe,trace:Boolean(observe)}));
    if(!result)return;
    if(saved)saveBattleResult(result,r);
    renderLocationLinks();
    renderCharacter();
    bars();report(r);
    if(r.generalPoints||r.subclassPoints)refreshSkillPoints();
    $("outcome").textContent=state.dead?"KONIEC GRY":"ZWYCIĘSTWO";
    addLog(state.dead?selectedClass().name+" poległ.":"Zwycięstwo! +"+r.reward+" złota, +"+r.exp+" EXP",true);
    $("continue").classList.toggle("hidden",state.dead);
    if(state.dead)finishScore();
    else if(result.leveledUp)showLevelUp();
    return result;
  }finally{
    if(token===battleToken){battleEffects=null;syncStunVisual()}
  }
}
