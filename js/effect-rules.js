const effectTriggers = {
  onHit:"Po trafieniu",onCrit:"Po trafieniu krytycznym",onDamaged:"Po otrzymaniu obrażeń",
  onKill:"Po zabiciu",onBattleStart:"Na początku walki",onVictory:"Po zwycięstwie",
  onAttack:"Przy ataku",onDodge:"Po uniku",onHeal:"Po skutecznym leczeniu",
  onTurnStart:"Na początku własnej tury",onTurnEnd:"Na końcu własnej tury",
  onBattleEnd:"Po zakończeniu walki",onUse:"Po użyciu przedmiotu użytkowego",
  beforeIncomingAttack:"Przy nadchodzącym ataku",beforeAttackDamage:"Przed obliczeniem obrażeń ataku",
  beforeHitHeal:"Przed leczeniem przy trafieniu",onHitHealOverflow:"Po przekroczeniu limitu leczenia przy trafieniu",
  beforeReflect:"Przed odbiciem obrażeń",afterAttackRoll:"Po rozstrzygnięciu uniku i krytyka",
  onStun:"Po skutecznym ogłuszeniu przeciwnika",onBlock:"Po zablokowaniu ataku przeciwnika",onBlocked:"Po zablokowaniu własnego ataku przez przeciwnika",
  whileCondition:"Dopóki spełniony jest warunek"
};
const effectActions = {
  damage:"Dodatkowe obrażenia",heal:"Leczenie HP",healPercent:"Leczenie (% maks. HP)",
  stat:"Zmiana statystyki",extraAttack:"Dodatkowy atak",skipAttack:"Pominięcie ataku",
  reduceArmor:"Zmniejszenie pancerza",gold:"Dodatkowe złoto",survive:"Ochrona przed śmiercią",
  scaleAttack:"Mnożnik obrażeń ataku",ignoreArmor:"Zignorowanie pancerza",
  scaleHitHeal:"Mnożnik leczenia przy trafieniu",overflowDamage:"Obrażenia z nadmiaru leczenia",
  reflectFromArmor:"Odbicie z aktualnego pancerza (%)",dodge:"Unik nadchodzącego ataku",
  maxHpGain:"Permanentny wzrost maks. HP",scaleReward:"Mnożnik całej nagrody w złocie",
  scaleReflect:"Mnożnik odbicia obrażeń",scaleHitDamage:"Mnożnik obrażeń trafienia po pancerzu",
  damageFromStat:"Dodatkowe obrażenia z aktualnej statystyki",conditionalStat:"Warunkowa zmiana statystyki",
  statFromStat:"Statystyka zależna od innej statystyki",
  ignoreArmorPercent:"Zignorowanie części pancerza (%)",statFromGold:"Statystyka zależna od posiadanego złota",
  goldFromGold:"Dodatkowa nagroda zależna od posiadanego złota",
  amplifyStat:"Wzmocnienie kumulowanych premii statystyki (%)",
  damagePerStack:"Dodatkowe obrażenia za każdą kumulację statystyki",
  damageByOpponentHp:"Premia do obrażeń zależna od HP przeciwnika (progi)",
  damageByOwnHp:"Premia do obrażeń zależna od utraconego HP właściciela (kroki)"
};
const effectActionTriggers = {
  scaleAttack:["onAttack","beforeAttackDamage"],ignoreArmor:["beforeAttackDamage"],
  scaleHitHeal:["beforeHitHeal"],overflowDamage:["onHitHealOverflow"],reflectFromArmor:["beforeReflect"],
  dodge:["beforeIncomingAttack"],scaleReward:["onVictory","onBattleEnd"],
  scaleReflect:["beforeReflect"],scaleHitDamage:["beforeAttackDamage"],conditionalStat:["whileCondition"],
  statFromStat:["whileCondition"],statFromGold:["whileCondition"],ignoreArmorPercent:["beforeAttackDamage"],
  goldFromGold:["onVictory"],amplifyStat:["whileCondition"],damagePerStack:["onDamaged"],
  damageByOpponentHp:["beforeAttackDamage"],damageByOwnHp:["beforeAttackDamage"]
};
const ownEffectAction = action => ["survive","extraAttack","scaleAttack","ignoreArmor","scaleHitHeal","reflectFromArmor","dodge","scaleReflect","scaleHitDamage","conditionalStat","statFromStat","statFromGold","ignoreArmorPercent","goldFromGold","amplifyStat","damagePerStack","damageByOpponentHp","damageByOwnHp"].includes(action);
const effectStats = {
  dmg:"DMG",armor:"Pancerz",healOnHit:"Przywracanie zdrowia",
  damageReflect:"Odbicie obrażeń",armorPenetration:"Przebicie pancerza",
  speed:"Szybkość ataku",crit:"Szansa na krytyk",critD:"Obrażenia krytyczne",
  regen:"Regeneracja",goldBonus:"Złoto po zwycięstwie",
  damageReduction:"Redukcja otrzymywanych obrażeń (%)",critFloor:"Minimalna szansa na krytyk (%)",
  attackDamageBonus:"Premia do obrażeń ataku (%)",blockChance:"Szansa na blok (%)",blockPower:"Siła bloku (p.p.)",dodgeChance:"Szansa na unik (%)",
  shopDiscount:"Zniżka na zakupy (%)",shopRerolls:"Dodatkowe przelosowania sklepu",
  damageTaken:"Otrzymywane obrażenia (%)"
};
// Dodatkowa statystyka postaci poza efektami: procentowy wzrost maks. HP liczony w recalc().
const extraCharacterStats = {maxHpPercent:"Maks. HP (%)"};
// Zasady bloku. Wartości edytuje Game Designer Studio w katalogu efektów (data/effects.js, pole rules).
const defaultBlockRules = {blockChanceMax:75,blockPowerBase:50,blockPowerMax:80};
const blockRules = catalog => ({...defaultBlockRules,...(catalog?.rules??{})});
const playerOnlyEffectStats = ["regen","goldBonus","shopDiscount","shopRerolls"];
// Limity statystyk globalnych (kod gry): unik, zniżka na zakupy i liczba dodatkowych przelosowań.
const statLimits = {dodgeChance:75,shopDiscount:90,shopRerolls:20};
const effectClearEvents = ["onCrit","afterAttackRoll","onHit"];
const effectCriticalEvents = ["onHit","onDamaged","beforeAttackDamage","onBlock","onBlocked"];
const effectUsesStat = action => ["stat","damageFromStat","conditionalStat","statFromStat","statFromGold","amplifyStat","damagePerStack"].includes(action);
const effectChangesStat = action => ["stat","conditionalStat","statFromStat","statFromGold"].includes(action);
const effectHasCap = effect => ["statFromStat","statFromGold","goldFromGold"].includes(effect.action)||
  (effect.action==="stat"&&effect.stack&&effect.maxStacks===0&&effect.duration!=="turns");
