// Wiki przedmiotów i Changelog: wspólne okno overlay. Dane Wiki liczone na żywo z katalogów gry
// (baseItems, promote, rareFromUncommon, efekty i modyfikatory), więc zmiany z GDS są widoczne po przeładowaniu.
const wikiCategories = [
  {id: "weapon", label: "Broń", icon: "⚔️", slots: ["weapon"], single: "Broń"},
  {id: "armor", label: "Zbroje", icon: "🛡️", slots: ["armor"], single: "Zbroja"},
  {id: "helmet", label: "Hełmy", icon: "⛑️", slots: ["helmet"], single: "Hełm"},
  {id: "amulet", label: "Amulety", icon: "📿", slots: ["amulet"], single: "Amulet"},
  {id: "trinket", label: "Talizmany", icon: "💍", slots: ["trinket"], single: "Talizman"}
];
const wikiShortStats = {dmg: "DMG", armor: "Pancerz", hp: "Maks. HP", speed: "Szybkość", crit: "Kryt.", critD: "Kryt. obr.", regen: "Regen.",
  goldBonus: "Złoto", healOnHit: "Leczenie", damageReflect: "Odbicie", armorPenetration: "Przebicie", blockChance: "Blok", blockPower: "Siła bloku", dodgeChance: "Unik"};
const wikiView = {tab: "items", category: null, query: "", selected: null, ready: false};

// Rzadka wersja każdego przedmiotu, który da się zdobyć w sklepie (poza miksturami). Ta sama droga co ulepszenie i łączenie w grze.
function wikiRareItems() {
  return baseItems.filter(item => !item.potion && shopWeight(item) > 0).map(item => rareFromUncommon(promote(item)));
}
function wikiCategoryItems(category) {
  return wikiRareItems().filter(item => category.slots.includes(item.slot));
}
function wikiStatEntries(item) {
  return Object.keys(statNames).filter(key => item[key]).map(key => ({key, value: item[key]}));
}
function wikiShortStat({key, value}) {
  const unit = key === "hp" ? "" : skillUnit(key);
  return (wikiShortStats[key] ?? skillStatName(key)) + " " + (value > 0 ? "+" : "") + skillAmount(value) + unit;
}
function wikiSlotLabel(item, category) {
  if (item.slot !== "weapon") return category.single;
  return "Broń (" + (item.two ? "dwuręczna" : item.shield ? "tarcza" : "jednoręczna") + ")";
}
function wikiEffects(item) {
  const rarity = itemRarity(item);
  return {
    named: attachedEffects(effectCatalog, "item", item.id, rarity),
    advanced: advancedEffectsFor(modifierCatalog, "item", item.id, rarity)
  };
}
function wikiNormalize(text) {
  return String(text ?? "").toLocaleLowerCase("pl").replace(/ł/g, "l").normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
}
function wikiMatches(item, query) {
  if (!query) return true;
  const {named, advanced} = wikiEffects(item);
  return [item.name, ...named.map(effect => effect.name), ...advanced.map(effect => effect.name)].some(text => wikiNormalize(text).includes(query));
}
function wikiVisibleItems() {
  const category = wikiCategories.find(row => row.id === wikiView.category);
  if (!category) return {category: null, all: [], items: []};
  const all = wikiCategoryItems(category), query = wikiNormalize(wikiView.query);
  return {category, all, items: all.filter(item => wikiMatches(item, query))};
}
function wikiIconHtml(item, size) {
  return item.image ? '<img class="wiki-icon" src="assets/items/' + esc(item.image) + '" width="' + size + '" height="' + size + '" alt="">'
    : '<span class="wiki-icon wiki-icon-emoji" style="font-size:' + Math.round(size * .6) + 'px">' + esc(item.icon) + '</span>';
}

