"use strict";
const SHAPES={"skyline":[[[0,330],[105,302],[182,308],[267,283],[319,284],[349,266],[394,269],[408,256],[437,258],[464,266],[471,252],[508,262],[549,256],[553,247],[581,247],[590,275],[604,276],[608,173],[672,148],[674,305],[707,322],[712,212],[787,207],[807,228],[856,241],[867,177],[900,166],[936,171],[951,204],[987,207],[1032,219],[1041,149],[1055,118],[1067,82],[1084,73],[1100,66],[1117,69],[1129,82],[1147,109],[1151,199],[1166,215],[1175,281],[1204,336],[1228,327],[1234,232],[1272,226],[1317,232],[1323,195],[1349,173],[1352,124],[1357,124],[1362,162],[1380,163],[1381,122],[1385,122],[1391,172],[1413,183],[1421,284],[1442,282],[1457,242],[1478,249],[1495,196],[1519,181],[1549,190],[1564,251],[1598,240],[1604,221],[1710,211],[1715,290],[1731,294],[1753,347],[1770,352],[1777,332],[1813,337],[1816,282],[1875,272],[1909,301],[1914,304],[1914,822],[0,822]]],"storefronts":[[[0,478],[84,431],[146,417],[185,406],[222,402],[339,401],[377,398],[469,390],[550,388],[681,400],[727,398],[848,401],[962,406],[1085,400],[1165,394],[1267,392],[1395,386],[1470,384],[1519,354],[1572,350],[1639,369],[1720,350],[1765,365],[1811,380],[1850,396],[1914,395],[1914,577],[1850,581],[1760,584],[1654,606],[1557,627],[1491,636],[1400,646],[1340,656],[1270,664],[1174,672],[1048,663],[946,665],[882,661],[833,649],[786,642],[730,639],[695,633],[624,643],[510,652],[405,651],[321,644],[209,653],[118,663],[0,660]]],"street":[[[0,660],[118,663],[209,653],[321,644],[405,651],[510,652],[624,643],[695,633],[730,639],[786,642],[833,649],[882,661],[946,665],[1048,663],[1174,672],[1270,664],[1340,656],[1400,646],[1491,636],[1557,627],[1654,606],[1760,584],[1850,581],[1914,577],[1914,822],[0,822]]],"water":[[[1914,642],[1887,655],[1873,665],[1859,679],[1844,697],[1827,725],[1824,752],[1805,780],[1799,822],[1914,822]]],"foreground":[[[0,634],[36,645],[58,655],[91,658],[135,675],[174,677],[228,669],[265,677],[309,650],[332,671],[389,686],[431,673],[479,680],[519,692],[556,675],[598,678],[655,683],[710,685],[754,705],[795,712],[834,722],[874,705],[919,719],[971,709],[1020,720],[1068,723],[1129,726],[1170,715],[1214,718],[1252,686],[1285,695],[1319,701],[1358,683],[1398,682],[1437,693],[1461,704],[1494,699],[1536,704],[1554,683],[1598,690],[1629,688],[1657,679],[1690,671],[1728,663],[1760,663],[1792,668],[1814,687],[1824,712],[1820,725],[1832,754],[1830,779],[1850,793],[1866,822],[0,822]],[[0,180],[27,178],[44,184],[53,177],[72,188],[93,195],[113,176],[137,172],[154,185],[148,204],[175,217],[173,229],[157,237],[196,229],[209,249],[189,264],[178,300],[184,318],[166,344],[152,356],[132,388],[113,401],[106,426],[107,449],[92,467],[108,480],[92,516],[70,535],[42,590],[18,612],[0,631]]],"screens":[[[190,404],[318,414],[318,494],[190,493]],[[905,333],[964,345],[964,378],[905,370]],[[1573,303],[1630,321],[1630,357],[1573,345]],[[1573,382],[1766,428],[1765,504],[1574,493]]]};
const GOLD="<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 300 145\" preserveAspectRatio=\"none\" focusable=\"false\" aria-hidden=\"true\"><defs>\n<linearGradient id=\"skyline-feature-fill\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop stop-color=\"#1a0d08\" stop-opacity=\".66\"/><stop offset=\".63\" stop-color=\"#48250e\" stop-opacity=\".83\"/><stop offset=\"1\" stop-color=\"#1b0e0a\" stop-opacity=\".73\"/></linearGradient>\n<linearGradient id=\"skyline-feature-gold\"><stop stop-color=\"#d19a44\" stop-opacity=\".18\"/><stop offset=\".47\" stop-color=\"#ffd88d\"/><stop offset=\"1\" stop-color=\"#e6a74e\" stop-opacity=\".44\"/></linearGradient>\n<pattern id=\"skyline-feature-lines\" width=\"3\" height=\"5\" patternUnits=\"userSpaceOnUse\"><path d=\"M0 4.5h3\" stroke=\"#ffdd92\" stroke-opacity=\".2\" stroke-width=\".56\"/></pattern>\n<clipPath id=\"skyline-feature-clip\"><path d=\"M2 19 297 3 297 123 2 142Z\"/></clipPath>\n</defs><path d=\"M2 19 297 3 297 123 2 142Z\" fill=\"url(#skyline-feature-fill)\" stroke=\"#ffdc95\" stroke-width=\"2\"/>\n<g clip-path=\"url(#skyline-feature-clip)\"><path d=\"M-18 126C49 117 76 96 128 74S227 64 320 3m-338 128C49 119 76 105 128 84S227 70 320 19m-338 120C49 123 76 115 128 94S227 77 320 35m-338 108C49 126 76 124 128 103S227 83 320 51\" stroke=\"url(#skyline-feature-gold)\" stroke-width=\"1.5\" fill=\"none\"/><path d=\"M2 19 297 3 297 123 2 142Z\" fill=\"url(#skyline-feature-lines)\"/></g></svg>";
const META=[
 ["sky","Sky","Open sky and moon. This is a static plane; no effect has been baked into it."],
 ["skyline","Background skyline","The distant building silhouette and window lights, separated from the foreground architecture."],
 ["storefronts","Middle ground · storefronts","The plaza, storefronts, signs’ supporting buildings, sidewalk, and parked cars."],
 ["street","Street","The visible road surface and its baked lighting. The still does not contain moving traffic."],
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
 const photo=await decode("/merswel-distinct-fronts.png"),w=photo.naturalWidth,h=photo.naturalHeight;
 if(w!==1913||h!==822)throw Error("The approved master no longer matches the registered layers.");
 canvas.width=w;canvas.height=h;
 const master=create(w,h), mc=master.getContext("2d",{willReadFrequently:true});
 mc.drawImage(photo,0,0);
 const pixels=mc.getImageData(0,0,w,h).data;
 const owners=new Uint8Array(w*h), masks=create(w,h), ctx=masks.getContext("2d",{willReadFrequently:true});
 for(const key of ["skyline","storefronts","street","water","screens","foreground"]){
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
 const actions=[["all","All layers"],["reference","Approved still"],...META.map(m=>[m[0],m[1]])];
 let current="all";
 function render(key){
  current=key;
  out.clearRect(0,0,w,h);
  if(key==="reference")out.drawImage(master,0,0);
  else if(key==="all")sheets.forEach(s=>out.drawImage(s,0,0));
  else out.drawImage(sheets[META.findIndex(m=>m[0]===key)],0,0);
  const info=META.find(m=>m[0]===key);
  label.textContent=info?info[1]:(key==="reference"?"Approved still":"Reassembled scene");
  note.textContent=info?info[2]:(key==="reference"?"Static reference for the latest approved look.":"All seven layers stacked in their original positions. The original photo pixels match the approved still.");
  canvas.setAttribute("aria-label",label.textContent);
  for(const b of controls.querySelectorAll("button"))b.setAttribute("aria-pressed",String(b.dataset.layer===key));
  save.disabled=!info;
 }
 for(const [key,text] of actions){
  const b=document.createElement("button");b.type="button";b.dataset.layer=key;b.textContent=text;b.addEventListener("click",()=>render(key));controls.append(b);
 }
 save.addEventListener("click",()=>{
  const index=META.findIndex(m=>m[0]===current);if(index<0)return;
  const key=current;
  sheets[index].toBlob(blob=>{
   if(!blob)return;
   const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="merswel-"+key+"-"+w+"x"+h+".png";a.click();
   setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  },"image/png");
 });
 render("all");
 window.depthReview={sourceMatch,dimensions:[w,h],counts:Object.fromEntries(META.map((m,i)=>[m[0],counts[i]])),exportPlate:key=>sheets[META.findIndex(m=>m[0]===key)]?.toDataURL("image/png")};
}
init().catch(err=>{note.textContent="The layer review could not load. The approved homepage still is unchanged.";console.error(err);});
