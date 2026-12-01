const baseBackpackCapacity = 6;
const backpackFullMessage = "Brak miejsca w plecaku";
const hands = ["left","right"];
// Układ wyposażenia: górny rząd Amulet | Hełm | Talizman, dolny Lewa ręka | Zbroja | Prawa ręka.
const gearSlotOrder = ["amulet","helmet","trinket","left","armor","right"];
const emptySlotArt = {amulet:"slot_empty_amulet",helmet:"slot_empty_helmet",trinket:"slot_empty_trinket",left:"slot_empty_hand",right:"slot_empty_hand",armor:"slot_empty_armor"};

function createBackpack(capacity = baseBackpackCapacity) {
  return Array(capacity).fill(null);
}

function canManageInventory() {
  return Boolean(state.location) && canChangeLocation();
}

function canUsePotion() {
  return canManageInventory() && state.phase === "main" && state.location === "arena" && state.hp < state.max && !questRule("noPotions");
}

function emptyEquipmentSlot(item) {
  if (item.potion) return undefined;
  if (item.slot !== "weapon") return state.gear[item.slot] ? undefined : item.slot;
  if (item.two) return !state.gear.left && !state.gear.right ? "left" : undefined;
  return hands.find(hand => !state.gear[hand]);
}

function backpackDestination(item) {
  const stack = item.potion ? state.backpack.findIndex(entry => entry?.item.potion && entry.item.id === item.id) : -1;
  return stack >= 0 ? stack : state.backpack.indexOf(null);
}

function storeInBackpack(item,index) {
  if (index < 0) return false;
  state.backpack[index] = {item,count:(state.backpack[index]?.count ?? 0)+1};
  return true;
}

function replaceInventoryItem(item,replacement) {
  const slots = Object.keys(state.gear).filter(slot => state.gear[slot]===item);
  for (const slot of slots) state.gear[slot] = replacement;
  if (!slots.length) {
    const index = state.backpack.findIndex(entry => entry?.item===item);
    if (index>=0) state.backpack[index] = replacement ? {...state.backpack[index],item:replacement} : null;
  }
  return slots;
}

function mergeUncommonItems(id) {
  if (!canManageInventory()) return;
  // Equipment comes first, with two-handed weapons represented once.
  const [keep,consume] = inventoryMatches(id,"uncommon");
  if (!consume) return;
  const upgraded = rareFromUncommon(keep);
  const slots = replaceInventoryItem(keep,upgraded);
  replaceInventoryItem(consume,null);
  return {upgraded,slots};
}

function removeBackpackUnit(index,entry) {
  state.backpack[index] = entry.count>1 ? {...entry,count:entry.count-1} : null;
}

function salePrice(item) {
  const base = itemCatalog.find(candidate => candidate.id===item.id);
  return Math.floor((base?.cost ?? item.cost)*shopCatalog.sellMultiplier);
}

function sellBackpackItem(index,entry) {
  if (!canManageInventory() || !entry || state.backpack[index]!==entry) return;
  const gold = salePrice(entry.item);
  removeBackpackUnit(index,entry);
  state.gold += gold;
  actionView.render();
  actionView.text?.("backpackNotice","Sprzedano za "+gold+" zł");
  return true;
}

function useBackpackItem(index,entry) {
  if (!canUsePotion() || !entry?.item.potion || state.backpack[index]!==entry) return;
  removeBackpackUnit(index,entry);
  state.hp = num(Math.min(state.max,state.hp+entry.item.heal));
  useConsumableEffects(entry.item);
  actionView.render();
  return true;
}

function setEquipment(item,slot) {
  state.gear[slot] = item;
  if (item.two) state.gear.right = item;
}

function equipmentChange(item,slot,index) {
  const affected = item.two || (hands.includes(slot) && state.gear[slot]?.two) ? hands : [slot];
  const displaced = [...new Set(affected.map(key=>state.gear[key]).filter(Boolean))];
  const free = state.backpack.flatMap((other,i)=>other===null?[i]:[]);
  if(index!==undefined)free.unshift(index);
  return {affected,displaced,free};
}

