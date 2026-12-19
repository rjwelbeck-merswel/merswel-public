import {mountAccess} from './access.js';
import {projectHandoff} from './cinematic.js';
import {renderStudio} from './studio.js';
import {renderBuild,renderShop,templates,products} from './spaces.js';
import {createOffAir,mountOffAir,paintOffAir} from './off-air.js';
import {createBeatMonitor} from './booth-beat.js';
import {mountQuickReflex} from './qr-game.js';

const $=s=>document.querySelector(s), screen=$('#screen');
const key='merswel.public.workspace.v1', legacyKey='merswel-project-thread-garage-v1';
const fresh=()=>({draft:null,picks:[],takes:[],template:'project',studioRoom:'streaming',shopDraft:null,audiencePlan:null});
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function load(){
 try{
  const next=JSON.parse(localStorage.getItem(key));
  if(next&&Array.isArray(next.picks)&&Array.isArray(next.takes))return {...fresh(),...next};
  const old=JSON.parse(localStorage.getItem(legacyKey));
  if(old){
   const ids={mount:'camera-mount',light:'key-light',mic:'desk-mic'};
   return {...fresh(),draft:old.draft===true?{title:String(old.title??'').slice(0,100),body:String(old.copy??'').slice(0,2000)}:null,
    takes:old.clip===true?[{name:'Sample studio clip'}]:[],
    picks:Array.isArray(old.gear)?old.gear.filter(k=>Object.hasOwn(ids,k)).map(k=>ids[k]):[]};
  }
 }catch{}
 return fresh();
}
const state=load();
const save=()=>{try{localStorage.setItem(key,JSON.stringify(state));return true;}catch{return false;}};
const announce=text=>{$('#status').textContent=text;};
const note=(ok,text)=>announce(ok?text:text+' Your browser could not keep this after refresh.');
const link=(to,label,primary=false)=>'<a class="button'+(primary?' primary':'')+'" href="#'+to+'">'+label+'</a>';
const head=(area,title,sub)=>'<header class="panel welcome-hero stack"><p class="eyebrow">'+area+'</p><h1>'+title+'</h1><p class="lead">'+sub+'</p></header>';
const steps=()=>[
 ['Studio','studio','Record a take',state.takes.length?'Take recorded':''],
 ['Build','build','Draft a page',state.draft?'Draft saved':''],
 ['Create a shop','storefront','Plan a storefront',state.shopDraft?'Shop plan saved':''],
 ['Reach your audience','audience','Plan your launch',state.audiencePlan?'Audience plan saved':'']
];
function home(){
 const pts=[[20,77],[99,65],[179,48],[260,29],[342,11]];
 const current=steps(), count=current.filter(row=>row[3]).length;
 const plot='<svg viewBox="0 0 360 96" aria-hidden="true"><path d="M0 77H360M0 50H360M0 24H360" stroke="#574539" fill="none"/><polyline points="'+pts.map(x=>x.join(',')).join(' ')+'" fill="none" stroke="#97774a" stroke-dasharray="4 5" stroke-width="1.6"/>'+pts.map(([x,y],i)=>'<circle cx="'+x+'" cy="'+y+'" r="4.7" stroke="#edc078" stroke-width="1.7" fill="'+(!i||current[i-1][3]?'#edc078':'#171719')+'"/>').join('')+'</svg>';
 return '<div class="split"><header class="stack"><p class="eyebrow">Welcome to Merswel</p><h1>Keep your idea moving.</h1><p class="lead">Start with a take in Studio or a page in Build. Keep the pieces together as your project grows.</p><div class="row">'+link('studio','Start in Studio',true)+link('build','Start in Build')+'</div><p class="notice">No account needed. Drafts stay on this device.</p></header><section class="panel project-flow" aria-labelledby="flow-title"><div class="row"><p class="eyebrow">One idea, connected</p><span class="badge">'+count+' of 4 complete</span></div><h2 id="flow-title">Project Flow</h2>'+plot+'<ol class="flow-summary">'+current.map(([name,to,next,done])=>'<li><a href="#'+to+'"><b>'+name+'</b><small>'+(done||next)+'</small></a></li>').join('')+'</ol></section></div><section class="grid" aria-label="Explore Merswel"><article class="panel stack"><h2>Merswel Shop</h2><p>Explore ideas in automotive upgrades, robotics, and useful technology.</p><div>'+link('shop','Explore Shop')+'</div></article><article class="panel stack"><h2>Take a break</h2><p>Play a quick game like Egg Timing or Penalty Lab.</p><div>'+link('arcade','Open Arcade')+'</div></article></section>';
}
const arcade=()=>'<header class="panel qr-hero"><div class="qr-hero-copy stack"><p class="eyebrow">Arcade</p><h1>Take a break.</h1><p>Play a quick game like Egg Timing, Penalty Lab, or Reaction Test. No account needed.</p><div>'+link('quick-reflex-free','Play Quick Reflex Free',true)+'</div></div><div class="qr-art"><img src="/project-thread/live-v1/quick-reflex-block.svg" alt="Illustrated Quick Reflex neighborhood at dusk." width="720" height="400"></div></header>';
const routePlans={
 storefront:{area:'Build / Storefront',title:'Give your shop a name.',intro:'Draft a shop of your own. It stays on this device and does not appear in Merswel Shop.',fields:[['name','Shop name',80],['offer','First offering (optional)',100]],button:'Save shop draft',slot:'shopDraft'},
 audience:{area:'Project Flow / Audience',title:'Reach your audience.',intro:'Plan who you want to reach and how. This saves a plan, not a post or an email.',fields:[['who','Who is it for?',100],['channel','Where will you share it?',100]],button:'Save audience plan',slot:'audiencePlan'}
};
function plan(r){
 const form=routePlans[r], old=state[form.slot];
 return head(form.area,form.title,form.intro)+'<section class="panel stack"><form class="stack" id="plan-form">'+form.fields.map(([id,label,n])=>'<label for="plan-'+id+'">'+label+'</label><input id="plan-'+id+'" name="'+id+'" maxlength="'+n+'"'+(id==='offer'?'':' required')+' value="'+esc(old?.[id])+'">').join('')+'<div class="row"><button class="button primary" type="submit">'+form.button+'</button>'+link('thread','View Project Flow')+'</div></form>'+(old?'<p>Saved on this device.</p>':'')+'</section>';
}
const help=()=>head('Merswel','How can we help?','This first release works without an account.')+'<section class="panel stack"><h2>What’s available now</h2><p>Record on this device in Studio, draft a page in Build, save Shop picks, or play Quick Reflex Free. Public sign-up, site publishing, checkout, and live broadcasting aren’t available yet.</p><p>Studio asks for device permission only when you start a room. Your media isn’t uploaded. Download finished recordings before refreshing or closing the tab. Saved text and picks stay in this browser.</p><div>'+link('accessibility','Accessibility options')+'</div></section>';
const accessPage=()=>head('Merswel','Accessibility.','Use the text and display options above to adjust size and contrast. Hear page uses an available local speech voice; the written guide is available when audio cannot play. You can also navigate with a keyboard.');
const access=mountAccess({screen,root:document});
const beat=createBeatMonitor();
let edits=null, unmount=null, current='', lastRecording=null;
const recorder=createOffAir({observe:(view,message)=>{
 if(beat.isMonitoring()&&['idle','finishing'].includes(view.phase))beat.stop();
 if(view.result&&lastRecording!==view.result.url){lastRecording=view.result.url;state.takes=[{name:view.result.room==='booth'?'Booth take recorded':'Camera Lab take recorded'},...state.takes].slice(0,12);save();}
 paintOffAir(screen,view,message);screen.querySelector('[data-booth-beat]')?.updateBeat?.();
}});
const pages={thread:home,studio:()=>renderStudio(state),build:()=>renderBuild({...state,edits}),shop:()=>renderShop(state,true),arcade,storefront:()=>plan('storefront'),audience:()=>plan('audience'),help,accessibility:accessPage};
function route(){const r=location.hash.slice(1);return r==='quick-reflex-free'||Object.hasOwn(pages,r)?r:'thread';}
function render({move=false}={}){
 const r=route();unmount?.();unmount=null;
 if(r!==current){if(current==='studio'){beat.stop();recorder.leave();}access.route(r);current=r;}
 for(const a of document.querySelectorAll('[data-nav]')){
  if(a.dataset.nav===(r==='quick-reflex-free'?'arcade':r))a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
 }
 if(r==='quick-reflex-free'){
  unmount=mountQuickReflex({screen,brand:$('.fang-wordmark'),member:false,onNavigate:()=>{},onExit:()=>{location.hash='arcade';}});return;
 }
 screen.className='view';screen.dataset.room=r;
 screen.innerHTML=pages[r]()+projectHandoff(r,true);
 if(r==='studio'){mountOffAir({screen,room:state.studioRoom,controller:recorder,startTake:()=>beat.start(recorder,state.studioRoom,screen)});beat.mount(screen.querySelector('[data-booth-beat]'),recorder);}
 if(move){const h=screen.querySelector('h1');h?.setAttribute('tabindex','-1');h?.focus({preventScroll:true});window.scrollTo(0,0);}
}
document.addEventListener('click',e=>{
 const button=e.target.closest('[data-action]'), a=button?.dataset.action, v=button?.dataset.value, r=route();
 if(e.target.closest('.skip')){e.preventDefault();const h=screen.querySelector('h1');h?.setAttribute('tabindex','-1');h?.focus();return;}
 if(a==='studio-room'&&r==='studio'&&['booth','streaming'].includes(v)){if(state.studioRoom===v)return;beat.stop();recorder.leave();state.studioRoom=v;save();}
 else if(a==='template'&&r==='build'&&Object.hasOwn(templates,v)){state.template=v;save();}
 else if(a==='toggle-pick'&&r==='shop'&&products.some(p=>p.id===v)){const had=state.picks.includes(v);state.picks=had?state.picks.filter(i=>i!==v):[...state.picks,v];note(save(),had?'Pick removed.':'Pick saved.');}
 else return;
 render();Array.from(document.querySelectorAll('[data-action]')).find(x=>x.dataset.action===a&&x.dataset.value===v)?.focus({preventScroll:true});
});
document.addEventListener('input',e=>{
 const f=e.target.closest('#build-form');if(!f)return;
 edits={title:f.elements.title.value,body:f.elements.body.value};
 $('#preview-title').textContent=edits.title||'Untitled page';$('#preview-body').textContent=edits.body||'Your page copy appears here.';$('#draft-note').textContent='Unsaved edits';
});
document.addEventListener('submit',e=>{
 const f=e.target,r=route();
 if(f.id==='build-form'&&r==='build'){
  e.preventDefault();const title=f.elements.title.value.trim();if(!title)return;
  state.draft={title,body:f.elements.body.value};edits=null;const ok=save();$('#draft-note').textContent=ok?'Saved on this device':'Saved in this tab';note(ok,'Draft saved.');
 }else if(f.id==='plan-form'&&Object.hasOwn(routePlans,r)){
  e.preventDefault();const p=routePlans[r];const draft=Object.fromEntries(p.fields.map(([k])=>[k,f.elements[k].value.trim()]));if(!draft[p.fields[0][0]])return;
  state[p.slot]=draft;const ok=save();render({move:true});note(ok,p.button.replace('Save ','Saved ')+'.');
 }
});
addEventListener('hashchange',()=>render({move:true}));
addEventListener('pagehide',()=>{beat.clear();recorder.leave(true);});
render();
