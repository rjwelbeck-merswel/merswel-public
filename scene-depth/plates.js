"use strict";
const SHAPES={"skyline":[[[0,332],[82,317],[137,297],[192,300],[269,276],[320,273],[359,280],[406,290],[420,281],[430,234],[436,280],[462,281],[469,238],[498,236],[536,252],[565,269],[568,184],[593,159],[633,162],[651,191],[657,290],[680,311],[715,310],[720,249],[742,240],[799,245],[823,258],[853,258],[862,193],[881,187],[929,192],[942,240],[978,242],[1008,247],[1034,264],[1041,152],[1064,107],[1129,119],[1135,175],[1140,236],[1166,225],[1199,222],[1210,296],[1237,294],[1254,266],[1293,263],[1315,270],[1317,201],[1330,181],[1346,163],[1381,167],[1401,198],[1412,267],[1439,281],[1469,275],[1479,199],[1509,181],[1534,196],[1548,274],[1577,281],[1611,265],[1630,272],[1668,278],[1685,227],[1725,216],[1755,233],[1760,306],[1800,316],[1843,325],[1862,276],[1907,262],[1914,264],[1914,822],[0,822]]],"storefronts":[[[0,478],[84,431],[146,417],[185,406],[222,402],[339,401],[377,398],[469,390],[550,388],[681,400],[727,398],[848,401],[962,406],[1085,400],[1165,394],[1267,392],[1395,386],[1470,384],[1519,354],[1572,350],[1639,369],[1720,350],[1765,365],[1811,380],[1850,396],[1914,395],[1914,673],[0,673]]],"street":[[[0,673],[1914,673],[1914,767],[0,767]],[[618,674],[641,659],[666,641],[699,620],[726,609],[767,605],[819,603],[851,605],[833,615],[792,625],[766,647],[759,670]]],"water":[[[1892,767],[1914,753],[1914,822],[1852,822],[1864,804],[1876,782]]],"foreground":[[[0,724],[125,726],[207,740],[284,747],[360,754],[422,747],[466,733],[495,750],[555,719],[604,729],[658,721],[721,741],[785,752],[851,752],[917,770],[986,758],[1058,762],[1111,750],[1189,756],[1268,747],[1320,759],[1410,767],[1476,751],[1559,752],[1629,745],[1680,745],[1744,733],[1776,752],[1840,748],[1893,755],[1914,751],[1914,822],[0,822]],[[0,0],[249,0],[270,13],[242,28],[315,31],[346,54],[369,82],[355,102],[308,110],[350,124],[384,141],[403,169],[370,186],[324,170],[295,173],[274,155],[234,175],[196,189],[180,215],[132,237],[99,267],[87,295],[63,313],[45,345],[0,354]],[[0,451],[37,463],[64,476],[72,502],[50,519],[62,538],[47,574],[28,608],[13,647],[0,653]]],"screens":[[[128,416],[287,416],[288,498],[128,497]],[[911,326],[973,334],[975,369],[910,365]],[[1579,301],[1640,320],[1640,358],[1579,341]],[[1564,384],[1804,431],[1805,505],[1564,492]]]};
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
 const roofURL=URL.createObjectURL(new Blob(["<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"250\" height=\"62\" viewBox=\"0 0 250 62\"><defs><linearGradient id=\"metal\" x2=\"0\" y2=\"1\" gradientUnits=\"objectBoundingBox\"><stop stop-color=\"#fff1be\"/><stop offset=\".47\" stop-color=\"#d3a457\"/><stop offset=\"1\" stop-color=\"#c48e4a\"/></linearGradient></defs><path fill=\"url(#metal)\" transform=\"translate(10 10) scale(1.28)\" d=\"M1 5Q5 6 10 3L17.7 20 25 3Q30 5 34 3Q31 6 31 9V25Q31 29 34 28Q31 31 24 29Q26 27 26 24V11L18 28H15L7 11V24Q7 28 11 28Q8 31 1 29Q4 27 4 24V10Q4 7 1 5Z\"/><text font-family=\"Georgia,serif\" font-size=\"49\" font-weight=\"700\" x=\"55\" y=\"49\" fill=\"#ebcb90\">erswel</text><path d=\"M17 56h193\" stroke=\"#a67c52\" stroke-opacity=\".53\"/></svg>"],{type:"image/svg+xml"}));
 try{const sign=await decode(roofURL),width=w*.143,height=width*62/250,x=w*.518-width/2,y=h*.486-height;
  for(const c of [mc,contexts[2]]){c.save();c.filter="drop-shadow(0 1px 2px #120906)";c.drawImage(sign,x,y,width,height);c.restore();}
 }finally{URL.revokeObjectURL(roofURL);}
 const GROUPS=[
  ["background","Background","Sky and moon, city skyline, and the skyline projection surfaces."],
  ["middle-ground","Middle ground","The Studio, Build, Shop, and Play block, the rooftop Merswel name, the walkway, plaza, corner storefront, and parked cars."],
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
 window.depthReview={sourceMatch,groupMatch,groups:GROUPS.map(m=>m[0]),roadGuide:{x0:0,x1:w-1,y:713},parkingGuide:{x:692,fromY:713,toY:609},dimensions:[w,h],counts:Object.fromEntries(META.map((m,i)=>[m[0],counts[i]])),exportPlate:key=>entryFor(key)?.plate.toDataURL("image/png")};
}
init().catch(err=>{note.textContent="The layer review could not load. The approved homepage still is unchanged.";console.error(err);});