function equipBackpackItem(index,entry,hand) {
  if (!canManageInventory() || !entry || state.backpack[index]!==entry) return;
  const {item} = entry;
  if (item.potion) return useBackpackItem(index,entry);
  let slot = item.slot;
  if (item.slot==="weapon") {
    slot = item.two ? "left" : hand ?? emptyEquipmentSlot(item);
    if (slot===undefined) return openHandChoice(index,entry);
    if (!hands.includes(slot)) return;
  }
  const {affected,displaced,free}=equipmentChange(item,slot,index);
  if (displaced.length>free.length) {
    actionView.text?.("backpackNotice",backpackFullMessage);
    return;
  }
  state.backpack[index] = null;
  for (const key of affected) state.gear[key] = null;
  displaced.forEach((old,i)=>storeInBackpack(old,free[i]));
  setEquipment(item,slot);
  actionView.render();
  return true;
}

function unequipItem(slot) {
  if (!canManageInventory() || !Object.hasOwn(state.gear,slot)) return;
  const item = state.gear[slot];
  if (!item) return;
  if (!storeInBackpack(item,backpackDestination(item))) {
    actionView.text?.("backpackNotice",backpackFullMessage);
    return;
  }
  for (const key of item.two?hands:[slot]) state.gear[key] = null;
  actionView.render();
  return true;
}

function openHandChoice(index,entry) {
  pending = {index,entry};
  $("handTitle").textContent = entry.item.icon+" "+entry.item.name;
  $("handHint").textContent = state.gear.left?.two
    ? "Broń dwuręczna trafi do plecaka. Wybierz rękę."
    : "Wybierz przedmiot, który trafi do plecaka.";
  $("handChoices").innerHTML = hands.map(hand=>'<button class="btn" onclick="chooseHand(\''+hand+'\')">'+slots[hand][0]+'<br>'+esc(state.gear[hand]?.name||"Puste")+'</button>').join("");
  $("handSelect").classList.remove("hidden");
  renderLocationLinks();
}

function closeHand() {
  pending = null;
  $("handSelect").classList.add("hidden");
  renderLocationLinks();
}

function chooseHand(hand) {
  if (!pending || !hands.includes(hand)) return;
  const {index,entry} = pending;
  closeHand();
  equipBackpackItem(index,entry,hand);
}

function syncInventoryAccess() {
  $("inventoryControls").disabled = !canManageInventory();
  if (!canManageInventory()) closeInventoryMenu();
}

// Ramka rzadkości: pusty slot ciemnoszary, pospolity biały, niepospolity zielony, rzadki niebieski.
function rarityFrame(item) {
  const rarity = itemRarity(item);
  return rarity==="rare" ? "frame-rare" : rarity==="uncommon" ? "frame-uncommon" : "frame-common";
}

function renderGear() {
  $("gear").innerHTML = gearSlotOrder.map(slot=>{
    const item = state.gear[slot];
    if (!item) {
      const mirror = slot==="right" ? " slot-art-mirror" : "";
      return '<div id="gear-'+slot+'" class="gear-slot frame-empty is-empty">'+
        '<img class="slot-art'+mirror+'" src="assets/items/'+emptySlotArt[slot]+'.png" alt="" aria-hidden="true">'+
        '<strong>'+slots[slot][0]+'</strong></div>';
    }
    // Broń dwuręczna zajmuje obie ręce; prawa ręka pokazuje ją przygaszoną.
    const blocked = item.two && slot==="right";
    return '<button type="button" id="gear-'+slot+'" class="gear-slot '+rarityFrame(item)+(blocked?' is-blocked':'')+
      '" data-gear-slot="'+slot+'"'+(blocked?' aria-label="'+esc(item.name)+' (obie ręce)"':'')+'>'+
      itemIcon(item)+'<strong>'+esc(item.name)+'</strong></button>';
  }).join("");
}

function renderBackpack() {
  closeInventoryMenu();
  $("backpackNotice").textContent = "";
  $("backpack").innerHTML = state.backpack.map((entry,i)=>{
    if (!entry) return '<div class="backpack-slot frame-empty is-empty"><span>Puste</span></div>';
    const {item,count} = entry;
    return '<button type="button" class="backpack-slot '+rarityFrame(item)+'" data-backpack-slot="'+i+'">'+
      itemIcon(item)+'<strong>'+esc(item.name)+(count>1?' ×'+count:'')+'</strong></button>';
  }).join("");
  syncInventoryAccess();
}

let inventoryMenuSelection;

function closeInventoryMenu() {
  inventoryMenuSelection = undefined;
  $("inventoryMenu").hidden = true;
}

