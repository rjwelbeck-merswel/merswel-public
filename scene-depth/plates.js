"use strict";
const canvas=document.querySelector('#scene');
const ctx=canvas.getContext('2d',{willReadFrequently:true});
const source=new Image();
const page=document.querySelector('#controls');
const title=document.querySelector('#layer-name'),note=document.querySelector('#layer-note'),save=document.querySelector('#export');
const layers={
 background:['Background: city and sky','Sky, moon and skyline, up to the storefront block.'],
 middle:['Middle ground: Merswel block','The storefronts, parking, sidewalk and road.'],
 foreground:['Foreground: waterfront','The pond, water reflections and planted bank, plus the near branches at left.']
};
const roof=[[0,307],[75,321],[110,343],[200,347],[285,342],[305,351],[370,348],[477,344],[571,345],[665,343],[806,345],[916,340],[1030,343],[1170,337],[1248,338],[1307,316],[1361,304],[1422,312],[1468,333],[1526,344],[1574,349],[1630,367],[1672,365]];
const bank=[[0,636],[66,634],[119,644],[185,645],[264,645],[323,650],[373,649],[430,653],[521,652],[584,648],[635,635],[681,639],[733,644],[810,645],[918,643],[979,637],[1027,638],[1123,633],[1229,636],[1300,639],[1332,626],[1388,628],[1460,638],[1532,642],[1598,633],[1672,634]];
const tree=[[0,0],[229,0],[224,17],[265,26],[291,46],[314,59],[298,78],[321,97],[349,118],[360,139],[335,155],[296,139],[280,150],[257,145],[217,154],[189,177],[168,186],[147,205],[111,229],[90,252],[72,277],[57,294],[39,303],[28,337],[0,350]];
let current='all',images={};const keys=Object.keys(layers);
const render=(key)=>{current=key;ctx.clearRect(0,0,canvas.width,canvas.height);if(key==='all'){for(const k of keys)ctx.drawImage(images[k],0,0);}
else ctx.drawImage(images[key],0,0);title.textContent=key==='all'?'Reassembled waterfront scene':layers[key][0];note.textContent=key==='all'?'Three registered cuts from the same still. Isolate a layer to inspect or export it.':layers[key][1];save.disabled=key==='all';for(const b of page.children)b.setAttribute('aria-pressed',b.dataset.layer===key?'true':'false');};
const bitmap=(poly)=>{const c=document.createElement('canvas');c.width=canvas.width;c.height=canvas.height;const x=c.getContext('2d');x.beginPath();poly.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));x.closePath();x.fill();return x.getImageData(0,0,c.width,c.height).data};
source.onload=()=>{
 const {width:w,height:h}=canvas;ctx.drawImage(source,0,0,w,h);const ref=ctx.getImageData(0,0,w,h).data;
 const backdrop=bitmap([...roof,[w,0],[0,0]]),water=bitmap([...bank,[w,h],[0,h]]),branches=bitmap(tree);
 const buffers=keys.map(()=>ctx.createImageData(w,h));
 for(let i=0;i<ref.length;i+=4){const layer=water[i+3]>=128||branches[i+3]>=128?2:backdrop[i+3]>=128?0:1;const pixels=buffers[layer].data;pixels[i]=ref[i];pixels[i+1]=ref[i+1];pixels[i+2]=ref[i+2];pixels[i+3]=255}
 keys.forEach((k,i)=>{const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').putImageData(buffers[i],0,0);images[k]=c});
 for(const k of ['all',...keys]){const b=document.createElement('button');b.type='button';b.dataset.layer=k;b.textContent=k==='all'?'All layers':k[0].toUpperCase()+k.slice(1);b.addEventListener('click',()=>render(k));page.append(b)}
 render('all');const result=ctx.getImageData(0,0,w,h).data;canvas.dataset.reassembled=result.every((v,i)=>ref[i]===v)?'exact':'different';
};
source.onerror=()=>{note.textContent='The waterfront artwork could not be loaded. Refresh to try again.'};
save.onclick=()=>{if(current==='all')return;const filename='merswel-waterfront-'+current+'.png';canvas.toBlob(blob=>{if(!blob)return;const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=filename;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000)},'image/png')};
const priorView=new URLSearchParams(location.search).get('look')==='before';
const versionLink=document.querySelector('[data-version-link]');
if(versionLink){
  versionLink.href=priorView?'/scene-depth/':'/scene-depth/?look=before';
  versionLink.textContent=priorView?'View the material pass':'View before the material pass';
}
const beforeDoors=new URLSearchParams(location.search).get('look')==='materials';
const doorLink=document.querySelector('[data-door-link]');
if(doorLink&&beforeDoors){doorLink.href='/scene-depth/';doorLink.textContent='View doorway polish'}
source.src=priorView?'/merswel-waterfront-lite.webp':beforeDoors?'/merswel-waterfront-materials.webp':'/merswel-waterfront-entrances.webp';
