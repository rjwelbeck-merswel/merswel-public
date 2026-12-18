"use strict";
const source = {
  wide: {
    src: "/merswel-texture-polish-wide.webp",
    w: 1448, h: 1086,
    roof: [[0,477],[68,477],[70,472],[94,472],[94,481],[1103,481],[1114,473],[1147,458],[1176,440],[1198,443],[1377,484],[1448,492]],
    curb: [[0,686],[256,686],[522,686],[780,684],[1050,684],[1448,683]],
    topLeaves: [[0,0],[0,286],[91,286],[185,275],[234,183],[328,131],[493,116],[755,103],[770,0]],
    leftLeaves: [[0,852],[24,831],[42,684],[46,592],[57,548],[40,515],[0,500]],
    rightLeaves: [[1448,433],[1418,445],[1384,490],[1381,543],[1403,589],[1448,604]]
  },
  phone: {
    src: "/merswel-texture-polish-phone.webp",
    w: 1024, h: 1820,
    roof: [[0,685],[18,685],[30,679],[50,684],[168,684],[188,690],[346,689],[365,683],[660,683],[683,680],[804,679],[811,660],[840,655],[864,660],[1024,704]],
    curb: [[0,911],[190,909],[342,908],[681,907],[1024,906]],
    topLeaves: [[0,693],[27,680],[45,628],[55,576],[90,548],[176,531],[142,437],[107,373],[50,360],[0,335]],
    leftLeaves: [[0,867],[24,838],[38,768],[31,678],[0,660]],
    rightLeaves: [[1024,694],[992,704],[985,755],[993,794],[1024,839]]
  }
};
const names = { all:"All layers", background:"Background", middle:"Middle ground", foreground:"Foreground" };
const notes = {
  all:"The three layers stack back into the current artwork without moving the frame.",
  background:"Night sky, moon, towers, and the distant city behind Merswel.",
  middle:"Merswel HQ, Studio, Build, Shop, and Arcade, with their walkway, driveway, and parked cars.",
  foreground:"Street, close trees and branches, shoreline planting, water and reflections."
};
const layers = ["background","middle","foreground"];
const cache = {};
const out = document.getElementById("scene");
const ctl = document.getElementById("controls");
const exportButton = document.getElementById("export");
let mode = matchMedia("(max-width: 600px)").matches ? "phone" : "wide";
let view = "all", sequence = 0;
const makeCanvas = (w,h) => Object.assign(document.createElement("canvas"),{width:w,height:h});
const edge = (pts,x) => {
  let j = 1;
  while(j < pts.length - 1 && x > pts[j][0]) j++;
  const [a, b] = [pts[j-1],pts[j]];
  return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]);
};
const inside = (poly,x,y) => {
  let hit = false;
  for(let j=poly.length-1,i=0;i<poly.length;j=i++){
    const [ax,ay]=poly[i], [bx,by]=poly[j];
    if ((ay>y)!==(by>y) && x<(bx-ax)*(y-ay)/(by-ay)+ax) hit=!hit;
  }
  return hit;
};
async function build(key) {
  const cfg=source[key], {w,h}=cfg, pic=new Image();
  pic.src=cfg.src;
  await pic.decode();
  if(pic.naturalWidth!==w || pic.naturalHeight!==h) throw new Error("Artwork size changed");
  const original=makeCanvas(w,h), c=original.getContext("2d",{willReadFrequently:true});
  c.drawImage(pic,0,0);
  const originalPixels=c.getImageData(0,0,w,h);
  const raw=originalPixels.data, boards=layers.map(()=>makeCanvas(w,h));
  const contexts=boards.map(el=>el.getContext("2d",{willReadFrequently:true}));
  const pixels=contexts.map(g=>g.createImageData(w,h));
  const bounds=Array.from({length:w},(_,x)=>[edge(cfg.roof,x),edge(cfg.curb,x)]);
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){
    const i=(y*w+x)*4, [roof,curb]=bounds[x];
    let group=y>=curb?2:y>=roof?1:0;
    if(group!==2){
      const [r,g,b]=[raw[i],raw[i+1],raw[i+2]];
      const canopy=key==="wide" ? x<770 && y<286 : x<176 && y>334 && y<693;
      const flank=(x<92 && y>485)||(x>w-79 && y>(key==="wide"?432:693));
      // Trace the near-tree silhouette, then reject sky and distant dark edges by colour.
      const warm=r>b+7 && g>b+4 && r+g>39 && g>=r*.49;
      const darkBark=canopy && r>b+3 && g>=b-3 && r+g>23;
      if((warm||darkBark) && ((canopy&&inside(cfg.topLeaves,x,y)) ||
          (flank&&(inside(cfg.leftLeaves,x,y)||inside(cfg.rightLeaves,x,y))))) group=2;
    }
    const target=pixels[group].data;
    target[i]=raw[i];target[i+1]=raw[i+1];target[i+2]=raw[i+2];target[i+3]=255;
  }
  contexts.forEach((g,i)=>g.putImageData(pixels[i],0,0));
  return {w,h,boards};
}
async function paint(){
  const call=++sequence, key=mode, choice=view;
  exportButton.disabled=true;
  out.dataset.ready="false";
  document.getElementById("layer-name").textContent=names[choice];
  document.getElementById("layer-note").textContent="Preparing the selected frame…";
  for(const b of document.querySelectorAll("button[data-crop],button[data-view]"))
    b.setAttribute("aria-pressed",String(b.dataset.crop===key||b.dataset.view===choice));
  try{
    const {w,h,boards}=await(cache[key]??=build(key));
    if(call!==sequence)return;
    out.width=w;out.height=h;out.dataset.crop=key;
    const ctx=out.getContext("2d");
    if(choice==="all")boards.forEach(board=>ctx.drawImage(board,0,0));
    else ctx.drawImage(boards[layers.indexOf(choice)],0,0);
    out.setAttribute("aria-label",names[choice]+" of the final Merswel "+key+" frame");
    document.getElementById("layer-note").textContent=notes[choice];
    exportButton.disabled=choice==="all";
    out.dataset.ready="true";
  }catch(err){
    delete cache[key];
    if(call===sequence)document.getElementById("layer-note").textContent="The artwork could not load. Choose a frame to retry.";
  }
}
document.getElementById("framing").addEventListener("click",e=>{
  const b=e.target.closest("button[data-crop]");
  if(b){mode=b.dataset.crop;paint();}
});
ctl.addEventListener("click",e=>{
  const b=e.target.closest("button[data-view]");
  if(b){view=b.dataset.view;paint();}
});
exportButton.addEventListener("click",()=>{
  if(exportButton.disabled)return;
  const name="merswel-final-"+mode+"-"+view+".png";
  out.toBlob(blob=>{
    if(!blob)return;
    const a=document.createElement("a"),url=URL.createObjectURL(blob);
    a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),15000);
  },"image/png");
});
paint();
