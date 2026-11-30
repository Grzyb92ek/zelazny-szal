"use strict";

(() => {
  const campaignForm=$("campaign-config"), get=name=>campaignForm.elements.namedItem(name);
  let catalog, mode="single", job={status:"idle"}, experimentsLoaded=false;
  const isBusy=()=>["running","stopping"].includes(job.status);
  const full=()=>["campaign","campaignbench","evolution"].includes(job.kind);
  const statusText={idle:"Gotowe",running:"Trwa obliczanie",stopping:"Zatrzymywanie",completed:"Zakończono",stopped:"Zatrzymano",error:"Błąd zadania"};
  function failure(message){
    $("campaign-error").textContent=message??"";
    $("campaign-error").hidden=!message;
  }
  function selectSubclass() {
    const rows=catalog.catalog.subclasses.filter(row=>row.classId===get("classId").value);
    options(get("subclassId"),rows.length?rows:[{id:"",name:"Brak podklasy"}]);
    describeOpening();
  }
  function describeOpening(){
    const {points,wheels,subclasses}=catalog.catalog;
    const subclass=subclasses.find(row=>row.id===get("subclassId").value);
    const pools=[["startGeneral",points.generalWheelId,points.general.startingPoints],
      ["startSubclass",subclass?.wheelId,subclass?points.subclass.startingPoints:0]];
    const entries=[];
    for(const [field,id,budget] of pools){
      const wheel=wheels.find(row=>row.id===id);
      const input=get(field);
      input.disabled=!wheel;
      input.placeholder=wheel?.nodes.filter(node=>node.level<=1&&wheel.links.some(link=>link.from==="center"&&link.to===node.id))
        .slice(0,2).map(node=>node.id).join(", ")||"Identyfikatory po przecinku";
      input.title=wheel?`${wheel.name} · ${budget} pkt na starcie`:"Brak koła";
      for(const node of wheel?.nodes??[]){
        const prerequisites=wheel.links.filter(link=>link.to===node.id).map(({from,minRank=1})=>
          from==="center"?"centrum":`${from} (r. ${minRank})`);
        const row=document.createElement("li");
        const idLabel=document.createElement("code");
        idLabel.textContent=node.id;
        row.append(idLabel,` · ${node.name} · ${wheel.name} · poziom ${node.level} · maks. ranga ${node.maxRank} · `+
          prerequisites.join(node.requireMode==="any"?" lub ":" i "));
        entries.push(row);
      }
    }
    $("opening-nodes").replaceChildren(...entries);
  }
  function selectWorkers() {
    const profile=get("profile").value;
    const field=get("workers");
    field.disabled=profile!=="manual";
    if(field.disabled)field.value=profile==="automatic"?catalog.campaignAutomatic?.workers??"":catalog.campaignProfiles[profile];
    else if(!field.value)field.value=1;
  }
  function updateStatus() {
    const {status,progress,experimentId}=job;
    $("start-campaign").disabled=!catalog||isBusy();
    $("bench-campaign").disabled=!catalog||isBusy();
    $("stop-campaign").disabled=!full()||status!=="running";
    $("resume-evolution").disabled=isBusy()||!$("experiments").value;
    const selected=$("experiments").value;
    const download=experimentId&&full()?experimentId:selected;
    $("download-experiment").hidden=!download;
    if(download)$("download-experiment").href="/api/experiment/"+download;
    const p=full()?progress:null;
    $("campaign-progress").max=p?.total||1;
    $("campaign-progress").value=p?.processed||0;
    const details=p?[`${format.format(p.processed)} / ${format.format(p.total)}`,`zakończone ${format.format(p.resolved)}`,
      `${format.format(p.rate)} rozgrywek/s`,...(p.bestRound?[`najlepsza runda ${p.bestRound}`]:[]),
      ...(p.battles?[`starcia ${format.format(p.battles)}`]:[]),...(p.generation?[`pokolenie ${p.generation}`]:[]),
      ...(p.stage==="holdout"?["walidacja"]:[]),...(p.strategy?[p.strategy]:[]),...(p.workers?[`${p.workers} workerów`]:[])]:[];
    $("campaign-status").textContent=[statusText[status],...details].join(" · ");
    if(full()&&job.error)failure(job.error);
  }
  async function refreshExperiments(){
    const rows=await api("/api/experiments");
    options($("experiments"),[{id:"",name:"Wybierz eksperyment"},...rows.map(row=>({id:row.id,name:
      `${row.id.slice(0,8)} · ${row.completed}/${row.total} pokoleń · seed ${row.seed} · ${statusText[row.status]??row.status}`}))]);
    experimentsLoaded=true;updateStatus();
  }
  window.addEventListener("studio-catalog",event=>{
    const preserved=new Set([...$("strategy-options").querySelectorAll("input:checked")].map(node=>node.value));
    const hadCatalog=Boolean(catalog);
    catalog=event.detail;
    options(get("classId"),catalog.catalog.classes);
    selectSubclass();
    options($("strategy-preset"),catalog.strategies);
    $("strategy-options").replaceChildren(...catalog.strategies.map(({id,name})=>{
      const label=document.createElement("label"), box=document.createElement("input");
      Object.assign(box,{type:"checkbox",value:id,checked:hadCatalog?preserved.has(id):id==="balanced"});
      label.append(box,name);
      return label;
    }));
    get("workers").max=catalog.hardware.threads;
    get("profile").querySelector('[value="balanced"]').textContent=`Zbalansowany (${catalog.campaignProfiles.balanced})`;
    get("profile").querySelector('[value="measured"]').textContent=`Maksymalna z etapu I (${catalog.campaignProfiles.measured})`;
    const auto=get("profile").querySelector('[value="automatic"]');
    auto.disabled=!catalog.campaignAutomatic;
    auto.textContent=catalog.campaignAutomatic?`Automatyczny (${catalog.campaignAutomatic.workers})`:"Automatyczny (wymaga benchmarku)";
    selectWorkers();updateStatus();
  });
  window.addEventListener("studio-job",event=>{
    const previous=job;
    job=event.detail;
    updateStatus();
    if(job.kind==="evolution"&&job.id&&job.id!==previous.id)refreshExperiments().catch(e=>failure(e.message));
  });
  for(const button of document.querySelectorAll("[data-mode]"))button.onclick=()=>{
    mode=button.dataset.mode;
    for(const other of document.querySelectorAll("[data-mode]")){
      other.setAttribute("aria-pressed",String(other===button));
      other.classList.toggle("secondary",other!==button);
    }
    form.hidden=mode!=="single";campaignForm.hidden=mode==="single";
    $("evolution-options").hidden=mode!=="evolution";
    for(const row of campaignForm.querySelectorAll("[data-series]"))row.hidden=mode==="evolution";
    $("start-campaign").textContent=mode==="evolution"?"Rozpocznij odkrywanie":"Rozpocznij serie";
    if(mode==="evolution"&&!experimentsLoaded)refreshExperiments().catch(e=>failure(e.message));
  };
  get("classId").onchange=selectSubclass;get("subclassId").onchange=describeOpening;get("profile").onchange=selectWorkers;
  $("experiments").onchange=updateStatus;
  $("all-strategies").onclick=()=>{
    const boxes=[...$("strategy-options").querySelectorAll("input")];
    const checked=!boxes.every(box=>box.checked);
    for(const box of boxes)box.checked=checked;
  };
  $("strategy-template").onclick=()=>{
    const preset=catalog.strategies.find(row=>row.id===$("strategy-preset").value);
    if(preset){
      const {opening,...params}=preset.params;
      $("strategy-json").value=JSON.stringify([{preset:preset.id,params}],null,2);
    }
  };
  $("strategy-file").onchange=async ()=>{
    try{
      const file=$("strategy-file").files[0];
      if(!file)return;
      if(file.size>32768)throw Error("Plik strategii jest za duży.");
      const rows=JSON.parse(await file.text());
      if(!Array.isArray(rows))throw Error("W pliku strategii oczekiwano tablicy JSON.");
      $("strategy-json").value=JSON.stringify(rows,null,2);failure(null);
    }catch(error){failure(error.message)}
  };
  const value=name=>get(name).value?get(name).valueAsNumber:null;
  async function submit(kind,resume=false){
    if(!resume&&!campaignForm.reportValidity())return;
    failure(null);
    try {
      const custom=$("strategy-json").value.trim();
      const strategies=resume?null:custom?JSON.parse(custom):[...$("strategy-options").querySelectorAll("input:checked")].map(node=>node.value);
      const config={classId:get("classId").value,subclassId:get("subclassId").value||null,seed:value("seed"),maxRounds:value("maxRounds"),
        profile:get("profile").value,workers:value("workers"),count:value("count"),minGroup:value("minGroup"),traceIndex:value("traceIndex"),strategies};
      config.opening=Object.fromEntries([["general","startGeneral"],["subclass","startSubclass"]].map(([pool,field])=>
        [pool,get(field).disabled?[]:get(field).value.split(",").map(id=>id.trim()).filter(Boolean)]));
      const evolution=Object.fromEntries(["population","generations","runs","mutationChance","mutationPower","freshRate","elites","finalists","holdout"]
        .map(key=>[key,value(key)]));
      const benchmark={count:value("benchCount"),repeats:value("benchRepeats"),warmup:value("benchWarmup")};
      const payload=resume?{resume:$("experiments").value,moreGenerations:value("moreGenerations")??0}:{config,evolution,benchmark};
      job=await post("/api/"+kind,payload);controls(job);
    }catch(error){failure(error.message)}
  }
  campaignForm.onsubmit=event=>{event.preventDefault();void submit(mode==="evolution"?"evolution":"campaign")};
  $("bench-campaign").onclick=()=>submit("campaign-benchmark");
  $("resume-evolution").onclick=()=>submit("evolution",true);
  $("stop-campaign").onclick=()=>post("/api/stop").then(controls).catch(error=>failure(error.message));
})();
