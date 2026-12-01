function itemIcon(item){
  return item.image ? '<img class="item-icon" src="assets/items/'+esc(item.image)+'" width="48" height="48" alt="">' : esc(item.icon);
}

function itemRarityBadge(item){
  const rarity=itemRarity(item);
  return '<span class="small rarity-label--'+rarity+'">'+itemRarityLabels[rarity]+'</span>';
}

function effectLinesHtml(effects){
  return effects.map(effect=>{
    const extra=effectDisplayDescription(effect);
    const icon=typeof gameAssetIcon==="function"?gameAssetIcon("effect:"+effect.id):"";
    return '<div class="small item-effect">'+(icon?'<img class="assigned-asset-icon" src="assets/'+esc(icon)+'" alt="">':'')+
      '<b>'+esc(effect.name)+'</b>'+(extra?' '+esc(extra):'')+'</div>';
  }).join("");
}

function inactiveRareEffectHtml(item,effects){
  return item.rarity==="rare"&&item.rareEffectDescription&&!effects.some(effect=>effect.id===item.rareEffectId)
    ? '<div class="small rare-effect">Efekt specjalny (nieaktywny): '+esc(item.rareEffectDescription)+'</div>'
    : "";
}

function rareEffectDetails(item){
  const effects=configuredSourceEffects("item",item.id,itemRarity(item));
  return effectLinesHtml(effects)+inactiveRareEffectHtml(item,effects);
}

// Pełna podpowiedź przedmiotu: statystyki, efekty specjalne, modyfikatory zaawansowane i właściwości.
function itemTooltipItem(slot,item){
  const rarity=itemRarity(item);
  const named=attachedEffects(effectCatalog,"item",item.id,rarity);
  const advanced=advancedEffectsFor(modifierCatalog,"item",item.id,rarity);
  const section=(title,html)=>'<div class="tooltip-section"><b>'+title+'</b>'+(html||'<div class="small">Brak</div>')+'</div>';
  const properties=[
    slotLabel(item),
    item.two?"Dwuręczna":null,
    item.potion?"Przywraca HP, zużycie jednej sztuki":null,
    item.potion&&questRule("noPotions")?questRuleReason("noPotions","Użycie zablokowane"):null,
    "Wartość sprzedaży: "+salePrice(item)+" zł"
  ].filter(Boolean).map(text=>'<div class="small">'+esc(text)+'</div>').join("");
  return '<div class="equipment-tooltip-item '+rarity+'"><div class="slot">'+esc(slot)+'</div>'+
    '<strong>'+itemIcon(item)+' '+esc(item.name)+'</strong>'+
    '<div>'+itemRarityBadge(item)+'</div>'+
    section("Statystyki",'<div>'+esc(itemDescription(item))+'</div>')+
    section("Efekty specjalne",effectLinesHtml(named)+inactiveRareEffectHtml(item,named))+
    section("Modyfikatory zaawansowane",effectLinesHtml(advanced))+
    section("Właściwości",properties)+'</div>';
}