const effectCanHeal = effect => effect.action==="survive"||(effect.action==="stat"&&effect.trigger==="onDamaged"&&effect.target==="self");
const effectDurations = {turns:"Przez określoną liczbę tur",attacks:"Przez określoną liczbę własnych ataków",battle:"Do końca walki",permanent:"Permanentnie"};
// Ogłuszenie pomija domyślnie jeden atak; pole skips ustawia liczbę pomijanych ataków (limit zgodny z maxEffectAttacks).
const maxStunSkips = 8;
const timedEffect = action => action==="stat"||action==="reduceArmor";
const effectHasValue = action => !["extraAttack","skipAttack","survive","ignoreArmor","dodge","damageByOpponentHp"].includes(action);
const goldScaledAction = action => ["statFromGold","goldFromGold"].includes(action);
const multiplierEffect = action => ["scaleAttack","scaleHitHeal","overflowDamage","scaleReward","scaleReflect","scaleHitDamage"].includes(action);
const percentEffect = action => ["healPercent","reflectFromArmor","damageFromStat","statFromStat","ignoreArmorPercent","goldFromGold","amplifyStat","damageByOwnHp"].includes(action);
const combatOnlyAction = effect => ["damage","damagePerStack","extraAttack","skipAttack","survive","scaleAttack","ignoreArmor","scaleHitHeal","overflowDamage","reflectFromArmor","dodge","scaleReflect","scaleHitDamage","damageFromStat","ignoreArmorPercent","damageByOpponentHp","damageByOwnHp"].includes(effect.action) ||
  (timedEffect(effect.action)&&effect.duration!=="permanent");

// Premie do obrażeń zależne od HP. Obie akcje dodają procenty do wspólnej puli ataku (attack.damageBonus),
// więc sumują się addytywnie ze sobą, a pula mnoży obrażenia jednokrotnie: (1 + suma / 100).
const maxDamageTiers = 10;
const maxDamageBonus = 1000;
// Progi względem HP przeciwnika: obowiązuje najniższy spełniony próg (HP ściśle poniżej progu), progi się nie kumulują.
function damageTierBonus(effect,hp,max){
  if(!(max>0)||!Array.isArray(effect.tiers))return 0;
  let best=null;
  for(const tier of effect.tiers){
    if(hp*100<tier.hp*max&&(!best||tier.hp<best.hp))best=tier;
  }
  return best?best.bonus:0;
}
// Kroki względem własnego HP: premia za każdy pełny krok utraconego HP poniżej progu początkowego.
function damageStepBonus(effect,hp,max){
  if(!(max>0)||!(effect.stepPercent>0))return 0;
  const steps=Math.floor((effect.startPercent*max-100*hp)/(effect.stepPercent*max)+1e-9);
  return steps>0?Math.round(steps*effect.value*1e6)/1e6:0;
}
function damageHpBonus(effect,hp,max){
  return effect.action==="damageByOpponentHp"?damageTierBonus(effect,hp,max):effect.action==="damageByOwnHp"?damageStepBonus(effect,hp,max):0;
}
const damageTierList = tiers => [...tiers].sort((a,b)=>b.hp-a.hp);

function damageBonusIssue(effect){
  const tiered=effect.action==="damageByOpponentHp",stepped=effect.action==="damageByOwnHp";
  if(!tiered&&effect.tiers!==undefined)return "Progi dotyczą premii zależnej od HP przeciwnika.";
  if(!stepped&&(effect.startPercent!==undefined||effect.stepPercent!==undefined))
    return "Próg początkowy i krok dotyczą premii zależnej od utraconego HP właściciela.";
  if(tiered){
    const rows=effect.tiers;
    if(!Array.isArray(rows)||rows.length<1||rows.length>maxDamageTiers)return "Podaj od 1 do "+maxDamageTiers+" progów HP przeciwnika.";
    const seen=new Set();
    for(const row of rows){
      if(!row||typeof row!=="object"||Array.isArray(row)||Object.keys(row).some(key=>!["hp","bonus"].includes(key))||
          !Number.isFinite(row.hp)||row.hp<=0||row.hp>100||!Number.isFinite(row.bonus)||row.bonus<=0||row.bonus>maxDamageBonus||seen.has(row.hp))
        return "Każdy próg wymaga unikalnego HP w zakresie 0–100% (bez 0) i premii od 0 do "+maxDamageBonus+"%.";
      seen.add(row.hp);
    }
  }
  if(stepped){
    if(!Number.isFinite(effect.startPercent)||effect.startPercent<=0||effect.startPercent>100)return "Próg początkowy to HP właściciela w zakresie 0–100% (bez 0).";
    if(!Number.isFinite(effect.stepPercent)||effect.stepPercent<=0||effect.stepPercent>100)return "Krok utraconego HP to wartość w zakresie 0–100% (bez 0).";
    if(effect.value>maxDamageBonus)return "Premia za krok wynosi najwyżej "+maxDamageBonus+"%.";
  }
  return "";
}

