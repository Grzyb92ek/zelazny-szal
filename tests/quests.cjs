// Testy systemu zadań: harmonogram kontraktów, limity, próby bojowe, blokady, dostawy, nagrody, atomowość i zapis postępu.
const fs = require("node:fs"), path = require("node:path");
const assert = require("node:assert/strict");
const root = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const scripts = [...html.matchAll(/<script src="([^"?]+)(?:\?[^"]*)?"><\/script>/g)].map(match => fs.readFileSync(path.join(root, match[1]), "utf8")).join("\n");

const nodes = new Map(), memory = new Map();
const node = id => {
  if (!nodes.has(id)) {
    const classes = new Set();
    nodes.set(id, {innerHTML:"", textContent:"", value:"", style:{}, children:[], classList:{add:name => classes.add(name), remove:name => classes.delete(name),
      contains:name => classes.has(name), toggle:(name, force) => force ? classes.add(name) : classes.delete(name)},
      appendChild(child) {child.parentNode = this;this.children.push(child)}, prepend(child) {child.parentNode = this},
      replaceChildren(...children) {this.children = children}, remove() {}, setAttribute(name, value) {this[name] = value},
      showModal() {this.open = true}, close() {this.open = false}, focus() {}});
  }
  return nodes.get(id);
};
const document = {getElementById:node, createElement:() => ({style:{}, children:[], setAttribute(name, value) {this[name] = value},
  appendChild(child) {child.parentNode = this;this.children.push(child)}, remove() {}})};
const storage = {getItem:key => memory.has(key) ? memory.get(key) : null, setItem:(key, value) => memory.set(key, value), removeItem:key => memory.delete(key)};

