function configuredBattleSprite(side,event){
  if(typeof assetCatalog==="undefined"||!assetCatalog.animations.length)return;
  const targets=side==="player"?["subclass:"+selectedSubclass()?.id,"class:"+selectedClass().id]:
    ["enemy:"+state.enemy?.id];
  for(const target of targets){
    const sheet=assetCatalog.animations.find(row=>row.target===target&&row.state===event);
    if(sheet)return sheet;
  }
}

function battleSprite(side,event){
  if(typeof assetCatalog==="undefined"||!assetCatalog.animations.length)return;
  const element=$(side+"Art");
  const sheet=configuredBattleSprite(side,event);
  const terminal=event==="death"||event==="victory";
  if(!sheet){
    if(event==="idle"||terminal){
      element.dataset.spriteLoop="";
      stopSprite(element);
    }
    else if(element.dataset.spriteLoop==="event")battleSprite(side,"idle");
    return;
  }
  const transient=event!=="idle"&&!terminal;
  element.dataset.spriteLoop=transient&&sheet.loop?"event":"";
  playSprite(element,sheet,"assets/"+sheet.path,{done:transient?()=>battleSprite(side,"idle"):undefined});
}

function stopBattleSprites(){
  if(typeof assetCatalog==="undefined"||!assetCatalog.animations.length)return;
  for(const id of ["playerArt","enemyArt"])stopSprite($(id));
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