function effectCombinationIssue(effect){
  const bonusIssue=damageBonusIssue(effect);
  if(bonusIssue)return bonusIssue;
  if(effect.trigger==="whileCondition"&&!["conditionalStat","statFromStat","statFromGold","amplifyStat"].includes(effect.action))
    return "Stały warunek wymaga warunkowej zmiany statystyki, statystyki zależnej od innej statystyki albo od złota lub wzmocnienia kumulowanych premii.";
  if(["conditionalStat","statFromStat","statFromGold"].includes(effect.action)&&effect.target!=="self")return "Warunkowa premia dotyczy właściciela.";
  if(effect.action==="statFromGold"&&effect.stat==="goldBonus")return "Premia ze złota nie może zwiększać wartości złota po zwycięstwie.";
  if(effect.rankScale!==undefined&&!["value","chance"].includes(effect.rankScale))return "Skalowanie rangą dotyczy wartości albo szansy.";
  if(effect.rankScale==="chance"&&effect.trigger==="whileCondition")return "Stały warunek nie ma szansy, którą można skalować rangą.";
  if(effect.rankScale==="value"&&!effectHasValue(effect.action)&&!effect.healPercent)return "Ta akcja nie ma wartości skalowanej rangą.";
  if(effect.action==="statFromStat"&&(!effect.sourceStat||effect.sourceStat===effect.stat))
    return "Statystyka źródłowa musi różnić się od zmienianej.";
  if(effect.action==="survive"&&(effect.trigger!=="onDamaged"||effect.target!=="self"))
    return "Ochrona przed śmiercią wymaga zdarzenia otrzymania obrażeń i celu Właściciel.";
  if(effect.action==="survive"&&effect.nonLethalOnly)return "Ochrona przed śmiercią wymaga śmiertelnych obrażeń.";
  if(effect.action==="extraAttack"&&effect.target!=="self")return "Dodatkowy atak wykonuje właściciel.";
  // Ogłuszenie (pominięcie ataku) ma dwa tryby: co N skutecznych trafień albo X% szansy przy trafieniu.
  if(effect.action==="skipAttack"&&(effect.every??1)>1&&(effect.chance??100)<100)
    return "Ogłuszenie działa co N trafień albo z szansą przy trafieniu. Wybierz jeden tryb.";
  if(effect.action==="skipAttack"&&effect.chance===0)return "Szansa ogłuszenia musi być większa od 0%.";
  if(effect.skips!==undefined&&(effect.action!=="skipAttack"||!Number.isSafeInteger(effect.skips)||effect.skips<1||effect.skips>maxStunSkips))
    return "Liczba pomijanych ataków dotyczy ogłuszenia i mieści się w zakresie 1–"+maxStunSkips+".";
  if(effect.consumeSource&&(effect.action!=="statFromStat"||effect.value>100))
    return "Odjęcie źródła dotyczy statystyki zależnej od innej statystyki i najwyżej 100% jej wartości.";
  if(effect.sourceCost!==undefined&&(!effect.consumeSource||!Number.isFinite(effect.sourceCost)||effect.sourceCost<0||effect.sourceCost>100))
    return "Koszt źródła wymaga przeniesienia wartości i mieści się w zakresie 0–100%.";
  if(effect.duration==="attacks"&&(!timedEffect(effect.action)||!Number.isSafeInteger(effect.attacks)||effect.attacks<1||effect.attacks>1000))
    return "Czas w atakach wymaga liczby własnych ataków z zakresu 1–1000.";
  if(effect.duration!=="attacks"&&effect.attacks!==undefined)return "Liczba ataków dotyczy wyłącznie czasu trwania w atakach.";
  if(effect.sharedDuration!==undefined&&(typeof effect.sharedDuration!=="boolean"||
      (effect.sharedDuration&&(!effect.stack||!["turns","attacks"].includes(effect.duration)))))
    return "Wspólny czas trwania kumulacji wymaga kumulowania i czasu w turach lub atakach.";
  if(effect.sourceEffectId!==undefined&&(!["amplifyStat","damagePerStack"].includes(effect.action)||
      typeof effect.sourceEffectId!=="string"||!/^[a-z0-9][a-z0-9_-]{0,63}$/.test(effect.sourceEffectId)))
    return "Efekt źródłowy kumulacji dotyczy wzmocnienia i obrażeń za kumulacje i wymaga poprawnego ID efektu.";
  if(effect.action==="amplifyStat"&&(effect.value>1000||effect.target!=="self"))return "Wzmocnienie dotyczy właściciela i wynosi najwyżej 1000%.";
  if(effect.action==="damagePerStack"&&(effect.trigger!=="onDamaged"||effect.target!=="self"))
    return "Obrażenia za kumulacje wymagają zdarzenia otrzymania obrażeń i celu Właściciel.";
  if(ownEffectAction(effect.action)&&effect.target!=="self")return "Ta akcja dotyczy właściciela efektu.";
  if(effect.action==="ignoreArmorPercent"&&effect.value>100)return "Ignorowana część pancerza to najwyżej 100%.";
  if(effect.action==="overflowDamage"&&effect.target!=="opponent")return "Nadmiar leczenia zadaje obrażenia przeciwnikowi.";
  if(effect.criticalOnly&&effect.nonCriticalOnly)return "Wybierz trafienia krytyczne lub zwykłe.";
  if(effect.clearOn&&(!effectClearEvents.includes(effect.clearOn)||effect.action!=="stat"||effect.duration==="permanent"))
    return "Zdarzenie resetuje wyłącznie tymczasową zmianę statystyki.";
  if(effect.totalCap!==undefined&&!effectHasCap(effect))
    return "Limit wartości wymaga kumulowanej zmiany statystyki bez limitu warstw albo statystyki zależnej od innej statystyki.";
  if(effectActionTriggers[effect.action]&&!effectActionTriggers[effect.action].includes(effect.trigger))return "Akcja wymaga innego zdarzenia.";
  if(effect.conditionCrossing&&(effect.trigger!=="onDamaged"||effect.conditionTarget!=="self"||effect.conditionAbove))
    return "Przekroczenie progu w dół wymaga zdarzenia otrzymania obrażeń i warunku HP właściciela.";
  if(["onVictory","onBattleEnd"].includes(effect.trigger)&&combatOnlyAction(effect))
    return "Po zakończeniu walki ta akcja jest niedostępna.";
  if(effect.trigger==="onUse"&&(effect.target!=="self"||effect.conditionTarget==="opponent"||
      !["heal","healPercent","gold","stat","reduceArmor","maxHpGain"].includes(effect.action)||combatOnlyAction(effect)))
    return "Po użyciu przedmiotu poza walką dostępne są akcje własne: leczenie, złoto i permanentne statystyki.";
  if(effect.trigger==="onUse"&&((effect.every??1)!==1||effect.limit))return "Zdarzenie użycia nie korzysta z liczników walki.";
  return "";
}