function renderCharacter(){
  const profile=selectedClass();
  $("characterTitle").textContent=$("playerClassName").textContent=profile.name;
  classImage("characterPortrait",profile.image);
  classImage("playerArt",profile.image);
  $("round").textContent=state.round;
  $("hudGold").textContent=state.gold;
  $("hudLevel").textContent=state.level;
  $("hudScore").textContent=scoreParts().score;
  $("playerName").textContent=state.nickname?"Gracz: "+state.nickname:"";
  $("subclassTitle").textContent=selectedSubclass()?.name??"";
  renderCharacterEffects();
  syncSkillControls();
  const st=playerStatSummary();
  $("stats").innerHTML=[
    ["🛡️ Pancerz",st.armor],["⚔️ DMG",st.dmg],
    ["⚡ Szybkość",Math.max(.25,st.speed).toFixed(2)],["🎯 Krytyk",st.crit+"%"],
    ["💥 Kryt. obrażenia",st.critD+"%"],["💚 Regeneracja",st.regen+" HP"],
    ["💚 Przywracanie zdrowia",st.healOnHit+" HP / trafienie"],
    ["🛡️ Odbicie obrażeń",st.damageReflect+" / otrzymane trafienie"],
    ["⚔️ Przebicie pancerza",st.armorPenetration],
    ["🛡️ Szansa na blok",st.blockChance+"%"],["🛡️ Siła bloku",st.blockPower+"%"]
  ].map(([label,value])=>'<div class="stat"><b>'+label+'</b><br>'+value+'</div>').join("");
  $("xpValue").textContent=state.exp+"/"+xpNeed()+" EXP";
  $("xpBar").style.width=Math.min(100,100*state.exp/xpNeed())+"%";
  renderCharacterHP();
  renderQuests();
}
function renderCharacterHP(){
  $("characterHP").textContent=state.hp+"/"+state.max;
  $("characterHPBar").style.width=100*state.hp/state.max+"%";
}
function render(){recalc();renderCharacter();
renderGear();
renderBackpack();
$("shopGold").textContent=state.gold+" zł";
$("shopNotice").textContent="";
const purchaseBlock=questRuleReason("noPurchases","Zakupy zablokowane");
$("shopBlock").textContent=purchaseBlock;
$("shopBlock").hidden=!purchaseBlock;
hideEquipmentTooltip();
$("shop").innerHTML=state.offers.map((item,i)=>{
  const price=shopPrice(item),duplicate=shopUpgrade(item),unaffordable=state.gold<price;
  const status=[slotStatus(item),...shopOwnershipLabels(item)].filter(Boolean).join(" · ");
  const unavailable=itemRarity(item)==="rare"||Boolean(owned(item,"rare"));
  const buyAction=' onclick="buy('+i+')"';
  const blocked=Boolean(purchaseBlock);
  return '<div class="tile '+itemRarity(item)+(unaffordable?' tile-unaffordable':'')+(blocked?' tile-blocked':'')+'"'+((unaffordable||blocked)&&!unavailable?buyAction:'')+
    ' data-offer="'+i+'"><strong>'+itemIcon(item)+' '+esc(item.name)+'</strong><div class="slot">Slot: '+slotLabel(item)+
    (status?' · '+status:'')+'</div>'+(!item.potion?itemRarityBadge(item):'')+'<div>'+esc(itemDescription(item))+'</div>'+
    rareEffectDetails(item)+(duplicate?'<div class="green">Ulepszenie: '+esc(itemDescription(promote(duplicate)))+'</div>':'')+
    '<div class="tile-foot"><span class="price '+(unaffordable?'price-unaffordable':'gold')+'">'+price+' zł</span><button class="btn btn-buy"'+
    (unaffordable?'':buyAction)+(unavailable||blocked?' disabled':'')+(blocked?' title="'+esc(purchaseBlock)+'"':'')+'>'+(duplicate?"Ulepsz":"Kup")+'</button></div></div>';
}).join("")||"Sklep pusty";
syncShopReroll();
$("next").disabled=state.phase!=="main"||!state.enemy;
renderNextEnemy();
persist();
}
function bars(){
  renderCharacterHP();
  if(battleEffects)renderCharacterEffects();
  const enemy=state.enemy;
  $("playerHP").textContent=state.hp+"/"+state.max+" HP";
  $("playerBar").style.width=100*state.hp/state.max+"%";
  $("enemyHP").textContent=state.enemyHp+"/"+enemy.hp+" HP";
  $("enemyBar").style.width=100*state.enemyHp/enemy.hp+"%";
  for(const side of effectSides){
    const armor=battleStat(side,"armor",false), damage=battleStat(side,"dmg",false);
    $(side+"Damage").textContent="DMG "+damage+(side==="player"||armor?" · Pancerz "+armor:"");
    const summary=effectLayerSummary(side);
    $(side+"Effects").textContent=summary;
    $(side+"Effects").hidden=!summary;
  }
}
// Wspólny rozmieszczacz animowanych komunikatów nad portretem: obrażenia, leczenie, krytyk oraz BLOK, RIPOSTA, UNIK, kradzież złota i efekty.
// Każdy komunikat dostaje wolną pozycję wokół portretu (środek, góra, boki, dół, narożniki). Zajęte miejsca zwalnia koniec animacji.
// Gdy brakuje miejsca, komunikat przesuwa się dodatkowo w pionie, a przy pełnym zatłoczeniu wypiera najstarszy.
const popupSlots={
  damage:[[0,0],[1,-1],[-1,-1],[0,-1],[1,0],[-1,0],[1,1],[-1,1],[0,1]],
  callout:[[0,1],[0,-1],[1,0],[-1,0],[1,1],[-1,1],[1,-1],[-1,-1],[0,0]]
};
const popupActive=new WeakMap(), popupRise=14, popupMax=7;
function popupGeometry(target,el,slot){
  const area=target.getBoundingClientRect(), w=el.offsetWidth, h=el.offsetHeight;
  const hx=Math.min(area.width*.5,70), hy=area.height*.45, [ux,uy]=slot;
  const dx=ux*(hx*(uy?.35:.45)+w*(uy?.35:.5)), dy=uy*(hy*.8+h*(ux?.15:.5));
  return {dx,dy,w,h};
}
function popupBox(g,dx,dy){return {x0:dx-g.w/2,x1:dx+g.w/2,y0:dy-g.h/2-popupRise,y1:dy+g.h/2}}
function popupOverlap(a,b){
  const x=Math.min(a.x1,b.x1)-Math.max(a.x0,b.x0), y=Math.min(a.y1,b.y1)-Math.max(a.y0,b.y0);
  return x>0&&y>0?x*y:0;
}
function placePopup(target,el,kind){
  const list=popupActive.get(target)||[];
  popupActive.set(target,list);
  while(list.length>=popupMax)list.shift().release();
  const area=target.getBoundingClientRect(), margin=4;
  let best=null;
  const consider=(slot,extra)=>{
    const g=popupGeometry(target,el,slot);
    let dx=g.dx, dy=g.dy+extra;
    const absX=area.left+area.width/2+dx;
    dx+=Math.max(g.w/2+margin,Math.min(innerWidth-g.w/2-margin,absX))-absX;
    const box=popupBox(g,dx,dy), cost=list.reduce((sum,o)=>sum+popupOverlap(box,o.box),0);
    if(!best||cost<best.cost)best={dx,dy,g,box,cost};
    return cost===0;
  };
  const slots=popupSlots[kind]||popupSlots.callout, step=el.offsetHeight+2;
  search:for(const extra of [0,-step,step,-2*step,2*step]){
    for(const slot of slots)if(consider(slot,extra))break search;
  }
  el.style.left=(area.width/2+best.dx)+"px";
  el.style.top=(area.height/2+best.dy-best.g.h/2)+"px";
  const entry={box:best.box,release(){const i=list.indexOf(entry);if(i>=0)list.splice(i,1);el.remove()}};
  list.push(entry);
  return entry;
}
function showPopup(target,el,kind,ms){
  target.appendChild(el);
  const entry=typeof target.getBoundingClientRect==="function"?placePopup(target,el,kind):{release:()=>el.remove?.()};
  setTimeout(()=>entry.release(),ms);
}
function damageFloat(id,n,crit,heal=false){
  const target=$(id),f=document.createElement("span");
  f.className="floatDamage"+(crit?" critical":"")+(heal?" heal":"");
  f.textContent=(heal?"+":"−")+n+(crit?" Crit":"");
  showPopup(target,f,"damage",700);
  if(!heal){
    if(typeof battleSprite==="function")battleSprite(id==="playerArt"?"player":"enemy","hurt");
    target.classList.remove("hit");void target.offsetWidth;target.classList.add("hit");
  }
}
function battleCallout(side,text,kind,detail){
  const target=$(side==="player"?"playerArt":"enemyArt");
  if(!target)return;
  const label=document.createElement("span");
  label.className="battle-callout battle-callout--"+kind;
  label.textContent=text;
  if(detail){const small=document.createElement("small");small.textContent=detail;label.appendChild(small)}
  showPopup(target,label,"callout",850);
}
// Zdarzenia wizualne walki (js/effects.js: effectCue). Okrzyk bojowy i Rage tylko ozdabiają walkę, jej wynik od nich nie zależy.
const battleCueTexts={battleCry:"OKRZYK BOJOWY",rage:"RAGE!!!"};
function battleCue(kind,side,details={}){
  const target=$(side==="player"?"playerArt":"enemyArt");
  if(!target||!battleCueTexts[kind])return;
  const text=details.text||battleCueTexts[kind];
  // Rage: licznik kumulacji i łączna premia szybkości; Okrzyk bojowy: liczba pomijanych ataków przeciwnika.
  const extra=kind==="rage"&&details.stacks?"×"+details.stacks+" · +"+String(details.bonus).replace(".",",")+" szybkości":
    kind==="battleCry"&&details.remaining?"pomija "+details.remaining+" "+(details.remaining===1?"atak":"ataki")+" przeciwnika":"";
  battleCallout(side,text,kind==="rage"?"rage":"battlecry",extra);
  if(typeof playBattleCueSprite==="function")playBattleCueSprite(side,kind,target);
  target.classList.remove("cue-"+kind);void target.offsetWidth;target.classList.add("cue-"+kind);
  setTimeout(()=>target.classList.remove("cue-"+kind),700);
}
function addLog(line,heading=false){let p=document.createElement("p");p.textContent=line;if(heading){p.style.color="#e3b36b";p.style.fontWeight="bold"}$("battleText").appendChild(p);$("battleText").scrollTop=$("battleText").scrollHeight}
function report(r){$("report").innerHTML=[["Zadane obrażenia",r.dealt],["Otrzymane obrażenia",r.received],["Trafienia",r.hits],["Trafienia krytyczne",r.crits],["Ataki przeciwnika",r.enemyHits],["Zdobyte złoto",r.reward],["Złoto z sakiewki",r.purse],["Skradzione złoto",r.stolen??0],["Regeneracja HP",r.healed],["Zdobyte EXP",r.exp],...(r.generalPoints?[["Punkty ogólne",r.generalPoints]]:[]),...(r.subclassPoints?[["Punkty podklasy",r.subclassPoints]]:[])].map(x=>"<div>"+x[0]+"<b>"+x[1]+"</b></div>").join("")}
let equipmentTooltipTimer;
let equipmentTooltipCard;

