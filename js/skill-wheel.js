// Rysuje koło umiejętności (gra i Studio). Opcje:
//  nodeState(node) → {rank,max,status,canBuy} (status: locked | available | progress | maxed),
//  description(node) → tekst podpowiedzi, image(path), choose(node), drag(event,node,svg,holder),
//  view → {zoom,x,y}: wspólny obiekt widoku zachowywany między odświeżeniami (powiększanie i przesuwanie).
const wheelNodeSlot={halfWidth:33,halfHeight:27,width:66,height:72};
const wheelStatusLabels={maxed:"maksymalnie rozwinięta",progress:"rozwijana",available:"dostępna",locked:"zablokowana"};

function drawSkillWheel(host,wheel,profile,options){
  const svgNS="http://www.w3.org/2000/svg";
  const htmlNS="http://www.w3.org/1999/xhtml";
  function svgElement(tag,attrs){
    const node=document.createElementNS(svgNS,tag);
    for(const [name,value] of Object.entries(attrs))node.setAttribute(name,String(value));
    return node;
  }
  const pointMap=new Map([[skillRoot,{x:0,y:0}],...wheel.nodes.map(node=>[node.id,node])]);
  const extent=Math.max(135,...wheel.rings.map(ring=>ring.radius),...wheel.nodes.map(node=>Math.hypot(node.x,node.y)))+54;
  const view=options.view??{zoom:options.zoom??1,x:0,y:0};
  const minZoom=options.minZoom??1,maxZoom=6;
  const svg=svgElement("svg",{viewBox:"0 0 1 1",class:"wheel-svg",role:"group","aria-label":wheel.name});
  function applyView(){
    view.zoom=Math.min(maxZoom,Math.max(minZoom,view.zoom));
    const span=extent/view.zoom,limit=Math.max(0,extent-span);
    view.x=Math.min(limit,Math.max(-limit,view.x));
    view.y=Math.min(limit,Math.max(-limit,view.y));
    svg.setAttribute("viewBox",[view.x-span,view.y-span,2*span,2*span].join(" "));
  }
  function worldPoint(clientX,clientY){
    const matrix=svg.getScreenCTM?.();
    return matrix?new DOMPoint(clientX,clientY).matrixTransform(matrix.inverse()):null;
  }
  // Powiększenie względem wskazanego punktu ekranu (kółko myszy, szczypanie) albo środka widoku (przyciski).
  function zoomBy(factor,clientX,clientY){
    const before=clientX===undefined?null:worldPoint(clientX,clientY);
    const previous=view.zoom;
    view.zoom*=factor;
    applyView();
    if(!before||view.zoom===previous)return;
    const after=worldPoint(clientX,clientY);
    if(after){view.x+=before.x-after.x;view.y+=before.y-after.y;applyView()}
  }
  applyView();
  const tooltip=document.createElement("div"),title=document.createElement("strong"),description=document.createElement("div");
  tooltip.id=host.id+"-tooltip";
  tooltip.className="wheel-tooltip";
  tooltip.setAttribute("role","tooltip");
  tooltip.hidden=true;
  tooltip.append(title,description);
  let anchor,touched;
  function hideTooltip(){
    anchor?.removeAttribute("aria-describedby");
    anchor=null;
    tooltip.hidden=true;
  }
  function showTooltip(button,node){
    hideTooltip();
    anchor=button;
    title.textContent=node.name;
    description.textContent=options.description(node);
    description.hidden=!description.textContent;
    tooltip.hidden=false;
    const bounds=host.getBoundingClientRect(),rect=button.getBoundingClientRect();
    const maxX=host.clientWidth-tooltip.offsetWidth-6,maxY=host.clientHeight-tooltip.offsetHeight-6;
    const below=rect.bottom-bounds.top+14;
    const left=rect.left-bounds.left+(rect.width-tooltip.offsetWidth)/2;
    const top=below>maxY?rect.top-bounds.top-tooltip.offsetHeight-6:below;
    tooltip.style.left=Math.max(6,Math.min(left,maxX))+"px";
    tooltip.style.top=Math.max(6,Math.min(top,maxY))+"px";
    button.setAttribute("aria-describedby",tooltip.id);
  }
  if(options.rings!==false){
    for(const ring of wheel.rings){
      svg.append(svgElement("circle",{r:ring.radius,class:"wheel-ring-base"}),svgElement("circle",{r:ring.radius,class:"wheel-ring"}));
    }
  }
  const infos=new Map(wheel.nodes.map(node=>[node.id,options.nodeState(node)]));
  const info=id=>infos.get(id);
  // Linie to wyłącznie zależności między umiejętnościami. Aktywne świecą, połączenia do dalszego rozwoju pulsują, pozostałe są przygaszone.
  for(const link of wheel.links){
    const {from,to}=link,a=pointMap.get(from),b=pointMap.get(to);
    if(!a||!b)continue;
    const state=skillLinkState(link,info);
    const ends={x1:a.x,y1:a.y,x2:b.x,y2:b.y};
    svg.append(svgElement("line",{...ends,"data-from":from,"data-to":to,"data-state":state,
      class:"wheel-link"+(state==="active"?" lit":state==="open"?" open":"")}));
    if(state!=="locked")svg.append(svgElement("line",{...ends,class:"wheel-link-flow"+(state==="open"?" open":""),"aria-hidden":"true"}));
    if(skillLinkMinRank(link)>1){
      const label=svgElement("text",{x:(a.x+b.x)/2,y:(a.y+b.y)/2,class:"wheel-link-rank"+(state==="locked"?"":" met"),
        "text-anchor":"middle","dominant-baseline":"central"});
      label.textContent="≥"+skillLinkMinRank(link);
      svg.append(label);
    }
  }
  const center=svgElement("foreignObject",{x:-100,y:-100,width:200,height:200});
  const medallion=document.createElementNS(htmlNS,"div");
  medallion.className="wheel-medallion";
  const portrait=profile?.medallion||profile?.image;
  if(portrait){
    const art=document.createElementNS(htmlNS,"img");
    Object.assign(art,{src:options.image(portrait),alt:""});
    medallion.append(art);
  }
  // Złota ramka medalionu (assets/ui/medallion_frame.png) przez options.image, aby działała w grze i w Studio.
  const frame=document.createElementNS(htmlNS,"img");
  Object.assign(frame,{src:options.image("ui/medallion_frame.png"),alt:"",className:"wheel-medallion-frame",draggable:false});
  const caption=document.createElementNS(htmlNS,"strong");
  caption.textContent=profile?.name??wheel.name;
  medallion.append(frame,caption);
  center.append(medallion);
  svg.append(center);
  for(const node of wheel.nodes){
    const {rank,max,status,canBuy}=info(node.id);
    const holder=svgElement("foreignObject",{x:node.x-wheelNodeSlot.halfWidth,y:node.y-wheelNodeSlot.halfHeight,
      width:wheelNodeSlot.width,height:wheelNodeSlot.height});
    const slot=document.createElementNS(htmlNS,"div");
    slot.className="wheel-node-slot";
    const button=document.createElementNS(htmlNS,"button");
    button.type="button";
    button.className="wheel-node "+status+(canBuy?" can-buy":"")+(options.selected===node.id?" selected":"");
    button.dataset.node=node.id;
    button.setAttribute("aria-label",node.name+" · "+wheelStatusLabels[status]+(max>1?" · ranga "+rank+" z "+max:""));
    if(node.image){
      const icon=document.createElementNS(htmlNS,"img");
      Object.assign(icon,{src:options.image(node.image),alt:"",draggable:false});
      button.append(icon);
    }else button.textContent=node.icon||"◆";
    button.onfocus=()=>showTooltip(button,node);
    button.onblur=()=>{if(anchor===button){hideTooltip();touched=null}};
    button.onpointerenter=event=>{if(event.pointerType!=="touch")showTooltip(button,node)};
    button.onpointerleave=()=>{if(anchor===button&&touched!==button)hideTooltip()};
    button.onclick=event=>{
      if(event.pointerType==="touch"&&touched!==button){
        touched=button;
        showTooltip(button,node);
        return;
      }
      options.choose?.(node);
    };
    if(options.drag)button.onpointerdown=event=>options.drag(event,node,svg,holder);
    slot.append(button);
    if(max>1){
      const badge=document.createElementNS(htmlNS,"span");
      badge.className="wheel-rank "+status;
      badge.textContent=rank+"/"+max;
      slot.append(badge);
    }
    holder.append(slot);
    svg.append(holder);
  }
  // Przesuwanie tła jednym palcem lub myszą, szczypanie dwoma palcami i kółko myszy zmieniają widok.
  const pointers=new Map();
  let pinch=0;
  const pinchDistance=()=>{const [a,b]=[...pointers.values()];return a&&b?Math.hypot(a.x-b.x,a.y-b.y):0};
  svg.addEventListener("pointerdown",event=>{
    if(event.target.closest?.(".wheel-node")||(event.pointerType==="mouse"&&event.button!==0))return;
    pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
    svg.setPointerCapture?.(event.pointerId);
    pinch=pinchDistance();
    svg.classList.add("panning");
    hideTooltip();
  });
  svg.addEventListener("pointermove",event=>{
    const previous=pointers.get(event.pointerId);
    if(!previous)return;
    const next={x:event.clientX,y:event.clientY};
    if(pointers.size===1){
      const rect=svg.getBoundingClientRect(),scale=2*extent/view.zoom/Math.max(1,Math.min(rect.width,rect.height));
      view.x-=(next.x-previous.x)*scale;
      view.y-=(next.y-previous.y)*scale;
      applyView();
    }
    pointers.set(event.pointerId,next);
    if(pointers.size===2){
      const distance=pinchDistance();
      if(pinch&&distance)zoomBy(distance/pinch);
      pinch=distance;
    }
  });
  const release=event=>{
    pointers.delete(event.pointerId);
    pinch=pinchDistance();
    if(!pointers.size)svg.classList.remove("panning");
  };
  svg.addEventListener("pointerup",release);
  svg.addEventListener("pointercancel",release);
  svg.addEventListener("wheel",event=>{
    event.preventDefault();
    zoomBy(Math.exp(-event.deltaY*.0015),event.clientX,event.clientY);
  },{passive:false});
  const controls=document.createElement("div");
  controls.className="wheel-controls";
  for(const [text,label,action] of [["+","Powiększ koło",()=>zoomBy(1.25)],["−","Pomniejsz koło",()=>zoomBy(.8)],
      ["⤢","Dopasuj koło do okna",()=>{view.zoom=1;view.x=view.y=0;applyView()}]]){
    const button=document.createElement("button");
    Object.assign(button,{type:"button",textContent:text,className:"wheel-control",title:label});
    button.setAttribute("aria-label",label);
    button.onclick=action;
    controls.append(button);
  }
  host.replaceChildren(svg,controls,tooltip);
}