function renderWikiCategories() {
  $("wikiCategories").innerHTML = wikiCategories.map(category => {
    const count = wikiCategoryItems(category).length;
    return '<button type="button" class="wiki-cat' + (category.id === wikiView.category ? ' active' : '') + '" data-wiki-cat="' + category.id +
      '" aria-pressed="' + (category.id === wikiView.category) + '"><span class="wiki-cat-icon" aria-hidden="true">' + category.icon + '</span><span>' +
      esc(category.label) + '</span><span class="wiki-cat-count">' + count + '</span></button>';
  }).join("");
}
function renderWikiList() {
  const {category, all, items} = wikiVisibleItems();
  if (!category) return;
  if (!items.some(item => item.id === wikiView.selected)) wikiView.selected = items[0]?.id ?? null;
  $("wikiListTitle").textContent = category.label + " – przedmioty rzadkie";
  $("wikiListHint").textContent = all.length ? "Encyklopedia rzadkich przedmiotów. Kliknij przedmiot, aby zobaczyć szczegóły." : "";
  $("wikiList").innerHTML = items.map(item => {
    const stats = wikiStatEntries(item).slice(0, 2).map(entry => '<span>' + esc(wikiShortStat(entry)) + '</span>').join("");
    return '<button type="button" class="wiki-row' + (item.id === wikiView.selected ? ' selected' : '') + '" data-wiki-item="' + esc(item.id) +
      '" aria-pressed="' + (item.id === wikiView.selected) + '">' + wikiIconHtml(item, 48) + '<span class="wiki-row-main"><b>' + esc(item.name) +
      ' <i class="rarity-label--rare">(rzadki)</i></b><small>' + esc(wikiSlotLabel(item, category)) + '</small></span><span class="wiki-row-stats">' + stats + '</span></button>';
  }).join("");
  $("wikiEmpty").textContent = all.length ? (items.length ? "" : "Nie znaleziono przedmiotów") : "Brak rzadkich przedmiotów w tej kategorii";
  $("wikiEmpty").hidden = items.length > 0;
  renderWikiDetail(items.find(item => item.id === wikiView.selected), category);
}
function renderWikiDetail(item, category) {
  const box = $("wikiDetail");
  if (!item) { box.innerHTML = '<p class="small wiki-detail-empty">Wybierz przedmiot z listy.</p>'; return; }
  const {named, advanced} = wikiEffects(item);
  const stats = wikiStatEntries(item).map(entry => '<li>' + esc(describeStatChange(entry.key, entry.value)) + '</li>').join("");
  const effectsHtml = effectLinesHtml(named) + inactiveRareEffectHtml(item, named);
  const lore = item.desc?.trim();
  const section = (title, html) => html ? '<div class="wiki-section"><h4>' + title + '</h4>' + html + '</div>' : "";
  box.innerHTML = '<div class="wiki-detail-head">' + wikiIconHtml(item, 96) + '<div><h3 class="wiki-detail-name">' + esc(item.name) + '</h3>' + itemRarityBadge(item) +
    '<div class="wiki-slot">Slot: ' + esc(wikiSlotLabel(item, category)) + '</div>' + (item.two ? '<div class="wiki-slot">Dwuręczna: zajmuje obie ręce</div>' : '') + '</div></div>' +
    section("Statystyki", stats ? '<ul class="wiki-stats">' + stats + '</ul>' : '<div class="small">Brak</div>') +
    section("Efekt specjalny", effectsHtml) + section("Modyfikatory", effectLinesHtml(advanced)) +
    section("Opis", lore ? '<p class="wiki-lore">' + esc(lore) + '</p>' : "");
}

function renderWikiChangelog() {
  $("wikiLogPane").innerHTML = gameChangelog.map(entry => '<article class="wiki-release"><h3>' + esc(entry.version) +
    (entry.note ? ' <small>' + esc(entry.note) + '</small>' : '') + '</h3>' + entry.groups.map(group => '<h4>' + esc(group.title) + '</h4><ul>' +
    group.items.map(text => '<li>' + esc(text) + '</li>').join("") + '</ul>').join("") + '</article>').join("");
}

function wikiSelectCategory(id) {
  wikiView.category = id;
  wikiView.selected = null;
  renderWikiCategories();
  renderWikiList();
  $("wikiList").scrollTop = 0;
}
function wikiSelectTab(tab) {
  wikiView.tab = tab;
  const items = tab === "items";
  $("wikiTabItems").setAttribute("aria-selected", String(items));
  $("wikiTabLog").setAttribute("aria-selected", String(!items));
  $("wikiTabItems").classList.toggle("active", items);
  $("wikiTabLog").classList.toggle("active", !items);
  $("wikiItemsPane").hidden = !items;
  $("wikiLogPane").hidden = items;
  $("wikiTitle").textContent = items ? "Wiki przedmiotów" : "Changelog";
}
// Przy każdym otwarciu dane liczone są od nowa; pierwsza niepusta kategoria (od broni) i pierwszy przedmiot.
function openWiki(tab) {
  if (state.phase === "combat" || !$("wikiDialog")) return;
  if ($("wikiDialog").open) { wikiSelectTab(tab); return; }
  wikiView.query = "";
  $("wikiSearch").value = "";
  wikiView.category = (wikiCategories.find(category => wikiCategoryItems(category).length) ?? wikiCategories[0]).id;
  wikiView.selected = null;
  renderWikiChangelog();
  renderWikiCategories();
  renderWikiList();
  wikiSelectTab(tab);
  hideEquipmentTooltip();
  $("wikiDialog").showModal();
  $("wikiLogPane").scrollTop = 0;
}
function closeWiki() {
  const dialog = $("wikiDialog");
  if (dialog?.open) dialog.close();
}
// Przyciski są ukryte w walce; wywoływane przy zmianie fazy i zapisie stanu.
function syncWiki() {
  const buttons = $("infoButtons");
  if (!buttons) return;
  const inCombat = state.phase === "combat";
  buttons.hidden = inCombat;
  if (inCombat) closeWiki();
}
function initWiki() {
  $("openWiki").onclick = () => openWiki("items");
  $("openChangelog").onclick = () => openWiki("log");
  $("wikiClose").onclick = closeWiki;
  $("wikiTabItems").onclick = () => wikiSelectTab("items");
  $("wikiTabLog").onclick = () => wikiSelectTab("log");
  $("wikiCategories").onclick = event => {
    const button = event.target.closest?.("[data-wiki-cat]");
    if (button) wikiSelectCategory(button.dataset.wikiCat);
  };
  $("wikiList").onclick = event => {
    const button = event.target.closest?.("[data-wiki-item]");
    if (!button) return;
    wikiView.selected = button.dataset.wikiItem;
    renderWikiList();
    $("wikiDetail").scrollIntoView?.({block: "nearest"});
  };
  $("wikiSearch").oninput = () => { wikiView.query = $("wikiSearch").value; renderWikiList(); };
  syncWiki();
}
