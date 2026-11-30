const activeSprites=new WeakMap();

function stopSprite(element){
  activeSprites.get(element)?.();
}

function playSprite(element,sheet,src,{done}={}){
  stopSprite(element);
  const image=new Image(),canvas=document.createElement("canvas");
  canvas.className="asset-sprite";
  canvas.setAttribute("aria-hidden","true");
  const context=canvas.getContext("2d");
  if(!context){done?.();return}
  let timer;
  const stop=()=>{
    clearTimeout(timer);
    image.onload=image.onerror=null;
    canvas.remove();
    element.classList.remove("has-asset-sprite");
    activeSprites.delete(element);
  };
  activeSprites.set(element,stop);
  image.onload=()=>{
    if(sheetIssue(sheet,image.naturalWidth,image.naturalHeight)){stop();done?.();return}
    canvas.width=sheet.frameWidth;
    canvas.height=sheet.frameHeight;
    element.append(canvas);
    element.classList.add("has-asset-sprite");
    let current=sheet.first;
    function tick(){
      const {columns,frameWidth:w,frameHeight:h}=sheet;
      context.clearRect(0,0,w,h);
      context.drawImage(image,current%columns*w,Math.floor(current/columns)*h,w,h,0,0,w,h);
      if(current<sheet.last)current++;
      else if(sheet.loop)current=sheet.first;
      else{
        if(done)timer=setTimeout(()=>{stop();done()},1000/sheet.fps);
        return;
      }
      timer=setTimeout(tick,1000/sheet.fps);
    }
    tick();
  };
  image.onerror=()=>{stop();done?.()};
  image.src=src;
}
