const guides={
 signup:[['h1','Open the Merswel signup page for approved founding accounts. Studio and Build are also available as a guest.']],
 thread:[['h1','Merswel is designed to bring favorite creators, channels, audiences, business and digital assets into one workspace. Connected experiences are rolling out in stages. Sign up with an approved founding email or enter Arcade below.']],
 studio:[['h1','Choose Camera Lab for video or Booth for audio. Start the room to request device access. You can record and save a take on this device. Streaming is not enabled.']],
 build:[['h1','Choose a template, edit the title and copy, and save a draft on this device. Nothing is published.']],
 shop:[['h1','Browse concepts or save gear picks on this device. Items are not for sale.']],
 arcade:[['h1','Play Quick Reflex Free with no account. Egg Timing, Penalty Lab, and Reaction Test are available.']],
 storefront:[['h1','Name a shop and save one example offering. This is a local plan, not a store or checkout.']],
 audience:[['h1','Save a plan for where to share your work. Merswel does not send or publish it.']],
 help:[['h1','Learn what is available now and what stays on this device.']],
 accessibility:[['h1','You can use a keyboard, larger text, a higher contrast mode, or the written guide.']]
};
const titles={signup:'Member access',thread:'Home',studio:'Studio',build:'Build',shop:'Shop',arcade:'Arcade','quick-reflex-free':'Quick Reflex',help:'Help',accessibility:'Accessibility',storefront:'Shop draft',audience:'Audience plan'};
export const libraryTitle=route=>'Merswel | '+(titles[route]??'Home');
export function localGuideVoice(voices){return voices.find(v=>v.localService&&/^en(?:[-_]|$)/i.test(v.lang))??null;}
export function createGuidePlayer({synth,Utterance,changed=()=>{}}){
 let stamp=0,active=false;
 function stop(announce=''){stamp++;const was=active;active=false;if(was)synth?.cancel();changed({playing:false,index:null,message:announce});}
 function play(segments){
  if(active)stop();
  const voice=synth&&Utterance?localGuideVoice(synth.getVoices()):null;
  if(!voice){changed({playing:false,index:null,message:'No local English voice is available in this browser. You can still read the guide below.'});return false;}
  const tag=++stamp;active=true;
  function say(i){if(tag!==stamp)return;
   if(i>=segments.length){active=false;changed({playing:false,index:null,message:'Guide finished.'});return;}
   const u=new Utterance(segments[i][1]);u.voice=voice;u.lang=voice.lang;u.rate=.9;
   changed({playing:true,index:i,message:i===0?'Playing the page guide.':''});
   u.onend=()=>say(i+1);
   u.onerror=()=>{if(tag===stamp)stop('The device voice stopped. The text guide is still available.');};
   try{synth.speak(u);}catch{if(tag===stamp)stop('Could not start this device voice. The text guide is still available.');}
  }
  say(0);return true;
 }
 return {play,stop,playing:()=>active};
}
export function mountAccess({screen,root}){
 const $=s=>root.querySelector(s), button=$('#read-guide'), status=$('#guide-voice-status'), text=$('#guide-text'), size=$('#larger-text'), contrast=$('#high-contrast'), panel=$('#access-panel'), fallback=$('#guide-fallback'), hide=$('#hide-guide');
 let currentRoute='thread';
 hide.onclick=()=>{panel.hidden=true;button.focus();};
 const pref='merswel.ui.preferences.v1';let values={size:false,contrast:false}, segments=guides.thread, activeEl=null;
 try{values={...values,...JSON.parse(localStorage.getItem(pref))};}catch{}
 function display(){
  document.documentElement.classList.toggle('larger-text',Boolean(values.size));
  document.documentElement.classList.toggle('high-contrast',Boolean(values.contrast));
  size.setAttribute('aria-pressed',String(Boolean(values.size)));contrast.setAttribute('aria-pressed',String(Boolean(values.contrast)));
 }
 function set(k){values[k]=!values[k];display();try{localStorage.setItem(pref,JSON.stringify(values));}catch{}}
 size.onclick=()=>set('size');contrast.onclick=()=>set('contrast');display();
 const player=createGuidePlayer({synth:globalThis.speechSynthesis,Utterance:globalThis.SpeechSynthesisUtterance,changed:({playing,index,message})=>{
  $('#read-guide-label').textContent=playing?'Stop audio':'Hear page';
  if(message)status.textContent=message;
  activeEl?.classList.remove('reading-now');activeEl=index===null?null:screen.querySelector(segments[index]?.[0]??'h1');activeEl?.classList.add('reading-now');
 }});
 button.onclick=()=>{if(player.playing())player.stop('Guide stopped.');else{if(!player.play(segments)){panel.hidden=false;fallback.hidden=false;}}};
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&player.playing())player.stop('Guide stopped.');});
 addEventListener('pagehide',()=>player.stop());
 return {route(r){player.stop();currentRoute=r;panel.hidden=currentRoute!=='accessibility';hide.hidden=currentRoute==='accessibility';fallback.hidden=true;status.textContent='';segments=guides[r]??guides.thread;text.replaceChildren(...segments.map(([,cue])=>{const p=document.createElement('p');p.textContent=cue;return p;}));document.title=libraryTitle(r);}};
}
