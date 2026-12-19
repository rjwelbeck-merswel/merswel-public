import {paintWorld} from './qr-world.js';
import {saveParkRound,parkScoreText} from './park-score.js';

const optionsKey='merswel.quick-reflex.gamepad-overlay.v1';
const keepers=['left','right','center','left','right'];
const x={left:-1.2,center:0,right:1.2};
export const scoreEgg=(points,method)=>{const [low,high]=method==='boil'?[8,9]:[5,6];return points<low?'Too early':points>high?'Too late':'On target';};
export function shotResult(goals,attempt,aim){
 if(!Object.hasOwn(x,aim)||attempt>=keepers.length)return null;
 const goal=aim!==keepers[attempt];return {goal,goals:goals+Number(goal),attempt:attempt+1,keeper:keepers[attempt+1]??null};
}
export function controllerKeys(pad){
 const key=i=>Boolean(pad.buttons?.[i]?.pressed), a=pad.axes??[];
 return {left:key(14)||(a[0]??0)<-.5,right:key(15)||(a[0]??0)>.5,up:key(12)||(a[1]??0)<-.5,down:key(13)||(a[1]??0)>.5,confirm:key(0),back:key(1),settings:key(9)};
}
export function showTouch(wantsHidden,hasPad){return !wantsHidden||!hasPad;}
const titles={menu:'Quick Reflex',egg:'Egg Timing',penalty:'Penalty Lab',reaction:'Reaction Test',settings:'Game settings',world:'Explore the Block',upcoming:'Upcoming simulations'};
const looks=['Dusk','Daylight','Neon'];const lookKey='merswel.quick-reflex.art.v1';
export const upcomingSimulations=[
 ['Diamond Timing','Baseball · Read the pitch and time the swing.'],['Green Read','Golf · Pick your line and power.'],['Baseline Rally','Tennis · Read the bounce and find open court.'],
 ['Orbit Courier','Space logistics · Plan a cargo run between stations.'],['Lightline Lab','Engineering · Route light through a changing city block.'],
 ['Deep Sea Station','Ocean logistics · Coordinate supplies for an underwater station.'],['Backyard Hoops','Basketball · Short games at the park.'],
 ['Garage Workshop','Auto and engineering · Build on the existing garage job exercises.'],['Neighborhood Services','Dog walking, landscaping, and barbershop shifts.']
];
const text=(el,value)=>{el.textContent=value;};
const button=(action,name,tag='',primary=false)=>'<button class="qr-control'+(primary?' qr-primary':'')+'" data-game="'+action+'" '+tag+' type="button">'+name+'</button>';