function effectSourceIssue(effect,kind,potion,skill){
  if(effect.rankScale!==undefined&&kind!=="skill")return "Skalowanie rangą dotyczy wyłącznie umiejętności z kół.";
  if(effect.action==="goldFromGold"&&kind==="enemy")return "Dodatkowa nagroda zależna od złota dotyczy gracza.";
  if(effect.trigger==="onUse"&&!(kind==="item"&&potion))return "Zdarzenie użycia dotyczy tylko przedmiotów użytkowych.";
  if(effect.action==="scaleReward"&&(kind==="enemy"?effect.target!=="opponent"||effect.trigger!=="onBattleEnd":effect.target!=="self"))
    return "Mnożnik dotyczy nagrody gracza. Przeciwnik może zmodyfikować ją efektem końca walki skierowanym na przeciwnika.";
  if(effectUsesStat(effect.action)&&playerOnlyEffectStats.includes(effect.stat)&&
      (kind==="enemy"?!effectChangesStat(effect.action)||effect.target==="self":effectChangesStat(effect.action)&&effect.target==="opponent"))
    return "Wybrana statystyka jest obsługiwana tylko przez postać gracza.";
  return "";
}

const skillNumber=new Intl.NumberFormat("pl-PL",{maximumFractionDigits:6,useGrouping:false});
const skillAmount=value=>skillNumber.format(value);
const skillStatNames={dmg:"obrażenia",healOnHit:"przywracanie zdrowia po trafieniu",
  crit:"szansa na trafienie krytyczne",critD:"obrażenia krytyczne",
  hp:"maksymalne HP",attackDamageBonus:"obrażenia zadawane podczas ataku",regen:"leczenie po zwycięstwie",
  goldBonus:"złoto po zwycięstwie",damageReflect:"odbicie obrażeń",blockChance:"szansa na blok",blockPower:"siła bloku",
  maxHpPercent:"maksymalne HP",dodgeChance:"szansa na unik",shopDiscount:"zniżka na zakupy",shopRerolls:"dodatkowe przelosowania sklepu",damageTaken:"obrażenia otrzymywane"};
const skillStatName=key=>skillStatNames[key]??extraCharacterStats[key]??effectStats[key]?.replace(/ \(%\)$/,"").toLocaleLowerCase("pl")??"statystyka";
const skillUnit=key=>["hp","healOnHit","regen"].includes(key)?" HP":
  ["crit","critD","damageReduction","critFloor","attackDamageBonus","blockChance","maxHpPercent","dodgeChance","shopDiscount","damageTaken"].includes(key)?"%":
  key==="blockPower"?" p.p.":"";
const skillSentence=text=>text.charAt(0).toLocaleUpperCase("pl")+text.slice(1)+(text.endsWith(".")?"":".");

function describeStatChange(key,value){
  if(key==="regen")return "Regeneracja "+skillAmount(value);
  return skillSentence(skillStatName(key)+" "+(value>0?"+":"")+skillAmount(value)+skillUnit(key));
}

function joinDescriptions(parts){
  return parts.map((part,index)=>index<parts.length-1&&!/[.!?]$/.test(part)?part+".":part).join(" ");
}

const effectPlayerTriggers={
  onHit:"po trafieniu",onCrit:"przy trafieniu krytycznym",onDamaged:"po otrzymaniu obrażeń",
  onKill:"po pokonaniu przeciwnika",onBattleStart:"na początku walki",onVictory:"po zwycięstwie",
  onAttack:"przy ataku",onDodge:"po uniku",onHeal:"po odzyskaniu zdrowia",
  onTurnStart:"na początku własnej tury",onTurnEnd:"na końcu własnej tury",
  onBattleEnd:"po walce",onUse:"po użyciu przedmiotu",beforeIncomingAttack:"gdy przeciwnik atakuje",
  beforeAttackDamage:"przy trafieniu",beforeHitHeal:"po trafieniu",onHitHealOverflow:"",
  beforeReflect:"",afterAttackRoll:"po próbie ataku",onBlock:"po udanym bloku",onStun:"po ogłuszeniu przeciwnika",
  onBlocked:"gdy przeciwnik zablokuje twój atak",whileCondition:""
};
const effectStatObject={
  dmg:"obrażenia",armor:"pancerz",speed:"szybkość ataku",crit:"szansę na trafienie krytyczne",
  critD:"obrażenia krytyczne",critFloor:"minimalną szansę na trafienie krytyczne",
  damageReflect:"odbicie obrażeń",damageReduction:"redukcję otrzymywanych obrażeń",goldBonus:"złoto po zwycięstwie",
  healOnHit:"leczenie po trafieniu",regen:"leczenie po zwycięstwie",armorPenetration:"przebicie pancerza",
  attackDamageBonus:"obrażenia zadawane podczas ataku",blockChance:"szansę na blok",blockPower:"siłę bloku",dodgeChance:"szansę na unik",
  shopDiscount:"zniżkę na zakupy",shopRerolls:"liczbę przelosowań sklepu",damageTaken:"obrażenia otrzymywane"
};
const effectStatGenitive={
  dmg:"obrażeń",armor:"pancerza",speed:"szybkości ataku",crit:"szansy na trafienie krytyczne",critD:"obrażeń krytycznych",
  critFloor:"minimalnej szansy na trafienie krytyczne",damageReflect:"odbicia obrażeń",damageReduction:"redukcji otrzymywanych obrażeń",
  goldBonus:"złota po zwycięstwie",healOnHit:"leczenia po trafieniu",regen:"leczenia po zwycięstwie",armorPenetration:"przebicia pancerza",
  attackDamageBonus:"premii do obrażeń ataku",blockChance:"szansy na blok",blockPower:"siły bloku",dodgeChance:"szansy na unik",
  shopDiscount:"zniżki na zakupy",shopRerolls:"przelosowań sklepu",damageTaken:"obrażeń otrzymywanych"
};
const percentPointStats=["crit","critD","critFloor","damageReduction","attackDamageBonus","blockChance","blockPower","dodgeChance","shopDiscount","damageTaken"];
const effectNoun=(value,one,few,many)=>value===1?one:Number.isInteger(value)&&value%10>=2&&value%10<=4&&
  (value%100<12||value%100>14)?few:many;

// Nazwa efektu źródłowego kumulacji z katalogów gry (gdy dostępne); inaczej opis ogólny.
function sourceEffectLabel(id){
  const named=(typeof effectCatalog!=="undefined"?effectCatalog.effects.find(row=>row.id===id)?.name:undefined)??
    (typeof modifierCatalog!=="undefined"?modifierCatalog.find(row=>row.effect?.id===id)?.effect.name:undefined);
  return named?"z efektu „"+named+"” ":"ze wskazanego efektu ";
}

