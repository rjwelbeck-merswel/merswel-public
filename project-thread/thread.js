const $=s=>document.querySelector(s),screen=$("#screen"),announcer=$("#announcer");
const key="merswel-project-thread-garage-v1";
const spaces=["thread","start","studio","build","shop","arcade"];
const gear=[["mount","Camera mount","Keep the shot steady."],["light","Panel light","Get a clean, evenly lit shot."],["mic","Clip-on mic","Record voice without the room noise."]];
const safe=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const starter={kind:"",clip:false,draft:false,title:"Untitled website",copy:"",gear:[]};
export function normalize(raw={}){
 const r=raw&&typeof raw==="object"?raw:{};
 const valid=["","studio","build"].includes(r.kind);
 const legacy=r.clip===true||r.draft===true||(Array.isArray(r.gear)&&r.gear.length>0);
 const kind=valid?r.kind:legacy?(r.draft?"build":"studio"):"";
 return {kind,clip:r.clip===true,draft:r.draft===true,title:typeof r.title==="string"&&(valid||r.draft===true)?r.title.slice(0,64):starter.title,copy:typeof r.copy==="string"&&(valid||r.draft===true)?r.copy.slice(0,180):starter.copy,gear:[...new Set(Array.isArray(r.gear)?r.gear.filter(x=>gear.some(g=>g[0]===x)):[])]};
}
let state=normalize();try{state=normalize(JSON.parse(localStorage.getItem(key)));}catch{}
let draftEdits={},studioMode="streaming",previous="",timer=0,start=0,challenge="idle",lastScore=0;
const route=()=>{const s=location.hash.slice(1);return spaces.includes(s)?s:"thread";};
function announce(message){announcer.textContent=message;}
function save(){try{localStorage.setItem(key,JSON.stringify(state));return true;}catch{return false;}}
function confirmSaved(){return save()?"" :" Your browser could not save this after refresh.";}
const actions=(...children)=>'<div class="buttons">'+children.join("")+'</div>';
const link=(to,label,main=false)=>'<a class="button '+(main?'primary':'minor')+'" href="#'+to+'">'+label+'</a>';

const projectName=()=>state.kind==="studio"?"Studio project":state.draft?state.title:"Website project";
const sampleName=()=>"Sample studio clip";
const chip=()=>'<a class="project-chip" href="#thread">'+(state.kind?safe(projectName())+' · ':'')+'Project Thread</a>';

