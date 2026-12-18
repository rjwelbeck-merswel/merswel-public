const $=s=>document.querySelector(s),screen=$("#screen"),announcer=$("#announcer");
const key="merswel-project-thread-garage-v1";
const spaces=["thread","studio","build","shop","arcade"];
const gear=[["mount","Camera mount","Keep the shot steady."],["light","Panel light","Get a clean, even garage shot."],["mic","Clip-on mic","Record voice without the room noise."]];
const safe=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const starter={clip:false,draft:false,title:"Mercedes Garage",copy:"A first look at the rebuild.",gear:[]};
export function normalize(raw={}){
 const r=raw&&typeof raw==="object"?raw:{};
 return {clip:r.clip===true,draft:r.draft===true,title:typeof r.title==="string"?r.title.slice(0,64):starter.title,copy:typeof r.copy==="string"?r.copy.slice(0,180):starter.copy,gear:[...new Set(Array.isArray(r.gear)?r.gear.filter(x=>gear.some(g=>g[0]===x)):[])]};
}
let state=normalize();try{state=normalize(JSON.parse(localStorage.getItem(key)));}catch{}
let studioMode="streaming",previous="",timer=0,start=0,challenge="idle",lastScore=0;
const route=()=>{const s=location.hash.slice(1);return spaces.includes(s)?s:"thread";};
function announce(message){announcer.textContent=message;}
function save(){try{localStorage.setItem(key,JSON.stringify(state));return true;}catch{return false;}}
function confirmSaved(){return save()?"" :" Your browser could not save this after refresh.";}
const actions=(...children)=>'<div class="buttons">'+children.join("")+'</div>';
const link=(to,label,main=false)=>'<a class="button '+(main?'primary':'minor')+'" href="#'+to+'">'+label+'</a>';
const chip='<a class="project-chip" href="#thread">Mercedes Garage · Project Thread</a>';
const head=(n,title,lead,show=true)=>'<header class="section-head">'+(show?chip:'')+'<p class="eyebrow" style="margin-top:.65rem">'+n+'</p><h1 class="focus-title" tabindex="-1">'+title+'</h1><p class="lead">'+lead+'</p></header>';
const wave='<svg viewBox="0 0 360 64" aria-hidden="true"><path d="M2 32h46l10-13 11 25 12-37 15 52 15-37 13 20 15-10h46l11-13 13 27 13-40 15 50 15-39 13 25 13-10h48l10-9 11 18 12-9h15" fill="none" stroke="var(--gold)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function graph(){return '<aside class="graphic" aria-label="One project connects three workspaces"><div class="graphic-header"><span>Mercedes Garage</span><span>PROJECT TIMELINE</span></div><svg viewBox="0 0 460 225" role="img" aria-label="Studio take, Build page, Shop list"><defs><pattern id="grid" width="22" height="22" patternUnits="userSpaceOnUse"><path d="M22 0H0v22" fill="none" stroke="#333027"/></pattern></defs><path d="M0 0h460v225H0z" fill="url(#grid)"/><path d="M49 65h111l69 48h77l61 48h48" fill="none" stroke="#8f774d" stroke-width="2"/><path d="M49 65h111m38 48h108m29 48h80" fill="none" stroke="#edc477" stroke-width="3"/><circle cx="49" cy="65" r="5" class="gold"/><circle cx="229" cy="113" r="5" class="pulse"/><circle cx="367" cy="161" r="5" class="gold"/><g fill="#f9f6ed" font-family="system-ui" font-size="15"><text x="49" y="48">Studio take</text><text x="213" y="96">Build page</text><text x="334" y="146">Shop list</text></g></svg></aside>';}
function thread(){
 const count=+state.clip + +state.draft + +(state.gear.length>0);
 const step=(n,url,head,detail,ready,status)=>'<li><a href="#'+url+'" class="step-card" data-ready="'+ready+'"><span class="step-no">'+n+'</span><span><b>'+head+'</b><small>'+detail+'</small></span><span class="status">'+status+'</span></a></li>';
 return '<section class="hero"><div class="hero-copy"><p class="eyebrow">Merswel / Project Thread</p><h1 class="focus-title" tabindex="-1">Keep your idea moving.</h1><p class="lead">A take from Studio becomes a page in Build. The gear that made it possible stays with the project.</p>'+actions(link(state.clip?(state.draft?"shop":"build"):"studio",count===3?"Review the gear list":count?"Continue the project":"Try the garage project",true))+'</div>'+graph()+'</section><section aria-labelledby="garage"><div class="tile-head"><h2 id="garage">Mercedes Garage</h2><span class="progress">'+count+' of 3 steps tried</span></div><ol class="thread-list">'+step("01","studio","Studio","Start with an off-air sample take.",state.clip,state.clip?"Sample added":"Try next")+step("02","build","Build","Turn the take into a page draft.",state.draft,state.draft?"Draft saved":"Open draft")+step("03","shop","Shop","Keep the gear list with the story.",state.gear.length>0,state.gear.length?state.gear.length+" saved":"See gear")+'</ol><p class="arcade-link"><a href="#arcade">Visit Arcade</a> <span>Separate from the garage project.</span></p></section>';
}
function studio(){
 const streaming=studioMode==="streaming";
 return head("Studio","Start with a take.","Try the streaming or recording workflow without turning on your camera or mic.")+'<div class="cols"><section class="panel"><h2>Choose a room</h2><div class="tab-pair" aria-label="Studio rooms"><button type="button" data-action="streaming" aria-pressed="'+streaming+'">Streaming</button><button type="button" data-action="booth" aria-pressed="'+!streaming+'">Booth</button></div><div class="board">'+wave+'<p>'+ (streaming?"Camera Lab · Off-air sample":"Booth · Sample vocal workflow")+'</p></div><p>'+(streaming?"Use a sample clip to see where the Camera Lab handoff happens.":"Try the same handoff from the recording booth.")+'</p>'+actions('<button class="primary" type="button" data-action="clip">'+(state.clip?"Sample take added":"Add sample take")+'</button>')+'</section><section class="panel"><h2>Project take</h2><p>'+(state.clip?'Garage walkaround · Sample added to this project.':'No take attached yet. Add the sample to carry it into Build.')+'</p>'+actions(link("build",state.clip?"Open Build with the take":"Preview Build",state.clip))+'<p class="flow-note">Demo only. Nothing is recorded or streamed.</p></section></div>';
}
function build(){
 return head("Build","Make it a page.","Edit the garage story. The same sample take and gear stay attached to this project.")+'<div class="cols"><section class="panel"><h2>Page draft</h2><form id="draft"><label for="title">Page title</label><input id="title" name="title" required maxlength="64" value="'+safe(state.title)+'"><label for="copy">Intro</label><textarea id="copy" name="copy" maxlength="180">'+safe(state.copy)+'</textarea><div><button class="primary" type="submit">Save draft on this device</button></div></form><p class="meta">This draft is not published.</p></section><section class="panel"><p class="eyebrow">Page preview</p><h2 id="preview-title">'+safe(state.title)+'</h2><p id="preview-copy">'+safe(state.copy)+'</p><ul class="asset"><li>'+(state.clip?"Garage walkaround · Sample take attached":"No take attached yet")+'</li><li>'+state.gear.length+' gear '+(state.gear.length===1?'pick':'picks')+' in this project</li></ul>'+actions(link(state.clip?"shop":"studio",state.clip?"Continue to Shop":"Add a take in Studio",true))+'</section></div>';
}
function shop(){
 return head("Shop","Keep the gear with it.","Add sample gear to the garage project. This demo has no retailer links or checkout.")+'<div class="cols"><section class="panel"><h2>Sample picks</h2>'+gear.map(([id,name,note])=>'<div class="gear"><div><h3>'+name+'</h3><p>'+note+'</p></div><button type="button" data-action="gear-'+id+'" aria-label="'+(state.gear.includes(id)?"Remove ":"Add ")+name+'">'+(state.gear.includes(id)?"Remove":"Add")+'</button></div>').join("")+'</section><section class="panel"><h2>Project gear list</h2>'+(state.gear.length?'<ul class="asset">'+gear.filter(g=>state.gear.includes(g[0])).map(g=>'<li>'+g[1]+'</li>').join("")+'</ul>':'<p>No gear saved yet.</p>')+'<p class="flow-note">Merswel Shop is designed for disclosed affiliate picks, not Merswel inventory.</p>'+actions(link("build","See the gear in Build"),link("thread","Back to the Thread",true))+'</section></div>';
}
function arcade(){
 const label={idle:"Start reaction test",wait:"Wait for gold",ready:"Tap now",early:"Try again",done:"Play again"}[challenge];
 const info={idle:"A quick reaction test. No project or account needed.",wait:"Wait for the button to turn gold and say Tap now.",ready:"Go!",early:"A little early. Try again when it says Tap now.",done:"Your reaction time: "+lastScore+" ms."}[challenge];
 return head("Arcade","Take a break.","Play stays a separate destination. Your garage project will be right where you left it.",false)+'<div class="cols"><section class="panel"><h2>Quick Reflex</h2><p id="reaction" role="status">'+info+'</p>'+actions('<button type="button" data-action="reflex" class="'+(challenge==="ready"?"primary":"minor")+'">'+label+'</button>')+'</section><section class="panel"><h2>Family Cookout Brawl</h2><p>In development. Quick Reflex is a separate demo, not a preview of the combat game.</p>'+actions(link("thread","Return to the garage project"))+'</section></div>';
}
const views={thread,studio,build,shop,arcade};
function render({nav=false,focus=null}={}){
 const current=route();
 if(current!==previous){clearTimeout(timer);challenge="idle";}
 previous=current;
 for(const a of document.querySelectorAll("[data-nav]")){if(a.dataset.nav===current)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current");}
 document.title=(current==="thread"?"Project Thread":current[0].toUpperCase()+current.slice(1)+" · Project Thread")+" · Merswel";
 screen.innerHTML=views[current]();
 if(nav){window.scrollTo(0,0);$(".focus-title")?.focus({preventScroll:true});}
 else if(focus)screen.querySelector('[data-action="'+focus+'"]')?.focus({preventScroll:true});
}
screen.addEventListener("click",e=>{
 const b=e.target.closest("button[data-action]");if(!b)return;
 const a=b.dataset.action;
 if(a==="streaming"||a==="booth"){studioMode=a;render({focus:a});return;}
 if(a==="clip"){state.clip=true;const extra=confirmSaved();render({focus:a});announce("Sample take added to Mercedes Garage."+extra);return;}
 if(a.startsWith("gear-")){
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
 if(e.target.id==="title")$("#preview-title").textContent=e.target.value;
 if(e.target.id==="copy")$("#preview-copy").textContent=e.target.value;
});
screen.addEventListener("submit",e=>{
 if(e.target.id!=="draft")return;e.preventDefault();
 const f=new FormData(e.target), title=String(f.get("title")).trim();if(!title){$("#title").focus();announce("Enter a title before saving.");return;}
 state.title=title;state.copy=String(f.get("copy")).trim();state.draft=true;const extra=confirmSaved();
 announce(extra?extra.trim():"Page draft saved on this device.");
 const note=e.target.nextElementSibling;note.textContent=extra?extra.trim():"Saved on this device. Not published.";
});
window.addEventListener("hashchange",()=>render({nav:true}));
render();
