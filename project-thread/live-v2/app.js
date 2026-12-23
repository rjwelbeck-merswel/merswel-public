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
 return '<header class="mw-front-hero mw-public-hero mw-celestial-hero"><div class="mw-celestial-copy"><p class="mw-signature">Create. Connect. Showcase.</p><h1 class="mw-front-title">Your creators.<br>Your audience.<br><span>One place.</span></h1><p class="lead">A workspace designed to bring your favorite creators and social channels together, help you reach audiences across platforms, and manage your business and digital assets.</p><p class="mw-release-note">Connected experiences are rolling out in stages.</p></div><div class="mw-orbit-scene" role="img" aria-label="Concept illustration of YouTube, Kick, Rumble, Facebook, Instagram and TikTok screens converging into one Merswel workspace; integrations are being introduced in stages"><svg class="mw-orbit-paths" viewBox="0 0 600 430" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="mw-orbit-gold" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#9e394b" stop-opacity=".25"/><stop offset=".48" stop-color="#e7c38a" stop-opacity=".8"/><stop offset="1" stop-color="#fff1be" stop-opacity=".08"/></linearGradient><radialGradient id="mw-orbit-core"><stop stop-color="#b78551" stop-opacity=".19"/><stop offset="1" stop-color="#9e394b" stop-opacity="0"/></radialGradient></defs><ellipse cx="300" cy="215" rx="208" ry="161" fill="url(#mw-orbit-core)"/><g fill="none" stroke="#d8a65d" stroke-opacity=".18"><ellipse cx="300" cy="215" rx="263" ry="123" transform="rotate(-22 300 215)"/><ellipse cx="300" cy="215" rx="246" ry="156" transform="rotate(23 300 215)"/><ellipse cx="300" cy="215" rx="164" ry="186" stroke-dasharray="3 9"/></g><g class="mw-orbit-connect" fill="none" stroke="url(#mw-orbit-gold)" stroke-width="1.8"><path d="M98 72Q185 92 300 215"/><path d="M68 215Q184 213 300 215"/><path d="M98 357Q185 326 300 215"/><path d="M502 72Q415 92 300 215"/><path d="M532 215Q416 213 300 215"/><path d="M502 357Q415 326 300 215"/></g><g fill="#fce8bb"><circle cx="56" cy="32" r="1.4" opacity=".48"/><circle cx="177" cy="44" r="1.1" opacity=".74"/><circle cx="425" cy="28" r="1.5" opacity=".46"/><circle cx="550" cy="40" r=".9" opacity=".73"/><circle cx="30" cy="144" r="1.2" opacity=".4"/><circle cx="573" cy="142" r="1.6" opacity=".5"/><circle cx="13" cy="298" r="1.1" opacity=".7"/><circle cx="585" cy="314" r="1.4" opacity=".5"/><circle cx="181" cy="398" r="1.3" opacity=".6"/><circle cx="411" cy="400" r="1.2" opacity=".6"/><circle cx="300" cy="18" r="1" opacity=".6"/><circle cx="300" cy="412" r="1.5" opacity=".5"/></g></svg><div class="mw-orbit-screens" aria-hidden="true"><div class="mw-source mw-src-youtube"><span class="mw-source-top"><span class="mw-source-mark">▶</span>YouTube</span><div class="mw-source-preview"><i></i><i></i><i></i></div></div><div class="mw-source mw-src-kick"><span class="mw-source-top"><span class="mw-source-mark">K</span>Kick</span><div class="mw-source-preview"><i></i><i></i><i></i></div></div><div class="mw-source mw-src-rumble"><span class="mw-source-top"><span class="mw-source-mark">▶</span>Rumble</span><div class="mw-source-preview"><i></i><i></i><i></i></div></div><div class="mw-source mw-src-facebook"><span class="mw-source-top"><span class="mw-source-mark">f</span>Facebook</span><div class="mw-source-preview"><i></i><i></i><i></i></div></div><div class="mw-source mw-src-instagram"><span class="mw-source-top"><span class="mw-source-mark">◉</span>Instagram</span><div class="mw-source-preview"><i></i><i></i><i></i></div></div><div class="mw-source mw-src-tiktok"><span class="mw-source-top"><span class="mw-source-mark">♪</span>TikTok</span><div class="mw-source-preview"><i></i><i></i><i></i></div></div><div class="mw-orbit-hub"><div class="mw-hub-header"><svg viewBox="0 0 46 46" width="22" height="22" fill="none" aria-hidden="true"><path stroke="#e7c38a" stroke-width="1.5" d="M6 5h34v26L23 42 6 31z"/><path fill="#e7c38a" d="M11 12h6l6 8 6-8h6v18l-6-4v-5l-6 8-6-8v9l-6-4z"/></svg><strong>MERSWEL</strong><span></span></div><div class="mw-hub-body"><div class="mw-hub-media"><span></span><span></span><span></span></div><div class="mw-hub-tools"><i>Discover</i><i>Create</i><i>Manage</i></div></div><div class="mw-hub-foot"><b>ONE WORKSPACE</b><span></span></div></div></div><span class="mw-orbit-label">Your world, connected</span></div></header><section class="mw-home-arcade" aria-labelledby="home-arcade-title"><div class="mw-arcade-title"><h2 id="home-arcade-title">Arcade</h2><span class="mw-arcade-caption">Play without an account</span></div><a class="mw-game-window" href="#quick-reflex-free" data-home-game aria-label="Play Quick Reflex"><img src="/project-thread/live-v2/quick-reflex-block.svg" alt="" width="720" height="400"><div class="mw-game-cover"><div><p class="mw-signature">Merswel Arcade</p><h3>Quick Reflex</h3><p>Step into the neighborhood.</p></div><span class="mw-game-play" aria-hidden="true"><svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg></span></div></a></section><section class="mw-faq" aria-labelledby="faq-heading"><h2 id="faq-heading">FAQs</h2><details><summary>What is Merswel?</summary><p>A workspace to discover, create, and showcase your work in one place. Member features are being connected in stages.</p></details><details><summary>How do I create an account?</summary><p>Select Sign up and enter your email. Founding access currently requires an approved email address; verify it using the code sent to your inbox. Google and Facebook buttons will become available once their sign-in connections are configured.</p></details><details><summary>Can I use Arcade without an account?</summary><p>Yes. You can explore Arcade as a guest, without linking an account.</p></details><details><summary>Do I need to connect social media accounts?</summary><p>No. Connecting supported platforms will be optional; Merswel will ask for permission before accessing a connected account.</p></details><details><summary>Who can find my profile?</summary><p>Your name and handle are discoverable by signed-in members by default. Make your account private in Settings to hide it from general search; exact handles can still open a limited profile.</p></details></section>';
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
