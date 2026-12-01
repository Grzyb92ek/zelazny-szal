// Wiki przedmiotów i Changelog: zgodność z rzadkimi przedmiotami gry, kategorie, wyszukiwarka, blokada w walce.
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const root=path.resolve(__dirname,"..");
const html=fs.readFileSync(path.join(root,"index.html"),"utf8");
const scripts=[...html.matchAll(/<script src="([^"?]+)/g)].map(match=>fs.readFileSync(path.join(root,match[1]),"utf8"));
const nodes=new Map();
function element(){
  const classes=new Set();
  return {value:"",textContent:"",innerHTML:"",hidden:false,style:{setProperty(){}},dataset:{},scrollTop:0,
    classList:{add:n=>classes.add(n),remove:n=>classes.delete(n),toggle:(n,f)=>{(f??!classes.has(n))?classes.add(n):classes.delete(n)},contains:n=>classes.has(n)},
    setAttribute(){},appendChild(){},prepend(){},replaceChildren(){},focus(){},remove(){},
    open:false,showModal(){this.open=true},close(){this.open=false}};
}
const doc={createElement:element,getElementById(id){if(!nodes.has(id))nodes.set(id,element());return nodes.get(id)}};
const test=new Function("document","window","setTimeout","clearTimeout","localStorage","assert",scripts.join("\n")+`
return (async()=>{
const rareSlots=new Set(["weapon","armor","helmet","amulet","trinket"]);
const expected=baseItems.filter(item=>!item.potion&&shopWeight(item)>0);
assert(expected.length>0);
const seen=[];
for(const category of wikiCategories){
  for(const item of wikiCategoryItems(category)){
    seen.push(item.id);
    assert.equal(itemRarity(item),"rare");
    const base=baseItems.find(row=>row.id===item.id);
    const rare=rareFromUncommon(promote(base));
    assert.deepEqual(Object.fromEntries(wikiStatEntries(item).map(e=>[e.key,e.value])),Object.fromEntries(wikiStatEntries(rare).map(e=>[e.key,e.value])));
  }
}
assert.deepEqual(seen.sort(),expected.filter(item=>rareSlots.has(item.slot)).map(item=>item.id).sort(),"every item once, in its category");
state=fresh();state.phase="main";
openWiki("items");
assert($("wikiDialog").open,"wiki opens");
const first=wikiCategories.find(category=>wikiCategoryItems(category).length);
assert.equal(wikiView.category,first.id);
assert.equal(wikiView.selected,wikiCategoryItems(first)[0].id,"first item selected");
assert($("wikiDetail").innerHTML.includes(esc(wikiCategoryItems(first)[0].name)));
// Wybrany przedmiot: pełne statystyki i efekt specjalny zgodne z grą.
for(const category of wikiCategories){
  wikiSelectCategory(category.id);
  for(const item of wikiCategoryItems(category)){
    wikiView.selected=item.id;renderWikiList();
    const box=$("wikiDetail").innerHTML;
    for(const entry of wikiStatEntries(item))assert(box.includes(esc(describeStatChange(entry.key,entry.value))),"stat "+item.id+" "+entry.key);
    for(const effect of wikiEffects(item).named)assert(box.includes(esc(effect.name)),"effect "+item.id+" "+effect.name);
    assert(!box.includes("NaN")&&!box.includes("undefined"),"clean detail "+item.id);
  }
}
// Wyszukiwarka: po nazwie przedmiotu i efektu, bez rozróżniania wielkości liter i polskich znaków; komunikaty pustych stanów.
const weapon=wikiCategories[0],item=wikiCategoryItems(weapon)[0];
wikiSelectCategory("weapon");
$("wikiSearch").value=item.name.toUpperCase();wikiView.query=$("wikiSearch").value;renderWikiList();
assert(wikiVisibleItems().items.some(row=>row.id===item.id)&&wikiView.selected===wikiVisibleItems().items[0].id);
const effectItem=wikiCategoryItems(weapon).find(row=>wikiEffects(row).named.length);
if(effectItem){wikiView.query=wikiEffects(effectItem).named[0].name;renderWikiList();assert(wikiVisibleItems().items.some(row=>row.id===effectItem.id),"search by effect name")}
wikiView.query="zzzzzz";renderWikiList();
assert.equal($("wikiEmpty").textContent,"Nie znaleziono przedmiotów");assert.equal(wikiView.selected,null);
wikiView.query="";
// Pusta kategoria.
const saved=wikiCategoryItems;
wikiCategoryItems=()=>[];renderWikiList();assert.equal($("wikiEmpty").textContent,"Brak rzadkich przedmiotów w tej kategorii");wikiCategoryItems=saved;
// Changelog: od najnowszej wersji, niepusty.
renderWikiChangelog();
assert(gameChangelog.length>1&&gameChangelog.every(entry=>entry.version&&entry.groups.length));
assert($("wikiLogPane").innerHTML.indexOf(esc(gameChangelog[0].version))<$("wikiLogPane").innerHTML.indexOf(esc(gameChangelog[1].version)));
wikiSelectTab("log");assert.equal($("wikiTitle").textContent,"Changelog");
closeWiki();assert(!$("wikiDialog").open);
// Walka: przyciski ukryte, okno nie otwiera się, a otwarte zamyka się. Stan gry bez zmian.
state.phase="combat";syncWiki();assert.equal($("infoButtons").hidden,true);
openWiki("items");assert(!$("wikiDialog").open,"blocked in combat");
state.phase="result";syncWiki();assert.equal($("infoButtons").hidden,false);
const before=JSON.stringify([state.gold,state.round,state.phase]);
openWiki("log");closeWiki();assert.equal(JSON.stringify([state.gold,state.round,state.phase]),before);
console.log("PASS: Wiki przedmiotów i Changelog");
})()`);
test(doc,{},setTimeout,clearTimeout,{getItem:()=>null,setItem(){},removeItem(){}},assert).catch(error=>{console.error(error);process.exit(1)});
