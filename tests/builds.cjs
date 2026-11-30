// Buildy startowe koła ogólnego: zapis, lista, zmiana nazwy, usuwanie, wczytywanie wyłącznie przy przygotowaniu postaci,
// weryfikacja wersji, kosztów i wymagań oraz niezależność od autozapisu rozgrywki.
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
const root=path.resolve(__dirname,"..");
const html=fs.readFileSync(path.join(root,"index.html"),"utf8");
const scripts=[...html.matchAll(/<script src="([^"?]+)(?:\?[^"]*)?"><\/script>/g)].map(match=>fs.readFileSync(path.join(root,match[1]),"utf8")).join("\n");
const factory=new Function("document","window","setTimeout","clearTimeout","localStorage","fetch","location",scripts+"\nreturn code=>eval(code);");
const initial=new Map();
for(const [tag] of html.matchAll(/<[a-z][^>]*>/g)){
  const id=/\sid="([^"]+)"/.exec(tag)?.[1];
  if(id)initial.set(id,{classes:(/\sclass="([^"]*)"/.exec(tag)?.[1]??"").split(/\s+/).filter(Boolean),hidden:/\shidden(?=[\s>])/.test(tag)});
}
const tick=()=>new Promise(resolve=>setImmediate(resolve));
const key="iron-fury.active-run.v1",bkey="iron-fury.skill-builds.v1";

function makeStorage(mem,flags){
  return {
    get length(){return mem.size},key:index=>[...mem.keys()][index]??null,
    getItem(name){if(flags.failRead)throw new Error("storage blocked");return mem.has(name)?mem.get(name):null},
    setItem(name,value){if(flags.failWrite)throw new Error("quota");mem.set(name,String(value))},
    removeItem(name){mem.delete(name)}
  };
}
function openPage(mem,flags={}){
  const nodes=new Map(),listeners={};
  const node=id=>{
    if(!nodes.has(id)){
      const start=initial.get(id)??{classes:[],hidden:false};
      const classes=new Set(start.classes);
      nodes.set(id,{innerHTML:"",textContent:"",value:"",style:{setProperty(){}},dataset:{},hidden:start.hidden,
        classList:{add:name=>classes.add(name),remove:name=>classes.delete(name),contains:name=>classes.has(name),toggle:(name,force)=>force?classes.add(name):classes.delete(name)},
        appendChild(child){child.parentNode=this},prepend(){},replaceChildren(...children){this.children=children},remove(){},
        setAttribute(name,value){this[name]=value},showModal(){this.open=true},close(){this.open=false},focus(){}});
    }
    return nodes.get(id);
  };
  node("gameVersion").dataset.version="1.8.0";node("gameVersion").textContent="Wersja 1.8.0";
  const document={getElementById:node,createElement:()=>({style:{},setAttribute(){},appendChild(){},remove(){}}),
    addEventListener:(type,fn)=>{listeners[type]=fn},visibilityState:"visible"};
  const window={scrollTo(){},addEventListener:(type,fn)=>{listeners[type]=fn}};
  const timers={budget:Infinity};
  const setTimeout=callback=>{if(timers.budget-->0)queueMicrotask(callback);return 0};
  const location={reload(){}};
  const fetch=async()=>{throw new Error("offline")};
  const run=factory(document,window,setTimeout,()=>{},makeStorage(mem,flags),fetch,location);
  return Object.assign(code=>run(code),{node});
}
const prep=page=>{
  page("$('startPlay').onclick()");
  page("$('nickname').value='Tester';confirmName()");
  assert.equal(page("state.phase"),"select");
};
// Kupuje pierwsze dostępne węzły koła ogólnego, aż skończą się punkty albo limit.
const spend=(page,limit=99)=>page(`(()=>{let n=0;for(;n<${limit};n++){const buy=skillPurchases().find(row=>row.pool==="general");if(!buy||!unlockSkill(buy.node.id,"general"))break}return n})()`);
const ranks=page=>page("JSON.stringify([...state.skillRanks.general].sort())");
const read=mem=>JSON.parse(mem.get(bkey));
const json=(page,code)=>JSON.parse(page("JSON.stringify("+code+")"));