const body = `
const check = (condition, message) => {if (!condition) throw Error(message)};
const same = (a, b, message) => assert.deepEqual(a, b, message);
const quiet = Object.freeze({});
let rolls = 0;
const rng = seed => {let value = seed >>> 0;return () => {value = (value + 0x6D2B79F5) >>> 0;let t = Math.imul(value ^ value >>> 15, value | 1);t ^= t + Math.imul(t ^ t >>> 7, t | 61);return ((t ^ t >>> 14) >>> 0) / 4294967296}};
const defs = id => questDef(id);
const events = [];
const pts = () => ({...state.skillPoints});
const gained = (from, to) => Object.fromEntries(skillPools.map(pool => [pool, skillPointsGranted(skillCatalog.settings, pool, from, to)]));
function begin(seed = 1, options = {}) {
  battleToken++;
  state = fresh();
  state.phase = "select";
  actionView = {...browserActions, quest:(type, data) => events.push({type, ...data})};
  events.length = 0;
  selectRunClass(classById("barbarian"));
  seedQuests(seed);
  runRandom = rng(seed * 7 + 1);
  chooseSubclass(skillCatalog.subclasses[0]);
  if (options.level) {state.level = options.level;recalc();state.hp = state.max}
  return state;
}
const active = defId => questList("active").find(inst => inst.defId === defId);
const byDef = defId => questList().filter(inst => inst.defId === defId);
const win = (count = 1) => {for (let n = 0; n < count; n++) {state.wins++;questAfterVictory(state.quests.activeTrial)}};
// Polowania: zwycięstwo nad konkretnym wariantem przeciwnika i ukończenie wszystkich celów aktywnego polowania zgodnymi wariantami.
function huntEnemyFor(objective, rank = objective.ranks[0]) {
  const base = huntBases(objective, [1, 2, 3, 4])[0];
  return createEnemyVariant({id:base.id, round:state.round, rank, bonuses:objective.bonuses?.length ? objective.bonuses : undefined, random:rng(3)});
}
const winHunt = enemy => {state.wins++;questAfterVictory(state.quests.activeTrial, null, enemy)};
function completeHunt(inst) {
  for (const objective of inst.hunt.objectives) for (let n = 0; n < objective.count; n++) winHunt(huntEnemyFor(objective));
}
function accepting(ref) {
  if (state.location !== "town") state.location = "town";
  node("questBoard").open = true;
  const result = acceptQuest(ref);
  node("questBoard").open = false;
  state.location = "menu";
  return result;
}
const offers = () => questBoardModel().contracts.map(entry => entry.def.id);
function fullRun(seed, wins) {
  begin(seed);
  const log = [];
  for (let n = 0; n < wins; n++) {win();log.push(offers().join(","))}
  return {log, snapshot:questSnapshot()};
}
function battleOnce(hpBefore, enemyHp = 1) {
  state.phase = "combat";
  state.enemy = questAdjustEnemy({id:"dummy", name:"Manekin", skill:"none", hp:enemyHp, damage:1, armor:0, gold:0, speed:1, category:1});
  state.enemyHp = state.enemy.hp;
  state.hp = hpBefore ?? state.hp;
  const report = battleReport();
  const steps = battleSteps(report, () => true, {view:quiet, random:rng(5)});
  let step;
  do step = steps.next(); while (!step.done);
  return {report, result:step.value};
}

// ---------- Start i kontrakty ----------
{
  begin(1);
  same(questList("active").map(inst => inst.defId), ["reach-level-three", "first-contract", "trial-of-courage"], "trzy zadania startowe są aktywne od początku rozgrywki");
  check(questList().every(inst => inst.id.includes("#") && inst.id.startsWith(inst.defId)), "unikalne ID instancji");
  check(new Set(questList().map(inst => inst.id)).size === 3, "ID instancji się nie powtarzają");
  check(state.quests.uses["reach-level-three"] === 1 && !questPosted(defs("reach-level-three")), "start jest jednorazowy i nie trafia na tablicę");
  same(pts(), {general:skillCatalog.settings.general.startingPoints, subclass:skillCatalog.settings.subclass.startingPoints}, "start nie zmienia punktów obu kół");
  questStartRun();
  check(questList().length === 3, "ponowny start nie dubluje zadań");
  // Zadania startowe nie występują w puli losowej.
  for (let seed = 1; seed <= 30; seed++) {
    const run = fullRun(seed, 30);
    for (const row of run.log) check(!/reach-level-three|first-contract|trial-of-courage|blood-tax/.test(row), "pula nie zawiera startowych ani poziomowych");
  }
}

{
  // Harmonogram pul: 3., 6., 9., 12., 15. zwycięstwo.
  begin(2);
  state.level = 10;
  const seen = [];
  for (let n = 1; n <= 16; n++) {
    win();
    seen.push([n, state.quests.pool.generated, offers().length]);
  }
  same(seen.filter(([, generated], index) => generated !== (seen[index - 1]?.[1] ?? 0)).map(([n]) => n), [3, 6, 9, 12, 15], "pule powstają co trzy zwycięstwa");
  check(seen.every(([n, generated]) => generated === Math.floor(n / 3)), "numer puli = floor(wygrane / 3)");
  check(seen.slice(2).every(([, , size]) => size === 3), "każda pula ma trzy propozycje");
  check(seen.slice(0, 2).every(([, , size]) => size === 0), "przed trzecim zwycięstwem nie ma kontraktów");
}

{
  begin(3);
  state.level = 10;
  win(3);
  const first = questBoardModel().contracts;
  check(first.length === 3 && new Set(first.map(entry => entry.def.id)).size === 3, "trzy różne definicje");
  check(new Set(first.map(entry => entry.def.kind)).size >= 2, "pula preferuje różne rodzaje");
  const ids = first.map(entry => entry.inst.id);
  win(2);
  same(questBoardModel().contracts.map(entry => entry.inst.id), ids, "między terminami pula się nie zmienia");
  win();
  const second = questBoardModel().contracts;
  check(second.every(entry => !ids.includes(entry.inst.id)), "nieprzyjęta pula zostaje zastąpiona");
  check(ids.every(id => questInstance(id).state === "expired" && questInstance(id).expiredReason === "replaced"), "stara pula przepada i się nie kumuluje");
  check(questList("available").length === 3, "dostępne są tylko propozycje bieżącej puli");
}

{
  // Wybór jednego kontraktu, przepadnięcie pozostałych i limit jednego aktywnego kontraktu.
  let seed = 4;
  // Wybieramy ziarno, w którym pula zawiera dostawę, bo próby i tak kończyłyby się w trakcie testowanych zwycięstw.
  for (;; seed++) {
    begin(seed);
    state.level = 10;
    win(3);
    if (questBoardModel().contracts.some(entry => questKinds[entry.def.kind].delivery)) break;
  }
  const board = questBoardModel().contracts;
  const chosen = board.find(entry => questKinds[entry.def.kind].delivery), [other, third] = board.filter(entry => entry !== chosen);
  const inst = accepting(chosen.inst);
  check(inst && inst.state === "active" && inst.accepted.wins === 3, "kontrakt zostaje aktywowany");
  check([other, third].every(entry => entry.inst.state === "expired" && entry.inst.expiredReason === "chosen"), "pozostałe propozycje przepadają");
  check(questBoardModel().contracts.length === 0 && questBoardModel().poolUsed, "pula została wykorzystana");
  check(!accepting(other.inst), "nie można przyjąć przepadłej propozycji");
  win(3);
  const next = questBoardModel().contracts;
  check(next.length === 3, "kolejna pula powstaje mimo aktywnego kontraktu");
  check(next.every(entry => /Masz już aktywny kontrakt/.test(entry.block)), "powód blokady jest czytelny: " + next[0].block);
  check(!accepting(next[0].inst) && state.quests.pool.current.used === false, "nie można przyjąć następnego kontraktu");
  check(!questBoardModel().contracts.some(entry => !entry.block), "żaden zablokowany kontrakt nie wywołuje powiadomienia");
  // Porzucenie nie przywraca puli i nie daje nagrody.
  const goldBefore = state.gold, expBefore = state.exp, pointsBefore = pts();
  if (questDef(inst.defId).abandonable) {
    check(abandonQuest(inst) && inst.state === "abandoned", "porzucenie kontraktu");
    check(state.gold === goldBefore && state.exp === expBefore && JSON.stringify(pts()) === JSON.stringify(pointsBefore), "porzucenie nie daje nagrody");
    check(state.quests.uses[inst.defId] === 1, "limit wystąpień nie wraca po porzuceniu");
    check(questBoardModel().contracts.length === 3, "bieżąca pula zostaje dostępna po zwolnieniu limitu");
  }
}

{
  // Ukończenie kontraktu nie generuje natychmiast nowej puli, a niewykorzystana pula jest dostępna po zakończeniu poprzedniego.
  let seed = 5;
  for (;; seed++) {
    begin(seed);
    state.level = 10;
    win(3);
    if (questBoardModel().contracts.some(entry => questKinds[entry.def.kind].delivery)) break;
  }
  const target = questBoardModel().contracts.find(entry => questKinds[entry.def.kind].delivery);
  const inst = accepting(target.inst);
  const generated = state.quests.pool.generated;
  win(3);
  check(state.quests.pool.generated === generated + 1, "pula po drugim terminie pojawia się mimo aktywnego kontraktu");
  state.gold = 1000;
  state.backpack[0] = {item:{...healthPotion}, count:30};
  const def = questDef(inst.defId);
  if (questKinds[def.kind].delivery) {
    state.location = "menu";
    check(deliverQuest(inst) && inst.state === "completed", "dostawa kończy kontrakt");
    check(state.quests.pool.generated === generated + 1, "ukończenie nie generuje nowej puli");
    check(questBoardModel().contracts.every(entry => !entry.block), "po ukończeniu kontraktu można przyjąć kolejny z aktualnej puli");
  }
}

// ---------- Wykonalność i limity ----------
{
  begin(6);
  const custom = {id:"limit-test", name:"Test limitu", description:"", enabled:true, locationId:"town", availability:"random", kind:"gold", minLevel:1, minWins:0, requires:[], weight:10, limit:1,
    abandonable:true, goal:{amount:1}, rewards:[{type:"gold", amount:1}]};
  worldCatalog.quests.push(custom);
  check(questCanAppear(questDef("limit-test")), "zadanie spełniające warunki może się pojawić");
  state.quests.uses["limit-test"] = 1;
  check(!questCanAppear(questDef("limit-test")), "wykorzystany limit wyklucza zadanie");
  state.quests.uses["limit-test"] = 0;
  worldCatalog.quests.push({...custom, id:"too-low", minLevel:2}, {...custom, id:"too-high", maxLevel:1, minLevel:1}, {...custom, id:"needs-wins", minWins:5}, {...custom, id:"needs-quest", requires:["limit-test"]},
    {...custom, id:"hunt-test", kind:"hunt", enabled:false, abandonable:false, goal:{count:1}},
    {...custom, id:"already-level", kind:"level", goal:{level:1}}, {...custom, id:"no-item", kind:"items", goal:{itemId:"iron-axe", count:1}});
  check(!questCanAppear(questDef("too-low")) && questCanAppear(questDef("too-high")), "minimalny i maksymalny poziom");
  state.level = 2;
  check(questCanAppear(questDef("too-low")) && !questCanAppear(questDef("too-high")), "poziom przekroczył maksimum");
  check(!questCanAppear(questDef("needs-wins")) && !questCanAppear(questDef("needs-quest")), "wymagane zwycięstwa i wcześniejsze zadania");
  state.wins = 5;
  check(questCanAppear(questDef("needs-wins")), "zwycięstwa odblokowują zadanie");
  check(!questCanAppear(questDef("hunt-test")) && !questKindHandlers.hunt.feasible(questDef("hunt-test")), "polowanie bez poprawnych celów (stary schemat) jest wyłączone i niewykonalne");
  check(!questCanAppear(questDef("already-level")), "zadanie niewykonalne (poziom już osiągnięty) nie jest losowane");
  check(!questCanAppear(questDef("no-item")), "dostawa wyposażenia jest niewykonalna");
  const first = accepting(questPosted(questDef("limit-test")) ? questDef("limit-test") : null);
  check(!first, "zadanie losowe nie jest na tablicy stałej");
  // Aktywne zadanie nie może się powtórzyć w puli.
  worldCatalog.quests.splice(worldCatalog.quests.findIndex(q => q.id === "limit-test"), 1);
  worldCatalog.quests.splice(worldCatalog.quests.findIndex(q => q.id === "too-low"), 7);
}

// ---------- Próby bojowe ----------
function startTrial(id, level = 6) {
  begin(11);
  state.level = level;
  recalc();
  state.hp = state.max;
  worldCatalog.quests.find(q => q.id === id).minLevel = 1;
  const inst = addQuestInstance(questDef(id));
  state.quests.pool.current = {index:1, wins:0, used:false, offers:[inst.id]};
  const accepted = accepting(inst);
  check(accepted && questTrial()?.defId === id, "próba aktywowana po przyjęciu");
  return inst;
}

{
  const baseArmor = (begin(12), state.armor);
  startTrial("blood-curse");
  check(battleStat("player", "damageTaken") === 20, "Klątwa krwi: +20% otrzymywanych obrażeń");
  check(attackDamage(10, 0, 0, 1000, 1, incomingDamageReduction("player")) === 12, "Klątwa krwi zwiększa trafienie z 10 do 12");
  check(!state.damageTaken && state.damageReduction === 0, "dane bazowe postaci się nie zmieniają");
  startTrial("weakness");
  const dmg = (state.dmg);
  check(battleStat("player", "dmg") === Number((dmg * .8).toFixed(2)) && state.dmg === dmg, "Osłabienie: −20% obrażeń z ataków bez zmiany danych bazowych");
  startTrial("heaviness");
  check(Math.abs(battleStat("player", "speed") - state.speed * .8) < 1e-9, "Ociężałość: −20% szybkości");
  startTrial("brittle-steel");
  state.gear.armor = {...baseItems.find(item => item.slot === "armor"), armor:10};
  recalc();
  check(battleStat("player", "armor") === state.armor / 2 && state.armor >= 10, "Krucha stal: −50% aktualnego pancerza (" + state.armor + ")");
  startTrial("beast-fury");
  state.enemy = scaleEnemy(worldCatalog.enemies.find(row => row.id === "boar"), 1);
  check(battleStat("enemy", "dmg") === num(state.enemy.damage * 1.2), "Wściekłość bestii: +20% bazowych obrażeń przeciwnika");
  check(state.enemy.damage === 9, "dane przeciwnika bez zmian");
  // HP przeciwnika: już wygenerowany wariant zostaje, a premia jest nakładana bez ponownego losowania.
  begin(13);
  state.level = 6;
  const enemyBefore = state.enemy, hp = state.enemy.hp, id = state.enemy.id;
  const rolls = [];
  runRandom = () => {rolls.push(1);return .5};
  const inst = addQuestInstance(questDef("unnatural-vitality"));
  state.quests.pool.current = {index:1, wins:0, used:false, offers:[inst.id]};
  accepting(inst);
  check(state.enemy === enemyBefore && state.enemy.id === id && rolls.length === 0, "wariant przeciwnika nie jest losowany ponownie");
  check(state.enemy.hp === Math.floor(hp * 1.4) && state.enemyHp === state.enemy.hp, "Nienaturalna żywotność: +40% maksymalnego i początkowego HP");
  enemySetup();
  check(state.enemy.hp === Math.floor(scaleEnemy(worldCatalog.enemies.find(row => row.id === state.enemy.id), state.round).hp * 1.4), "kolejni przeciwnicy też są wzmocnieni");
  runRandom = rng(1);
}

{
  // Gniew Croma: jedna walka, HP +50% i obrażenia +20%.
  startTrial("crom-wrath");
  const base = scaleEnemy(worldCatalog.enemies.find(row => row.id === "boar"), 1);
  state.enemy = questAdjustEnemy(base);
  state.enemyHp = state.enemy.hp;
  check(state.enemy.hp === Math.floor(60 * 1.5) && battleStat("enemy", "dmg") === num(9 * 1.2), "Gniew Croma");
  const {result} = battleOnce(state.max, 1);
  check(result.outcome === "win" && questTrial() === null && active("crom-wrath") === undefined, "po jednej walce próba kończy się i zdejmuje utrudnienia");
  check(questInstance(byDef("crom-wrath")[0].id).state === "completed" && byDef("crom-wrath")[0].rewards[0].type === "subclassPoints", "nagroda czeka na odebranie");
  check(battleStat("enemy", "dmg") === state.enemy.damage && questStatFactor("enemy", "dmg", "base") === 1, "statystyki po próbie wracają do normy");
}

{
  // Liczenie walk, zdjęcie utrudnień po pełnym rozliczeniu (w tym regeneracji) i brak kumulacji.
  const inst = startTrial("exhaustion");
  state.hp = 60;
  const regen = battleStat("player", "regen");
  check(regen > 0, "postać ma regenerację");
  let {report} = battleOnce(60);
  check(report.healed === 0 && inst.progress.wins === 1 && inst.state === "active", "Wyczerpanie blokuje leczenie po walce, regeneracja jako statystyka bez zmian");
  check(battleStat("player", "regen") === regen, "statystyka regeneracji pozostaje");
  ({report} = battleOnce(state.hp));
  check(report.healed === 0 && inst.progress.wins === 2, "druga walka");
  const before = state.hp;
  ({report} = battleOnce(before));
  check(report.healed === 0, "ostatnia walka nadal bez regeneracji (rozliczenie przed zdjęciem utrudnień)");
  check(inst.state === "completed" && questTrial() === null, "po trzeciej wygranej próba jest ukończona");
  state.hp = 50;
  ({report} = battleOnce(50));
  check(report.healed > 0, "regeneracja wraca po ukończeniu próby");
  // brak kumulacji prób bojowych
  const second = startTrial("weakness");
  const another = addQuestInstance(questDef("heaviness"));
  state.quests.pool.current = {index:2, wins:0, used:false, offers:[another.id]};
  const blocked = questAcceptBlock(questDef("heaviness"), another);
  check(/Aktywna jest już próba bojowa: Osłabienie/.test(blocked) && !accepting(another), "drugiej próby nie można przyjąć: " + blocked);
  check(!abandonQuest(second) && second.state === "active", "prób nie można porzucić");
}

{
  // Walki rozpoczęte przed aktywacją nie liczą się, a porażka nie zalicza walki.
  begin(14);
  state.level = 6;
  const inst = addQuestInstance(questDef("blood-curse"));
  state.quests.pool.current = {index:1, wins:0, used:false, offers:[inst.id]};
  questAfterVictory(null);
  check(!inst.progress.wins && inst.state === "available", "nieaktywna próba nie zlicza walk");
  accepting(inst);
  questAfterVictory(null);
  check(!inst.progress.wins, "walka rozpoczęta przed aktywacją (brak znacznika) nie liczy się");
  questAfterVictory(inst.id);
  check(inst.progress.wins === 1, "walka rozpoczęta po aktywacji liczy się");
}

{
  // Abstynencja i Żelazny głód.
  const inst = startTrial("abstinence");
  state.location = "arena";
  state.phase = "main";
  state.backpack[0] = {item:{...healthPotion}, count:3};
  state.hp = 10;
  check(!canUsePotion() && !useBackpackItem(0, state.backpack[0]) && state.hp === 10 && state.backpack[0].count === 3, "Abstynencja blokuje używanie mikstur w silniku");
  check(!equipBackpackItem(0, state.backpack[0]) && state.backpack[0].count === 3, "także ścieżka kliknięcia przedmiotu");
  check(itemTooltipItem("Plecak", state.backpack[0].item).includes("Użycie zablokowane – aktywna próba Abstynencja"), "podpowiedź mikstury podaje przyczynę");
  const sold = state.gold;
  check(sellBackpackItem(0, state.backpack[0]) && state.gold > sold && state.backpack[0].count === 2, "sprzedaż mikstur działa");
  state.offers = [{...healthPotion}];
  state.gold = 100;
  check(buy(0) && state.backpack[0].count === 3, "zakup mikstur działa w czasie Abstynencji");
  for (let n = 0; n < 5; n++) battleOnce(state.hp);
  check(inst.state === "completed" && inst.progress.wins === 5, "pięć wygranych kończy Abstynencję");
  state.phase = "main";
  check(canUsePotion() && useBackpackItem(0, state.backpack[0]) && state.hp > 10, "po ukończeniu mikstury działają automatycznie");
}

{
  const inst = startTrial("iron-hunger");
  state.location = "arena";
  state.phase = "main";
  state.gold = 100;
  rollShop();
  const offer = state.offers[0];
  check(!buy(0) && state.gold === 100 && state.offers[0] === offer, "Żelazny głód blokuje zakup przedmiotu");
  state.offers.push({...healthPotion});
  check(!buy(state.offers.length - 1) && state.gold === 100, "i mikstur");
  render();
  check(node("shopBlock").textContent === "Zakupy zablokowane – aktywna próba Żelazny głód" && !node("shopBlock").hidden, "powód blokady jest widoczny w sklepie");
  check(reroll() && state.gold === 100 - shopCatalog.rerollCost, "przelosowanie sklepu działa");
  state.backpack[1] = {item:{...baseItems[0]}, count:1};
  check(sellBackpackItem(1, state.backpack[1]), "sprzedaż działa");
  for (let n = 0; n < 3; n++) battleOnce(state.hp);
  check(inst.state === "completed" && (state.phase = "main") && buy(0), "po ukończeniu zakupy wracają");
}

{
  // Próba widoczna w dzienniku i przy wyborze przeciwnika, z liczbą pozostałych walk.
  startTrial("blood-curse");
  state.location = "arena";
  render();
  const text = node("trialNext").children.map(child => child.textContent).join("|");
  check(!node("trialNext").hidden && /Aktywna próba: Klątwa krwi · pozostało walk: 3/.test(text), "baner próby przy przeciwniku: " + text);
  check(!node("trialBanner").hidden && !node("trialCombat").hidden, "baner próby w dzienniku i w walce");
  check(node("trialNext").children[1].children[0].textContent === "+20% otrzymywanych obrażeń", "utrudnienia wypisane po polsku");
  battleOnce(state.hp);
  render();
  check(/pozostało walk: 2/.test(node("trialNext").children[0].textContent), "licznik walk maleje");
}

// ---------- Dostawy ----------
{
  begin(21, {level:3});
  worldCatalog.quests.find(q => q.id === "blood-tax");
  check(questBoardModel().posted.map(entry => entry.def.id).includes("blood-tax"), "Podatek od krwi od poziomu 3 na tablicy");
  begin(22, {level: 2});
  check(!questBoardModel().posted.map(entry => entry.def.id).includes("blood-tax"), "Podatek od krwi niedostępny na 2 poziomie");
  begin(23, {level:3});
  state.gold = 100;
  const inst = accepting(questDef("blood-tax"));
  check(inst && inst.availability === "level", "przyjęcie zadania poziomowego");
  check(!accepting(questDef("blood-tax")) && !questBoardModel().posted.length, "jednorazowe: nie można przyjąć ponownie");
  state.location = "menu";
  const gold = state.gold, exp = state.exp;
  check(state.gold === 100 && inst.state === "active", "samo posiadanie złota nie daje nagrody");
  state.gold = 29;
  check(deliverQuest(inst) === undefined && state.gold === 29 && /Brakuje złota/.test(questDeliveryBlock(inst)), "za mało złota: dostawa zablokowana z powodem");
  state.gold = 100;
  const result = deliverQuest(inst);
  check(result && state.gold === 70 && inst.state === "completed", "dostawa pobiera złoto jednorazowo i w całości");
  check(deliverQuest(inst) === undefined && state.gold === 70, "nie można dostarczyć dwa razy");
  check(state.exp === exp, "nagroda nie jest przyznana przed odebraniem");
  const claimed = claimQuest(inst);
  check(claimed && state.exp === exp + 100 && state.level === 3, "odbiór nagrody: 100 EXP");
  check(inst.state === "claimed" && claimQuest(inst) === false, "nagroda tylko raz");
}

{
  // Mikstury: stackowanie, atomowe pobranie, dostawa uwzględnia zasoby sprzed przyjęcia.
  begin(24, {level:3});
  state.backpack[0] = {item:{...healthPotion}, count:4};
  state.backpack[1] = {item:{...healthPotion}, count:3};
  const inst = addQuestInstance(questDef("medic-supply"));
  state.quests.pool.current = {index:1, wins:3, used:false, offers:[inst.id]};
  accepting(inst);
  state.location = "menu";
  check(questProgress(inst).text === "Posiadane mikstury: 7/3", "uwzględnia posiadane przed przyjęciem");
  const gear = JSON.stringify(state.gear);
  check(deliverQuest(inst) && inst.state === "completed", "dostawa mikstur");
  check(state.backpack.reduce((sum, entry) => sum + (entry?.count ?? 0), 0) === 4, "oddano dokładnie 3 sztuki");
  check(JSON.stringify(state.gear) === gear, "wyposażenie nietknięte");
  const poor = addQuestInstance(questDef("field-hospital"));
  poor.state = "active";
  check(!deliverQuest(poor) && state.backpack.reduce((sum, entry) => sum + (entry?.count ?? 0), 0) === 4 && /Brakuje mikstur/.test(questDeliveryBlock(poor)), "za mało mikstur: nic nie jest pobierane");
  state.backpack[2] = {item:{...healthPotion}, count:2};
  check(deliverQuest(poor) && questPotionUnits("health-potion") === 1, "średnia dostawa pobiera dokładnie 5 sztuk z kilku stosów");
  for (const [id, text] of [["medic-supply","Oddaj 3 mikstury."], ["field-hospital","Oddaj 5 mikstur."], ["crom-offering","Oddaj 10 mikstur."]]) {
    check(questGoalText(questDef(id)) === text, "wspólny opis dostawy " + id);
  }
}

for (const id of ["medic-supply", "city-tax"]) {
  begin(25, {level:3});
  const inst = addQuestInstance(questDef(id));
  state.quests.pool.current = {index:1, wins:3, used:false, offers:[inst.id]};
  accepting(inst);
  const before = {gold:state.gold, potions:questPotionUnits("health-potion")};
  check(questActionCandidates().some(action => action.type === "abandon" && action.id === inst.id), "porzucenie dostępne dla " + id);
  const pool = JSON.stringify(state.quests.pool);
  check(abandonQuest(inst) && !questList("active").some(row => row.availability === "random"), "porzucenie zwalnia slot kontraktu");
  same({gold:state.gold, potions:questPotionUnits("health-potion")}, before, "porzucenie nie zmienia zasobów");
  check(JSON.stringify(state.quests.pool) === pool && questUses(questDef(id)) === 1, "wykorzystana pula i limit pozostają rozliczone");
  check(saveRestoreState(saveEncodeState()).quests.instances[inst.id].state === "abandoned", "porzucenie zapisuje się w stanie gry");
}

// ---------- Nagrody ----------
function completed(rewards, extra = {}) {
  const def = {id:"reward-test-" + worldCatalog.quests.length, name:"Test nagród", description:"", enabled:false, locationId:"town", availability:"standing", kind:"gold", minLevel:1, minWins:0, requires:[],
    weight:10, limit:5, abandonable:false, goal:{amount:1}, rewards, ...extra};
  worldCatalog.quests.push(def);
  const inst = addQuestInstance(def);
  inst.state = "active";
  state.location = "menu";
  state.gold += 1;
  deliverQuest(inst);
  return inst;
}
{
  begin(31);
  const pointsBefore = pts();
  // EXP przez wspólną logikę awansu, także poza walką.
  const exp = completed([{type:"exp", amount:150}]);
  check(state.level === 1 && claimQuest(exp) && state.level === 2 && state.exp === 50, "EXP działa przez wspólną logikę awansów: poziom 2");
  same(pts(), {general:pointsBefore.general + gained(1, 2).general, subclass:pointsBefore.subclass + gained(1, 2).subclass}, "awans z EXP daje punkty według reguł obu kół");
  const big = completed([{type:"exp", amount:1000}]);
  const levelBefore = state.level;
  claimQuest(big);
  check(state.level > levelBefore + 1, "kilka poziomów naraz");
  same(pts(), {general:pointsBefore.general + gained(1, state.level).general, subclass:pointsBefore.subclass + gained(1, state.level).subclass}, "punkty za wszystkie awanse: ogólne za każdy, podklasy co kilka");
  const goldBefore = state.gold;
  const gold = completed([{type:"gold", amount:25}]);
  const goldAfterDelivery = state.gold;
  claimQuest(gold);
  check(state.gold === goldAfterDelivery + 25 && goldBefore >= 0, "złoto");
  const points = pts();
  const reward = completed([{type:"generalPoints", amount:2}, {type:"subclassPoints", amount:1}]);
  claimQuest(reward);
  same(pts(), {general:points.general + 2, subclass:points.subclass + 1}, "punkty trafiają do właściwych, niezależnych kół");
  check(state.quests.totals.generalPoints === 2 && state.quests.totals.subclassPoints === 1 && state.skillRewardKeys.has("quest:" + reward.id), "statystyki i klucz jednorazowości grantSkillPoints");
  check(claimQuest(reward) === false && JSON.stringify(pts()) === JSON.stringify({general:points.general + 2, subclass:points.subclass + 1}), "ponowny odbiór nie przyznaje punktów");
  const onlySubclass = completed([{type:"subclassPoints", amount:3}]);
  claimQuest(onlySubclass);
  same(pts(), {general:points.general + 2, subclass:points.subclass + 4}, "punkty podklasy nie trafiają do koła ogólnego");
  claimQuest(completed([{type:"potions", amount:4}]));
  check(questPotionUnits("health-potion") === 4 && state.backpack.filter(entry => entry?.item.potion).length === 1, "mikstury w jednym stosie");
}

{
  begin(32);
  const inst = completed([{type:"item", itemId:"dagger", rarity:"uncommon"}, {type:"gold", amount:5}, {type:"exp", amount:10}, {type:"generalPoints", amount:1}]);
  const gold = state.gold, points = pts(), exp = state.exp;
  const result = claimQuest(inst);
  check(result && state.gold === gold + 5 && state.skillPoints.general === points.general + 1 && state.skillPoints.subclass === points.subclass && state.exp === exp + 10, "nagrody łączone w jednym queście");
  const dagger = equipped().find(item => item.id === "dagger");
  check(dagger && itemRarity(dagger) === "uncommon" && dagger.dmg === promote(baseItems.find(item => item.id === "dagger")).dmg, "konkretny przedmiot o określonej rzadkości, przez system ekwipunku");
  // Dwa niepospolite łączą się w rzadki.
  claimQuest(completed([{type:"item", itemId:"dagger", rarity:"uncommon"}]));
  const merged = [...equipped(), ...state.backpack.flatMap(entry => entry ? [entry.item] : [])].filter(item => item.id === "dagger");
  check(merged.length === 1 && itemRarity(merged[0]) === "rare", "łączenie niepospolitych w rzadki");
  // Pospolity duplikat ulepsza istniejący.
  begin(33);
  claimQuest(completed([{type:"item", itemId:"amulet", rarity:"common"}]));
  claimQuest(completed([{type:"item", itemId:"amulet", rarity:"common"}]));
  const amulets = [...equipped(), ...state.backpack.flatMap(entry => entry ? [entry.item] : [])].filter(item => item.id === "amulet");
  check(amulets.length === 1 && itemRarity(amulets[0]) === "uncommon", "pospolity duplikat ulepsza przedmiot");
}

{
  // Losowanie: odtwarzalne, zapamiętane przy ukończeniu, bez przelosowania.
  const run = seed => {
    begin(seed);
    const inst = completed([{type:"randomItem", rarity:"rare"}, {type:"itemChoice", rarity:"uncommon", count:3}, {type:"slotItem", rarity:"common", slot:"helmet", count:0}]);
    return inst;
  };
  const a = run(40), b = run(40), c = run(41);
  same(a.rewards, b.rewards, "ten sam seed daje te same nagrody");
  check(JSON.stringify(a.rewards) !== JSON.stringify(c.rewards), "inny seed może dać inny wynik");
  const resolved = JSON.stringify(a.rewards);
  for (let n = 0; n < 20; n++) {questRandom();renderQuests();node("questBoard").open = false}
  check(JSON.stringify(a.rewards) === resolved, "wynik losowania nie zmienia się po odświeżeniu okna ani kolejnych losowaniach");
  begin(40);
  const inst = completed([{type:"randomItem", rarity:"rare"}, {type:"itemChoice", rarity:"uncommon", count:3}, {type:"slotItem", rarity:"common", slot:"helmet", count:0}]);
  const choice = inst.rewards[1], slotChoice = inst.rewards[2];
  check(choice.options.length === 3 && new Set(choice.options.map(o => o.itemId)).size === 3 && choice.options.every(o => o.rarity === "uncommon"), "wybór jednego z trzech różnych przedmiotów");
  check(slotChoice.options.length === baseItems.filter(base => base.slot === "helmet" && shopWeight(base) > 0).length && slotChoice.options.every(o => baseItems.find(base => base.id === o.itemId).slot === "helmet"), "wybór ze slotu");
  check(!claimQuest(inst) && inst.state === "completed", "wybór jest wymagany");
  check(!claimQuest(inst, {1:5, 2:0}) && !claimQuest(inst, {1:0}), "nieprawidłowy wybór odrzucony");
  const snapshot = questSnapshot();
  const gold = state.gold;
  const result = claimQuest(inst, {1:1, 2:0});
  check(result && result.items.length === 3 && result.items[1].id === choice.options[1].itemId, "odebrano wybrane przedmioty");
  check(inst.state === "claimed" && state.quests.totals.items === 3, "statystyki nagród");
  // Zapis i odczyt postępu.
  questRestore(snapshot);
  const restored = questInstance(inst.id);
  check(restored.state === "completed" && JSON.stringify(restored.rewards) === resolved, "po odczycie nagroda nadal czeka i ma ten sam wynik losowania");
  same(restored.rewards[1].options, choice.options, "opcje wyboru przetrwały zapis");
}

{
  // Atomowość: pełny plecak nie usuwa nagrody i nic nie jest wypłacone częściowo.
  begin(51);
  const inst = completed([{type:"gold", amount:10}, {type:"exp", amount:20}, {type:"generalPoints", amount:1}, {type:"item", itemId:"dagger", rarity:"common"}, {type:"potions", amount:3}]);
  state.gear.left = {...baseItems.find(item => item.id === "iron-axe")};
  for (const slot of ["right", "armor", "helmet", "amulet", "trinket"]) state.gear[slot] = {...baseItems.find(base => base.slot === (slot === "right" ? "weapon" : slot) && !base.two && !base.shield)};
  state.backpack.fill(null);
  for (let slot = 0; slot < state.backpack.length; slot++) state.backpack[slot] = {item:{...baseItems.find(base => base.id === ["chainmail", "bone-helmet", "horned-helmet", "coin-purse", "speed-stone", "lucky-bone"][slot])}, count:1};
  const before = JSON.stringify({gold:state.gold, exp:state.exp, level:state.level, points:{...state.skillPoints}, gear:state.gear, backpack:state.backpack});
  check(!claimQuest(inst) && inst.state === "completed", "pełny plecak: nagroda zostaje do odebrania");
  check(JSON.stringify({gold:state.gold, exp:state.exp, level:state.level, points:{...state.skillPoints}, gear:state.gear, backpack:state.backpack}) === before, "pełny plecak: zero zmian stanu (atomowo)");
  check(/Brak miejsca w plecaku/.test(questClaimBlock(inst)), "powód: brak miejsca");
  state.backpack[5] = null;
  // przedmiot i mikstury potrzebują dwóch wolnych pól
  check(/Brak miejsca/.test(questClaimBlock(inst)) && !claimQuest(inst) && inst.state === "completed", "jedno wolne pole nie wystarcza na przedmiot i mikstury (rollback)");
  check(state.backpack[4]?.item.id === "speed-stone" && state.backpack[5] === null && state.backpack.filter(Boolean).length === 5, "rollback przywraca plecak");
  state.backpack[4] = null;
  const ok = claimQuest(inst);
  check(ok && inst.state === "claimed" && questPotionUnits("health-potion") === 3, "po zwolnieniu miejsca całość rozliczona naraz");
  check(claimQuest(inst) === false, "zabezpieczenie przed wielokrotnym odbiorem");
}

// ---------- Zadania zależne od innych zadań ----------
{
  begin(61, {level:10});
  win(3);
  const trialOffer = questBoardModel().contracts.find(entry => entry.def.kind === "trial");
  const first = active("first-contract"), courage = active("trial-of-courage");
  const contract = accepting(questBoardModel().contracts[0].inst);
  check(contract && first.state === "active", "przyjęcie kontraktu nie kończy zadania „Pierwsze zlecenie”");
  state.location = "menu";
  state.gold = 1000;
  state.backpack[0] = {item:{...healthPotion}, count:20};
  const def = questDef(contract.defId);
  if (questKinds[def.kind].delivery) deliverQuest(contract);
  else if (def.kind === "trial") {for (let n = 0; n < def.goal.battles; n++) win()}
  else if (def.kind === "level") {state.level = def.goal.level;questAfterLevel(null)}
  else if (def.kind === "hunt") completeHunt(contract);
  check(contract.state === "completed" && first.state === "completed", "ukończenie pierwszego kontraktu kończy „Pierwsze zlecenie”");
  check(def.kind === "trial" ? courage.state === "completed" : courage.state === "active", "„Próba odwagi” liczy tylko próby bojowe");
  check(questList().filter(inst => inst.defId === "first-contract").length === 1, "starter jest jedyny");
}

// ---------- Powiadomienia i tablica ----------
{
  begin(71, {level:3});
  renderQuests();
  check(node("questNotice").hidden === false, "powiadomienie o nowym queście (zadanie poziomowe)");
  accepting(questDef("blood-tax"));
  renderQuests();
  check(node("questNotice").hidden === true, "powiadomienie znika bez zadań do przyjęcia");
  win(3);
  renderQuests();
  check(node("questNotice").hidden === false, "nowa pula włącza powiadomienie");
}

// ---------- Zapis postępu ----------
{
  begin(81, {level:4});
  win(3);
  accepting(questBoardModel().contracts[0].inst);
  win(2);
  const snapshot = questSnapshot();
  const json = JSON.stringify(snapshot);
  check(JSON.stringify(JSON.parse(json)) === json, "stan zadań jest czystym JSON");
  const continued = fullContinue(snapshot, 4);
  const direct = fullContinue(snapshot, 4);
  same(direct, continued, "ta sama kontynuacja po odczycie daje ten sam przebieg");
  function fullContinue(saved, extra) {
    questRestore(saved);
    state.wins = 5;
    state.level = 10;
    const rows = [];
    for (let n = 0; n < extra * 3; n++) {win();rows.push(offers().join(",") + "|" + state.quests.rng.n)}
    return rows;
  }
}

// ---------- Autozapis gry (js/save.js): zadania, nagrody i punkty obu kół przechodzą przez zapis i wczytanie ----------
{
  const roundTrip = () => saveRestoreState(JSON.parse(JSON.stringify(saveEncodeState())));
  begin(91, {level:5});
  state.nickname = "Test";
  let seedForDelivery = 91;
  for (;; seedForDelivery++) {
    begin(seedForDelivery, {level:5});
    state.nickname = "Test";
    win(3);
    if (questBoardModel().contracts.some(entry => questKinds[entry.def.kind].delivery)) break;
  }
  const pick = questBoardModel().contracts.find(entry => questKinds[entry.def.kind].delivery);
  const contract = accepting(pick.inst);
  state.gold = 500;
  state.backpack[0] = {item:{...healthPotion}, count:20};
  state.location = "menu";
  deliverQuest(contract);
  const done = completed([{type:"randomItem", rarity:"rare"}, {type:"itemChoice", rarity:"uncommon", count:3}, {type:"generalPoints", amount:2}, {type:"subclassPoints", amount:1}]);
  const stored = roundTrip();
  check(saveStateError(stored, saveStablePhases) === null, "stan z zadaniami przechodzi kontrolę zapisu: " + saveStateError(stored, saveStablePhases));
  same(stored.quests, JSON.parse(JSON.stringify(state.quests)), "zadania są zapisane i odczytane bez zmian");
  check(stored.skillRewardKeys instanceof Set && stored.skillPoints.general === state.skillPoints.general, "klucze nagród i punkty przeżywają zapis");
  same(stored.quests.instances[done.id].rewards, done.rewards, "wynik losowania nagród jest zapisany");
  // Po wczytaniu nagroda nie jest losowana ponownie, a odbiór jest jednorazowy i rozdziela punkty.
  const live = state;
  state = stored;
  const pointsBefore = pts();
  const restoredDone = state.quests.instances[done.id];
  const choice = Object.fromEntries(questChoicePending(restoredDone).map(index => [index, 1]));
  check(claimQuest(restoredDone, choice) && restoredDone.state === "claimed", "odbiór po wczytaniu");
  same(pts(), {general:pointsBefore.general + 2, subclass:pointsBefore.subclass + 1}, "punkty obu kół po wczytaniu");
  const afterClaim = roundTrip();
  state = afterClaim;
  check(claimQuest(afterClaim.quests.instances[done.id], choice) === false, "po zapisie i wczytaniu nagroda nie zostanie odebrana drugi raz");
  same(pts(), {general:pointsBefore.general + 2, subclass:pointsBefore.subclass + 1}, "punkty nie zostały przyznane ponownie");
  // Ta sama kontynuacja z zapisu i bez zapisu daje te same pule.
  state = live;
  const copy = roundTrip();
  const rows = target => {state = target;const out = [];for (let n = 0; n < 9; n++) {win();out.push(offers().join(",") + "|" + state.quests.rng.n)}return out};
  same(rows(copy), rows(live), "losowania kontrynuowane z zapisu są takie same jak bez zapisu");
  state = live;
  // Zapis z uszkodzonym stanem zadań jest odrzucany.
  const broken = roundTrip();
  broken.quests.instances[Object.keys(broken.quests.instances)[0]].defId = "nie-ma";
  check(saveStateError(broken, saveStablePhases) === "niepoprawne zadania", "uszkodzone zadania są odrzucane");
}

// ---------- Pula przeciwników (ścieżki): utrudnienia na wszystkich wariantach bez ponownego losowania ----------
{
  begin(95, {level:6});
  state.nickname = "Test";
  state.location = "arena";
  state.round = 4;
  enemySetup();
  const options = state.enemyOptions, ids = options.map(option => option.id + ":" + option.rank), baseHp = options.map(option => option.hp);
  check(options.length >= 1 && state.enemy === options[state.enemyChoice], "pula przeciwników istnieje");
  const rollsBefore = state.runRng?.state?.();
  const inst = addQuestInstance(questDef("unnatural-vitality"));
  state.quests.pool.current = {index:1, wins:0, used:false, offers:[inst.id]};
  state.location = "town";
  accepting(inst);
  state.location = "arena";
  same(state.enemyOptions.map(option => option.id + ":" + option.rank), ids, "pula nie została wylosowana ponownie");
  state.enemyOptions.forEach((option, index) => check(option.hp === Math.floor(baseHp[index] * 1.4), "HP wariantu " + index + " +40%"));
  check(state.enemy === state.enemyOptions[state.enemyChoice] && state.enemyHp === state.enemy.hp, "zaznaczony przeciwnik to ten sam obiekt z nowym HP");
  check(state.runRng?.state?.() === rollsBefore, "premia nie zużywa losowań rozgrywki");
  if (state.enemyOptions.length > 1) {chooseEnemy(1);check(state.enemyHp === state.enemyOptions[1].hp, "zmiana wyboru zachowuje premię")}
  check(saveStateError(roundTripState(), saveStablePhases) === null, "pula z premią przechodzi kontrolę zapisu");
  function roundTripState() {return saveRestoreState(JSON.parse(JSON.stringify(saveEncodeState())))}
  // Po ukończeniu próby premia znika z puli.
  for (let n = 0; n < 3; n++) questAfterVictory(inst.id);
  state.phase = "main";
  syncTrialEnemy();
  state.enemyOptions.forEach((option, index) => check(option.hp === baseHp[index] && option.trialBaseHp === undefined, "po próbie HP wariantu wraca"));
}

// ---------- Polowania: cele, tropienie, kategoria IV, oznaczenia, zapis ----------
const withRandom = (values, fn) => {
  const saved = questRandom;
  let index = 0;
  questRandom = () => values[Math.min(index++, values.length - 1)];
  try {return fn()} finally {questRandom = saved}
};
const mk = (id, rank = "common", bonuses) => createEnemyVariant({id, round:5, rank, bonuses, random:rng(9)});
const rollsOf = () => events.filter(event => event.type === "huntRoll");
function startHunt(defId, seed = 1, level = 10) {
  begin(seed, {level});
  state.nickname = "Test";
  state.location = "arena";
  state.round = 5;
  const def = questDef(defId);
  let inst;
  if (def.availability === "random") {
    inst = addQuestInstance(def);
    state.quests.pool.current = {index:1, wins:0, used:false, offers:[inst.id]};
    inst = accepting(inst);
  } else {
    questRefreshPosted();
    inst = accepting(def);
  }
  check(inst && inst.state === "active" && questHuntActive() === inst, "polowanie " + defId + " jest aktywne");
  state.location = "arena";
  return inst;
}
const cards = (...specs) => specs.map(spec => Array.isArray(spec) ? mk(...spec) : mk(spec));
const statsOf = enemy => (enemy.bonuses ?? []).map(row => row.stat).sort();

{
  const inst = startHunt("beast-hunt");
  const objective = inst.hunt.objectives[0];
  const beast = mk("bat");
  const otherCategory = {...beast, category:beast.category === 1 ? 2 : 1};
  objective.categories = [beast.category];
  questSyncHuntTargets();
  check(huntObjectiveMatches(objective, beast) && !huntObjectiveMatches(objective, otherCategory), "postęp polowania uwzględnia kategorię celu");
  check(enemyHuntMatches(beast).length === 1 && !enemyHuntMatches(otherCategory).length, "oznaczenie karty uwzględnia kategorię celu");
}

// Definicje: cele, rodzaje, rangi i nagrody zgodne z katalogiem 20 przeciwników.
{
  begin(1);
  const hunts = questDefs().filter(def => def.kind === "hunt");
  same(hunts.map(def => def.id).sort(), ["beast-hunt", "blood-harvest", "boar-plague", "great-hunt", "holy-crusade", "hunter", "minotaur-head", "rare-boar", "swamp-dread", "swamp-hunt"], "dziesięć polowań");
  check(hunts.every(def => def.enabled && def.limit === 1 && def.abandonable), "polowania są jednorazowe i można je porzucić");
  check(questDefs().filter(def => def.availability === "level" && def.kind === "hunt").map(def => def.minLevel + ":" + def.id).sort().join() === "5:swamp-dread,7:hunter", "questy poziomowe: od poziomu 5 i 7");
  check(!questDefs().some(def => def.availability === "level" && [10, 15, 20].includes(def.minLevel) && def.kind === "hunt"), "brak questów poziomowych polowań na poziomach 10, 15 i 20");
  const rewards = id => questRewardsText(questDef(id), questLookup);
  check(rewards("swamp-dread") === "Nagroda: 1 punkt koła ogólnego" && rewards("hunter") === "Nagroda: 1 punkt koła ogólnego", "nagrody questów poziomowych");
  check(rewards("boar-plague") === "Nagroda: 150 EXP" && rewards("blood-harvest") === "Nagroda: 1 punkt koła ogólnego" && rewards("beast-hunt") === "Nagroda: 100 EXP", "nagrody kontraktów 1");
  check(rewards("swamp-hunt") === "Nagroda: 1 punkt koła ogólnego" && rewards("holy-crusade") === "Nagroda: 1 punkt koła ogólnego" && rewards("great-hunt") === "Nagroda: 1 punkt koła podklasy", "nagrody kontraktów 2");
  check(rewards("minotaur-head") === "Nagroda: 1 punkt koła ogólnego, 75 EXP" && rewards("rare-boar") === "Nagroda: 100 EXP", "nagrody kontraktów 3");
  const objective = id => huntObjectives(questDef(id))[0];
  check(objective("boar-plague").count === 3 && objective("boar-plague").freezeBonuses && objective("boar-plague").ranks.join() === "uncommon" && objective("boar-plague").enemyId === "boar", "Plaga dzików");
  check(objective("blood-harvest").count === 6 && objective("blood-harvest").kinds.join() === "human,humanoid" && objective("blood-harvest").ranks.length === 3, "Krwawe żniwa: rodzaje, nie lista ID");
  check(!objective("blood-harvest").enemyId && !objective("beast-hunt").enemyId && !objective("holy-crusade").enemyId, "warunki oparte na rodzajach");
  check(objective("great-hunt").ranks.join() === "rare" && objective("great-hunt").trackRanks.join() === "rare" && objective("hunter").ranks.join() === "rare" && !objective("hunter").kinds.length, "Wielkie polowanie i Łowca: tylko rzadcy");
  same(huntObjectives(questDef("swamp-hunt")).map(row => row.enemyId + ":" + row.count), ["crocodile:1", "puffer-toad:1"], "Bagienne łowy: dwa cele");
  check(objective("minotaur-head").ranks.join() === "rare" && objective("rare-boar").ranks.join() === "rare" && objective("swamp-dread").ranks.join() === "uncommon", "rangi konkretnych celów");
  // Rodzaje i nazwy z katalogu przeciwników.
  const kindOf = id => worldCatalog.enemies.find(enemy => enemy.id === id)?.kind;
  check(["peasant", "bandit", "cultist"].every(id => kindOf(id) === "human") && ["goblin", "goblin-warrior", "thief-elf", "orc"].every(id => kindOf(id) === "humanoid"), "ludzie i humanoidzi oddzielnie");
  check(["skeleton", "zombie", "ghost"].every(id => kindOf(id) === "undead") && ["bat", "monkey", "boar", "bull", "crocodile", "wolf", "bear"].every(id => kindOf(id) === "beast"), "nieumarli i bestie");
  check(questSettings().huntTrackChances.join() === "35,50,60,80,95,100" && questSettings().huntForcedRanks.uncommon === 80 && questSettings().huntForcedRanks.rare === 20, "ustawienia tropienia");
  same(questSettings().kindWeights, {trial:35, hunt:30, delivery:20}, "wagi rodzajów: próby 35, polowania 30, dostawy 20");
}

// Wszystkie sześć progów tropienia, 100% od szóstego rzutu, reset po sukcesie, porażka zwiększa licznik.
{
  const inst = startHunt("boar-plague", 11);
  const chances = [35, 50, 60, 80, 95, 100, 100, 100];
  for (let counter = 0; counter < chances.length; counter++) {
    const chance = chances[counter];
    check(huntTrackChance(questSettings(), counter) === chance, "próg " + counter + " = " + chance + "%");
    inst.hunt.counter = counter;
    events.length = 0;
    const win = cards("bear", "bull", "crocodile");
    withRandom([chance / 100 - .0001], () => questHuntTrack(win));
    check(win.some(card => card.id === "boar" && card.rank === "uncommon") && inst.hunt.counter === 0, "tuż poniżej progu " + chance + "% jest sukces i reset licznika");
    check(rollsOf().length === 1 && rollsOf()[0].chance === chance && rollsOf()[0].success, "jeden rzut zapisany w telemetrii");
    if (chance < 100) {
      inst.hunt.counter = counter;
      const lose = cards("bear", "bull", "crocodile");
      withRandom([chance / 100], () => questHuntTrack(lose));
      check(!lose.some(card => card.id === "boar") && inst.hunt.counter === counter + 1, "na progu " + chance + "% jest porażka i wzrost licznika");
    }
  }
  inst.hunt.counter = 40;
  check(questHuntInfo(inst).chance === 100, "każdy kolejny rzut ma 100%");
  // Wymuszona karta ma zamrożone premie instancji i zgodną rangę.
  const frozen = inst.hunt.objectives[0].bonuses;
  check(frozen.length === 1, "niepospolity cel losuje jedną premię");
  const forcedCards = cards("bear", "bull", "crocodile");
  withRandom([.1], () => questHuntTrack(forcedCards));
  const boar = forcedCards.find(card => card.id === "boar");
  same(statsOf(boar), frozen.map(row => row.stat), "wymuszony dzik ma zamrożoną premię");
  check(huntObjectiveMatches(inst.hunt.objectives[0], boar) && forcedCards.length === 3, "pula nadal ma trzy karty");
}

// Reset licznika również po pominięciu celu, brak naliczania w niedostępnych kategoriach.
{
  const inst = startHunt("boar-plague", 12);
  inst.hunt.counter = 3;
  events.length = 0;
  const unavailable = cards("bat", "wolf", "skeleton");
  const result = withRandom([.01], () => questHuntTrack(unavailable));
  check(result === null && inst.hunt.counter === 3 && !rollsOf().length, "kategoria I nie ma dzika: bez rzutu i bez zmiany licznika");
  const second = cards("monkey", "bandit", "zombie");
  withRandom([.01], () => questHuntTrack(second));
  check(inst.hunt.counter === 3 && !rollsOf().length, "kategoria II również niedostępna");
  const standard = cards("bear", "bull", "crocodile");
  withRandom([.01], () => questHuntTrack(standard));
  check(inst.hunt.counter === 0 && rollsOf().length === 1, "kategoria III: rzut i reset po sukcesie");
  // Gracz pomija cel i wybiera inną kartę: licznik nie wraca.
  const taken = standard.find(card => card.id !== "boar");
  state.enemyOptions = standard;
  chooseEnemy(standard.indexOf(taken));
  check(enemyHuntMatches(state.enemy).length === 0 && inst.hunt.counter === 0, "pominięty cel nie przywraca licznika");
  questHuntNoteChoice(standard, taken);
  check(events.some(event => event.type === "huntChoice" && event.taken === false), "pominięcie celu jest zapisane w telemetrii");
  inst.hunt.counter = 2;
  const next = cards("bear", "bull", "crocodile");
  withRandom([.99], () => questHuntTrack(next));
  check(inst.hunt.counter === 3, "następna kwalifikująca się okazja zwiększa licznik po porażce");
}

// Naturalny zwykły cel blokuje dodatkowy rzut; zwykli przeciwnicy nigdy nie są wymuszani.
{
  const inst = startHunt("beast-hunt", 13);
  inst.hunt.counter = 4;
  events.length = 0;
  const natural = cards("bat", "orc", "skeleton");
  const result = withRandom([.01], () => questHuntTrack(natural));
  check(result?.matched && inst.hunt.counter === 0 && !rollsOf().length && natural[0].rank === "common", "zwykła bestia naturalnie zalicza cel, resetuje licznik i pomija rzut");
  check(events.some(event => event.type === "huntMatch"), "naturalne trafienie w telemetrii");
  const samples = {common:0, uncommon:0, rare:0};
  for (let n = 0; n < 2000; n++) {
    inst.hunt.counter = 5;
    const pool = cards("orc", "thief-elf", "ghost");
    const random = rng(n * 31 + 7);
    withRandom(Array.from({length:12}, () => random()), () => questHuntTrack(pool));
    const forced = pool.find(card => huntObjectiveMatches(inst.hunt.objectives[0], card));
    check(forced && forced.kind === "beast" && forced.category === 3, "wymuszona bestia z tej samej kategorii");
    samples[forced.rank]++;
  }
  check(samples.common === 0, "zwykli przeciwnicy nie są wymuszani");
  check(samples.rare / 2000 > .15 && samples.rare / 2000 < .25 && samples.uncommon / 2000 > .75, "proporcja rang wymuszanych 80/20: " + samples.rare + " rzadkich z 2000");
}

// Zgodność rang i rodzajów dla polowań grupowych oraz cele wieloetapowe.
{
  let inst = startHunt("beast-hunt", 14);
  const before = JSON.stringify(inst.progress);
  winHunt(mk("orc"));
  winHunt(mk("skeleton", "rare"));
  check(JSON.stringify(inst.progress) !== before && (inst.progress.objectives?.beasts?.wins ?? 0) === 0, "rodzaje spoza celu nie zaliczają postępu");
  winHunt(mk("bat"));
  winHunt(mk("wolf", "uncommon"));
  check(inst.progress.objectives.beasts.wins === 2 && inst.state === "active", "zwykła i niepospolita bestia zaliczają postęp");
  winHunt(mk("bear", "rare"));
  check(inst.state === "completed" && same(inst.progress.byRank, {common:1, uncommon:1, rare:1}) === undefined, "wszystkie trzy rangi zaliczają polowanie grupowe");

  inst = startHunt("blood-harvest", 15);
  for (const [id, rank] of [["peasant", "common"], ["goblin", "uncommon"], ["bandit", "rare"], ["orc", "common"], ["cultist", "uncommon"]]) winHunt(mk(id, rank));
  winHunt(mk("skeleton"));
  winHunt(mk("bat", "rare"));
  check(inst.progress.objectives.folk.wins === 5 && inst.state === "active", "Krwawe żniwa nie zaliczają nieumarłych ani bestii");
  winHunt(mk("thief-elf", "common"));
  check(inst.state === "completed", "Krwawe żniwa: ludzie i humanoidzi razem dają sześć");

  inst = startHunt("great-hunt", 16);
  for (const enemy of [mk("bear"), mk("bear", "uncommon"), mk("skeleton", "rare"), mk("orc", "rare")]) winHunt(enemy);
  check((inst.progress.objectives?.["rare-beasts"]?.wins ?? 0) === 0, "Wielkie polowanie: zwykłe, niepospolite i rzadkie nie-bestie nie liczą się");
  for (let n = 0; n < 3; n++) winHunt(mk(["bear", "wolf", "boar"][n], "rare"));
  check(inst.state === "completed", "Wielkie polowanie: trzy rzadkie bestie");

  inst = startHunt("hunter", 17, 7);
  for (const enemy of [mk("bear"), mk("skeleton", "uncommon"), mk("orc")]) winHunt(enemy);
  check((inst.progress.objectives?.rare?.wins ?? 0) === 0, "Łowca: niepospolici i zwykli nie liczą się");
  for (const id of ["bat", "peasant", "ghost"]) winHunt(mk(id, "rare"));
  check(inst.state === "completed", "Łowca: trzech rzadkich dowolnego rodzaju");

  inst = startHunt("holy-crusade", 18);
  for (const [id, rank] of [["skeleton", "common"], ["zombie", "uncommon"], ["ghost", "rare"], ["skeleton", "common"]]) winHunt(mk(id, rank));
  winHunt(mk("bandit"));
  check(inst.progress.objectives.undead.wins === 4, "Święta krucjata: tylko nieumarli");
  winHunt(mk("zombie"));
  check(inst.state === "completed", "Święta krucjata: pięć wygranych");

  // Bagienne łowy: dwa niezależne cele, kolejność dowolna, jedno zwycięstwo zalicza jeden cel.
  inst = startHunt("swamp-hunt", 19);
  check(state.huntTargets.length === 2, "oba cele oznaczone");
  winHunt(mk("bull"));
  check(!inst.progress.objectives?.crocodile && !inst.progress.objectives?.toad, "inny przeciwnik z puli nie zalicza celu");
  winHunt(mk("puffer-toad", "rare"));
  check(inst.state === "active" && inst.progress.objectives.toad.wins === 1 && state.huntTargets.length === 1 && state.huntTargets[0].enemyId === "crocodile", "po Ropusze zostaje Krokodyl");
  winHunt(mk("crocodile", "uncommon"));
  check(inst.state === "completed" && state.huntTargets.length === 0, "oba cele wymagane: dopiero wtedy zadanie jest ukończone");
}

// Zamrożone premie: zgodność ID, rangi i wszystkich wymaganych premii.
{
  let inst = startHunt("boar-plague", 20);
  const [bonus] = inst.hunt.objectives[0].bonuses;
  const other = Object.keys(enemyBonusStats).find(stat => stat !== bonus.stat && enemyBonusUseful(mk("boar"), stat));
  winHunt(mk("boar", "uncommon", [{stat:other, value:1}]));
  winHunt(mk("boar", "rare", [{stat:bonus.stat, value:bonus.value}, {stat:other, value:1}]));
  winHunt(mk("boar", "common"));
  winHunt(mk("bull", "uncommon", [{stat:bonus.stat, value:bonus.value}]));
  check(!inst.progress.objectives?.boars, "dzik bez zamrożonej premii, inna ranga i inny przeciwnik nie zaliczają postępu");
  for (let n = 0; n < 3; n++) winHunt(mk("boar", "uncommon", [{stat:bonus.stat, value:bonus.value}]));
  check(inst.state === "completed", "trzy niepospolite dziki z tą samą statystyką");
  inst = startHunt("minotaur-head", 21);
  const stats = inst.hunt.objectives[0].bonuses;
  check(stats.length === 2 && inst.hunt.objectives[0].ranks.join() === "rare", "rzadki Minotaur ma dwie wylosowane premie");
  winHunt(mk("minotaur", "rare", [stats[0]]));
  winHunt(mk("minotaur", "uncommon", [stats[0]]));
  check(!inst.progress.objectives?.minotaur, "jedna z dwóch premii albo niższa ranga nie wystarcza");
  winHunt(mk("minotaur", "rare", stats));
  check(inst.state === "completed", "Głowa Minotaura po zgodności ID, rangi i obu premii");
  inst = startHunt("rare-boar", 22);
  check(inst.hunt.objectives[0].bonuses.length === 2, "rzadki dzik ma dwie wylosowane premie");
  // Konfiguracja jest pełna w instancji i nie zmienia się po zmianie definicji.
  const snapshot = JSON.stringify(inst.hunt);
  worldCatalog.quests.find(row => row.id === "rare-boar").goal.objectives[0].count = 5;
  questDefsCache = undefined;
  check(JSON.stringify(inst.hunt) === snapshot && inst.hunt.objectives[0].count === 1, "instancja przechowuje własną konfigurację celu");
  worldCatalog.quests.find(row => row.id === "rare-boar").goal.objectives[0].count = 1;
  questDefsCache = undefined;
}

// Kategoria IV: naturalna pula, wymuszona pula, jeden rzut, brak dodatkowych cykli.
{
  // Bagienne łowy po Krokodylu: jedyny cel to Ropucha Pucha (tylko IV).
  let inst = startHunt("swamp-hunt", 23);
  winHunt(mk("crocodile"));
  check(state.huntTargets.length === 1 && state.huntTargets[0].enemyId === "puffer-toad", "pozostała tylko Ropucha Pucha");
  // (a) naturalna pula IV: rzut zastępuje kartę IV celem.
  state.bonusEnemyId = "minotaur";
  state.enemyCategory = 3;
  state.huntIvOpen = true;
  inst.hunt.counter = 0;
  events.length = 0;
  withRandom([.01], () => enemySetup());
  check(rollsOf().length === 1, "jeden rzut tropienia podczas naturalnej puli IV");
  let pool = state.enemyOptions;
  check(pool.filter(card => card.category === 4).length === 1 && pool.find(card => card.category === 4).id === "puffer-toad" && pool.filter(card => card.category === 3).length === 2, "pula IV: Ropucha Pucha i dwóch przeciwników III");
  check(new Set(pool.map(enemyVariantKey)).size === pool.length && new Set(pool.filter(card => card.category === 3).map(card => card.id)).size === 2, "unikalność puli");
  check(pool.find(card => card.id === "puffer-toad").rank !== "common" && state.enemyCategory === 4 && inst.hunt.counter === 0, "wymuszony cel IV z rangą niezwykłą, reset licznika");
  // porażka rzutu zostawia naturalnego Minotaura i zwiększa licznik
  state.bonusEnemyId = "minotaur";
  state.enemyCategory = 3;
  state.huntIvOpen = true;
  events.length = 0;
  withRandom([.99], () => enemySetup());
  check(rollsOf().length === 1 && !rollsOf()[0].success && inst.hunt.counter === 1 && state.enemyOptions.some(card => card.id === "minotaur"), "porażka: naturalny Minotaur, licznik 1");
  // naturalny cel IV: zwykła Ropucha jest celem, więc rzut nie jest wykonywany
  state.bonusEnemyId = "puffer-toad";
  state.enemyCategory = 3;
  events.length = 0;
  const countBefore = inst.hunt.counter;
  withRandom([.01], () => enemySetup());
  check(!rollsOf().length && inst.hunt.counter === 0 && countBefore === 1 && state.enemyOptions.some(card => card.id === "puffer-toad"), "naturalna Ropucha blokuje rzut i resetuje licznik");
  check(state.enemyOptions.every(card => enemyHuntMatches(card).length === (card.id === "puffer-toad" ? 1 : 0)), "oznaczona tylko pasująca karta");
  worldCatalog.questSettings.huntCategoryFour = false;
  state.bonusEnemyId = "minotaur";
  events.length = 0;
  withRandom([.01], () => enemySetup());
  check(!rollsOf().length && state.enemyOptions.some(card => card.id === "minotaur"), "wyłączona integracja IV zachowuje naturalną kartę IV");
  worldCatalog.questSettings.huntCategoryFour = true;
  // (b) pula IV nie powstaje naturalnie: jeden rzut i pula z celem oraz dwiema opcjami III
  state.bonusEnemyId = null;
  state.enemyCategory = 1;
  state.huntIvOpen = true;
  inst.hunt.counter = 0;
  events.length = 0;
  withRandom([.01], () => enemySetup());
  pool = state.enemyOptions;
  check(rollsOf().length === 1 && pool.length === 3 && pool.filter(card => card.category === 4).map(card => card.id).join() === "puffer-toad" && pool.filter(card => card.category === 3).length === 2 && state.enemyCategory === 4,
    "wymuszona pula IV: cel IV i dwie standardowe opcje III, jeden rzut");
  // powrót do kategorii I po zwycięstwie na dowolnej ścieżce IV, bez nowego cyklu
  const iii = pool.find(card => card.category === 3);
  state.wins++;
  advanceEnemyRotation(iii);
  check(state.enemyCategory === 1 && state.bonusEnemyId === null && state.huntIvOpen === false, "po wyborze III z puli IV wracamy do kategorii I bez nowego losowania");
  state.enemyCategory = 4;
  advanceEnemyRotation(pool.find(card => card.category === 4));
  check(state.enemyCategory === 1 && state.bonusEnemyId === null && !state.huntIvOpen, "po wyborze celu IV wracamy do kategorii I");
  // porażka rzutu przy braku naturalnej puli: zwykła pula kategorii I, licznik rośnie
  state.bonusEnemyId = null;
  state.enemyCategory = 1;
  state.huntIvOpen = true;
  inst.hunt.counter = 1;
  events.length = 0;
  withRandom([.99], () => enemySetup());
  check(rollsOf().length === 1 && inst.hunt.counter === 2 && state.enemyCategory === 1 && state.enemyOptions.every(card => card.category === 1), "porażka rzutu IV: standardowa pula I");
  // bez okazji IV (huntIvOpen=false) kategorie standardowe nie naliczają prób
  state.huntIvOpen = false;
  events.length = 0;
  withRandom([.01], () => enemySetup());
  check(!rollsOf().length && inst.hunt.counter === 2, "kategoria I bez celu: brak rzutu i licznika");
  // wyłączona integracja IV
  worldCatalog.questSettings.huntCategoryFour = false;
  state.huntIvOpen = true;
  withRandom([.01], () => enemySetup());
  check(state.enemyOptions.every(card => card.category === 1) && inst.hunt.counter === 2, "bez integracji IV polowanie nie wymusza puli IV");
  worldCatalog.questSettings.huntCategoryFour = true;
  // grupowe polowanie nie wymusza IV, gdy cele są dostępne w kategoriach standardowych
  inst = startHunt("beast-hunt", 24);
  state.bonusEnemyId = null;
  state.enemyCategory = 1;
  state.huntIvOpen = true;
  events.length = 0;
  withRandom([.01], () => enemySetup());
  check(state.enemyCategory === 1 && state.enemyOptions.every(card => card.category === 1), "polowanie grupowe nie wymusza kategorii IV");
  // Bagienne łowy z niewykonanym Krokodylem też nie wymuszają IV.
  inst = startHunt("swamp-hunt", 25);
  state.bonusEnemyId = null;
  state.enemyCategory = 1;
  state.huntIvOpen = true;
  withRandom([.01], () => enemySetup());
  check(state.enemyCategory === 1, "Bagienne łowy z Krokodylem w grze nie wymuszają IV");
  // Postrach bagien: poziom 5, cel tylko IV, wymuszenie przy okazji
  inst = startHunt("swamp-dread", 26, 5);
  state.bonusEnemyId = null;
  state.enemyCategory = 1;
  state.huntIvOpen = true;
  events.length = 0;
  withRandom([.01], () => enemySetup());
  const toad = state.enemyOptions.find(card => card.id === "puffer-toad");
  check(rollsOf().length === 1 && toad && toad.rank === "uncommon" && statsOf(toad).join() === inst.hunt.objectives[0].bonuses.map(row => row.stat).join(), "Postrach bagien: niepospolita Ropucha z zamrożoną premią");
}

// Głowa Minotaura: jeden rzut na pulę, niezależnie od jej etapu, bez zmiany rotacji.
{
  const inst = startHunt("minotaur-head", 27);
  const frozen = inst.hunt.objectives[0].bonuses;
  const chances = [30, 45, 60, 80, 95, 100, 100];
  for (const [counter, chance] of chances.entries()) {
    inst.hunt.counter = counter;
    check(questHuntInfo(inst).chance === chance, "próg specjalnego tropienia " + counter);
    if (chance === 100) continue;
    events.length = 0;
    state.enemyCategory = 1;
    state.huntIvOpen = true;
    withRandom([chance / 100], () => enemySetup());
    check(rollsOf().length === 1 && inst.hunt.counter === counter + 1 && state.enemyCategory === 1,
      "porażka na progu nie tworzy IV i zwiększa licznik tylko raz");
  }
  for (const counter of [5, 6]) {
    inst.hunt.counter = counter;
    events.length = 0;
    withRandom([.9999], () => enemySetup());
    check(rollsOf().length === 1 && rollsOf()[0].success && inst.hunt.counter === 0, "szósta i dalsza próba zawsze trafiają");
  }
  for (const category of [1, 2, 3, 4]) {
    state.round = 17 + category;
    state.phase = "main";
    state.enemyCategory = category === 4 ? 1 : category;
    state.bonusEnemyId = category === 4 ? "barrel-demon" : null;
    inst.hunt.counter = 0;
    events.length = 0;
    withRandom([.2999], () => enemySetup());
    const target = state.enemyOptions.find(card => card.id === "minotaur");
    check(rollsOf().length === 1 && rollsOf()[0].success && state.enemyCategory === category, "dokładnie jeden udany rzut w puli " + category);
    check(state.enemyOptions.length === 3 && state.enemyOptions.filter(card => card.id === "minotaur").length === 1,
      "podmieniona tylko jedna karta, nadal trzy opcje");
    same(target, createEnemyVariant({id:"minotaur", rank:"rare", round:state.round, bonuses:frozen}), "aktualna runda, ranga i zamrożone premie");
    check(inst.hunt.counter === 0 && enemyHuntMatches(target).length === 1, "licznik wraca do zera, karta oznaczona");
    check(chooseEnemy(state.enemyOptions.findIndex(card => card !== target)), "można wybrać inną kartę");
    check(chooseEnemy(state.enemyOptions.indexOf(target)), "można wybrać kartę celu");
    const restored = saveRestoreState(saveEncodeState());
    check(restored.enemyCategory === category && restored.enemy.id === "minotaur", "wybór i etap puli zachowane w zapisie");
    advanceEnemyRotation(state.enemy);
    check(state.enemyCategory === (category < 3 ? category + 1 : 1) && state.huntIvOpen === (category === 3), "rotacja po wybraniu celu odpowiada etapowi puli");
  }
  inst.hunt.counter = 4;
  events.length = 0;
  const alreadyMatching = cards(["minotaur", "rare", frozen], "bear", "bull");
  check(questHuntTrack(alreadyMatching).matched && !rollsOf().length && inst.hunt.counter === 0, "pasująca karta resetuje licznik bez rzutu");
}

// Oznaczenia wszystkich pasujących kart (również zwykłych) bez zastępowania ramki rzadkości.
{
  const inst = startHunt("beast-hunt", 27);
  state.enemyOptions = cards("bat", ["wolf", "uncommon"], "orc");
  selectEnemyOption(0);
  const matching = state.enemyOptions.map(card => enemyHuntMatches(card).length);
  same(matching, [1, 1, 0], "pasują zwykła i niepospolita bestia, nie Ork");
  const html = state.enemyOptions.map((card, index) => enemyCardHtml(card, index, index === 0, 3));
  check(html[0].includes("CEL POLOWANIA") && html[0].includes("is-hunt-target") && html[0].includes("rank-common"), "zwykła karta: oznaczenie i własna ramka rzadkości");
  check(html[1].includes("CEL POLOWANIA") && html[1].includes("is-hunt-target") && html[1].includes("rank-uncommon"), "niepospolita karta: oznaczenie i ramka rzadkości");
  check(!html[2].includes("CEL POLOWANIA") && !html[2].includes("is-hunt-target"), "niepasująca karta bez oznaczenia");
  check(html[0].includes("hunt-badge-icon") && state.huntTargets[0].label === "Bestie", "ikona zwoju i opis celu");
}

// Przyjęcie i porzucenie bez przelosowania puli; limity zadań bojowych i kontraktów.
{
  begin(28, {level:10});
  state.nickname = "Test";
  state.location = "arena";
  state.round = 5;
  enemySetup();
  state.enemyOptions[0] = mk("bat", "rare");
  selectEnemyOption(0);
  const pool = JSON.stringify(state.enemyOptions), rngBefore = JSON.stringify(state.quests.rng), runBefore = state.runRng?.state?.();
  const def = questDef("beast-hunt");
  let inst = addQuestInstance(def);
  state.quests.pool.current = {index:1, wins:0, used:false, offers:[inst.id]};
  const rngMid = state.quests.rng.n;
  inst = accepting(inst);
  check(JSON.stringify(state.enemyOptions) === pool && state.quests.rng.n === rngMid, "przyjęcie nie przelosowuje puli ani nie zużywa losowań");
  check(enemyHuntMatches(state.enemyOptions[0]).length === 1 && state.huntTargets.length === 1, "aktualna pula zostaje oznaczona po przyjęciu");
  check(state.runRng?.state?.() === runBefore, "przyjęcie nie zużywa losowań walki");
  state.location = "town";
  state.location = "arena";
  check(JSON.stringify(state.enemyOptions) === pool, "zmiana lokacji nie zmienia puli");
  // Limity: jedno aktywne zadanie bojowe i jeden aktywny kontrakt.
  const trial = addQuestInstance(questDef("weakness"));
  const hunt2 = addQuestInstance(questDef("holy-crusade"));
  const delivery = addQuestInstance(questDef("city-tax"));
  state.quests.pool.current = {index:2, wins:0, used:false, offers:[trial.id, hunt2.id, delivery.id]};
  check(/Aktywne jest już polowanie: Łowy na bestie/.test(questAcceptBlock(questDef("weakness"), trial)), "próba bojowa blokowana przez polowanie");
  check(/Aktywne jest już polowanie/.test(questAcceptBlock(questDef("holy-crusade"), hunt2)), "drugie polowanie zablokowane");
  check(/aktywny kontrakt/.test(questAcceptBlock(questDef("city-tax"), delivery)), "limit jednego aktywnego kontraktu losowego");
  // Porzucenie.
  const hunted = JSON.stringify(state.enemyOptions);
  abandonQuest(inst);
  check(inst.state === "abandoned" && state.quests.activeTrial === null && state.huntTargets.length === 0, "porzucenie zdejmuje oznaczenia i zajęty slot");
  check(JSON.stringify(state.enemyOptions) === hunted && enemyHuntMatches(state.enemyOptions[0]).length === 0, "porzucenie nie usuwa ani nie przelosowuje przeciwników");
  check(state.quests.uses["beast-hunt"] === 1, "kontrakt losowy pozostaje wykorzystany po porzuceniu");
  // Polowanie blokuje próbę także w odwrotnej kolejności.
  const trialActive = accepting(trial);
  check(trialActive?.state === "active", "próba bojowa po porzuconym polowaniu: " + questAcceptBlock(questDef("weakness"), trial));
  const hunt3 = addQuestInstance(questDef("great-hunt"));
  state.quests.pool.current = {index:3, wins:0, used:false, offers:[hunt3.id]};
  const huntBlock = questAcceptBlock(questDef("great-hunt"), hunt3);
  check(/Aktywna jest już próba bojowa: Osłabienie/.test(huntBlock), "aktywna próba blokuje polowanie: " + huntBlock);
}

// Questy poziomowe: dostępne po osiągnięciu poziomu, wymagają przyjęcia, premie losowane raz.
{
  begin(29);
  state.nickname = "Test";
  check(!questPosted(questDef("swamp-dread")) && !questPosted(questDef("hunter")), "poniżej poziomu 5 questy poziomowe nie są na tablicy");
  state.level = 5;
  questAfterLevel(null);
  check(questPosted(questDef("swamp-dread")) && !questPosted(questDef("hunter")), "poziom 5: Postrach bagien");
  const config = JSON.stringify(state.quests.huntRolls["swamp-dread"]);
  check(state.quests.huntRolls["swamp-dread"][0].bonuses.length === 1 && !questList().some(inst => inst.defId === "swamp-dread"), "premia wylosowana przy udostępnieniu, zadanie czeka na przyjęcie");
  for (let n = 0; n < 3; n++) questBoardModel();
  questRefreshPosted();
  check(JSON.stringify(state.quests.huntRolls["swamp-dread"]) === config, "ponowne otwarcie tablicy nie przelosowuje premii");
  const rngN = state.quests.rng.n;
  const accepted = accepting(questDef("swamp-dread"));
  check(accepted && JSON.stringify(accepted.hunt.objectives) === config && state.quests.rng.n === rngN, "instancja dostaje zapisaną konfigurację bez nowego losowania");
  // Porzucenie wraca na tablicę z tą samą konfiguracją.
  abandonQuest(accepted);
  check(questPosted(questDef("swamp-dread")) && JSON.stringify(state.quests.huntRolls["swamp-dread"]) === config, "porzucony quest poziomowy wraca z tą samą konfiguracją");
  const again = accepting(questDef("swamp-dread"));
  check(JSON.stringify(again.hunt.objectives) === config && again.id !== accepted.id, "ponowne przyjęcie: ta sama konfiguracja, nowa instancja");
  state.level = 7;
  questAfterLevel(null);
  check(questPosted(questDef("hunter")), "poziom 7: Łowca");
  check(/Aktywne jest już polowanie: Postrach bagien/.test(questAcceptBlock(questDef("hunter"), null)), "quest poziomowy też jest objęty limitem jednego zadania bojowego");
}

// Autozapis: pełna konfiguracja, licznik, pula i postęp; brak podwójnego zaliczenia; jednorazowość nagród; zgodność ze starszymi zapisami.
{
  const inst = startHunt("minotaur-head", 30);
  inst.hunt.counter = 3;
  const forced = cards("bear", "bull", "crocodile");
  state.enemyCategory = 3;
  state.enemyOptions = forced;
  selectEnemyOption(0);
  state.phase = "main";
  state.hp = state.max;
  const roundTripState = () => saveRestoreState(JSON.parse(JSON.stringify(saveEncodeState())));
  let stored = roundTripState();
  check(saveStateError(stored, saveStablePhases) === null, "stan z polowaniem przechodzi kontrolę zapisu: " + saveStateError(stored, saveStablePhases));
  same(stored.quests.instances[inst.id].hunt, inst.hunt, "pełna konfiguracja celu, premie i licznik są zapisane");
  same(stored.quests.rng, state.quests.rng, "stan strumienia losowań zadań jest zapisany");
  // zapis nie zużywa losowań
  check(JSON.stringify(roundTripState().quests.rng) === JSON.stringify(state.quests.rng), "zapis i odczyt nie zużywają losowań zadań");
  const live = state;
  state = stored;
  questSyncHuntTargets();
  check(state.huntTargets.length === 1 && state.huntTargets[0].enemyId === "minotaur" && state.huntTargets[0].bonuses.length === 2, "oznaczenia odtworzone po wczytaniu");
  // Brak podwójnego zaliczania tego samego zwycięstwa.
  const restored = state.quests.instances[inst.id];
  state.wins++;
  const enemy = mk("minotaur", "rare", restored.hunt.objectives[0].bonuses);
  state.quests.activeTrial = restored.id;
  questAfterVictory(restored.id, null, enemy);
  const winsAfter = restored.progress.objectives.minotaur.wins;
  questAfterVictory(restored.id, null, enemy);
  check(winsAfter === 1 && restored.progress.objectives.minotaur.wins === 1 && restored.state === "completed", "to samo zwycięstwo nie jest zaliczone dwa razy");
  // Odbiór po wczytaniu: jednorazowo, punkty i EXP przez wspólny mechanizm.
  state.location = "menu";
  const before = pts(), expBefore = state.exp, levelBefore = state.level;
  check(claimQuest(restored, {}) && restored.state === "claimed", "odbiór nagrody polowania");
  check(state.skillPoints.general === before.general + 1, "punkt ogólny przyznany raz");
  const after = roundTripState();
  state = after;
  check(claimQuest(after.quests.instances[inst.id], {}) === false, "po zapisie i wczytaniu nagroda nie jest odbierana ponownie");
  check(state.skillPoints.general === before.general + 1, "punkty nie zostały przyznane drugi raz");
  state = live;
  // Zapis sprzed polowań: bez huntRolls, bez huntIvOpen i bez instancji polowań.
  begin(31);
  state.nickname = "Test";
  state.location = "arena";
  enemySetup();
  const legacy = JSON.parse(JSON.stringify(saveEncodeState()));
  delete legacy.huntIvOpen;
  delete legacy.quests.huntRolls;
  const restoredLegacy = saveRestoreState(legacy);
  check(saveStateError(restoredLegacy, saveStablePhases) === null && restoredLegacy.huntIvOpen === false, "zapis sprzed polowań wczytuje się bez zmian: " + saveStateError(restoredLegacy, saveStablePhases));
  // Uszkodzona konfiguracja polowania jest odrzucana.
  const withHunt = startHunt("beast-hunt", 32);
  const bad = JSON.parse(JSON.stringify(saveEncodeState()));
  bad.quests.instances[withHunt.id].hunt.objectives[0].ranks = ["legendary"];
  check(saveStateError(saveRestoreState(bad), saveStablePhases) === "niepoprawne zadania", "uszkodzone cele polowania są odrzucane");
}

// Walidacja definicji i ustawień (wspólna z GDS).
{
  const enemiesMap = new Map(worldCatalog.enemies.map(enemy => [enemy.id, enemy]));
  const context = {ids:new Set(worldCatalog.quests.map(row => row.id)), enemies:enemiesMap, settings:enemySettingsOf(worldCatalog)};
  const base = JSON.parse(JSON.stringify(worldCatalog.quests.find(row => row.id === "boar-plague")));
  check(validateQuestDefinition(base, context).length === 0, "poprawne polowanie przechodzi walidację");
  const bad = (change, text) => {
    const row = JSON.parse(JSON.stringify(base));
    change(row.goal.objectives[0], row);
    check(validateQuestDefinition(row, context).length > 0, "walidacja odrzuca: " + text);
  };
  bad(objective => {objective.enemyId = "nie-ma"}, "nieznany przeciwnik");
  bad(objective => {objective.ranks = ["common"]}, "zamrożone premie dla zwykłej rangi");
  bad(objective => {objective.ranks = ["uncommon", "rare"]}, "zamrożone premie przy dwóch rangach");
  bad(objective => {delete objective.enemyId}, "zamrożone premie bez konkretnego przeciwnika");
  bad(objective => {objective.trackRanks = ["rare"]}, "ranga tropienia spoza rang zaliczających");
  bad(objective => {objective.ranks = ["elite"]}, "ranga zarezerwowana");
  bad(objective => {objective.count = 0}, "liczba zwycięstw");
  bad(objective => {objective.kinds = ["nie-ma"]}, "nieznany rodzaj");
  bad(objective => {objective.bonuses = []}, "nieznane pole celu");
  bad((objective, row) => {row.goal.objectives = []}, "brak celów");
  bad((objective, row) => {row.goal.tracking = {anyCategory:"tak"}}, "nieprawidłowy tryb tropienia");
  bad((objective, row) => {row.goal.tracking = {chances:[30, 95]}}, "sekwencja polowania bez końcowego 100%");
  bad((objective, row) => {row.goal.objectives = [objective, {...objective}]}, "powtórzone ID celu");
  bad((objective, row) => {row.abandonable = false;row.kind = "trial";row.abandonable = true}, "nieprawidłowa próba");
  check(validateQuestSettings({...questSettingsDefaults, huntTrackChances:[35, 50]}).length > 0, "sekwencja tropienia musi kończyć się na 100%");
  check(validateQuestSettings({...questSettingsDefaults, huntForcedRanks:{uncommon:0, rare:0}}).length > 0, "proporcje rang wymuszanych wymagają dodatniej wagi");
  check(validateQuestSettings({...questSettingsDefaults, kindWeights:{hunt:-1}}).length > 0 && validateQuestSettings({...questSettingsDefaults, huntCategoryFour:"tak"}).length > 0, "wagi i integracja IV");
  check(validateQuestSettings(questSettingsDefaults).length === 0 && validateQuestSettings({firstPoolWins:3, poolEveryWins:3, offerCount:3, maxActiveContracts:1}).length === 0, "ustawienia domyślne i starsze są poprawne");
}

// Wagi rodzajów w losowaniu kontraktów: normalizacja względem dostępnych grup, preferencja trzech różnych rodzajów.
{
  const counts = {trial:0, hunt:0, delivery:0, other:0}, mixes = {};
  for (let seed = 1; seed <= 400; seed++) {
    begin(seed, {level:10});
    state.quests.pool.generated = 0;
    const picks = questDrawContracts();
    const groups = picks.map(def => questKindGroup(def.kind) ?? "other");
    for (const group of groups) counts[group]++;
    mixes[groups.slice().sort().join("+")] = (mixes[groups.slice().sort().join("+")] ?? 0) + 1;
  }
  check(Object.keys(mixes).join() === "delivery+hunt+trial", "gdy dostępne są trzy rodzaje, pula zawsze ma trzy różne rodzaje: " + JSON.stringify(mixes));
  begin(500, {level:10});
  const defs = questDefs().filter(def => def.availability === "random" && questCanAppear(def));
  const first = {trial:0, hunt:0, delivery:0};
  for (let n = 0; n < 6000; n++) first[questKindGroup(questPickFromGroups(defs, questSettings()).kind)]++;
  check(first.trial / 6000 > .35 && first.trial / 6000 < .47 && first.hunt / 6000 > .30 && first.hunt / 6000 < .42 && first.delivery / 6000 > .18 && first.delivery / 6000 < .30,
    "pierwszy wybór zgodny z wagami 35/30/20: " + JSON.stringify(first));
  // Dostępność kwalifikujących się definicji: bez polowań na poziomie 1 normalizacja dotyczy pozostałych grup.
  begin(501, {level:1});
  const low = questDefs().filter(def => def.availability === "random" && questCanAppear(def));
  check(low.every(def => def.kind !== "hunt"), "na poziomie 1 nie ma kwalifikujących się polowań");
}

return "PASS: zadania — harmonogram, limity, próby, blokady, dostawy, nagrody, atomowość, losowania, zapis, polowania i tropienie";
`;

const run = new Function("document", "window", "setTimeout", "clearTimeout", "localStorage", "assert", "node", scripts + "\nreturn (async()=>{" + body + "})();");
run(document, {scrollTo() {}, addEventListener() {}}, callback => {queueMicrotask(callback);return 0}, () => {}, storage, assert, node)
  .then(message => console.log(message))
  .catch(error => {console.error(error.stack ?? error);process.exitCode = 1});
