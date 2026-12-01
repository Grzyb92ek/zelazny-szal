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
  check(!questCanAppear(questDef("hunt-test")) && !questKindHandlers.hunt.feasible(questDef("hunt-test")), "polowanie nie jest jeszcze losowane ani wykonalne");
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
  check(questProgress(inst).text === "Posiadane mikstury: 7/5", "uwzględnia posiadane przed przyjęciem");
  const gear = JSON.stringify(state.gear);
  check(deliverQuest(inst) && inst.state === "completed", "dostawa mikstur");
  check(state.backpack.reduce((sum, entry) => sum + (entry?.count ?? 0), 0) === 2, "oddano dokładnie 5 sztuk z kilku stosów");
  check(JSON.stringify(state.gear) === gear, "wyposażenie nietknięte");
  const poor = addQuestInstance(questDef("field-hospital"));
  poor.state = "active";
  check(!deliverQuest(poor) && state.backpack.reduce((sum, entry) => sum + (entry?.count ?? 0), 0) === 2 && /Brakuje mikstur/.test(questDeliveryBlock(poor)), "za mało mikstur: nic nie jest pobierane");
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

return "PASS: zadania — harmonogram, limity, próby, blokady, dostawy, nagrody, atomowość, losowania i zapis";
`;

const run = new Function("document", "window", "setTimeout", "clearTimeout", "localStorage", "assert", "node", scripts + "\nreturn (async()=>{" + body + "})();");
run(document, {scrollTo() {}, addEventListener() {}}, callback => {queueMicrotask(callback);return 0}, () => {}, storage, assert, node)
  .then(message => console.log(message))
  .catch(error => {console.error(error.stack ?? error);process.exitCode = 1});
