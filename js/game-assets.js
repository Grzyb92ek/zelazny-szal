function configuredBattleSprite(side,event){
  if(typeof assetCatalog==="undefined"||!assetCatalog.animations.length)return;
  const targets=side==="player"?["subclass:"+selectedSubclass()?.id,"class:"+selectedClass().id]:
    ["enemy:"+state.enemy?.id];
  for(const target of targets){
    const sheet=assetCatalog.animations.find(row=>row.target===target&&row.state===event);
    if(sheet)return sheet;
  }
}

const loopingBattleSprites=new WeakSet();

function battleSprite(side,event){
  if(typeof assetCatalog==="undefined"||!assetCatalog.animations.length)return;
  const element=$(side+"Art");
  const sheet=configuredBattleSprite(side,event);
  const terminal=event==="death"||event==="victory";
  if(!sheet){
    if(event==="idle"||terminal){
      loopingBattleSprites.delete(element);
      stopSprite(element);
    }
    else if(loopingBattleSprites.has(element))battleSprite(side,"idle");
    return;
  }
  const transient=event!=="idle"&&!terminal;
  if(transient&&sheet.loop)loopingBattleSprites.add(element);
  else loopingBattleSprites.delete(element);
  playSprite(element,sheet,"assets/"+sheet.path,{done:transient?()=>battleSprite(side,"idle"):undefined});
}

const battleCueLayers=new WeakMap();

function playBattleCueSprite(side,event,element){
  if(window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches)return;
  const sheet=configuredBattleSprite(side,event);
  if(!sheet)return;
  let layers=battleCueLayers.get(element);
  if(!layers){layers=new Map();battleCueLayers.set(element,layers)}
  let layer=layers.get(event);
  if(!layer){
    layer=document.createElement("span");
    layer.className="battle-cue-sprite battle-cue-sprite--"+event;
    layer.setAttribute("aria-hidden","true");
    layers.set(event,layer);
    element.prepend(layer);
  }
  playSprite(layer,{...sheet,loop:false},"assets/"+sheet.path,{done:()=>{
    layers.delete(event);
    layer.remove();
  }});
}

function stopBattleSprites(){
  if(typeof assetCatalog==="undefined"||!assetCatalog.animations.length)return;
  for(const id of ["playerArt","enemyArt"]){
    const element=$(id);
    loopingBattleSprites.delete(element);
    stopSprite(element);
    for(const layer of battleCueLayers.get(element)?.values()??[]){
      stopSprite(layer);
      layer.remove();
    }
    battleCueLayers.delete(element);
  }
}

function gameAssetIcon(key){
  return typeof assetCatalog==="undefined"?"":assetCatalog.icons[key]??"";
}

function renderAssetUiIcons(){
  if(typeof assetCatalog==="undefined")return;
  for(const id of Object.keys(assetUiTargets)){
    const path=gameAssetIcon("ui:"+id),heading=$(id);
    if(!path||!heading)continue;
    const icon=document.createElement("img");
    Object.assign(icon,{src:"assets/"+path,className:"assigned-asset-icon",alt:""});
    heading.prepend(icon);
  }
}