function generateEffectDescription(effect){
  const value=skillAmount(effect.value);
  const percent=skillAmount((effect.value-1)*100);
  const threshold=skillAmount(effect.conditionValue)+(effect.conditionUnit==="percent"?"% HP":" HP");
  const comparison=effect.conditionAbove?(effect.conditionStrict?"powyżej ":"od "):
    (effect.conditionStrict?"poniżej ":"przy najwyżej ");
  const condition=effect.conditionTarget?comparison+threshold+(effect.conditionTarget==="opponent"?" przeciwnika":""):"";
  const turnWord=effectNoun(effect.turns,"turę","tury","tur");
  const duration=effect.duration==="battle"?" do końca walki":effect.duration==="turns"?
    " przez "+skillAmount(effect.turns)+" "+turnWord:effect.duration==="attacks"?
    " na "+skillAmount(effect.attacks)+" "+effectNoun(effect.attacks,"własny atak","własne ataki","własnych ataków"):
    effect.duration==="permanent"?" do końca rozgrywki":"";
  const skipped=effect.skips>1?"pominięcie jego następnych "+skillAmount(effect.skips)+" ataków":
    "pominięcie jego następnego ataku";
  const basic=!effect.every&&!effect.limit&&!effect.runLimit&&(effect.chance??100)===100&&
    !effect.criticalOnly&&!effect.nonCriticalOnly&&!effect.clearOn;
  if(basic&&!effect.nonLethalOnly&&effect.conditionTarget&&effect.conditionStrict&&!effect.conditionAbove){
    if(effect.action==="heal"&&effect.trigger==="onCrit"&&effect.target==="self"&&effect.conditionTarget==="self")
      return skillSentence(condition+" trafienia krytyczne przywracają dodatkowe "+value+" HP");
    if(effect.action==="scaleAttack"&&effect.trigger==="onAttack"&&effect.value>=1&&!effect.stack){
      if(effect.conditionTarget==="opponent")return "Zadajesz "+percent+"% więcej obrażeń przeciwnikom posiadającym mniej niż "+threshold+".";
      return skillSentence(condition+" zadawane obrażenia zwiększają się o "+percent+"%");
    }
    if(effect.action==="conditionalStat"&&effect.stat==="speed"&&effect.value>=0)
      return skillSentence(condition+" szybkość ataku zwiększa się o "+value);
  }
  if(basic&&effect.action==="stat"&&effect.stat==="dmg"&&effect.trigger==="onDamaged"&&effect.hitOnly&&
      effect.target==="self"&&effect.stack&&effect.maxStacks===0&&!condition&&!effect.healPercent&&!effect.nonLethalOnly&&effect.value>0){
    const cap=effect.totalCap?" Maksymalnie +"+skillAmount(effect.totalCap)+" obrażeń.":"";
    return "Każde otrzymane trafienie zwiększa obrażenia o "+value+duration+"."+cap;
  }
  if(effect.action==="stat"&&effect.stat==="attackDamageBonus"&&effect.trigger==="onDamaged"&&effect.healPercent&&
      effect.target==="self"&&effect.conditionCrossing&&effect.conditionStrict&&!effect.conditionAbove&&effect.nonLethalOnly&&
      effect.limit===1&&!effect.runLimit&&!effect.stack&&!effect.every&&(effect.chance??100)===100&&
      !effect.criticalOnly&&!effect.nonCriticalOnly&&!effect.hitOnly&&!effect.clearOn&&effect.value>0){
    return "Raz na walkę, po spadku poniżej "+threshold+", odzyskujesz "+skillAmount(effect.healPercent)+
      "% maksymalnego HP i zadajesz "+value+"% więcej obrażeń"+duration+". Nie zapobiega śmierci.";
  }
  if(effect.action==="amplifyStat"){
    return skillSentence((condition?condition+", ":"")+"kumulowane premie do "+(effectStatGenitive[effect.stat]??"statystyki")+" "+
      (effect.sourceEffectId?sourceEffectLabel(effect.sourceEffectId):"")+"są większe o "+value+"%");
  }
  if(effect.action==="damageByOpponentHp"&&Array.isArray(effect.tiers)){
    return skillSentence((condition?condition+", ":"")+"zadajesz więcej obrażeń osłabionym przeciwnikom: "+
      damageTierList(effect.tiers).map(tier=>"+"+skillAmount(tier.bonus)+"% poniżej "+skillAmount(tier.hp)+"% jego HP").join(", ")+
      ". Obowiązuje najwyższy spełniony próg, a progi się nie sumują");
  }
  if(effect.action==="damageByOwnHp"){
    return skillSentence((condition?condition+", ":"")+"poniżej "+skillAmount(effect.startPercent)+"% własnego HP zadajesz o "+value+
      "% więcej obrażeń za każde pełne "+skillAmount(effect.stepPercent)+"% utraconego HP")+" Premie z HP przeciwnika i własnego HP sumują się.";
  }
  if(effect.action==="damagePerStack"){
    return skillSentence((condition?condition+", ":"")+"po otrzymaniu obrażeń otrzymujesz dodatkowo "+value+" "+
      effectNoun(effect.value,"punkt","punkty","punktów")+" obrażeń za każdą aktywną kumulację premii do "+
      (effectStatGenitive[effect.stat]??"statystyki")+(effect.sourceEffectId?" "+sourceEffectLabel(effect.sourceEffectId).trim():""))+" Dodatkowe obrażenia nie uruchamiają kolejnych efektów otrzymania obrażeń.";
  }
  if(effect.action==="statFromStat"&&effect.consumeSource){
    const source=effectStatGenitive[effect.sourceStat]??"wybranej statystyki";
    if(effect.sourceCost!==undefined)
      return [skillSentence((condition?condition+" ":"")+"dodajesz "+value+"% "+source+" do "+(effectStatGenitive[effect.stat]??"statystyki")+
        ", ale tracisz "+skillAmount(effect.sourceCost)+"% "+source),
        effect.totalCap?"Maksymalna premia: "+skillAmount(effect.totalCap)+skillUnit(effect.stat)+".":null,
        "Obie wartości liczone są z "+source+" sprzed tej zamiany i zmieniają się razem z nią."].filter(Boolean).join(" ");
    return [skillSentence((condition?condition+" ":"")+"zamieniasz "+value+"% "+source+
      " na "+(effectStatObject[effect.stat]??"statystykę")),
      effect.totalCap?"Maksymalnie "+skillAmount(effect.totalCap)+skillUnit(effect.stat)+".":null,
      "Przeniesiona wartość jest odejmowana od źródła i zmienia się razem z nim."].filter(Boolean).join(" ");
  }
  if(effect.action==="statFromStat"){
    const ratio=effect.value/100;
    const points=amount=>percentPointStats.includes(effect.stat)?
      " "+effectNoun(amount,"punkt procentowy","punkty procentowe","punktów procentowych"):skillUnit(effect.stat);
    const source=effectStatGenitive[effect.sourceStat]??"wybranej statystyki";
    return [skillSentence((condition?condition+" ":"")+"każdy punkt "+(effect.sourceStat==="armor"?"aktualnego ":"")+source+
      " zwiększa "+(effectStatObject[effect.stat]??"statystykę")+" o "+skillAmount(ratio)+points(ratio)),
      effect.totalCap?"Maksymalnie +"+skillAmount(effect.totalCap)+points(effect.totalCap)+".":null,
      "Premia zmienia się razem z wartością "+source+"."].filter(Boolean).join(" ");
  }
  if(effect.action==="statFromGold"){
    const step=skillAmount(effect.goldStep??100),minimum=effect.goldMin?skillAmount(effect.goldMin):"";
    const unitText=amount=>percentPointStats.includes(effect.stat)?
      " "+effectNoun(amount,"punkt procentowy","punkty procentowe","punktów procentowych"):skillUnit(effect.stat);
    return [skillSentence((condition?condition+" ":"")+"za każde pełne "+step+" zł posiadanego złota"+(minimum?" powyżej "+minimum+" zł":"")+
      " zwiększasz "+(effectStatObject[effect.stat]??"statystykę")+" o "+value+unitText(effect.value)),
      effect.totalCap?"Maksymalnie +"+skillAmount(effect.totalCap)+unitText(effect.totalCap)+".":null,
      "Premia zmienia się razem ze złotem."].filter(Boolean).join(" ");
  }
  if(effect.action==="goldFromGold"){
    const minimum=effect.goldMin?" (od "+skillAmount(effect.goldMin)+" zł)":"";
    return skillSentence("po zwycięstwie otrzymujesz dodatkowo "+value+"% złota posiadanego przed nagrodą"+minimum)+
      (effect.totalCap?" Maksymalnie "+skillAmount(effect.totalCap)+" zł.":"")+(effect.unscaledReward?" Nie podlega mnożnikom nagrody.":"");
  }
  if(effect.action==="stat"&&effect.trigger==="onBlock"&&effect.target==="self"&&effect.stat==="dmg"&&effect.clearOn==="onHit"&&
      !effect.stack&&effect.value>0&&!condition&&!effect.every&&!effect.limit&&!effect.runLimit&&(effect.chance??100)===100)
    return "Po udanym bloku następne skuteczne trafienie zadaje +"+value+" obrażeń bazowych. Premia nie kumuluje się i znika po trafieniu lub na końcu walki.";
  const repeated=effect.every>1;
  const ordinal=["","","drugie","trzecie","czwarte","piąte","szóste","siódme","ósme","dziewiąte","dziesiąte"][effect.every]??
    (skillAmount(effect.every)+".");
  const hit=effect.criticalOnly?"trafienie krytyczne":effect.nonCriticalOnly?"zwykłe trafienie":"trafienie";
  const regularHit=effect.trigger==="onHit"||effect.trigger==="beforeAttackDamage"||effect.trigger==="onCrit";
  const receivedHit=effect.trigger==="onDamaged"&&effect.hitOnly;
  const hitName=effect.trigger==="onCrit"?"trafienie krytyczne":receivedHit?"otrzymane "+hit:hit;
  const perHit=(repeated?"co "+ordinal:"każde")+" "+hitName;
  const simple=!effect.conditionTarget&&!effect.limit&&!effect.runLimit&&!effect.criticalOnly&&!effect.nonCriticalOnly&&
    !effect.nonLethalOnly&&!effect.clearOn&&(effect.chance??100)===100;
  const chance=skillAmount(effect.chance);
  if(simple&&receivedHit&&effect.target==="self"&&effect.action==="healPercent"){
    if(repeated)return skillSentence(perHit+" przywraca "+value+"% maksymalnego HP");
    return "Przywraca "+value+"% maks. HP po otrzymaniu trafienia.";
  }
  if(simple&&effect.action==="skipAttack"&&effect.trigger==="onHit"&&effect.target==="opponent")
    return skillSentence(perHit+" ogłusza przeciwnika, powodując "+skipped);
  if(effect.action==="skipAttack"&&effect.trigger==="onHit"&&effect.target==="opponent"&&!repeated&&effect.chance<100&&
      !effect.conditionTarget&&!effect.limit&&!effect.runLimit&&!effect.criticalOnly&&!effect.nonCriticalOnly)
    return chance+"% szansy, że trafienie ogłuszy przeciwnika, powodując "+skipped+".";
  if(simple&&effect.action==="skipAttack"&&effect.trigger==="onBattleStart"&&effect.target==="opponent"&&!effect.every&&!effect.limit)
    return "Na początku walki ogłusza przeciwnika, powodując "+skipped+".";
  if(simple&&effect.action==="reduceArmor"&&effect.trigger==="onHit"&&effect.target==="opponent"&&
      effect.stack&&!effect.maxStacks)
    return skillSentence(perHit+" zmniejsza pancerz przeciwnika o "+value+duration);
  if(simple&&effect.action==="maxHpGain"&&effect.trigger==="onVictory"&&!repeated&&effect.target==="self")
    return "Każde zwycięstwo zwiększa maksymalne HP o "+value+"."+(
      effect.runCap?" Maksymalnie +"+skillAmount(effect.runCap)+" HP na rozgrywkę.":" Premia zostaje do końca rozgrywki.");
  if(effect.action==="dodge"&&effect.trigger==="beforeIncomingAttack"&&!effect.conditionTarget&&!effect.limit&&!effect.runLimit&&!repeated)
    return (effect.chance??100)===100?"Unika ataku.":chance+"% szansy na unik.";
  if(effect.action==="extraAttack"&&(receivedHit||effect.trigger==="onHit")&&effect.chance<100&&
      !effect.conditionTarget&&!effect.limit&&!effect.runLimit&&!repeated&&!effect.criticalOnly&&!effect.nonCriticalOnly&&!effect.nonLethalOnly)
    return chance+"% szansy na "+(receivedHit?"kontratak po otrzymaniu trafienia.":"dodatkowy atak po trafieniu.");
  if(effect.action==="scaleReward"&&effect.trigger==="onVictory"&&effect.value===2&&effect.chance<100&&
      effect.target==="self"&&!effect.conditionTarget&&!effect.limit&&!effect.runLimit&&!repeated)
    return chance+"% szansy na podwojenie złota zdobytego za zwycięstwo.";
  if(basic&&effect.action==="scaleHitHeal"&&effect.value===2&&condition)
    return skillSentence(condition+" przywracanie zdrowia po trafieniu jest podwojone");
  if(basic&&effect.action==="scaleReflect"&&effect.value===2&&condition)
    return skillSentence(condition+" odbijasz dwa razy więcej obrażeń");
  if(simple&&effect.action==="extraAttack"&&effect.trigger==="onAttack"&&repeated)
    return "Co "+(["","","drugi","trzeci","czwarty","piąty","szósty","siódmy","ósmy","dziewiąty","dziesiąty"][effect.every]??
      (skillAmount(effect.every)+"."))+" atak wykonujesz dodatkowy atak.";
  if(effect.action==="stat"&&effect.trigger==="onDodge"&&effect.stat==="critFloor"&&effect.value===100&&
      effect.clearOn==="afterAttackRoll"&&effect.target==="self"&&!effect.conditionTarget&&!effect.limit&&!effect.runLimit&&
      !repeated&&(effect.chance??100)===100&&effect.duration==="battle")
    return "Po uniku następny atak, jeśli trafi, zada obrażenia krytyczne.";
  if(effect.action==="ignoreArmor"&&effect.criticalOnly&&!effect.conditionTarget&&!repeated&&!effect.limit&&
      !effect.runLimit&&(effect.chance??100)===100)
    return "Przy trafieniu krytycznym ignoruje pancerz przeciwnika.";
  if(effect.trigger==="onAttack"&&!condition&&effect.action==="scaleAttack"&&effect.value===2&&effect.limit===1&&
      !effect.runLimit&&!repeated&&(effect.chance??100)===100)
    return "Pierwszy atak w walce zadaje podwójne obrażenia.";
  const actions={
    heal:(effect.target==="opponent"?"przywracasz przeciwnikowi ":"odzyskujesz ")+value+" HP",
    healPercent:(effect.target==="opponent"?"przywracasz przeciwnikowi ":"odzyskujesz ")+value+"% maks. HP",
    damage:"zadajesz "+(effect.target==="opponent"?"przeciwnikowi ":"sobie ")+"dodatkowe obrażenia ("+value+"), które omijają pancerz",
    damageFromStat:"zadajesz dodatkowe obrażenia omijające pancerz, równe "+value+"% "+
      (effect.stat==="armorPenetration"?"twojego przebicia pancerza":"wartości statystyki „"+skillStatName(effect.stat)+"”"),
    extraAttack:"wykonujesz dodatkowy atak",skipAttack:effect.target==="opponent"?(effect.skips>1?"przeciwnik pomija następne "+skillAmount(effect.skips)+" "+
      effectNoun(effect.skips,"atak","ataki","ataków"):"przeciwnik pomija atak"):
      (effect.skips>1?"pomijasz następne "+skillAmount(effect.skips)+" "+effectNoun(effect.skips,"atak","ataki","ataków"):"pomijasz atak"),
    reduceArmor:"obniżasz pancerz "+(effect.target==="opponent"?"przeciwnika":"własny")+" o "+value,
    gold:"przyznajesz "+value+" zł "+(effect.target==="opponent"?"przeciwnikowi":"sobie"),
    survive:"pozostajesz przy życiu z 1 HP"+(effect.healPercent?", a potem odzyskujesz "+skillAmount(effect.healPercent)+"% maks. HP":""),
    scaleAttack:"mnożysz obrażenia ataku przez "+value,scaleHitDamage:"mnożysz obrażenia po uwzględnieniu pancerza przez "+value,
    ignoreArmor:"ignorujesz pancerz",ignoreArmorPercent:"ignorujesz "+value+"% pancerza przeciwnika",scaleHitHeal:"mnożysz leczenie po trafieniu przez "+value,
    overflowDamage:"zamieniasz nadmiar leczenia po trafieniu w obrażenia omijające pancerz"+(effect.value===1?" w stosunku 1 do 1":" z mnożnikiem "+value),
    reflectFromArmor:"odbijasz dodatkowe obrażenia równe "+value+"% twojego pancerza",
    scaleReflect:"mnożysz odbicie obrażeń przez "+value,dodge:"unikasz ataku",
    maxHpGain:"zwiększasz maksymalne HP o "+value+" do końca rozgrywki",
    scaleReward:"mnożysz nagrodę w złocie przez "+value
  };
  const unit=value=>percentPointStats.includes(effect.stat)?
    " "+effectNoun(value,"punkt procentowy","punkty procentowe","punktów procentowych"):skillUnit(effect.stat);
  const statChange=(effect.value<0?"zmniejsza":"zwiększa")+" "+(effectStatObject[effect.stat]??"statystykę")+
    (effect.target==="opponent"?" przeciwnika":"")+" o "+skillAmount(Math.abs(effect.value))+unit(Math.abs(effect.value));
  const action=actions[effect.action]??statChange;
  const trigger=effect.conditionCrossing?"":effect.action==="survive"?(effect.hitOnly?"po śmiertelnym trafieniu":"po otrzymaniu śmiertelnych obrażeń"):
    receivedHit?"po otrzymaniu "+(effect.criticalOnly?"trafienia krytycznego":
    effect.nonCriticalOnly?"zwykłego trafienia":"trafienia"):regularHit&&(effect.criticalOnly||effect.nonCriticalOnly)?
    "przy "+(effect.criticalOnly?"trafieniu krytycznym":"zwykłym trafieniu"):effectPlayerTriggers[effect.trigger];
  const opening=effect.conditionCrossing?"po spadku "+condition:condition;
  const prefix=[opening,trigger].filter(Boolean).join(", ");
  const heal=effect.action==="stat"&&effect.healPercent?" i odzyskujesz "+skillAmount(effect.healPercent)+"% maks. HP":"";
  const notes=[
    effect.chance<100?"Szansa zadziałania to "+skillAmount(effect.chance)+"%":null,
    effect.criticalOnly&&!regularHit&&!receivedHit?"Działa tylko przy trafieniach krytycznych":null,
    effect.nonCriticalOnly&&!regularHit&&!receivedHit?"Działa tylko przy zwykłych trafieniach":null,
    effect.limit===1?"Działa raz na walkę":effect.limit?"Działa do "+skillAmount(effect.limit)+" razy na walkę":null,
    effect.runLimit===1?"Działa raz na rozgrywkę":effect.runLimit?"Działa do "+skillAmount(effect.runLimit)+" razy na rozgrywkę":null,
    effect.stack?(effect.maxStacks?"Efekt kumuluje się do "+skillAmount(effect.maxStacks)+" razy":
      !(regularHit||receivedHit)&&!effect.totalCap?"Premie się sumują":null):null,
    effect.totalCap&&!goldScaledAction(effect.action)?(effect.value<0?"Łączny spadek to najwyżej ":"Łącznie najwyżej +")+skillAmount(effect.totalCap)+unit(effect.totalCap):null,
    effect.sharedDuration&&effect.stack?"Wszystkie kumulacje mają wspólny czas trwania, a każde kolejne zadziałanie odświeża go także przy pełnym limicie, po czym kumulacje wygasają razem":
    effect.duration==="attacks"&&effect.stack&&effect.maxStacks?"Każda kumulacja ma własny czas trwania, a nowa ponad limit zastępuje najstarszą":null,
    effect.runCap?"Łączny bonus to najwyżej "+skillAmount(effect.runCap)+" HP":null,
    effect.clearOn?"Premia znika "+effectPlayerTriggers[effect.clearOn]:null,
    effect.nonLethalOnly?"Nie zapobiega śmierci":null
  ].filter(Boolean);
  const lead=(regularHit||receivedHit)&&(repeated||effect.stack)&&!opening?perHit:prefix;
  const verb=lead===perHit&&actions[effect.action]?effect.action==="scaleHitDamage"?
    (effect.value>=1?"zadaje "+percent+"% więcej":"zadaje "+skillAmount((1-effect.value)*100)+"% mniej")+" obrażeń po uwzględnieniu pancerza":
    effect.action==="healPercent"?"przywraca "+(effect.target==="opponent"?"przeciwnikowi ":"")+value+"% maksymalnego HP":
    effect.action==="heal"?"przywraca "+(effect.target==="opponent"?"przeciwnikowi ":"")+value+" HP":null:null;
  const phrase=verb||(actions[effect.action]===undefined&&lead!==perHit?statChange.replace(/^zwiększa /,"zwiększasz ").replace(/^zmniejsza /,"zmniejszasz "):action);
  const start=lead===perHit&&actions[effect.action]&&!verb?prefix:lead;
  if(repeated&&start!==perHit)notes.unshift("Działa co "+skillAmount(effect.every)+". raz");
  return [skillSentence((start?start+" ":"")+phrase+heal+duration),...notes.map(skillSentence)].join(" ");
}