function hideEquipmentTooltip(){
  clearTimeout(equipmentTooltipTimer);
  equipmentTooltipCard?.removeAttribute("aria-describedby");
  equipmentTooltipCard=null;
  $("equipmentTooltip").classList.add("hidden");
}

function equipmentForOffer(offer){
  if(!offer||offer.potion)return [];
  if(offer.slot!=="weapon"){
    const item=state.gear[offer.slot];
    return item?[[slots[offer.slot][0],item]]:[];
  }
  const {left,right}=state.gear;
  if(left?.two||right?.two)return [["Obie ręce",left?.two?left:right]];
  return [["Lewa ręka",left],["Prawa ręka",right]].filter(([,item])=>item);
}

function positionEquipmentTooltip(){
  if(!equipmentTooltipCard)return;
  const tooltip=$("equipmentTooltip");
  const card=equipmentTooltipCard.getBoundingClientRect();
  const {width,height}=tooltip.getBoundingClientRect();
  const gap=8;
  const {clientWidth,clientHeight}=document.documentElement;
  let left=card.right+gap, top=card.top;
  if(left+width>clientWidth-gap){
    left=card.left-width-gap;
    if(left<gap){
      left=card.left;
      top=card.bottom+gap;
      if(top+height>clientHeight-gap)top=card.top-height-gap;
    }
  }
  tooltip.style.left=Math.max(gap,Math.min(left,clientWidth-width-gap))+"px";
  tooltip.style.top=Math.max(gap,Math.min(top,clientHeight-height-gap))+"px";
}