function openInventoryMenu(card,x,y,focus = false) {
  if (!canManageInventory()) return;
  let selection;
  if (card.dataset.gearSlot!==undefined) {
    const slot = card.dataset.gearSlot;
    if (!state.gear[slot]) return;
    selection = {kind:"gear",slot,item:state.gear[slot],card};
  } else {
    const index = Number(card.dataset.backpackSlot);
    const entry = state.backpack[index];
    if (!entry) return;
    selection = {kind:"backpack",index,entry,item:entry.item,card};
  }
  hideEquipmentTooltip();
  inventoryMenuSelection = selection;
  const {item} = selection;
  const isGear = selection.kind==="gear";
  const menu = $("inventoryMenu");
  menu.classList.toggle("rare",itemRarity(item)==="rare");
  menu.classList.toggle("uncommon",itemRarity(item)==="uncommon");
  const description = itemDescription(item);
  const full = isGear && backpackDestination(item)<0;
  $("inventoryMenuItem").innerHTML = '<strong>'+esc(item.name)+'</strong>'+itemRarityBadge(item)+
    (description?'<div class="small">'+esc(description)+'</div>':"")+rareEffectDetails(item)+
    (full?'<div class="small backpack-notice">Plecak jest pełny. Zdjęcie jest zablokowane.</div>':"");
  const use = $("inventoryUse"), unequip = $("inventoryUnequip"), sell = $("inventorySell");
  use.hidden = isGear;
  use.textContent = item.potion ? "Użyj" : "Załóż";
  use.disabled = Boolean(item.potion) && !canUsePotion();
  use.title = item.potion ? questRuleReason("noPotions","Użycie zablokowane") : "";
  unequip.hidden = !isGear;
  unequip.disabled = full;
  sell.hidden = isGear;
  sell.textContent = "Sprzedaj ("+salePrice(item)+" zł)";
  menu.hidden = false;
  const {width,height} = menu.getBoundingClientRect();
  const {clientWidth,clientHeight} = document.documentElement;
  menu.style.left = Math.max(4,Math.min(x,clientWidth-width-4))+"px";
  menu.style.top = Math.max(4,Math.min(y,clientHeight-height-4))+"px";
  if (focus) {
    const first = [isGear?unequip:use,sell].find(button=>!button.hidden&&!button.disabled);
    first?.focus();
  }
}

function initInventory() {
  const cardFor = event => event.target.closest("[data-gear-slot],[data-backpack-slot]");
  const openFromCard = (card,x,y) => {
    const rect = card.getBoundingClientRect();
    openInventoryMenu(card,x ?? rect.left,y ?? rect.bottom+4);
  };
  for (const id of ["gear","backpack"]) {
    const container = $(id);
    // LPM działa od razu: założony przedmiot trafia do plecaka, przedmiot z plecaka zostaje założony
    // (z zamianą zajętego slotu) albo użyty. PPM otwiera menu kontekstowe.
    container.onclick = event => {
      const card = cardFor(event);
      if (!card) return;
      closeInventoryMenu();
      hideEquipmentTooltip();
      if (card.dataset.gearSlot!==undefined) return unequipItem(card.dataset.gearSlot);
      const index = Number(card.dataset.backpackSlot);
      equipBackpackItem(index,state.backpack[index]);
    };
    container.oncontextmenu = event => {
      const card = cardFor(event);
      if (!card) return;
      event.preventDefault();
      openInventoryMenu(card,event.clientX,event.clientY);
    };
    container.onkeydown = event => {
      const card = cardFor(event);
      if (!card || (event.key!=="ContextMenu" && !(event.shiftKey && event.key==="F10"))) return;
      event.preventDefault();
      openFromCard(card);
    };
  }
  document.addEventListener?.("pointerdown",event=>{
    if (!$("inventoryMenu").contains(event.target)) closeInventoryMenu();
  });
  document.addEventListener?.("keydown",event=>{
    if (event.key==="Escape" && inventoryMenuSelection) {
      const {card} = inventoryMenuSelection;
      closeInventoryMenu();
      card.focus();
    }
  });
  window.addEventListener?.("scroll",closeInventoryMenu);
  window.addEventListener?.("resize",closeInventoryMenu);
  $("inventoryUse").onclick = ()=>{
    const selection = inventoryMenuSelection;
    closeInventoryMenu();
    if (selection?.kind==="backpack") equipBackpackItem(selection.index,selection.entry);
  };
  $("inventoryUnequip").onclick = ()=>{
    const selection = inventoryMenuSelection;
    closeInventoryMenu();
    if (selection?.kind==="gear") unequipItem(selection.slot);
  };
  $("inventorySell").onclick = ()=>{
    const selection = inventoryMenuSelection;
    closeInventoryMenu();
    if (selection?.kind==="backpack") sellBackpackItem(selection.index,selection.entry);
  };
}
