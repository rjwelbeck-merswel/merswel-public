"use strict";
(() => {
 const stage=document.querySelector("[data-guest-room]");
 if(!stage)return;
 const panels=new Map([...stage.querySelectorAll("[data-room-panel]")].map(panel=>[panel.dataset.roomPanel,panel]));
 const order={"/watch/":-1,"/":0,"/play/":1};
 const titles={"/watch/":"QLOK Studios · Merswel","/":"Merswel","/play/":"Play · Merswel"};
 const motion=matchMedia("(prefers-reduced-motion: reduce)");
 const key=path=>path==="/"?path:path.replace(/\/$/,"")+"/";
 let active=key(location.pathname), flight=[], sequence=0;
 const initial=panels.get(active);
 if(!initial || !history.pushState)return;
 const scrolls=new Map();
 const setting=kind=>{try{return localStorage.getItem("merswel-app-"+kind+"-v1")!=="off";}catch{return true;}};
 const air=new Audio("/spatial-air.mp3");air.preload="none";air.volume=.3;
 function display(next,{push=false,gesture=false,hash=""}={}){
  if(next===active||!panels.has(next))return;
  const from=active,old=panels.get(from),incoming=panels.get(next);
  if(push){try{history.pushState(null,"",next+hash);}catch{location.assign(next+hash);return;}}
  scrolls.set(from,window.scrollY);
  const id=++sequence;
  flight.forEach(item=>item.cancel());flight=[];
  for(const [path,p] of panels){p.classList.remove("room-leaving");p.hidden=path!==next;p.inert=path!==next;}
  active=next;
  document.title=titles[next];
  const reduced=motion.matches||!setting("motion");
  const dir=order[next]<order[from]?-1:1;
  window.dispatchEvent(new Event("merswel-room-jump"));
  window.scrollTo({top:(!push&&scrolls.get(next))||0,behavior:"instant"});
  if(hash){
   const anchor=document.getElementById(hash.slice(1));
   if(anchor&&incoming.contains(anchor)){anchor.focus({preventScroll:true});anchor.scrollIntoView({behavior:"instant"});}
  }else{
   const heading=incoming.querySelector("h1");
   heading?.setAttribute("tabindex","-1");heading?.focus({preventScroll:true});
  }
  if(reduced||typeof incoming.animate!=="function")return;
  old.hidden=false;
  old.classList.add("room-leaving");
  const timing={duration:330,easing:"cubic-bezier(.21,.66,.25,1)",fill:"both"};
  const leave=old.animate([{transform:"translate3d(0,0,0)",opacity:1},{transform:"translate3d("+(-dir*100)+"vw,0,0)",opacity:.25}],timing);
  const enter=incoming.animate([{transform:"translate3d("+(dir*100)+"vw,0,0)",opacity:.45},{transform:"translate3d(0,0,0)",opacity:1}],timing);
  flight=[leave,enter];
  window.dispatchEvent(new CustomEvent("merswel-room-gust",{detail:dir}));
  if(gesture&&setting("glide-sound")){try{air.currentTime=0;air.play().catch(()=>{});}catch{}}
  Promise.allSettled(flight.map(item=>item.finished)).then(()=>{
   if(id!==sequence)return;
   old.hidden=true;old.classList.remove("room-leaving");
   flight.forEach(item=>item.cancel());flight=[];
  });
 }
 document.addEventListener("click",event=>{
  if(event.defaultPrevented||event.button!==0||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
  const link=event.target.closest?.("a[href]");
  if(!link||link.target&&link.target!=="_self"||link.hasAttribute("download"))return;
  const url=new URL(link.href,location.href);
  const next=key(url.pathname);
  if(url.origin!==location.origin||url.search||!panels.has(next)||next===active)return;
  event.preventDefault();
  display(next,{push:true,gesture:true,hash:url.hash});
 },true);
 window.addEventListener("popstate",()=>display(key(location.pathname),{hash:location.hash}));
})();