const head=(n,title,lead,show=true)=>'<header class="section-head">'+(show?chip():'')+'<p class="eyebrow" style="margin-top:.65rem">'+n+'</p><h1 class="focus-title" tabindex="-1">'+title+'</h1><p class="lead">'+lead+'</p></header>';
const wave='<svg viewBox="0 0 360 64" aria-hidden="true"><path d="M2 32h46l10-13 11 25 12-37 15 52 15-37 13 20 15-10h46l11-13 13 27 13-40 15 50 15-39 13 25 13-10h48l10-9 11 18 12-9h15" fill="none" stroke="var(--gold)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function graph(){return '<aside class="graphic" aria-label="One project connects three workspaces"><div class="graphic-header"><span>Project flow</span><span>ONE IDEA, CONNECTED</span></div><svg viewBox="0 0 460 225" role="img" aria-label="Studio take, Build page, Shop list"><defs><pattern id="grid" width="22" height="22" patternUnits="userSpaceOnUse"><path d="M22 0H0v22" fill="none" stroke="#333027"/></pattern></defs><path d="M0 0h460v225H0z" fill="url(#grid)"/><path d="M49 65h111l69 48h77l61 48h48" fill="none" stroke="#8f774d" stroke-width="2"/><path d="M49 65h111m38 48h108m29 48h80" fill="none" stroke="#edc477" stroke-width="3"/><circle cx="49" cy="65" r="5" class="gold"/><circle cx="229" cy="113" r="5" class="pulse"/><circle cx="367" cy="161" r="5" class="gold"/><g fill="#f9f6ed" font-family="system-ui" font-size="15"><text x="49" y="48">Studio take</text><text x="213" y="96">Build page</text><text x="334" y="146">Shop list</text></g></svg></aside>';}
const explore='<section class="panel"><h2>Explore Merswel</h2>'+actions(link("shop","Shop"),link("arcade","Arcade"))+'</section>';
function startOptions(){
 return '<div class="cols"><section class="panel"><p class="eyebrow">Create and record</p><h2>Start in Studio</h2><p>Try a sample take in Streaming or Booth. Live streaming to one or more platforms is planned.</p>'+actions('<button type="button" class="primary" data-action="start-studio">Start a Studio project</button>')+'</section><section class="panel"><p class="eyebrow">Design for the web</p><h2>Start in Build</h2><p>Build a site from a template, or plan a web platform around what you need.</p>'+actions('<button type="button" class="primary" data-action="start-build">Start a web project</button>')+'</section></div>';
}
function startPage(){
 if(state.kind)return head("Project Thread","You have a project.","Continue from your existing project. This preview supports one project at a time.")+actions(link("thread","Return to your project",true));
 return head("Project Thread","Start a project","Choose where to begin. You can move between Studio and Build as your idea grows.",false)+startOptions();
}
function thread(){
 const count=+state.clip + +state.draft + +(state.gear.length>0);
 const next=state.kind==="build"&&!state.draft?"build":!state.clip?"studio":!state.draft?"build":"shop";
 const step=(n,url,head,detail,ready,status)=>'<li><a href="#'+url+'" class="step-card" data-ready="'+ready+'"><span class="step-no">'+n+'</span><span><b>'+head+'</b><small>'+detail+'</small></span><span class="status">'+status+'</span></a></li>';
 const hero='<section class="hero"><div class="hero-copy"><p class="eyebrow">Merswel / Project Thread</p><h1 class="focus-title" tabindex="-1">Keep your idea moving.</h1><p class="lead">Start with a recording in Studio or a website in Build. Explore Shop and Arcade anytime.</p>'+actions(link(state.kind?next:"start",state.kind?"Continue your project":"Start a project",true))+'</div>'+graph()+'</section>';
 if(!state.kind)return hero+'<section aria-labelledby="choose"><div class="tile-head"><h2 id="choose">Two ways to start</h2></div>'+startOptions()+'</section><div style="margin-top:1rem">'+explore+'</div>';
 return hero+'<section aria-labelledby="project"><div class="tile-head"><h2 id="project">'+safe(projectName())+'</h2><span class="progress">'+count+' of 3 steps tried</span></div><ol class="thread-list">'+step("01","studio","Studio","Start with an off-air sample take.",state.clip,state.clip?"Sample added":"Open Studio")+step("02","build","Build","Create or edit your website draft.",state.draft,state.draft?"Draft saved":"Open draft")+step("03","shop","Shop","Keep your gear picks with the project.",state.gear.length>0,state.gear.length?state.gear.length+" saved":"See gear")+'</ol><p class="arcade-link"><a href="#arcade">Visit Arcade</a> <span>Separate from the project.</span></p></section>';
}
function studioReveal(){
 const mark=document.querySelector(".fang-wordmark")?.innerHTML||"";
 if(!mark)return "";
 const feet='<g class="croc-limb is-back" transform="translate(42 3)"><path d="M0 0L6 5 1 11H-5l-3 2h10l4-3 4-7-4-4z"/></g><g class="croc-limb is-far" transform="translate(69 2)"><path d="m0 0 5 4 1 6h6l2 2H4L0 8l-5-4z"/></g><g class="croc-limb is-front" transform="translate(72 4)"><path d="m0 0 6 5-2 5h7l2 2H2l-3-3 1-4-3-4z"/></g><g class="croc-limb is-near" transform="translate(48 5)"><path d="m0 0 5 5-5 5h7l2 2H-3l-2-3 3-5-3-3z"/></g>';
 const body='<path d="M1-5q8 5 17 3l8-3 6-3 4 .2 3-3.4 4 1.4 4-3.4 4 1.5 5-3 4 1.8 4-1.5 4 2.5 6-1.4 4 2.5 7 .5 4 3.8 7 .7 8 2-.6 4.2-5 2.6H88l-7 2.2-12 1.1-12-.2-13 1-14-.6-12-.9C9 3 3 0 1-5Z"/>';
 const art='<svg class="croc-reveal-art" viewBox="0 0 320 108" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><g class="croc-reveal-mark" transform="translate(14 24)">'+mark+'</g><g class="croc-walk"><g class="croc-outline">'+feet+body+'</g></g></svg>';
 return '<section class="panel studio-reveal" aria-labelledby="studio-reveal-title"><div class="studio-reveal-bar"><div><p class="eyebrow">Merswel signature</p><h2 id="studio-reveal-title">The crocodile reveal</h2></div><button class="minor" type="button" data-action="play-reveal" aria-controls="studio-reveal-stage" hidden>Replay reveal</button></div><div id="studio-reveal-stage" class="studio-reveal-stage" role="img" aria-label="The red Merswel wordmark and crocodile silhouette.">'+art+'</div></section>';
}
let revealObserver=null;
function playStudioReveal(button, {automatic=false}={}){
 const stage=$("#studio-reveal-stage");if(!stage||stage.classList.contains("is-playing"))return;
 const finish=()=>{
  if(!stage.isConnected)return;
  stage.classList.remove("is-playing");stage.classList.add("is-settled");
  button.textContent="Replay reveal";
  button.hidden=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  stage.setAttribute("aria-label","The crocodile rests below the red Merswel wordmark.");
  if(!automatic)announce("The crocodile is resting below the wordmark.");
 };
 stage.classList.remove("is-settled");
 if(window.matchMedia("(prefers-reduced-motion: reduce)").matches){finish();return;}
 const mover=stage.querySelector(".croc-walk");if(!mover)return;
 stage.classList.add("is-playing");button.textContent="Playing";
 if(!automatic)announce("Merswel crocodile reveal is playing.");
 let didFinish=false;
 const complete=()=>{if(didFinish)return;didFinish=true;finish();};
 mover.addEventListener("animationend",complete,{once:true});mover.addEventListener("animationcancel",complete,{once:true});
 setTimeout(complete,4700);
}
function startRevealOnView(){
 const stage=$("#studio-reveal-stage"),button=screen.querySelector('[data-action="play-reveal"]');
 if(!stage||!button)return;
 const begin=()=>{if(stage.isConnected&&route()==="studio")playStudioReveal(button,{automatic:true});};
 if(typeof IntersectionObserver!=="function"){requestAnimationFrame(begin);return;}
 revealObserver=new IntersectionObserver(entries=>{
  if(entries.some(e=>e.isIntersecting&&e.intersectionRatio>=.45)){revealObserver?.disconnect();revealObserver=null;begin();}
 },{threshold:.45});
 revealObserver.observe(stage);
}
function studio(){
 const streaming=studioMode==="streaming";
 return head("Studio","Start with a take.","Try the streaming or recording workflow without turning on your camera or mic.")+studioReveal()+'<div class="cols"><section class="panel"><h2>Choose a room</h2><div class="tab-pair" aria-label="Studio rooms"><button type="button" data-action="streaming" aria-pressed="'+streaming+'">Streaming</button><button type="button" data-action="booth" aria-pressed="'+!streaming+'">Booth</button></div><div class="board">'+wave+'<p>'+ (streaming?"Camera Lab · Off-air sample":"Booth · Sample vocal workflow")+'</p></div><p>'+(streaming?"Use a sample clip to see where the Camera Lab handoff happens.":"Try the same handoff from the recording booth.")+'</p>'+actions('<button class="primary" type="button" data-action="clip">'+(state.clip?"Sample take added":"Add sample take")+'</button>')+'</section><section class="panel"><h2>Project take</h2><p>'+(state.clip?safe(sampleName())+' · Sample added to this project.':'No take attached yet. Add the sample to carry it into Build.')+'</p>'+actions(link("build",state.clip?"Open Build with the take":"Preview Build",state.clip))+'<p class="flow-note">Demo only. Nothing is recorded or streamed.</p></section></div>';
}
function build(){
 return head("Build","Make it a page.","Make a website draft. Any sample take and gear picks stay attached to this project.")+'<div class="cols"><section class="panel"><h2>Page draft</h2><form id="draft"><label for="title">Page title</label><input id="title" name="title" required maxlength="64" value="'+safe(draftEdits.title??state.title)+'"><label for="copy">Intro</label><textarea id="copy" name="copy" maxlength="180">'+safe(draftEdits.copy??state.copy)+'</textarea><div><button class="primary" type="submit">Save draft on this device</button></div></form><p class="meta">This draft is not published.</p></section><section class="panel"><p class="eyebrow">Page preview</p><h2 id="preview-title">'+safe(draftEdits.title??state.title)+'</h2><p id="preview-copy">'+safe(draftEdits.copy??state.copy)+'</p><ul class="asset"><li>'+(state.clip?safe(sampleName())+" · Sample take attached":"No take attached yet")+'</li><li>'+state.gear.length+' gear '+(state.gear.length===1?'pick':'picks')+' in this project</li></ul>'+actions(link(state.clip?"shop":"studio",state.clip?"Continue to Shop":"Add a take in Studio",true))+'</section></div>';
}
function shop(){
 return head("Shop","Keep the gear with it.","Browse sample gear and save picks to a project. This demo has no retailer links or checkout.")+'<div class="cols"><section class="panel"><h2>Sample picks</h2>'+gear.map(([id,name,note])=>'<div class="gear"><div><h3>'+name+'</h3><p>'+note+'</p></div>'+(state.kind?'<button type="button" data-action="gear-'+id+'" aria-label="'+(state.gear.includes(id)?"Remove ":"Add ")+name+'">'+(state.gear.includes(id)?"Remove":"Add")+'</button>':'')+'</div>').join("")+'</section><section class="panel"><h2>Project gear list</h2>'+(state.gear.length?'<ul class="asset">'+gear.filter(g=>state.gear.includes(g[0])).map(g=>'<li>'+g[1]+'</li>').join("")+'</ul>':state.kind?'<p>No gear saved yet.</p>':'<p>You can browse now. Start in Studio or Build if you want to keep a gear list.</p>')+'<p class="flow-note">Merswel Shop is designed for disclosed affiliate picks, not Merswel inventory.</p>'+actions(state.kind?link("build","See the gear in Build"):link("start","Start a project",true),link("thread","Back to the Thread",!!state.kind))+'</section></div>';
}
function arcade(){
 const label={idle:"Start reaction test",wait:"Wait for gold",ready:"Tap now",early:"Try again",done:"Play again"}[challenge];
 const info={idle:"A quick reaction test. No project or account needed.",wait:"Wait for the button to turn gold and say Tap now.",ready:"Go!",early:"A little early. Try again when it says Tap now.",done:"Your reaction time: "+lastScore+" ms."}[challenge];
 return head("Arcade","Take a break.","Play stays a separate destination. You can play without a project or account.",false)+'<div class="cols"><section class="panel"><h2>Quick Reflex</h2><p id="reaction" role="status">'+info+'</p>'+actions('<button type="button" data-action="reflex" class="'+(challenge==="ready"?"primary":"minor")+'">'+label+'</button>')+'</section><section class="panel"><h2>Family Cookout Brawl</h2><p>In development. Quick Reflex is a separate demo, not a preview of the combat game.</p>'+actions(link("thread",state.kind?"Return to your project":"Back to the Thread"))+'</section></div>';
}
const views={thread,start:startPage,studio,build,shop,arcade};
function render({nav=false,focus=null}={}){
 const current=route(), keep=current==="studio"&&previous==="studio"?screen.querySelector(".studio-reveal"):null;
 if(current!==previous){clearTimeout(timer);challenge="idle";revealObserver?.disconnect();revealObserver=null;}
 previous=current;
 for(const a of document.querySelectorAll("[data-nav]")){if(a.dataset.nav===(current==='start'?'thread':current))a.setAttribute("aria-current","page");else a.removeAttribute("aria-current");}
 document.title=(current==="thread"?"Project Thread":current[0].toUpperCase()+current.slice(1)+" · Project Thread")+" · Merswel";
 screen.innerHTML=views[current]();
 if(keep)screen.querySelector(".studio-reveal")?.replaceWith(keep);
 else if(current==="studio")startRevealOnView();
 if(nav){window.scrollTo(0,0);$(".focus-title")?.focus({preventScroll:true});}
 else if(focus)screen.querySelector('[data-action="'+focus+'"]')?.focus({preventScroll:true});
}
screen.addEventListener("click",e=>{
 const b=e.target.closest("button[data-action]");if(!b)return;
 const a=b.dataset.action;
 if(a==='play-reveal'){playStudioReveal(b);return;}
 if(a==="streaming"||a==="booth"){studioMode=a;render({focus:a});return;}
 if(a.startsWith('start-')){
  if(state.kind){location.hash='thread';return;}
  const kind=a.slice(6);if(!['studio','build'].includes(kind))return;
  state.kind=kind;
  const extra=confirmSaved();announce('Project started.'+extra);
  location.hash=kind;return;
 }
 if(a==="clip"){if(!state.kind)state.kind='studio';state.clip=true;const extra=confirmSaved();render({focus:a});announce("Sample take added to your project."+extra);return;}
 if(a.startsWith("gear-")){
  if(!state.kind)return;
  const id=a.slice(5),item=gear.find(x=>x[0]===id);if(!item)return;
  const had=state.gear.includes(id);state.gear=had?state.gear.filter(x=>x!==id):[...state.gear,id];const extra=confirmSaved();render({focus:a});announce(item[1]+(had?" removed.":" added.")+extra);return;
 }
 if(a==="reflex"){
  if(challenge==="wait"){clearTimeout(timer);challenge="early";render({focus:a});return;}
  if(challenge==="ready"){lastScore=Math.round(performance.now()-start);challenge="done";render({focus:a});return;}
  challenge="wait";render({focus:a});timer=setTimeout(()=>{if(route()!=="arcade")return;challenge="ready";start=performance.now();render({focus:a});},1000+Math.random()*1700);
 }
});
screen.addEventListener("input",e=>{
 if(e.target.id==="title"){draftEdits.title=e.target.value;$("#preview-title").textContent=e.target.value;}
 if(e.target.id==="copy"){draftEdits.copy=e.target.value;$("#preview-copy").textContent=e.target.value;}
});
screen.addEventListener("submit",e=>{
 if(e.target.id!=="draft")return;e.preventDefault();
 const f=new FormData(e.target), title=String(f.get("title")).trim();if(!title){$("#title").focus();announce("Enter a title before saving.");return;}
 if(!state.kind)state.kind="build";
 state.title=title;state.copy=String(f.get("copy")).trim();state.draft=true;draftEdits={};const extra=confirmSaved();
 announce(extra?extra.trim():"Page draft saved on this device.");
 const note=e.target.nextElementSibling;note.textContent=extra?extra.trim():"Saved on this device. Not published.";
});
window.addEventListener("hashchange",()=>render({nav:true}));
render();
