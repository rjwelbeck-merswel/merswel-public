import {createTrackEditor,trackSettings,clipPlan,connectTrack} from './member-booth-edit-v1.mjs';
import {encodeProtectedWav,RATE,MAX_SECONDS} from './member-booth-mix-core-v1.mjs';
// Local, nondestructive arrangement preview. Every waveform represents decoded owned audio.
export function waveformPeaks(buffer,count=96,from=0,to=buffer?.length){
 const n=buffer?.length;if(!Number.isSafeInteger(n)||n<1||!Number.isInteger(count)||count<1)return [];
 const lo=Math.max(0,Math.min(n-1,Math.floor(from))),hi=Math.max(lo+1,Math.min(n,Math.ceil(to))),span=hi-lo;
 const a=buffer.getChannelData(0),b=buffer.numberOfChannels>1?buffer.getChannelData(1):a;
 return Array.from({length:count},(_,i)=>{let peak=0;const start=lo+Math.floor(i*span/count),end=Math.min(hi,Math.max(start+1,lo+Math.ceil((i+1)*span/count)));for(let j=start;j<end;j++){peak=Math.max(peak,Math.abs(a[j]||0),Math.abs(b[j]||0));}return Math.min(1,peak);});
}
export function audibleTracks(tracks){const solo=tracks.some(x=>x.solo&&!x.mute&&x.buffer);return tracks.filter(x=>x.buffer&&!x.mute&&(!solo||x.solo));}
export async function renderArrangementWav(tracks,duration,Offline=globalThis.OfflineAudioContext??globalThis.webkitOfflineAudioContext){
 if(!Offline||!Number.isFinite(duration)||duration<=0||duration>MAX_SECONDS||!tracks.length)throw Error('Choose audio for a WAV export of five minutes or less.');
 const frames=Math.ceil(duration*RATE),ctx=new Offline(2,frames,RATE);
 for(const t of tracks){if(!t.buffer||!Number.isFinite(t.volume)||t.volume<0||t.volume>1)throw Error('Invalid track.');connectTrack(ctx,t,{limit:duration});}
 return encodeProtectedWav(await ctx.startRendering());
}
export function createArrangement({doc,AudioContext,canPreview,stopOther,report,verify,make,url=URL,onTrackSelect=()=>{},onDirty=()=>{},onState=()=>{},onEditorClose=()=>{}}){
 const host=make('section');host.className='member-booth-arranger';host.setAttribute('aria-label','Multitrack timeline');
 const title=make('h3','Timeline');const top=make('div');top.className='member-booth-arranger-top';
 const button=(label,fn)=>{const b=make('button',label);b.type='button';b.onclick=fn;return b};
 const play=button('▶',()=>void toggle()),stop=button('↺',()=>halt(true)),exportMix=button('Export',()=>void exportAudio());
 const seek=make('input');seek.type='range';seek.min=0;seek.max=0;seek.step=.05;seek.value=0;seek.setAttribute('aria-label','Timeline playhead');
 const clock=make('output','0:00 / 0:00');clock.className='member-booth-arranger-time';
 const tracksHost=make('div');tracksHost.className='member-booth-arranger-tracks';
 const notes=make('p','');notes.hidden=true;
 play.setAttribute('aria-label','Play timeline');stop.setAttribute('aria-label','Reset timeline');exportMix.setAttribute('aria-label','Export mix WAV');top.append(play,stop,exportMix,clock);host.append(top,seek,tracksHost);
 const tracks=new Map();let ctx=null,position=0,startTime=0,playing=false,sources=[],timer=null,gen=0,allow=true,loading=false,signature='',starting=false,exporting=false,selectedKey='',recording=false;
 const fmt=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
 const length=()=>Math.max(0,...[...tracks.values()].map(t=>t.buffer?(clipPlan(t.buffer.duration,t.settings)?.start||0)+(clipPlan(t.buffer.duration,t.settings)?.duration||0):0));
 const exportLength=()=>tracks.get('beat')?.buffer?.duration||length();
 const applyEdit=(key,settings)=>{const t=tracks.get(key);if(!t?.buffer)return;halt();t.settings=trackSettings(settings,t.buffer.duration);paintWave(t);onDirty();paint();};
 const editor=createTrackEditor({doc,make,report,onClose:()=>{halt();host.hidden=false;onEditorClose();paint()},onApply:applyEdit,onPreview:(key,settings)=>{if(playing){halt();return;}applyEdit(key,settings);position=0;void toggle(key);}});
 async function context(){if(ctx)return ctx;const C=AudioContext();if(!C||typeof C.prototype?.decodeAudioData!=='function')throw Error('Audio preview unavailable in this browser.');ctx=new C();if(typeof ctx.decodeAudioData!=='function')throw Error('Audio waveform preview unavailable.');return ctx;}
 function time(){return playing?Math.max(0,Math.min(length(),position+(ctx.currentTime-startTime))):position}
 function paint(){const duration=length(),t=Math.min(duration,time());seek.max=duration;seek.value=t;clock.textContent=fmt(t)+' / '+fmt(duration);play.textContent=playing?'Ⅱ':'▶';play.setAttribute('aria-label',playing?'Pause timeline':'Play timeline');play.hidden=!tracks.size;exportMix.hidden=!tracks.size;stop.hidden=true;play.disabled=!allow||loading||starting||exporting||!duration||!canPreview();exportMix.disabled=!allow||loading||exporting||!duration||!canPreview()||!audibleTracks([...tracks.values()]).length;stop.disabled=!allow||(!playing&&!position);seek.disabled=!allow||!duration||!canPreview();seek.hidden=!tracks.size;clock.hidden=recording||!tracks.size;for(const r of tracks.values()){r.muteBtn.disabled=!allow||!r.buffer;r.soloBtn.disabled=!allow||!r.buffer;r.level.disabled=!allow||!r.buffer;r.exportBtn.disabled=!allow||exporting||!r.buffer||!canPreview();r.muteBtn.setAttribute('aria-pressed',String(r.mute));r.soloBtn.setAttribute('aria-pressed',String(r.solo));r.label.setAttribute('aria-pressed',String(r.key===selectedKey));r.label.disabled=!allow; r.wave.style?.setProperty('--progress',duration?100*t/duration+'%':'0%');const p=r.buffer?clipPlan(r.buffer.duration,r.settings):null;r.wave.style?.setProperty('--clip-start',duration&&p?100*p.start/duration+'%':'0%');r.wave.style?.setProperty('--clip-width',duration&&p?100*p.duration/duration+'%':'0%');}onState(availability());}
 function availability(){return {selectedReady:allow&&!loading&&!starting&&!exporting&&!!tracks.get(selectedKey)?.buffer&&canPreview(),hasAudio:allow&&!loading&&!starting&&!exporting&&audibleTracks([...tracks.values()]).length>0&&canPreview()};}
 function openEditor(){const t=tracks.get(selectedKey);if(!availability().selectedReady||!t?.buffer)return false;halt();host.hidden=true;editor.open({key:t.key,name:t.name,duration:t.buffer.duration,settings:t.settings,peaks:waveformPeaks(t.buffer)});return true;}
 function halt(reset=false){if(playing)position=time();playing=false;for(const s of sources){try{s.src.stop();for(const n of s.nodes||[s.src,s.gain])n.disconnect()}catch{}}sources=[];if(timer!==null)clearInterval(timer);timer=null;if(reset)position=0;paint()}
 function levels(){onDirty();const audible=new Set(audibleTracks([...tracks.values()]));for(const s of sources){const val=audible.has(s.track)?s.track.volume:0;try{s.gain.gain.setTargetAtTime(val,ctx.currentTime,.015)}catch{s.gain.gain.value=val}}paint()}
 async function toggle(onlyKey=''){if(playing){halt();return;}if(!allow||loading||starting||exporting||!canPreview()||!length())return;const token=gen;starting=true;paint();try{
   await verify();if(token!==gen||!canPreview()||!allow)return;
   const c=await context();await c.resume();if(token!==gen||!canPreview()||!allow)return;
   stopOther();if(position>=length())position=0;const audible=new Set(onlyKey?[tracks.get(onlyKey)]:audibleTracks([...tracks.values()]));startTime=c.currentTime+.05;playing=true;
   for(const track of tracks.values()){if(!track.buffer)continue;const graph=connectTrack(c,track,{startTime,position,volume:audible.has(track)?track.volume:0});if(graph)sources.push(graph);}
   timer=setInterval(()=>{if(time()>=length()){halt(true);return;}paint();},80);paint();
 }catch(e){halt();report(e.message||'Could not play mix.');}finally{starting=false;paint();}}
 seek.oninput=()=>{if(!allow||!canPreview())return;const resume=playing,target=Number(seek.value);halt();position=Math.max(0,Math.min(length(),target));paint();if(resume)void toggle()};
 async function exportAudio(track){if(exporting||loading||!allow||!canPreview())return;const token=gen;exporting=true;paint();halt();try{
 await verify();if(token!==gen||!canPreview())return;const list=track?[{...track,volume:1}]:audibleTracks([...tracks.values()]);const duration=exportLength();report('Rendering local WAV…');
 const out=await renderArrangementWav(list,duration);await verify();if(token!==gen||!canPreview())return;
 const u=url.createObjectURL(out.blob),a=make('a');a.href=u;a.download=(track?'Booth-'+track.name.replace(/[^a-z0-9]+/gi,'-'):'Booth-Mix')+'.wav';doc.body.append(a);a.click();a.remove();setTimeout(()=>url.revokeObjectURL(u),30000);report('WAV download requested. Original recordings unchanged.');
 }catch(e){report(e.message||'Unable to export WAV.');}finally{exporting=false;paint();}}
 function row(t){const item=make('div');item.className='member-booth-arranger-row';const label=button(t.name,()=>{if(!allow)return;selectedKey=t.key;onTrackSelect(t.key);paint();});label.className='member-booth-arranger-label';label.setAttribute('aria-label','Select '+t.name);const controls=make('div');controls.className='member-booth-arranger-controls';
 const muteBtn=button('M',()=>{t.mute=!t.mute;levels()});muteBtn.setAttribute('aria-label','Mute '+t.name);
 const soloBtn=button('S',()=>{t.solo=!t.solo;levels()});soloBtn.setAttribute('aria-label','Solo '+t.name);
 const exportBtn=button('WAV',()=>void exportAudio(t));exportBtn.setAttribute('aria-label','Download beat-length WAV for '+t.name);
 const level=make('input');level.type='range';level.min=0;level.max=1;level.step=.01;level.value=t.volume;level.setAttribute('aria-label','Level '+t.name);level.oninput=()=>{t.volume=Number(level.value);levels()};
 const wave=make('div');wave.onclick=()=>{if(!allow)return;selectedKey=t.key;onTrackSelect(t.key);paint();};wave.className='member-booth-arranger-wave';wave.setAttribute('aria-label',t.name+' waveform');const peaks=make('div');peaks.className='member-booth-arranger-peaks';const state=make('span','');state.className='member-booth-arranger-empty';wave.append(peaks,state);controls.append(muteBtn,soloBtn,level,exportBtn);item.append(label,controls,wave);tracksHost.append(item);Object.assign(t,{item,label,muteBtn,soloBtn,level,exportBtn,wave,peaks,state});}
 function paintWave(t){if(!t.buffer)return;const p=clipPlan(t.buffer.duration,t.settings);t.peaks.replaceChildren();if(!p)return;const peaks=waveformPeaks(t.buffer,96,p.skip*t.buffer.sampleRate,(p.skip+p.duration)*t.buffer.sampleRate);for(const v of peaks){const bar=make('i');bar.style.height=Math.max(2,100*v)+'%';t.peaks.append(bar);}}
 let pendingSync=null;function sync(list){const next=list.map(x=>x.key+':'+(x.id||'')+':'+(x.sourceKind||'')).join('|');if(next===signature)return pendingSync||Promise.resolve();pendingSync=performSync(list);return pendingSync;}
 async function performSync(list){const next=list.map(x=>x.key+':'+(x.id||'')+':'+(x.sourceKind||'')).join('|');if(next===signature)return;signature=next;halt(true);onDirty();const token=++gen;loading=true;
   for(const [k,t] of tracks){if(!list.some(x=>x.key===k&&x.id===t.id&&x.sourceKind===t.sourceKind)||(t.blob&&!t.buffer)){t.item.remove();tracks.delete(k);}}
   for(const x of list){if(tracks.has(x.key))continue;const t={...x,buffer:null,mute:false,solo:false,volume:x.key==='beat'?.68:.7,settings:trackSettings()};tracks.set(x.key,t);row(t);if(!x.blob){t.state.textContent='';continue;}t.state.textContent='Reading waveform…';
     try{if(x.blob.size>30*1024*1024)throw Error('File too large for preview');const c=await context(),buf=await c.decodeAudioData(await x.blob.arrayBuffer());if(token!==gen)return;if(!Number.isFinite(buf.duration)||buf.duration<=0||buf.duration>900)throw Error('Unsupported duration');t.buffer=buf;t.settings=trackSettings(t.settings,buf.duration);paintWave(t);t.state.hidden=true;}catch{if(token!==gen)return;t.state.textContent='Waveform unavailable';}
   }
   if(token!==gen)return;for(const x of list){const t=tracks.get(x.key);if(t)tracksHost.append(t.item);}loading=false;paint();
 }
 function reset(){++gen;halt(true);editor.reset();host.hidden=false;signature='';pendingSync=null;tracks.clear();tracksHost.replaceChildren();loading=false;if(ctx){try{ctx.close()?.catch?.(()=>{})}catch{}ctx=null;}paint();}
 async function getMix(){if(loading||exporting||!canPreview())throw Error('Wait for the timeline.');halt();const token=gen;await verify();if(token!==gen||!canPreview())throw Error('Timeline changed.');const result=await renderArrangementWav(audibleTracks([...tracks.values()]),exportLength());await verify();if(token!==gen||!canPreview())throw Error('Timeline changed.');return result}
 function snapshot(){return [...tracks.values()].map(t=>({key:t.key,id:t.id||'',...(t.sourceKind?{sourceKind:t.sourceKind}:{}),volume:t.volume,mute:t.mute,solo:t.solo,settings:{...t.settings}}))}
 function restoreSettings(rows){for(const v of rows||[]){const t=tracks.get(v.key);if(!t||t.id!==v.id)continue;t.volume=typeof v.volume==='number'?Math.min(1,Math.max(0,v.volume)):t.volume;t.mute=v.mute===true;t.solo=v.solo===true;t.settings=trackSettings(v.settings,t.buffer?.duration||900);t.level.value=t.volume;paintWave(t);}onDirty();paint();}
 return {host,editorHost:editor.host,openEditor,availability,closeEditor(){editor.suspend();host.hidden=false;halt()},toolbar:top,tracksHost,sync,halt,reset,getMix,snapshot,restoreSettings,select(key){selectedKey=key;paint();},setRecording(v){recording=v;paint();},setEnabled(v){allow=v;if(!v)halt();paint();}};
}
