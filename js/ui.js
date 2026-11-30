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
  $("stats").innerHTML=[
    ["🛡️ Pancerz",battleStat("player","armor")],["⚔️ DMG",battleStat("player","dmg")],
    ["⚡ Szybkość",Math.max(.25,battleStat("player","speed")).toFixed(2)],["🎯 Krytyk",battleCriticalChance("player")+"%"],
    ["💥 Kryt. obrażenia",battleStat("player","critD")+"%"],["💚 Regeneracja",battleStat("player","regen")+" HP"],
    ["💚 Przywracanie zdrowia",battleStat("player","healOnHit")+" HP / trafienie"],
    ["🛡️ Odbicie obrażeń",battleStat("player","damageReflect")+" / otrzymane trafienie"],
    ["⚔️ Przebicie pancerza",battleStat("player","armorPenetration")],
    ["🛡️ Szansa na blok",num(battleBlockChance("player"))+"%"],["🛡️ Siła bloku",num(battleBlockPower("player"))+"%"]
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
hideEquipmentTooltip();
$("shop").innerHTML=state.offers.map((item,i)=>{
  const price=shopPrice(item),duplicate=shopUpgrade(item),unaffordable=state.gold<price;
  const status=[slotStatus(item),...shopOwnershipLabels(item)].filter(Boolean).join(" · ");
  const unavailable=itemRarity(item)==="rare"||Boolean(owned(item,"rare"));
  const buyAction=' onclick="buy('+i+')"';
  return '<div class="tile '+itemRarity(item)+(unaffordable?' tile-unaffordable':'')+'"'+(unaffordable&&!unavailable?buyAction:'')+
    ' data-offer="'+i+'"><strong>'+itemIcon(item)+' '+esc(item.name)+'</strong><div class="slot">Slot: '+slotLabel(item)+
    (status?' · '+status:'')+'</div>'+(!item.potion?itemRarityBadge(item):'')+'<div>'+esc(itemDescription(item))+'</div>'+
    rareEffectDetails(item)+(duplicate?'<div class="green">Ulepszenie: '+esc(itemDescription(promote(duplicate)))+'</div>':'')+
    '<div class="tile-foot"><span class="price '+(unaffordable?'price-unaffordable':'gold')+'">'+price+' zł</span><button class="btn btn-buy"'+
    (unaffordable?'':buyAction)+(unavailable?' disabled':'')+'>'+(duplicate?"Ulepsz":"Kup")+'</button></div></div>';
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

// Panel „Następny przeciwnik”: wartości pochodzą z battleStat, czyli z tej samej logiki co walka.
const nextEnemyExtraKeys = ["crit","critD","critFloor","damageReduction","attackDamageBonus","regen","healOnHit","damageReflect","armorPenetration","blockChance","blockPower","dodgeChance"];
const nextEnemyExtraIcons = {crit:"🎯",critD:"💥",critFloor:"🎯",damageReduction:"🛡️",attackDamageBonus:"⚔️",regen:"💚",healOnHit:"💚",damageReflect:"🔰",armorPenetration:"🗡️",blockChance:"🛡️",blockPower:"🛡️",dodgeChance:"💨"};
const nextEnemyExtraFormat = {
  healOnHit:v=>"+"+v+" HP / trafienie", damageReflect:v=>"+"+v, regen:v=>"+"+v+" HP", armorPenetration:v=>"+"+v,
  blockChance:v=>v+"%", dodgeChance:v=>v+"%", blockPower:v=>"+"+v+" p.p.",
  crit:v=>"+"+v+"%", critD:v=>"+"+v+"%", critFloor:v=>"+"+v+"%", damageReduction:v=>"+"+v+"%", attackDamageBonus:v=>"+"+v+"%"
};
let nextEnemyLast, nextExtraPinned=false;

function nextEnemyExtraStats(enemy){
  return nextEnemyExtraKeys.flatMap(key=>{
    if(key==="critD"&&enemy.critD===undefined)return [];
    const value=battleStat("enemy",key);
    return value?[[key,value]]:[];
  });
}

function renderNextPortrait(enemy){
  const art=$("nextPortraitArt");
  art.style.backgroundImage=enemy?(enemy.image?'url("assets/'+enemy.image+'")':'url("assets/enemies.webp")'):"";
  art.style.backgroundSize=enemy&&!enemy.image?"300% 200%":"contain";
  art.style.backgroundPosition=enemy?(enemy.image?"center":enemySpritePositions[enemy.art]):"";
}

function setNextExtraOpen(open){
  $("nextEnemyStats").hidden=!open;
  $("nextExtraToggle").setAttribute("aria-expanded",String(open));
}

function renderNextEnemy(){
  const enemy=state.enemy;
  if(enemy!==nextEnemyLast){nextEnemyLast=enemy;nextExtraPinned=false;setNextExtraOpen(false)}
  // Kategoria przeciwnika działa w mechanice, ale nie jest pokazywana graczowi.
  $("nextEnemyName").textContent=enemy?enemy.name:"Walka";
  renderNextPortrait(enemy);
  $("nextEnemyMain").innerHTML=enemy?[
    ["❤️ HP",enemy.hp],["⚔️ Obrażenia",battleStat("enemy","dmg")],["🛡️ Pancerz",battleStat("enemy","armor")],
    ["⚡ Szybkość",Math.max(.25,battleStat("enemy","speed")).toFixed(2)]
  ].map(([label,value])=>'<div class="next-row"><span>'+label+'</span><b>'+value+'</b></div>').join(""):"";
  const extras=enemy?nextEnemyExtraStats(enemy):[];
  $("nextEnemyStats").innerHTML='<div class="next-extra-title">Dodatkowe statystyki ('+extras.length+')</div>'+(extras.length?extras.map(([key,value])=>
    '<div class="next-extra-row"><span>'+nextEnemyExtraIcons[key]+" "+effectStats[key].replace(" (%)","")+'</span><b>'+nextEnemyExtraFormat[key](String(num(value)).replace(".",","))+'</b></div>'
  ).join(""):'<div class="small next-extra-empty">Brak dodatkowych statystyk</div>');
  $("nextExtraCount").textContent=extras.length?"Ilość: "+extras.length:"Brak";
  // Bez dodatkowych statystyk pasek pokazuje „Brak” i nie rozwija ramki.
  $("nextExtraToggle").disabled=!enemy||!extras.length;
  if(!extras.length){nextExtraPinned=false;setNextExtraOpen(false)}
  renderNextAbilities(enemy);
}

// Każda zdolność ma pasek z nazwą; pełny opis pokazuje najechanie, fokus albo rozwinięcie kliknięciem.
function renderNextAbilities(enemy){
  const abilities=enemyAbilities(enemy);
  $("nextAbilities").innerHTML=!enemy?"":abilities.length?abilities.map(ability=>
    '<button type="button" class="next-ability" aria-expanded="false"><span class="next-ability-icon" aria-hidden="true">💥</span>'+
    '<span class="next-ability-label">'+esc(ability.name)+'</span><span class="next-ability-arrow" aria-hidden="true">▾</span>'+
    '<span class="next-ability-desc">'+esc(ability.description||ability.name)+'</span></button>'
  ).join(""):'<div class="next-ability is-empty"><span class="next-ability-icon" aria-hidden="true">💥</span>'+
    '<span class="next-ability-label">Brak zdolności specjalnych</span></div>';
}

function initNextEnemy(){
  $("nextExtraToggle").onclick=()=>{nextExtraPinned=!nextExtraPinned;setNextExtraOpen(nextExtraPinned)};
  $("nextAbilities").onclick=event=>{
    const row=event.target.closest("button.next-ability");
    if(row)row.setAttribute("aria-expanded",String(row.getAttribute("aria-expanded")!=="true"));
  };
  $("nextExtra").onpointerenter=event=>{if(event.pointerType==="mouse"&&!$("nextExtraToggle").disabled)setNextExtraOpen(true)};
  $("nextExtra").onpointerleave=event=>{if(event.pointerType==="mouse"&&!nextExtraPinned)setNextExtraOpen(false)};
}