const advancedEffectSummary=generateEffectDescription;

// Skalowanie rangą węzła: jedna aktywacja efektu, ale większa wartość albo szansa. Efekt nie jest powielany
// ani losowany osobno dla każdej rangi. Mnożniki rosną jako 1 + (wartość − 1) × ranga.
const roundScaled = number => Number(number.toFixed(4));
function scaleEffectForRank(effect,rank){
  if(!effect.rankScale||!(rank>1))return effect;
  if(effect.rankScale==="chance")return {...effect,chance:Math.min(100,roundScaled((effect.chance??100)*rank))};
  const scaled={...effect};
  if(typeof effect.value==="number")scaled.value=roundScaled(multiplierEffect(effect.action)?1+(effect.value-1)*rank:effect.value*rank);
  if(effect.action==="ignoreArmorPercent"||effect.action==="healPercent")scaled.value=Math.min(100,scaled.value);
  if(effect.action==="gold")scaled.value=Math.floor(scaled.value);
  for(const key of ["healPercent","totalCap","runCap"]){
    if(typeof effect[key]==="number")scaled[key]=roundScaled(key==="healPercent"?Math.min(100,effect[key]*rank):effect[key]*rank);
  }
  return scaled;
}

function advancedEffectsFor(rows,kind,sourceId,rarity,wheelId){
  return rows.filter(row=>row.kind===kind&&row.sourceId===sourceId&&row.wheelId===wheelId&&
    (row.rarity===undefined||row.rarity==="any"||row.rarity===rarity)).map(({effect})=>({
      ...effect,id:"advanced:"+effect.id,
      name:effect.name?.trim()||advancedEffectSummary(effect),
      description:effect.description?.trim()||(effect.name?.trim()?advancedEffectSummary(effect):"")
    }));
}

