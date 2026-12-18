"use strict";
const SHAPES={"skyline":[[[0,330],[105,302],[182,308],[267,283],[319,284],[349,266],[394,269],[408,256],[437,258],[464,266],[471,252],[508,262],[549,256],[553,247],[581,247],[590,275],[604,276],[608,173],[672,148],[674,305],[707,322],[712,212],[787,207],[807,228],[856,241],[867,177],[900,166],[936,171],[951,204],[987,207],[1032,219],[1041,149],[1055,118],[1067,82],[1084,73],[1100,66],[1117,69],[1129,82],[1147,109],[1151,199],[1166,215],[1175,281],[1204,336],[1228,327],[1234,232],[1272,226],[1317,232],[1323,195],[1349,173],[1352,124],[1357,124],[1362,162],[1380,163],[1381,122],[1385,122],[1391,172],[1413,183],[1421,284],[1442,282],[1457,242],[1478,249],[1495,196],[1519,181],[1549,190],[1564,251],[1598,240],[1604,221],[1710,211],[1715,290],[1731,294],[1753,347],[1770,352],[1777,332],[1813,337],[1816,282],[1875,272],[1909,301],[1914,304],[1914,822],[0,822]]],"storefronts":[[[0,478],[84,431],[146,417],[185,406],[222,402],[339,401],[377,398],[469,390],[550,388],[681,400],[727,398],[848,401],[962,406],[1085,400],[1165,394],[1267,392],[1395,386],[1470,384],[1519,354],[1572,350],[1639,369],[1720,350],[1765,365],[1811,380],[1850,396],[1914,395],[1914,655],[0,655]]],"street":[[[0,655],[1914,655],[1914,720],[0,720]],[[708,656],[721,638],[747,623],[785,611],[807,606],[842,605],[874,604],[907,604],[891,611],[862,617],[836,622],[820,630],[808,640],[814,651],[827,658]]],"water":[[[1855,720],[1914,720],[1914,779],[1893,772],[1881,761],[1866,748]]],"foreground":[[[0,720],[1914,720],[1914,822],[0,822]],[[0,180],[27,178],[44,184],[53,177],[72,188],[93,195],[113,176],[137,172],[154,185],[148,204],[175,217],[173,229],[157,237],[196,229],[209,249],[189,264],[178,300],[184,318],[166,344],[152,356],[132,388],[113,401],[106,426],[107,449],[92,467],[108,480],[92,516],[70,535],[42,590],[18,612],[0,631]],[[0,637],[12,637],[26,648],[45,651],[50,665],[40,675],[34,696],[22,720],[0,720]]],"screens":[[[190,404],[318,414],[318,494],[190,493]],[[905,333],[964,345],[964,378],[905,370]],[[1573,303],[1630,321],[1630,357],[1573,345]],[[1573,382],[1766,428],[1765,504],[1574,493]]]};
const GOLD="<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 300 145\" preserveAspectRatio=\"none\" focusable=\"false\" aria-hidden=\"true\"><defs>\n<linearGradient id=\"skyline-feature-fill\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop stop-color=\"#1a0d08\" stop-opacity=\".66\"/><stop offset=\".63\" stop-color=\"#48250e\" stop-opacity=\".83\"/><stop offset=\"1\" stop-color=\"#1b0e0a\" stop-opacity=\".73\"/></linearGradient>\n<linearGradient id=\"skyline-feature-gold\"><stop stop-color=\"#d19a44\" stop-opacity=\".18\"/><stop offset=\".47\" stop-color=\"#ffd88d\"/><stop offset=\"1\" stop-color=\"#e6a74e\" stop-opacity=\".44\"/></linearGradient>\n<pattern id=\"skyline-feature-lines\" width=\"3\" height=\"5\" patternUnits=\"userSpaceOnUse\"><path d=\"M0 4.5h3\" stroke=\"#ffdd92\" stroke-opacity=\".2\" stroke-width=\".56\"/></pattern>\n<clipPath id=\"skyline-feature-clip\"><path d=\"M2 19 297 3 297 123 2 142Z\"/></clipPath>\n</defs><path d=\"M2 19 297 3 297 123 2 142Z\" fill=\"url(#skyline-feature-fill)\" stroke=\"#ffdc95\" stroke-width=\"2\"/>\n<g clip-path=\"url(#skyline-feature-clip)\"><path d=\"M-18 126C49 117 76 96 128 74S227 64 320 3m-338 128C49 119 76 105 128 84S227 70 320 19m-338 120C49 123 76 115 128 94S227 77 320 35m-338 108C49 126 76 124 128 103S227 83 320 51\" stroke=\"url(#skyline-feature-gold)\" stroke-width=\"1.5\" fill=\"none\"/><path d=\"M2 19 297 3 297 123 2 142Z\" fill=\"url(#skyline-feature-lines)\"/></g></svg>";
const META=[
 ["sky","Sky","Open sky and moon. This is a static plane; no effect has been baked into it."],
 ["skyline","Background skyline","The distant building silhouette and window lights, separated from the foreground architecture."],
 ["storefronts","Middle ground · storefronts","The plaza, storefronts, signs’ supporting buildings, sidewalk, and parked cars."],
 ["street","Street","The straight two-lane foreground and the small driveway curving into the lot by Build. The boulevard centerline stays horizontal."],
 ["water","Canal water","Only the visible canal and its existing photo reflections. No gradient, animation, or simulated water."],
 ["foreground","Foreground","The nearer foliage, rocks, and dark grass that obscure portions of the road and city."],
 ["screens","Projection surfaces","The existing colored screen artwork and the static gold skyline sign. No ripple or glow animation."]
];
const canvas=document.getElementById("scene"), out=canvas.getContext("2d",{willReadFrequently:true});
const controls=document.getElementById("controls"), label=document.getElementById("layer-name"), note=document.getElementById("layer-note"), save=document.getElementById("export");
const create=(w,h)=>{const c=document.createElement("canvas");c.width=w;c.height=h;return c;};
const decode=async(src)=>{const i=new Image();i.src=src;await i.decode();return i;};
const fillPath=(ctx,points)=>{ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill();};
async function init(){
 const photo=await decode("/merswel-storefront-walkway.png"),w=photo.naturalWidth,h=photo.naturalHeight;
 if(w!==1913||h!==822)throw Error("The approved master no longer matches the registered layers.");
 canvas.width=w;canvas.height=h;
 const master=create(w,h), mc=master.getContext("2d",{willReadFrequently:true});
 mc.drawImage(photo,0,0);
 const pixels=mc.getImageData(0,0,w,h).data;
 const owners=new Uint8Array(w*h), masks=create(w,h), ctx=masks.getContext("2d",{willReadFrequently:true});
 for(const key of ["skyline","storefronts","street","screens","foreground","water"]){
  ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,w,h);ctx.scale(w/1914,1);ctx.fillStyle="#fff";
  for(const shape of SHAPES[key])fillPath(ctx,shape);
  const map=ctx.getImageData(0,0,w,h).data, id=META.findIndex(x=>x[0]===key);
  for(let i=0;i<owners.length;i++)if(map[i*4+3]>=128)owners[i]=id;
 }
 const counts=Array.from({length:META.length},()=>0);
 for(const id of owners)counts[id]++;
 if(counts.some(c=>c===0))throw Error("A depth layer is empty.");
 const sheets=META.map(()=>create(w,h));
 const contexts=sheets.map(s=>s.getContext("2d"));
 for(let id=0;id<META.length;id++){
  const sheet=contexts[id].createImageData(w,h);
  for(let i=0;i<owners.length;i++)if(owners[i]===id){const v=i*4;sheet.data[v]=pixels[v];sheet.data[v+1]=pixels[v+1];sheet.data[v+2]=pixels[v+2];sheet.data[v+3]=255;}
  contexts[id].putImageData(sheet,0,0);
 }
 const rawComposite=create(w,h),rc=rawComposite.getContext("2d",{willReadFrequently:true});
 sheets.forEach(s=>rc.drawImage(s,0,0));
 const bytes=rc.getImageData(0,0,w,h).data;
 let sourceMatch=true;
 for(let i=0;i<pixels.length;i++)if(bytes[i]!==pixels[i]){sourceMatch=false;break;}
 if(!sourceMatch)throw Error("Recomposited pixels differ from the approved still.");
 const goldURL=URL.createObjectURL(new Blob([GOLD],{type:"image/svg+xml"}));
 try{
  const gold=await decode(goldURL),x=w*.5945,y=h*.261,wg=w*.137,hg=h*.15;
  for(const c of [mc,contexts[6]]){
   c.save();
   c.filter="drop-shadow(0 0 6px #eeb04e87) drop-shadow(0 0 13px #a15e2c65)";
   c.drawImage(gold,x,y,wg,hg);
   c.restore();
  }
 }finally{URL.revokeObjectURL(goldURL);}
 const GROUPS=[
  ["background","Background","Sky and moon, city skyline, and the skyline projection surfaces."],
  ["middle-ground","Middle ground","The Studio, Build, Shop, and Play block, plus its pedestrian walkway, plaza, corner storefront, and parked cars."],
  ["foreground-group","Foreground","The straight road and curved driveway, the near trees and leaves, and the separate canal edge."]
 ];
 const sceneGroups=GROUPS.map(()=>create(w,h)), backdrop=sceneGroups[0].getContext("2d"), middle=sceneGroups[1].getContext("2d"), near=sceneGroups[2].getContext("2d");
 backdrop.drawImage(sheets[0],0,0);backdrop.drawImage(sheets[1],0,0);
 middle.drawImage(sheets[2],0,0);
 for(const index of [3,4,5])near.drawImage(sheets[index],0,0);
 // Assign projections at the distance of their building. These splits are outside the actual graphics.
 const splitX=Math.round(w*1550/1914),leftX=Math.round(w*800/1914),splitY=375;
 const copy=(ctx,x,y,ww,hh)=>ctx.drawImage(sheets[6],x,y,ww,hh,x,y,ww,hh);
 copy(backdrop,leftX,0,splitX-leftX,h);
 copy(backdrop,splitX,0,w-splitX,splitY);
 copy(middle,0,0,leftX,h);
 copy(middle,splitX,splitY,w-splitX,h-splitY);
 const recheck=create(w,h), rr=recheck.getContext("2d",{willReadFrequently:true});
 sceneGroups.forEach(g=>rr.drawImage(g,0,0));
 rc.clearRect(0,0,w,h);sheets.forEach(s=>rc.drawImage(s,0,0));
 const grouped=rr.getImageData(0,0,w,h).data, ref=rc.getImageData(0,0,w,h).data;
 let groupMatch=true;
 for(let k=0;k<grouped.length;k++)if(grouped[k]!==ref[k]){groupMatch=false;break;}
 if(!groupMatch)throw Error("The grouped plates do not match the approved composition.");
 const actions=[["all","All groups"],["reference","Approved still"],...GROUPS.map(m=>[m[0],m[1]])];
 const fineControls=document.getElementById("fine-controls");
 const entries=new Map([...META.map((m,i)=>[m[0],{info:m,plate:sheets[i]}]),...GROUPS.map((m,i)=>[m[0],{info:m,plate:sceneGroups[i]}])]);
 function entryFor(key){
  // The old 'foreground' key remains the individual foliage layer.
  return entries.get(key);
 }
 let current="all";
 function render(key){
  current=key;
  out.clearRect(0,0,w,h);
  if(key==="reference")out.drawImage(master,0,0);
  else if(key==="all")sceneGroups.forEach(s=>out.drawImage(s,0,0));
  else out.drawImage(entryFor(key).plate,0,0);
  const info=entryFor(key)?.info;
  label.textContent=info?info[1]:(key==="reference"?"Approved still":"Reassembled scene");
  note.textContent=info?info[2]:(key==="reference"?"Static reference for the latest approved look.":"Background, Middle ground, and Foreground reassemble into the exact still. Individual layers remain available.");
  canvas.setAttribute("aria-label",label.textContent);
  for(const b of document.querySelectorAll("#controls button,#fine-controls button"))b.setAttribute("aria-pressed",String(b.dataset.layer===key));
  save.disabled=!info;
 }
 function addButton(parent,key,text){
  const b=document.createElement("button");b.type="button";b.dataset.layer=key;b.textContent=text;b.addEventListener("click",()=>render(key));parent.append(b);
 }
 for(const [key,text] of actions)addButton(controls,key,text);
 for(const [key,text] of META)addButton(fineControls,key,key==="foreground"?"Trees and foliage":text);
 save.addEventListener("click",()=>{
  const entry=entryFor(current);if(!entry)return;
  const key=current;
  entry.plate.toBlob(blob=>{
   if(!blob)return;
   const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="merswel-"+key+"-"+w+"x"+h+".png";a.click();
   setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  },"image/png");
 });
 render("all");
 window.depthReview={sourceMatch,groupMatch,groups:GROUPS.map(m=>m[0]),roadGuide:{x0:0,x1:w-1,y:686},parkingGuide:{x:768,fromY:686,toY:601},dimensions:[w,h],counts:Object.fromEntries(META.map((m,i)=>[m[0],counts[i]])),exportPlate:key=>entryFor(key)?.plate.toDataURL("image/png")};
}
init().catch(err=>{note.textContent="The layer review could not load. The approved homepage still is unchanged.";console.error(err);});