(async()=>{
  const mem=new Map();
  let page=openPage(mem);
  prep(page);
  assert.equal(page("buildsPrepActive()"),true);
  assert.equal(page("buildsBudget()"),5);
  assert.equal(page("buildsSaveCurrent('Pusty').ok"),false,"pusty układ nie jest buildem");
  assert.ok(spend(page,3)>0);
  assert.equal(page("buildsSaveCurrent('   ').ok"),false,"nazwa jest wymagana");
  const saved=json(page,"buildsSaveCurrent('  Mój   start  ')");
  assert.equal(saved.ok,true);
  assert.equal(saved.build.name,"Mój start");
  assert.equal(saved.build.game,"1.8.0");
  assert.equal(saved.build.schema,1);
  assert.equal(saved.build.order.length,page("[...state.skillRanks.general.values()].reduce((a,b)=>a+b,0)"));
  assert.ok(saved.build.cost>0&&saved.build.cost<=5);
  assert.ok(mem.has(bkey)&&!mem.has(key),"osobny klucz, brak autozapisu w przygotowaniu");
  const ranksA=ranks(page);
  assert.equal(page("buildsSaveCurrent('MÓJ START').ok"),false,"nazwy są unikalne");

  assert.equal(page("buildsResetPoints().ok"),true);
  assert.equal(page("state.skillPoints.general"),5);
  assert.equal(page("state.skillRanks.general.size"),0);
  const id=JSON.stringify(saved.build.id);
  assert.equal(page(`buildsLoad(${id}).ok`),true);
  assert.equal(ranks(page),ranksA);
  assert.equal(page("state.skillPoints.general"),5-saved.build.cost);
  assert.equal(page(`buildsLoad(${id}).ok`),true,"ponowne wczytanie zastępuje rozdział");
  assert.equal(page("state.skillPoints.general"),5-saved.build.cost);

  assert.equal(page(`buildsRename(${id},'Nowa nazwa').ok`),true);
  assert.equal(read(mem).builds[0].name,"Nowa nazwa");
  assert.equal(page(`buildsRename(${id},'').ok`),false);
  assert.equal(page("buildsRename('brak','X').ok"),false);
  {
    let ok=0;
    for(let i=0;i<25;i++)if(page(`buildsSaveCurrent('B${i}').ok`))ok++;
    assert.equal(ok,19);
    assert.equal(page("buildsList().length"),20);
    assert.equal(page("buildsSaveCurrent('Ponad limit').ok"),false);
    assert.equal(page("buildsDelete('brak').ok"),false);
    for(const row of read(mem).builds.slice(1))assert.equal(page(`buildsDelete(${JSON.stringify(row.id)}).ok`),true);
    assert.equal(page("buildsList().length"),1);
  }
  // Układ droższy niż pula startowa nie jest buildem startowym.
  page("buildsResetPoints()");
  page("(()=>{for(const node of buildsWheel().nodes)state.skillRanks.general.set(node.id,skillMaxRank(node))})()");
  assert.equal(page("buildsSaveCurrent('Za drogi').ok"),false);
  page("buildsResetPoints()");
  assert.equal(page("state.skillRanks.general.size"),0);

  // Manipulacje zapisu są blokowane bez żadnej zmiany rozdziału punktów.
  const good=read(mem).builds[0];
  const gid=JSON.stringify(good.id);
  const tamper=change=>{
    const data=read(mem);
    data.builds[0]={...JSON.parse(JSON.stringify(good)),...change(JSON.parse(JSON.stringify(good)))};
    mem.set(bkey,JSON.stringify(data));
    return json(page,`buildsLoad(${gid})`);
  };
  const cases=[
    ["wersja",()=>({game:"1.7.2"})],["brak wersji",()=>({game:undefined})],["schemat",()=>({schema:2})],["koło",()=>({wheelId:"inne"})],
    ["koszt",b=>({cost:b.cost+1})],["koszt ujemny",()=>({cost:-1})],["ranga ponad max",b=>({nodes:b.nodes.map(n=>({...n,rank:99}))})],
    ["nieznany węzeł",b=>({nodes:[...b.nodes,{id:"nie_ma",rank:1}],order:[...b.order,"nie_ma"]})],
    ["brak kolejności",()=>({order:[]})],["pusty",()=>({nodes:[],order:[],cost:0})],
    ["powtórzony węzeł",b=>({nodes:[...b.nodes,b.nodes[0]]})],
    ["koszt ponad pulę",b=>({order:[...b.order,...b.order,...b.order,...b.order],nodes:b.nodes.map(n=>({...n,rank:n.rank*4}))})]
  ];
  for(const [label,change] of cases){
    const result=tamper(change);
    assert.equal(result.ok,false,"zablokowano: "+label);
    assert.equal(page("state.skillRanks.general.size"),0,"brak zmian po błędzie: "+label);
    assert.equal(page("state.skillPoints.general"),5,"punkty bez zmian: "+label);
  }
  // Pominięcie wymagań: węzeł niedostępny od centrum nie przejdzie powtórzenia zakupów.
  {
    const bad=page("(()=>{const w=buildsWheel(),st=skillStatus(w,new Map(),{points:Infinity,level:1});return w.nodes.find(n=>!st.get(n.id).canBuy)?.id??''})()");
    assert.ok(bad,"koło ma węzły z wymaganiami");
    const result=tamper(()=>({nodes:[{id:bad,rank:1}],order:[bad],cost:1}));
    assert.equal(result.ok,false);
    assert.equal(page("state.skillRanks.general.size"),0);
  }
  // Build z innej wersji jest widoczny: można zmienić nazwę i usunąć, nie wczytać (nawet z niezmienionym kołem).
  {
    mem.set(bkey,JSON.stringify({app:"iron-fury-skill-builds",schema:1,builds:[{...good,game:"0.0.1"}]}));
    assert.equal(page(`buildsLoad(${gid}).ok`),false);
    assert.match(page(`buildsLoad(${gid}).error`),/wersji/);
    assert.equal(page(`buildsRename(${gid},'Stary').ok`),true);
    assert.equal(page(`buildsDelete(${gid}).ok`),true);
    mem.set(bkey,JSON.stringify({app:"iron-fury-skill-builds",schema:1,builds:[good]}));
  }
  // Uszkodzona pamięć: pusta lista; pojedyncze złe wpisy są pomijane.
  mem.set(bkey,"{zepsute");
  assert.equal(page("buildsRead().status"),"corrupt");
  assert.equal(page("buildsList().length"),0);
  mem.set(bkey,JSON.stringify({app:"iron-fury-skill-builds",schema:1,builds:[good,null,5,{id:1}]}));
  assert.equal(page("buildsList().length"),1);
  // Niedostępna pamięć: czytelny błąd zamiast wyjątku.
  {
    const bad=openPage(new Map(),{failWrite:true});
    prep(bad);spend(bad,2);
    assert.equal(bad("buildsSaveCurrent('X').ok"),false);
    assert.match(bad("buildsSaveCurrent('X').error"),/pamięć/);
    const noRead=openPage(new Map(),{failRead:true});
    prep(noRead);spend(noRead,2);
    assert.equal(noRead("buildsSaveCurrent('X').ok"),false);
    assert.equal(noRead("buildsList().length"),0);
  }

  // Po rozpoczęciu rozgrywki nie wolno wczytywać ani resetować; zapis działa; autozapis nie zawiera buildów.
  assert.equal(page(`buildsLoad(${gid}).ok`),true);
  page("startGame()");
  assert.equal(page("state.phase"),"subclass");
  assert.equal(page("buildsPrepActive()"),true);
  page("chooseSubclass(subclassesFor(state.classId)[0])");
  assert.equal(page("state.phase"),"main");
  assert.equal(page("buildsPrepActive()"),false);
  const run=ranks(page);
  assert.equal(page(`buildsLoad(${gid}).ok`),false);
  assert.equal(page("buildsResetPoints().ok"),false);
  assert.equal(ranks(page),run,"rozpoczęta rozgrywka bez zmian");
  assert.equal(page("buildsSaveCurrent('Z gry').ok"),true,"zapis aktualnego builda w trakcie gry");
  page("changeLocation('arena')");await tick();
  assert.ok(mem.has(key),"autozapis istnieje");
  assert.doesNotMatch(mem.get(key),/Z gry/);
  const before=mem.get(bkey);

  // Nowa gra, porzucenie, śmierć i odświeżenie nie usuwają buildów.
  page("startNewGame()");page("confirmNewGame()");
  assert.equal(mem.get(bkey),before);
  assert.ok(!mem.has(key));
  page=openPage(mem);
  assert.equal(page("buildsList().length"),2);
  prep(page);
  assert.equal(page(`buildsLoad(${gid}).ok`),true);
  page("startGame()");page("chooseSubclass(subclassesFor(state.classId)[0])");
  page("saveClear();state=fresh()");
  assert.equal(mem.get(bkey),before);
  assert.equal(page("state.skillPoints.general"),5,"nowa gra zaczyna z pełną pulą");

  for(const idName of ["buildsPanel","buildName","buildSave","buildsReset","buildsList","prepOpenWheel","prepOpenWheelSub"])assert.match(html,new RegExp('id="'+idName+'"'));
  assert.match(html,/js\/builds\.js/);
  console.log("builds tests passed");
})().catch(error=>{console.error(error);process.exit(1)});
