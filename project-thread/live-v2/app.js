import {recoverDraft,writeRecovery,clearRecovery,renderExport,shouldHoldStudio} from './ux-state.js';
import {mountAccess} from './access.js?v=20261223-public-entry4';
import {projectHandoff} from './cinematic.js';
import {renderStudio} from './studio.js';
import {renderBuild,renderShop,templates,products} from './spaces.js';
import {createOffAir,mountOffAir,paintOffAir} from './off-air.js';
import {createBeatMonitor} from './booth-beat.js';
import {createBoothMix} from './booth-mix.js';
import {createStudioMonitor} from './studio-monitor.js';
const boothMix=createBoothMix(), micMonitor=createStudioMonitor();
import {mountQuickReflex} from './qr-game.js';

const $=s=>document.querySelector(s), screen=$('#screen');
const key='merswel.public.workspace.v2', priorKey='merswel.public.workspace.v1', legacyKey='merswel-project-thread-garage-v1';
const fresh=()=>({draft:null,picks:[],takes:[],template:'project',studioRoom:'streaming',shopDraft:null,audiencePlan:null});
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function load(){
 try{
  const next=JSON.parse(localStorage.getItem(key)??localStorage.getItem(priorKey));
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
const recoveryKey=key+'.recovery';
const badStorage={getItem(){return null;},setItem(){throw Error('Unavailable')},removeItem(){}};
let recoveryStore=badStorage;try{recoveryStore=window.sessionStorage??badStorage;}catch{}
const draftVersion=d=>JSON.stringify(d??null);
let draftBase=draftVersion(state.draft);
const recoveryBaseKey=recoveryKey+'.base';
function recoverEdit(data){
 try{recoveryStore.setItem(recoveryBaseKey,draftBase);}catch{return false;}
 return writeRecovery(recoveryStore,recoveryKey,data);
}
async function mutate(edit){
 if(!navigator.locks?.request)return 'unavailable';
 try{return await navigator.locks.request(key,()=>{
  // Reload only inside the lock. Never write a tab's old snapshot.
  const latest=load();
  if(edit(latest)===false)return 'conflict';
  localStorage.setItem(key,JSON.stringify(latest));Object.assign(state,latest,{studioRoom:state.studioRoom});return 'ok';
 });}catch{return 'unavailable';}
}
function refreshState(){Object.assign(state,load(),{studioRoom:state.studioRoom});}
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
 return '<header class="mw-front-hero mw-public-hero mw-celestial-hero"><div class="mw-celestial-copy"><p class="mw-signature">Create. Connect. Showcase.</p><h1 class="mw-front-title">Your creators.<br>Your audience.<br><span>One place.</span></h1><p class="lead">A workspace designed to bring your favorite creators and social channels together, help you reach audiences across platforms, and manage your business and digital assets.</p><p class="mw-release-note">Connected experiences are rolling out in stages.</p></div><figure class="mw-bobby-stage" aria-label="Bobby floats in space in a black, gold and red astronaut suit, holding his helmet and phone. Golden celestial trails link the phone with YouTube, Kick, Rumble, Facebook, Instagram and TikTok."><picture><source media="(max-width:850px)" srcset="/project-thread/live-v2/bobby-celestial-mobile.webp"><img class="mw-bobby-image" src="/project-thread/live-v2/bobby-celestial-wide.webp" alt="Bobby floating in a wide celestial setting, helmet under one arm and a phone in the other, with golden light connecting social channels." fetchpriority="high"></picture><div class="mw-channel-orbit" aria-hidden="true"><span class="mw-channel-badge mw-channel-yt" title="YouTube"><svg viewBox="0 0 32 32" aria-hidden="true"><rect width="28" height="20" x="2" y="6" rx="6" fill="#f33b3b"/><path d="m13 11 9 5-9 5z" fill="white"/></svg></span><span class="mw-channel-badge mw-channel-kick" title="Kick"><svg viewBox="0 0 32 32" aria-hidden="true"><path fill="#7fdb54" d="M7 5h6v8h4l6-8h6l-9 11 9 11h-7l-6-8h-3v8H7z"/></svg></span><span class="mw-channel-badge mw-channel-rumble" title="Rumble"><svg viewBox="0 0 32 32" aria-hidden="true"><path fill="#8cce52" d="M8 4c-2-1-4 .4-4 2v20c0 2 2 3 4 2l19-10c2-1 2-3 0-4z"/><path fill="#fafff0" d="m12 11 10 5-10 5z"/></svg></span><span class="mw-channel-badge mw-channel-fb" title="Facebook"><svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="14" fill="#4267b2"/><path fill="#fff" d="M19 28V18h4l.5-4H19v-2.5c0-1.1.6-1.7 1.8-1.7H24V6h-3.2c-4 0-6.3 2.3-6.3 6v2H11v4h3.5v10z"/></svg></span><span class="mw-channel-badge mw-channel-ig" title="Instagram"><svg viewBox="0 0 32 32" aria-hidden="true"><rect x="3" y="3" width="26" height="26" rx="7" fill="#ad5675"/><path fill="none" stroke="#fff" stroke-width="2" d="M10 6.5h12a3.5 3.5 0 0 1 3.5 3.5v12a3.5 3.5 0 0 1-3.5 3.5H10A3.5 3.5 0 0 1 6.5 22V10A3.5 3.5 0 0 1 10 6.5z"/><circle cx="16" cy="16" r="5" fill="none" stroke="#fff" stroke-width="2"/><circle cx="22.4" cy="9.8" r="1.3" fill="#fff"/></svg></span><span class="mw-channel-badge mw-channel-tt" title="TikTok"><svg viewBox="0 0 32 32" aria-hidden="true"><path fill="#e36b7a" d="M19 4h4c.4 4 2.7 6.2 6 7v4c-2.8-.3-4.5-1.1-6-2.4V23c0 5-4 7-8 7-5 0-8-3.5-8-7.6S10.5 15 15 15h1v4h-1c-2 0-3.6 1.5-3.6 3.5s1.5 3.6 3.6 3.6c2.2 0 4-1.6 4-4z"/><path fill="#71d9d3" d="M16 2h4c.4 4 2.7 6.2 6 7v4c-2.8-.3-4.5-1.1-6-2.4V21c0 5-4 7-8 7-5 0-8-3.5-8-7.6S7.5 13 12 13h1v4h-1c-2 0-3.6 1.5-3.6 3.5s1.5 3.6 3.6 3.6c2.2 0 4-1.6 4-4z"/><path fill="#fff" d="M18 3h3.5c.6 3.5 3 5.8 6 6.7v4c-2.4-.5-4.6-1.6-6-3.1v11c0 4.8-3.7 7.2-7.7 7.2-4.8 0-7.8-3.2-7.8-7.2 0-4.4 3.6-7.6 7.9-7.6h1v4h-1c-2 0-3.6 1.5-3.6 3.4 0 2.1 1.5 3.6 3.6 3.6 2.4 0 4.1-1.7 4.1-4.1z"/></svg></span></div></figure></header><section class="mw-home-arcade" aria-labelledby="home-arcade-title"><div class="mw-arcade-title"><h2 id="home-arcade-title">Arcade</h2><span class="mw-arcade-caption">Play without an account</span></div><a class="mw-game-window" href="#quick-reflex-free" data-home-game aria-label="Play Quick Reflex"><img src="/project-thread/live-v2/quick-reflex-block.svg" alt="" width="720" height="400"><div class="mw-game-cover"><div><p class="mw-signature">Merswel Arcade</p><h3>Quick Reflex</h3><p>Step into the neighborhood.</p></div><span class="mw-game-play" aria-hidden="true"><svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg></span></div></a></section><section class="mw-faq" aria-labelledby="faq-heading"><h2 id="faq-heading">FAQs</h2><details><summary>What is Merswel?</summary><p>A workspace to discover, create, and showcase your work in one place. Member features are being connected in stages.</p></details><details><summary>How do I create an account?</summary><p>Select Sign up / Sign in, then enter your email. Founding access currently requires an approved email address. Verify using the code sent to your inbox; returning members enter their account and new members set up a profile. Google and Facebook buttons will become available once their sign-in connections are configured.</p></details><details><summary>Can I use Arcade without an account?</summary><p>Yes. You can explore Arcade as a guest, without linking an account.</p></details><details><summary>Do I need to connect social media accounts?</summary><p>No. Connecting supported platforms will be optional; Merswel will ask for permission before accessing a connected account.</p></details><details><summary>Who can find my profile?</summary><p>Your name and handle are discoverable by signed-in members by default. Make your account private in Settings to hide it from general search; exact handles can still open a limited profile.</p></details></section>';
}
const arcade=()=>'<header class="panel qr-hero"><div class="qr-hero-copy stack"><p class="eyebrow">Arcade</p><h1>Take a break.</h1><p>Enter the Quick Reflex world. No account needed. Use touch, keyboard, or a supported controller.</p><div>'+link('quick-reflex-free','Play Quick Reflex Free',true)+'</div></div><div class="qr-art"><img src="/project-thread/live-v2/quick-reflex-block.svg" alt="Illustrated Quick Reflex neighborhood at dusk." width="720" height="400"></div></header>';
const routePlans={
 storefront:{area:'Build / Storefront',title:'Give your shop a name.',intro:'Draft a shop of your own. It stays on this device and does not appear in Merswel Shop.',fields:[['name','Shop name',80],['offer','First offering (optional)',100]],button:'Save shop draft',slot:'shopDraft'},
 audience:{area:'Project Flow / Audience',title:'Reach your audience.',intro:'Plan who you want to reach and how. This saves a plan, not a post or an email.',fields:[['who','Who is it for?',100],['channel','Where will you share it?',100]],button:'Save audience plan',slot:'audiencePlan'}
};
function plan(r){
 const form=routePlans[r], old=state[form.slot];
 return head(form.area,form.title,form.intro)+'<section class="panel stack"><form class="stack" id="plan-form">'+form.fields.map(([id,label,n])=>'<label for="plan-'+id+'">'+label+'</label><input id="plan-'+id+'" name="'+id+'" maxlength="'+n+'"'+(id==='offer'?'':' required')+' value="'+esc(old?.[id])+'">').join('')+'<div class="row"><button class="button primary" type="submit">'+form.button+'</button>'+link('thread','View Project Flow')+'</div></form>'+(old?'<p>Saved on this device.</p>':'')+'</section>';
}
const help=()=>head('Merswel','How can we help?','This first release works without an account.')+'<section class="panel stack"><h2>What’s available now</h2><p>Record and mix locally in Studio, draft a page in Build, save Shop picks, or play Quick Reflex Free. Public sign-up, site publishing, checkout, and live broadcasting aren’t available yet.</p><p>Studio asks for device permission only when you start a room. Your media isn’t uploaded. Download finished recordings before refreshing or closing the tab. Saved text and picks stay in this browser.</p><div>'+link('accessibility','Accessibility options')+'</div></section>';
const accessPage=()=>head('Merswel','Accessibility.','Use the text and display options above to adjust size and contrast. Hear page uses an available local speech voice; the written guide is available when audio cannot play. You can also navigate with a keyboard.');
const access=mountAccess({screen,root:document});
const beat=createBeatMonitor();
let edits=recoverDraft(recoveryStore,recoveryKey), recoverable=Boolean(edits), recovered=Boolean(edits);
if(edits){try{draftBase=recoveryStore.getItem(recoveryBaseKey)??draftBase;}catch{}}

let unmount=null,current='',lastRecording=null,previewMode='desktop',savedOnly=false;
const unfinished=()=>shouldHoldStudio(recorder.view().phase);
const pendingTake=()=>Boolean(recorder.view().result);
const studioWarning=()=>{const n=$('[data-record-guard]');if(n)n.textContent='Stop recording and review your take before leaving this room.';$('#screen [data-device=stop]')?.focus({preventScroll:true});};
const restoreHash=r=>history.replaceState(null,'','#'+r);
const recorder=createOffAir({observe:(view,message)=>{
 if(beat.isMonitoring()&&['idle','finishing'].includes(view.phase))beat.stop();
 if(view.result&&lastRecording!==view.result.url){lastRecording=view.result.url;void mutate(l=>{l.takes=[{name:view.result.room==='booth'?'Booth take recorded':'Camera Lab take recorded'},...l.takes].slice(0,12);});}
 paintOffAir(screen,view,message);micMonitor.sync(screen,view);screen.querySelector('[data-booth-beat]')?.updateBeat?.();
}});
const signup=()=>'<section class="panel stack mw-access-card mw-front-hero" aria-labelledby="member-signup-title"><p class="mw-signature">Create. Connect. Showcase.</p><h1 id="member-signup-title">Give your work a home.</h1><p class="lead">Create your Merswel account or sign in. Registration currently supports approved founding accounts.</p><a class="button primary" href="/signup/">Sign up / Sign in</a><p>Guest Studio, Build and Arcade remain available without an account.</p></section>';
const pages={thread:home,signup,studio:()=>renderStudio(state),build:()=>renderBuild({...state,edits,recoverable,recovered,previewMode}),shop:()=>renderShop({...state,savedOnly},true),arcade,storefront:()=>plan('storefront'),audience:()=>plan('audience'),help,accessibility:accessPage};
function route(){const r=location.hash.slice(1);return r==='quick-reflex-free'||Object.hasOwn(pages,r)?r:'thread';}
let quickReturn='arcade';
function render({move=false}={}){
 const r=route();document.body.dataset.publicRoute=r;if(move){refreshState();if(!edits)draftBase=draftVersion(state.draft);}unmount?.();unmount=null;micMonitor.stop();
 if(r!==current){if(current==='studio'){micMonitor.release();screen.querySelector('[data-mix-audio]')?.pause();beat.stop();recorder.leave();}access.route(r);current=r;}
 for(const a of document.querySelectorAll('[data-nav]')){
  if(a.dataset.nav===(r==='quick-reflex-free'?'arcade':r))a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
 }
 if(r==='quick-reflex-free'){
  unmount=mountQuickReflex({screen,brand:$('.fang-wordmark'),member:false,onNavigate:()=>{},onExit:()=>{location.hash=quickReturn;quickReturn='arcade';}});return;
 }
 screen.className='view';screen.dataset.room=r;
 screen.innerHTML=pages[r]()+projectHandoff(r,true);
 if(r==='studio'){mountOffAir({screen,room:state.studioRoom,controller:recorder,beforeEnable:()=>{if(state.studioRoom==='booth')micMonitor.arm();return true;},startTake:()=>{if(!pendingTake()||window.confirm('Replace your previous take? Download it first if you want to keep it.')){screen.querySelector('[data-mix-audio]')?.pause();beat.start(recorder,state.studioRoom,screen);}},onDownload:()=>{const g=$('[data-record-guard]');if(g)g.textContent='Download requested. Open the file to confirm it saved.';}});const mountMix=()=>boothMix.mount(screen.querySelector('[data-booth-mix]'),beat,recorder);beat.mount(screen.querySelector('[data-booth-beat]'),recorder,state.studioRoom,mountMix);mountMix();micMonitor.sync(screen,recorder.view());}
 if(move){const h=screen.querySelector('h1');h?.setAttribute('tabindex','-1');h?.focus({preventScroll:true});window.scrollTo(0,0);}
}
document.addEventListener('click',async e=>{
 if(e.target.closest('[data-home-game]'))quickReturn='thread';
 const button=e.target.closest('[data-action]'), a=button?.dataset.action, v=button?.dataset.value, r=route();
 if(e.target.closest('.skip')){e.preventDefault();const h=screen.querySelector('h1');h?.setAttribute('tabindex','-1');h?.focus();return;}
 if(a==='studio-room'&&r==='studio'&&['booth','streaming'].includes(v)){if(state.studioRoom===v)return;if(unfinished()||beat.isMonitoring()){studioWarning();return;}screen.querySelector('[data-mix-audio]')?.pause();beat.stop();recorder.leave();state.studioRoom=v;void mutate(l=>{l.studioRoom=v;});}
 else if(a==='edit-page'&&r==='build'){$('#build-title')?.focus();return;}
 else if(a==='preview-size'&&r==='build'&&['phone','desktop'].includes(v)){previewMode=v;}
 else if(a==='download-page'&&r==='build'){
  const f=$('#build-form'), title=f.elements.title.value.trim();
  if(!title){f.elements.title.focus();announce('Add a page title before downloading.');return;}
  const out=renderExport(title,f.elements.body.value,state.template);
  const url=URL.createObjectURL(new Blob([out],{type:'text/html'}));
  const link=document.createElement('a');link.href=url;link.download='merswel-page.html';link.click();setTimeout(()=>URL.revokeObjectURL(url),10000);
  announce('Download started. The file is not published.');return;
 }
 else if(a==='filter-picks'&&r==='shop'){savedOnly=!savedOnly;}
 else if(a==='template'&&r==='build'&&Object.hasOwn(templates,v)){state.template=v;const saved=await mutate(l=>{l.template=v;});if(saved!=='ok')note(false,'Template changed for this tab only.');}
 else if(a==='toggle-pick'&&r==='shop'&&products.some(p=>p.id===v)){const had=state.picks.includes(v);const result=await mutate(l=>{l.picks=had?l.picks.filter(i=>i!==v):[...new Set([...l.picks,v])];});note(result==='ok',result==='ok'?(had?'Pick removed.':'Pick saved.'):'Pick was not saved.');}
 else return;
 render();const next=Array.from(document.querySelectorAll('[data-action]')).find(x=>x.dataset.action===a&&x.dataset.value===v);(next||(a==='toggle-pick'?$('[data-action=filter-picks]'):null))?.focus({preventScroll:true});
});
document.addEventListener('input',e=>{
 const f=e.target.closest('#build-form');if(!f)return;
 edits={title:f.elements.title.value,body:f.elements.body.value};
 $('#preview-title').textContent=edits.title||'Untitled page';$('#preview-body').textContent=edits.body||'Your page copy appears here.';recovered=false;recoverable=recoverEdit(edits);$('#draft-note').textContent=recoverable?'Editing · recoverable in this tab':'Editing · keep this tab open or download';
});
document.addEventListener('submit',async e=>{
 const f=e.target,r=route();
 if(f.id==='build-form'&&r==='build'){
  e.preventDefault();const title=f.elements.title.value.trim();if(!title)return;
  const candidate={title,body:f.elements.body.value}, base=draftBase;
  const outcome=await mutate(l=>{if(draftVersion(l.draft)!==base)return false;l.draft=candidate;});
  if(outcome==='ok'){draftBase=draftVersion(candidate);if(!edits||(edits.title.trim()===title&&edits.body===candidate.body)){edits=null;recovered=false;recoverable=false;clearRecovery(recoveryStore,recoveryKey);clearRecovery(recoveryStore,recoveryBaseKey);}}
  if(outcome==='conflict'){edits??=candidate;recoverable=recoverEdit(edits);if($('#draft-note'))$('#draft-note').textContent='Another tab saved a different draft. Download this version to keep both.';announce('Both versions are kept for now. Download this version before closing this tab.');return;}
  if($('#draft-note'))$('#draft-note').textContent=outcome==='ok'?(edits?'Newer edits are still open':'Saved on this device · not published'):'Not saved · download a copy to keep it';note(outcome==='ok',outcome==='ok'?'Draft saved.':'Draft was not saved.');if(outcome==='ok'&&edits)recoverable=recoverEdit(edits);
 }else if(f.id==='plan-form'&&Object.hasOwn(routePlans,r)){
  e.preventDefault();const p=routePlans[r];const draft=Object.fromEntries(p.fields.map(([k])=>[k,f.elements[k].value.trim()]));if(!draft[p.fields[0][0]])return;
  const status=await mutate(l=>{l[p.slot]=draft;});if(status==='ok')render({move:true});note(status==='ok',status==='ok'?p.button.replace('Save ','Saved ')+'.':'Plan was not saved.');
 }
});
addEventListener('hashchange',()=>{if(current==='studio'&&route()!=='studio'&&(unfinished()||beat.isMonitoring())){restoreHash('studio');studioWarning();return;}render({move:true});});
addEventListener('beforeunload',e=>{if(unfinished()||pendingTake()||boothMix.output()||(edits&&!recoverable)){e.preventDefault();e.returnValue=true;}});
addEventListener('pagehide',()=>{beat.clear();boothMix.release();micMonitor.release();recorder.leave(true);});
const memberDialog=$('#member-dialog'), memberFrame=$('#member-frame'), closeMemberDialog=$('#member-dialog-close');
let accountOpener=null;
document.addEventListener('click',e=>{
 const opener=e.target.closest('[data-account-popup]');if(!opener||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||!memberDialog?.showModal)return;
 e.preventDefault();accountOpener=opener;memberFrame.src='/signup/?embed=1';memberDialog.showModal();document.body.classList.add('mw-account-open');closeMemberDialog.focus();
});
closeMemberDialog.onclick=()=>memberDialog.close();
memberDialog.addEventListener('close',()=>{memberFrame.removeAttribute('src');memberFrame.style.removeProperty('height');document.body.classList.remove('mw-account-open');accountOpener?.focus();accountOpener=null;});
window.addEventListener('message',e=>{if(e.origin!==location.origin||e.source!==memberFrame.contentWindow||!memberDialog.open)return;if(e.data?.type==='merswel:member-ready'){location.assign('/signup/');return;}if(e.data?.type==='merswel:account-height'&&Number.isFinite(e.data.height)&&e.data.height>0&&e.data.height<3000){const max=Math.max(230,Math.floor(innerHeight*.9)-48);memberFrame.style.height=Math.max(220,Math.min(max,e.data.height+8))+'px';}});
render();