function bindItemTooltip(container,selector,title,readItems,enabled,describe=shopTooltipItem){
  $(container).onpointerover=event=>{
    if(event.pointerType==="touch")return;
    const card=event.target.closest(selector);
    if(!card||card.contains(event.relatedTarget))return;
    hideEquipmentTooltip();
    const items=readItems(card);
    if(!items.length)return;
    equipmentTooltipTimer=setTimeout(()=>{
      if(!enabled()||!card.isConnected)return;
      const tooltip=$("equipmentTooltip");
      tooltip.innerHTML='<h3>'+title+'</h3>'+items.map(([slot,item])=>describe(slot,item)).join("");
      equipmentTooltipCard=card;
      card.setAttribute("aria-describedby","equipmentTooltip");
      tooltip.classList.remove("hidden");
      positionEquipmentTooltip();
    },200);
  };
  $(container).onpointerout=event=>{
    const card=event.target.closest(selector);
    if(card&&!card.contains(event.relatedTarget))hideEquipmentTooltip();
  };
}

function shopTooltipItem(slot,item){
  return '<div class="equipment-tooltip-item '+itemRarity(item)+'"><div class="slot">'+slot+'</div>'+
    '<strong>'+itemIcon(item)+' '+esc(item.name)+'</strong>'+
    '<div>'+itemRarityBadge(item)+'</div>'+
    '<div>'+esc(itemDescription(item))+'</div>'+rareEffectDetails(item)+'</div>';
}