function effectDisplayText(effect){
  return [effect.name,effectDisplayDescription(effect)].filter(Boolean).join(". ");
}

function effectDisplayDescription(effect){
  return effect.description||(!effect.id.startsWith("advanced:")?generateEffectDescription(effect):"");
}

function attachedEffects(catalog,kind,sourceId,rarity){
  return catalog.assignments.flatMap(assignment=>{
    if(assignment.kind!==kind||assignment.sourceId!==sourceId||
        (assignment.rarity&&assignment.rarity!=="any"&&assignment.rarity!==rarity))return [];
    const effect=catalog.effects.find(definition=>definition.id===assignment.effectId);
    return effect?[effect]:[];
  });
}

if(typeof module!=="undefined" && module.exports)module.exports={
  effectTriggers,effectActions,effectStats,effectDurations,timedEffect,effectHasValue,
  combatOnlyAction,effectCombinationIssue,effectSourceIssue,generateEffectDescription,attachedEffects,
  ownEffectAction,multiplierEffect,percentEffect,effectUsesStat,effectCanHeal,effectClearEvents,effectCriticalEvents,
  damageTierBonus,damageStepBonus,damageHpBonus,damageTierList,maxDamageTiers,maxDamageBonus,
  effectHasCap,effectChangesStat,defaultBlockRules,blockRules,scaleEffectForRank,extraCharacterStats,statLimits,goldScaledAction,maxStunSkips
};
