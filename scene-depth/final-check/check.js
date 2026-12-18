"use strict";
const panel=document.getElementById('preview'), ctx=panel.getContext('2d'), notice=document.getElementById('view');
const refs={after:'/merswel-final-realism.webp',before:'/merswel-full-frame.webp'};
const zones={all:[0,0,1448,1086,'Whole frame'],hq:[42,510,246,190,'HQ walkway'],studio:[240,510,294,182,'Studio terrace'],towers:[390,256,777,218,'Skyline']};
let shot='after',zone='all',latest=0;
const images={};
const fetchPicture=(key)=>images[key]??=new Promise((yes,no)=>{const i=new Image();i.onload=()=>yes(i);i.onerror=no;i.src=refs[key]});
async function paint(){const version=++latest;try{const art=await fetchPicture(shot);if(version!==latest)return;const [x,y,w,h,name]=zones[zone];panel.width=zone==='all'?w:Math.min(1150,w*2);panel.height=Math.round(panel.width*h/w);ctx.drawImage(art,x,y,w,h,0,0,panel.width,panel.height);notice.textContent=name+' · '+(shot==='after'?'Refined':'Before');panel.dataset.ready='true';}catch(e){if(version===latest)notice.textContent='Could not load this still. Refresh to try again.'}}
for(const b of document.querySelectorAll('[data-shot],[data-zone]'))b.onclick=()=>{if(b.dataset.shot)shot=b.dataset.shot;if(b.dataset.zone)zone=b.dataset.zone;for(const c of document.querySelectorAll('[data-shot],[data-zone]'))c.setAttribute('aria-pressed',String(c.dataset.shot===shot||c.dataset.zone===zone));paint()};
paint();