bindItemTooltip("shop","[data-offer]","Aktualnie wyposażony",
  card=>equipmentForOffer(state.offers[card.dataset.offer]),()=>state.phase==="main");
bindItemTooltip("gear","[data-gear-slot]","Wyposażenie",card=>{
  const slot=card.dataset.gearSlot, item=state.gear[slot];
  return item?[[slots[slot][0],item]]:[];
},()=>Boolean(state.location)&&$("inventoryMenu").hidden,itemTooltipItem);
bindItemTooltip("backpack","[data-backpack-slot]","Plecak",card=>{
  const entry=state.backpack[card.dataset.backpackSlot];
  return entry?[[slotLabel(entry.item),entry.item]]:[];
},()=>Boolean(state.location)&&$("inventoryMenu").hidden,itemTooltipItem);
window.onscroll=positionEquipmentTooltip;
window.onresize=positionEquipmentTooltip;

// Panel wyboru przeciwnika: do trzech kart. Wartości każdej karty liczy ta sama logika battleStat co walka.
const nextEnemyExtraKeys = ["crit","critD","critFloor","damageReduction","attackDamageBonus","regen","healOnHit","damageReflect","armorPenetration","blockChance","blockPower","dodgeChance"];
const nextEnemyExtraIcons = {crit:"🎯",critD:"💥",critFloor:"🎯",damageReduction:"🛡️",attackDamageBonus:"⚔️",regen:"💚",healOnHit:"💚",damageReflect:"🔰",armorPenetration:"🗡️",blockChance:"🛡️",blockPower:"🛡️",dodgeChance:"💨"};
const nextEnemyExtraFormat = {
  healOnHit:v=>"+"+v+" HP / trafienie", damageReflect:v=>"+"+v, regen:v=>"+"+v+" HP", armorPenetration:v=>"+"+v,
  blockChance:v=>v+"%", dodgeChance:v=>v+"%", blockPower:v=>"+"+v+" p.p.",
  crit:v=>"+"+v+"%", critD:v=>"+"+v+"%", critFloor:v=>"+"+v+"%", damageReduction:v=>"+"+v+"%", attackDamageBonus:v=>"+"+v+"%"
};