export function mountQuickReflex({screen,brand,onExit,onNavigate,member=false}){
 const releaseBrand=brand?.cloneNode(true)?.outerHTML??'<span>Merswel</span>';
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 screen.innerHTML='<section class="qr-game" aria-label="Quick Reflex game" data-touch="on"><canvas aria-hidden="true" class="qr-render"></canvas><div class="qr-tint" aria-hidden="true"></div><header class="qr-hud"><strong>QUICK REFLEX '+(member?'':'<span>FREE PLAY</span>')+'</strong><div class="qr-head-controls">'+button('fullscreen','Full screen','data-platform-control')+button('settings','Settings','data-platform-control')+button('back','Exit game','data-back data-platform-control')+'</div></header><div class="qr-game-content"><h1 tabindex="-1"></h1><div class="qr-pane"></div></div><p class="qr-pad-hint" aria-live="off"></p><p class="qr-live sr" role="status" aria-live="polite"></p><div class="qr-splash" aria-hidden="true">'+releaseBrand+'<span>ARCADE</span></div></section>';
 const root=screen.querySelector('.qr-game'), h=root.querySelector('h1'), pane=root.querySelector('.qr-pane'), canvas=root.querySelector('canvas'), ctx=canvas.getContext('2d',{alpha:false}), live=root.querySelector('.qr-live'), backBtn=root.querySelector('[data-back]'), fullBtn=root.querySelector('[data-game="fullscreen"]'), splash=root.querySelector('.qr-splash');
 let mode='menu', beforeSettings='menu', heat=0, method='fry', finished=false, goals=0, attempt=0, ball=null, last='', reaction='idle', started=0, reactionTimer=0, previous={}, raf=0, active=true, connected=false, hide=false, look=0, dirty=true, pulseAt=0;
 try{hide=localStorage.getItem(optionsKey)==='1';const wanted=looks.indexOf(localStorage.getItem(lookKey));if(wanted>=0)look=wanted;}catch{}
 document.body.classList.add('qr-in-game');
 const splashTimer=reduced.matches?0:setTimeout(()=>splash.remove(),660);if(reduced.matches)splash.remove();
 if(!root.requestFullscreen||!document.fullscreenEnabled)fullBtn.hidden=true;
 function row(content,cls='qr-actions'){return '<div class="'+cls+'">'+content+'</div>';}
 function announce(s){text(live,s);}
 function info(){return '<p class="qr-input-help"><span data-input-status>Touch or keyboard ready.</span> <span>Controller: stick or D-pad to choose, A / Cross to select, B / Circle to go back, Start / Options for settings.</span></p>';}
 function focusHint(){
  const options=choices(), choice=options.includes(document.activeElement)?document.activeElement:options[0];
  root.querySelector('.qr-pad-hint').textContent=choice?'A / Cross · '+choice.textContent.trim():'';
 }
 function updateInput(){
  root.dataset.touch=showTouch(hide,connected)?'on':'off';
  root.querySelectorAll('[data-input-status]').forEach(el=>text(el,connected?'Controller detected.':'Touch or keyboard ready. Press a controller button to connect.'));
 }
 function redraw(moveFocus=false){
  text(h,titles[mode]);text(backBtn,mode==='menu'?'Exit game':mode==='settings'?'Close settings':'Game menu');
  const b=button;
  if(mode==='menu'){
   pane.innerHTML='<p class="qr-eyebrow">MERSWEL ARCADE'+(member?'':' / FREE')+'</p><p>One block. Pick a game and jump in.</p>'+row(
    b('open-egg','<strong>Egg Timing</strong><small>Kitchen · Pan-fry or boil</small>','data-nav-choice',true)+
    b('open-penalty','<strong>Penalty Lab</strong><small>Park · Five shots</small>','data-nav-choice')+
    b('open-reaction','<strong>Reaction Test</strong><small>Quick challenge · One tap</small>','data-nav-choice'),'qr-game-menu')+(member?row(b('open-world','Explore the Block','data-nav-choice')+b('open-upcoming','Upcoming simulations','data-nav-choice')):'')+info();
  }else if(mode==='world'&&member){
   pane.innerHTML='<p>Pick up where you left off in one of the connected simulations.</p>'+row(
    b('go-story','<strong>Neighborhood Shift</strong><small>Home, bodega, park and work</small>','data-nav-choice',true)+
    b('go-cookout','<strong>Cookout Day</strong><small>Groceries and Egg Duel</small>','data-nav-choice')+
    b('go-dispatch','<strong>Dispatch Desk</strong><small>Match rides to drivers</small>','data-nav-choice'),'qr-game-menu')+row(b('surprise','Pick a story for me','data-nav-choice'))+'<p class="qr-input-help">These open the current story previews. Your browser-local progress is preserved.</p>';
  }else if(mode==='upcoming'&&member){
   pane.innerHTML='<p>Planned simulations. Not playable yet.</p><ul class="qr-roadmap">'+upcomingSimulations.map(([title,desc])=>'<li><strong>'+title+'</strong><small>'+desc+'</small></li>').join('')+'</ul>'+row(b('back','Back to game menu','data-nav-choice',true));

  }else if(mode==='settings'){
   pane.innerHTML='<p>Touch controls stay available if your controller disconnects. The game fits portrait and landscape.</p>'+row(
    b('touch',hide?'Touch controls: Hide with controller':'Touch controls: Show','aria-pressed="'+hide+'" data-nav-choice',true)+b('look','Art style: '+looks[look],'data-nav-choice')+b('back','Resume','data-nav-choice'))+info()+
    '<p class="qr-input-help">Keyboard: arrows to choose, Enter to select, Escape to go back. The Settings and Exit buttons stay visible.</p>';
  }else if(mode==='egg'){
   pane.innerHTML='<p>'+(method==='boil'?'Boil target: 8–9':'Pan-fry target: 5–6')+' heat points. A game simulation, not cooking instructions.</p><div class="qr-score"><progress max="12" value="'+Math.min(heat,12)+'" aria-label="Simulated heat"></progress><strong>'+heat+' heat points</strong><span>'+last+'</span></div>'+
    row((finished?b('egg-reset','Cook again','data-nav-choice',true):b('egg-1','Gentle +1','data-nav-choice')+b('egg-2','High +2','data-nav-choice')+b('egg-stop','Stop cooking','data-nav-choice',true))+b('egg-method',method==='fry'?'Switch to boil':'Switch to pan-fry','data-nav-choice'));
  }else if(mode==='penalty'){
   pane.innerHTML='<div class="qr-score"><strong>'+goals+' goals / '+attempt+' of 5 shots</strong><span>'+(attempt===5?'Full time.':'Keeper leans '+keepers[attempt]+'.')+' '+last+'</span><small>'+parkScoreText()+'</small></div>'+
    row(attempt===5?b('penalty-reset','Play another round','data-nav-choice',true):b('shot-left','Shoot left','data-nav-choice')+b('shot-center','Shoot center','data-nav-choice',true)+b('shot-right','Shoot right','data-nav-choice'));
  }else{
   const state={idle:'Press Start to begin.',wait:'Wait for GO.',go:'GO!',done:last,early:'Too early. Try again.'}[reaction];
   pane.innerHTML='<div class="qr-score"><strong>'+state+'</strong></div>'+row(b('react',reaction==='go'?'Tap now':reaction==='wait'?'Hold…':reaction==='idle'?'Start':'Try again','data-nav-choice',true));
  }
  root.dataset.scene=mode;updateInput();dirty=true;
  if(moveFocus)h.focus({preventScroll:true});focusHint();
 }
 function open(next){
  clearTimeout(reactionTimer);
  mode=next;last='';heat=0;finished=false;method='fry';goals=0;attempt=0;ball=null;reaction='idle';redraw(true);
 }
 function leave(){
  if(document.fullscreenElement===root)document.exitFullscreen?.()?.catch(()=>{});
  onExit();
 }
 function action(a){
  if(!active)return;
  const focused=document.activeElement, held=focused?.closest?.('[data-game]')?.dataset.game;
  if(splash.isConnected)splash.remove();
  if(a==='back'){if(mode==='settings'){mode=beforeSettings;redraw(true);return;}if(mode!=='menu'){open('menu');return;}leave();return;}
  if(a==='fullscreen'){if(document.fullscreenElement===root)document.exitFullscreen?.().catch(()=>{});else root.requestFullscreen?.({navigationUI:'hide'}).catch(()=>{announce('Full-screen mode is unavailable; the game still fills this browser view.');});return;}
  if(a==='settings'){if(mode==='settings'){action('back');return;}if(mode==='reaction'&&['wait','go'].includes(reaction)){clearTimeout(reactionTimer);reaction='idle';}beforeSettings=mode;mode='settings';redraw(true);return;}
  if(a==='touch'&&mode==='settings'){hide=!hide;try{localStorage.setItem(optionsKey,hide?'1':'0');}catch{}announce(showTouch(hide,connected)?'Touch controls visible.':'Touch controls hidden.');redraw();pane.querySelector('[data-game="touch"]').focus();return;}
  if(a==='look'&&mode==='settings'){look=(look+1)%looks.length;try{localStorage.setItem(lookKey,looks[look]);}catch{}redraw();pane.querySelector('[data-game="look"]').focus();announce(looks[look]+' art style.');return;}
  if(mode==='world'&&member){
   const storyRoutes={ 'go-story':'neighborhood-shift','go-cookout':'cookout-day','go-dispatch':'dispatch-desk' };
   if(a==='surprise'){const scenes=Object.values(storyRoutes);onNavigate(scenes[Math.floor(Math.random()*scenes.length)]);return;}
   if(Object.hasOwn(storyRoutes,a)){onNavigate(storyRoutes[a]);return;}
  }
  if(a.startsWith('open-')&&mode==='menu'){const next=a.slice(5);if(Object.hasOwn(titles,next)&&(!['world','upcoming'].includes(next)||member))open(next);return;}
  if(mode==='egg'){
   if(a==='egg-method'){method=method==='fry'?'boil':'fry';heat=0;finished=false;last='';}
   if(a==='egg-reset'){heat=0;finished=false;last='';}
   if(a==='egg-1'&&!finished)heat=Math.min(99,heat+1);
   if(a==='egg-2'&&!finished)heat=Math.min(99,heat+2);
   if(a==='egg-stop'&&!finished){finished=true;last=scoreEgg(heat,method)+'!';}
   announce(last||heat+' heat points.');
  }else if(mode==='penalty'){
   if(a==='penalty-reset'){goals=0;attempt=0;ball=null;last='';}
   else if(a.startsWith('shot-')){
    const aim=a.slice(5), next=shotResult(goals,attempt,aim);if(!next)return;
    ({goals,attempt}=next);last=next.goal?'Goal!':'Saved.';ball=x[aim];pulseAt=performance.now();
    if(attempt===5)saveParkRound(goals);
   }
   announce(last+' '+goals+' goals from '+attempt+' shots.');
  }else if(mode==='reaction'&&a==='react'){
   if(reaction==='wait'){clearTimeout(reactionTimer);reaction='early';announce('Too early.');}
   else if(reaction==='go'){last=Math.round(performance.now()-started)+' ms';reaction='done';announce(last);}
   else{reaction='wait';announce('Wait for GO.');reactionTimer=setTimeout(()=>{if(!active||mode!=='reaction')return;started=performance.now();reaction='go';redraw();pane.querySelector('[data-game="react"]')?.focus({preventScroll:true});announce('Go!');},1150+Math.random()*1000);}
  }else return;
  redraw();
  const target=[...pane.querySelectorAll('[data-nav-choice]')].find(el=>el.dataset.game===held)??pane.querySelector('[data-nav-choice]');
  target?.focus({preventScroll:true});
 }
 function choices(){return [...pane.querySelectorAll('[data-nav-choice]')];}
 function navigate(delta){
  const els=choices();if(!els.length)return;
  const i=els.indexOf(document.activeElement), next=i<0?(delta<0?els.length-1:0):(i+delta+els.length)%els.length;
  els[next].focus({preventScroll:true});
 }
 function confirm(){const el=document.activeElement.closest?.('[data-game]')??choices()[0];if(el)action(el.dataset.game);}
 const keydown=e=>{
  if(!root.contains(document.activeElement)||e.altKey||e.metaKey||e.ctrlKey)return;
  const moves={ArrowLeft:-1,ArrowUp:-1,ArrowRight:1,ArrowDown:1};
  if(e.key==='Escape'){e.preventDefault();action('back');}
  else if(Object.hasOwn(moves,e.key)){e.preventDefault();navigate(moves[e.key]);}
  else if((e.key==='Enter'||e.key===' ')&&!document.activeElement.closest('[data-game]')){e.preventDefault();confirm();}
 };
 const click=e=>{const hit=e.target.closest('[data-game]');if(hit)action(hit.dataset.game);};
 const resize=()=>{dirty=true;};
 function frame(now){
  if(!active)return;
  let pad=null;try{pad=Array.from(navigator.getGamepads?.()??[]).find(p=>p?.connected&&p.mapping==='standard')??null;}catch{}
  if(Boolean(pad)!==connected){connected=Boolean(pad);previous={};updateInput();announce(connected?'Controller detected.':'Controller disconnected. Touch controls are back.');}
  if(pad){
   const keys=controllerKeys(pad), press=k=>keys[k]&&!previous[k];
   if(press('settings'))action('settings');
   else if(press('back'))action('back');
   else if(press('confirm'))confirm();
   else if(press('left')||press('up'))navigate(-1);
   else if(press('right')||press('down'))navigate(1);
   previous=keys;
  }
  if(!active)return;
  const view=mode==='settings'?beforeSettings:mode;
  const current=now-pulseAt, flying=view==='penalty'&&ball!==null&&current<480&&!reduced.matches;
  if(ctx&&(dirty||flying)){
   const w=Math.round(canvas.clientWidth),ht=Math.round(canvas.clientHeight);
   if(w>0&&ht>0){
    const ratio=Math.min(1.6,devicePixelRatio||1,1400/w,1200/ht), W=Math.round(w*ratio),H=Math.round(ht*ratio);
    if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H;}
    const t=ball===null?0:reduced.matches?1:Math.min(1,current/465);
    paintWorld(ctx,W,H,['egg','penalty'].includes(view)?view:'menu',{look:looks[look],points:heat,keeper:x[keepers[Math.min(attempt,4)]],ball:[(ball??0)*t,.08+Math.sin(t*Math.PI)*.45,2.4-7*t]});
    dirty=flying;
   }
  }
  raf=requestAnimationFrame(frame);
 }
 root.addEventListener('click',click);root.addEventListener('keydown',keydown);root.addEventListener('focusin',focusHint);addEventListener('resize',resize);
 redraw(true);raf=requestAnimationFrame(frame);
 return ()=>{active=false;clearTimeout(reactionTimer);clearTimeout(splashTimer);cancelAnimationFrame(raf);removeEventListener('resize',resize);document.body.classList.remove('qr-in-game');if(document.fullscreenElement===root)document.exitFullscreen?.()?.catch(()=>{});};
}
