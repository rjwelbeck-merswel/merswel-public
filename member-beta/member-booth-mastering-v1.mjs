import {encodeProtectedWav,RATE,MAX_SECONDS} from './member-booth-mix-core-v1.mjs';

// Local offline processing only. Preserve source PCM and return a separate WAV.
export const MASTER_PRESETS=Object.freeze({
 balanced:Object.freeze({label:'Balanced',description:'Gentle EQ, moderate compression and peak protection.',low:0,mid:0,high:1,threshold:-18,ratio:2.2,attack:.018,release:.2,makeup:2}),
 warm:Object.freeze({label:'Warm',description:'Fuller low end and softer high frequencies.',low:2,mid:-.5,high:-1.5,threshold:-20,ratio:2.8,attack:.025,release:.25,makeup:3}),
 presence:Object.freeze({label:'Presence',description:'More upper-mid clarity and brighter detail.',low:-1.5,mid:2.5,high:2,threshold:-17,ratio:3.2,attack:.008,release:.13,makeup:3})
});
const MAX_WAV=44+4*RATE*MAX_SECONDS;
const gainFromDb=db=>10**(db/20);
function ensureWav(blob){if(!(blob instanceof Blob)||blob.type!=='audio/wav'||blob.size<48||blob.size>MAX_WAV)throw Error('Render an owned Booth mix WAV of five minutes or less first.');}
export async function renderMasterWav(blob,preset,Offline=globalThis.OfflineAudioContext??globalThis.webkitOfflineAudioContext,stillCurrent=()=>true){
 ensureWav(blob);if(!Object.hasOwn(MASTER_PRESETS,preset))throw Error('Unknown mastering preset.');if(!Offline)throw Error('Local mastering is not supported by this browser.');
 const p=MASTER_PRESETS[preset],check=()=>{if(!stillCurrent())throw Error('Mastering cancelled. Originals unchanged.');};
 check();const input=await new Offline(2,1,RATE).decodeAudioData(await blob.arrayBuffer());check();
 if(![1,2].includes(input.numberOfChannels)||input.sampleRate!==RATE||!Number.isSafeInteger(input.length)||input.length<1||input.length>RATE*MAX_SECONDS)throw Error('Unsupported mix audio.');
 const ctx=new Offline(2,input.length,RATE),src=ctx.createBufferSource();src.buffer=input;
 function eq(type,freq,gain,q=1){const n=ctx.createBiquadFilter();n.type=type;n.frequency.value=freq;n.gain.value=gain;n.Q.value=q;return n;}
 const hp=eq('highpass',28,0,.707),low=eq('lowshelf',150,p.low),mid=eq('peaking',1900,p.mid,.85),high=eq('highshelf',6000,p.high),comp=ctx.createDynamicsCompressor(),gain=ctx.createGain();
 comp.threshold.value=p.threshold;comp.knee.value=18;comp.ratio.value=p.ratio;comp.attack.value=p.attack;comp.release.value=p.release;gain.gain.value=gainFromDb(p.makeup);
 src.connect(hp);hp.connect(low);low.connect(mid);mid.connect(high);high.connect(comp);comp.connect(gain);gain.connect(ctx.destination);src.start(0);
 const rendered=await ctx.startRendering();check();return encodeProtectedWav(rendered);
}
export function createBoothMastering({doc,make,verify,getMix,report,url=URL,available=()=>true}){
 const host=make('section');host.className='member-booth-mastering';host.setAttribute('aria-label','Local mastering');
 const title=make('h3','Master mix'),row=make('div');row.className='member-booth-mastering-controls';row.style.display='flex';row.style.flexWrap='wrap';row.style.gap='.45rem';
 const select=make('select');select.setAttribute('aria-label','Mastering preset');
 for(const [id,p] of Object.entries(MASTER_PRESETS)){const opt=make('option',p.label);opt.value=id;select.append(opt);}select.value='balanced';
 const button=(label,fn)=>{const b=make('button',label);b.type='button';b.onclick=fn;return b;};
 const render=button('Render master',()=>renderNow()),original=button('A · Original',()=>preview('original')),master=button('B · Mastered',()=>preview('master')),pause=button('Pause',()=>halt()),download=button('Download master WAV',()=>save());
 const status=make('p','');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 const audio=make('audio');audio.preload='metadata';audio.hidden=true;audio.controls=false;
 row.append(select,render,original,master,pause,download);host.append(title,row,status,audio);
 let generation=0,action=0,busy=false,out=null,source=null,active='',position=0,urls={};
 const note=msg=>{status.textContent=msg;};const failure=e=>e?.message||'Unable to process this mix.';
 const current=(g,a)=>generation===g&&(a===undefined||action===a)&&!!available();
 function paint(){const allow=!!available();render.disabled=!allow||busy;select.disabled=!allow||busy;original.disabled=!allow||busy||!source;master.disabled=!allow||busy||!out;pause.disabled=!allow||!active;download.disabled=!allow||busy||!out;original.setAttribute('aria-pressed',String(active==='original'));master.setAttribute('aria-pressed',String(active==='master'));}
 function halt(){++action;try{audio.pause();position=Number.isFinite(audio.currentTime)?audio.currentTime:0;}catch{}active='';paint();}
 function clear(){++generation;halt();source=null;out=null;position=0;busy=false;try{audio.removeAttribute('src');audio.load();}catch{} for(const u of Object.values(urls))url.revokeObjectURL(u);urls={};paint();}
 function reset(){clear();note(MASTER_PRESETS[select.value].description+' Render a separate WAV from the current mix. Originals unchanged.');}
 function suspend(){clear();note('Mastering suspended. Render again to preview.');}
 async function guard(g,a){if(!current(g,a))return false;try{await verify();}catch(e){if(current(g,a)){clear();note('Member access changed. Reopen Booth.');report?.(failure(e));}return false;}return current(g,a);}
 async function renderNow(){if(busy||!available())return;clear();const g=generation;busy=true;paint();note('Rendering a new local master…');try{
   if(!await guard(g))return;
   const mix=await getMix();if(!await guard(g))return;ensureWav(mix?.blob);
   const result=await renderMasterWav(mix.blob,select.value,undefined,()=>current(g));if(!await guard(g))return;
   source=mix.blob;out=result.blob;note('Master ready. Compare A/B before downloading. Originals unchanged.');
 }catch(e){if(current(g)){clear();note(failure(e));report?.(failure(e));}}finally{if(g===generation){busy=false;paint();}}}
 async function preview(which){if(!available()||busy||!source||!out)return;const g=generation,a=++action;try{
   const blob=which==='original'?source:out;if(!await guard(g,a))return;
   if(active){position=audio.currentTime;audio.pause();}if(!urls[which])urls[which]=url.createObjectURL(blob);if(audio.getAttribute('src')!==urls[which]){audio.src=urls[which];audio.load();}
   // Current time can be set before metadata arrives; browsers retain default start position.
   if(Number.isFinite(audio.duration)&&position>=audio.duration)position=0;try{audio.currentTime=position;}catch{} active=which;paint();await audio.play();
   if(!current(g,a)){if(g===generation&&a===action)audio.pause();return;}
   if(!await guard(g,a)){if(g===generation&&a===action)audio.pause();return;}
   note(which==='original'?'Playing original mix.':'Playing mastered copy.');
 }catch(e){if(current(g,a)){halt();note(failure(e));report?.(failure(e));}}}
 audio.onended=()=>{position=0;active='';paint();};
 async function save(){if(!available()||busy||!out)return;const g=generation;if(!await guard(g))return; if(!urls.master)urls.master=url.createObjectURL(out);if(!current(g))return;const a=make('a');a.href=urls.master;a.download='Booth-Mastered-'+select.value+'.wav';doc.body.append(a);try{a.click();}finally{a.remove();}note('Master WAV download requested. Originals unchanged.');report?.('Master WAV download requested.');}
 select.onchange=reset;
 reset();return {host,reset,canLeave:()=>!busy,suspend,pause:halt,async getMaster(){const g=generation;if(!out||busy||!available())return null;if(!await guard(g))return null;return {blob:out};}};
}