function nextEnemyExtraStats(enemy){
  return withPreviewEnemy(enemy,()=>nextEnemyExtraKeys.flatMap(key=>{
    if(key==="critD"&&enemy.critD===undefined)return [];
    const value=battleStat("enemy",key);
    return value?[[key,value]]:[];
  }));
}
function enemyPortraitStyle(enemy){
  const image=enemy.image?"url('assets/"+enemy.image+"')":"url('assets/enemies.webp')";
  return "background-image:"+image+";background-size:"+(enemy.image?"contain":"300% 200%")+";background-position:"+(enemy.image?"center":enemySpritePositions[enemy.art]);
}
// Ikona zwoju zadania: ta sama na każdej pasującej karcie.
const huntBadgeIcon='<svg class="hunt-badge-icon" viewBox="0 0 32 32" aria-hidden="true" focusable="false"><path d="M8 5h15a3 3 0 0 1 3 3v15a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4v-1h4v1a1 1 0 0 0 2 0V8a3 3 0 0 0-3-3z" fill="currentColor" opacity=".9"/><path d="M5 22V9a4 4 0 0 1 4-4M13 11h9M13 15h9M13 19h6" fill="none" stroke="#2b1206" stroke-width="2" stroke-linecap="round"/></svg>';
// Oznaczenie „CEL POLOWANIA”: pokazywane wyłącznie, gdy karta pasuje do aktywnego celu (state.huntTargets, ustawia je mechanika questów).
function huntBadgeHtml(enemy){
  const targets=enemyHuntMatches(enemy);
  if(!targets.length)return "";
  const names=[...new Set(targets.map(target=>target.label).filter(Boolean))].join(", ");
  return '<div class="hunt-badge" role="status"'+(names?' title="'+esc(names)+'" aria-label="Cel polowania: '+esc(names)+'"':"")+'>'+huntBadgeIcon+'<span class="hunt-badge-text">CEL POLOWANIA</span></div>';
}
function enemyBonusesHtml(enemy){
  if(!enemy.bonuses?.length)return "";
  return '<div class="enemy-bonuses" aria-label="Dodatkowe statystyki z rzadkości"><div class="enemy-bonuses-title">✨ Premie rzadkości</div>'+
    enemy.bonuses.map(bonus=>'<div class="enemy-bonus" title="Premia z rzadkości, nałożona po skalowaniu rundą.">'+esc(enemyBonusText(bonus))+'</div>').join("")+'</div>';
}
function enemyAbilitiesHtml(enemy){
  const abilities=enemyAbilities(enemy);
  return '<div class="next-abilities" aria-label="Zdolności przeciwnika">'+(abilities.length?abilities.map(ability=>
    '<button type="button" class="next-ability" aria-expanded="false"><span class="next-ability-icon" aria-hidden="true">💥</span>'+
    '<span class="next-ability-label">'+esc(ability.name)+'</span><span class="next-ability-arrow" aria-hidden="true">▾</span>'+
    '<span class="next-ability-desc">'+esc(ability.description||ability.name)+'</span></button>'
  ).join(""):'<div class="next-ability is-empty"><span class="next-ability-icon" aria-hidden="true">💥</span>'+
    '<span class="next-ability-label">Brak zdolności specjalnych</span></div>')+'</div>';
}
function enemyExtraHtml(enemy){
  const extras=nextEnemyExtraStats(enemy);
  return '<details class="next-extra"><summary class="next-extra-toggle"><span aria-hidden="true">✨</span><span>Dodatkowe statystyki</span><span class="next-extra-count">'+
    (extras.length?"Ilość: "+extras.length:"Brak")+'</span></summary><div class="next-extra-frame" aria-label="Dodatkowe statystyki przeciwnika"><div class="next-extra-title">Dodatkowe statystyki ('+extras.length+')</div>'+
    (extras.length?extras.map(([key,value])=>
      '<div class="next-extra-row"><span>'+nextEnemyExtraIcons[key]+" "+effectStats[key].replace(" (%)","")+'</span><b>'+nextEnemyExtraFormat[key](String(num(value)).replace(".",","))+'</b></div>'
    ).join(""):'<div class="small next-extra-empty">Brak dodatkowych statystyk</div>')+'</div></details>';
}
function enemyCardHtml(enemy,index,selected,total){
  const settings=enemySettings();
  const rank=enemyRankOf(settings,enemy.rank??"common");
  const kind=enemyKindOf(settings,enemy.kind);
  const tags=enemyTagsOf(settings,enemy);
  const rows=withPreviewEnemy(enemy,()=>[
    ["❤️ HP",enemy.hp],["⚔️ Obrażenia",battleStat("enemy","dmg")],["🛡️ Pancerz",battleStat("enemy","armor")],
    ["⚡ Szybkość",Math.max(.25,battleStat("enemy","speed")).toFixed(2)]
  ]);
  const reward=enemyRewardPreview(enemy);
  const multiplier=enemy.rewardMultiplier&&enemy.rewardMultiplier!==1?' title="Mnożnik nagród rzadkości ×'+String(enemy.rewardMultiplier).replace(".",",")+'"':"";
  return '<article class="enemy-card rank-'+esc(rank.id)+(selected?" is-selected":"")+(enemyHuntMatches(enemy).length?" is-hunt-target":"")+'" role="radio" aria-checked="'+selected+'" tabindex="'+(selected?0:-1)+
    '" data-enemy-choice="'+index+'" aria-label="'+esc(enemy.name+", "+rank.name)+'">'+huntBadgeHtml(enemy)+
    '<div class="enemy-card-head"><div class="next-portrait" aria-hidden="true"><span class="next-portrait-art" style="'+enemyPortraitStyle(enemy)+'"></span></div>'+
    '<div class="enemy-card-title"><strong class="next-name">'+esc(enemy.name)+'</strong><div class="enemy-chips"><span class="enemy-chip rank-chip">'+esc(rank.name)+'</span>'+
    (kind?'<span class="enemy-chip">'+esc(kind.name)+'</span>':"")+tags.map(tag=>'<span class="enemy-chip tag-chip">'+esc(tag.name)+'</span>').join("")+'</div></div></div>'+
    '<div class="next-rows">'+rows.map(([label,value])=>'<div class="next-row"><span>'+label+'</span><b>'+value+'</b></div>').join("")+'</div>'+
    enemyBonusesHtml(enemy)+enemyAbilitiesHtml(enemy)+enemyExtraHtml(enemy)+
    '<div class="enemy-reward"'+multiplier+'><span>Nagroda</span><b class="gold">'+reward.gold+' zł</b><b>'+reward.exp+' EXP</b></div>'+
    (total>1?'<div class="enemy-choose-hint" aria-hidden="true">'+(selected?"Wybrany":"Kliknij, aby wybrać")+'</div>':"")+'</article>';
}

function renderNextEnemy(){
  const choices=enemyChoices();
  const selected=Math.max(0,choices.indexOf(state.enemy));
  $("nextChoiceNote").textContent=choices.length>1?"Wybierz jedną z "+choices.length+" ścieżek. Po rozpoczęciu walki pozostałe znikną.":choices.length?"Dostępny jest jeden przeciwnik.":"";
  $("nextChoices").innerHTML=choices.map((enemy,index)=>enemyCardHtml(enemy,index,index===selected,choices.length)).join("");
  $("nextChoices").setAttribute("data-count",String(choices.length));
}

function selectEnemyCard(index){
  if(!chooseEnemy(index))return;
  render();
  $("nextChoices").querySelector?.('[data-enemy-choice="'+index+'"]')?.focus?.({preventScroll:true});
}
function initNextEnemy(){
  $("nextChoices").onclick=event=>{
    const row=event.target.closest("button.next-ability");
    if(row){row.setAttribute("aria-expanded",String(row.getAttribute("aria-expanded")!=="true"));return}
    if(event.target.closest("details"))return;
    const card=event.target.closest("[data-enemy-choice]");
    if(card)selectEnemyCard(Number(card.dataset.enemyChoice));
  };
  $("nextChoices").onkeydown=event=>{
    const card=event.target.closest?.("[data-enemy-choice]");
    if(!card||event.target!==card)return;
    const index=Number(card.dataset.enemyChoice),count=enemyChoices().length;
    const step={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[event.key];
    if(step){event.preventDefault();selectEnemyCard((index+step+count)%count)}
    else if(event.key==="Enter"||event.key===" "){event.preventDefault();selectEnemyCard(index)}
  };
}
