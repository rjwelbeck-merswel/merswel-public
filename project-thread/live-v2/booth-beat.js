export const allowBeat=file=>Boolean(file&&file.size>0&&file.size<=50*1024*1024&&((file.type||'').startsWith('audio/')||/\.(mp3|m4a|wav|ogg|aac|flac|webm)$/i.test(file.name)));
export function createBeatMonitor({makeAudio=()=>document.createElement('audio'),urls=globalThis.URL}={}){
 let source=null, track=null, voice=null, stamp=0, monitoring=false, cue=[0,Infinity];
 const pause=(el)=>el?.pause();
 const rewind=(el)=>{if(el){el.pause();try{el.currentTime=0}catch{}}};
 function stop(){++stamp;monitoring=false;pause(track);pause(voice);voice=null;}
 function clear(){stop();cue=[0,Infinity];if(source){urls.revokeObjectURL(source.url);source=null;}if(track){track.ontimeupdate=null;track.removeAttribute('src');track.load();}}
 function select(file){
  if(!allowBeat(file))return false;
  const audio=track??makeAudio();
  clear();track=audio;
  track.controls=true;track.preload='metadata';track.setAttribute('aria-label','Beat playback');
  source={url:urls.createObjectURL(file),name:file.name,file};track.src=source.url;
  return true;
 }
 function mount(panel,offAir,room="booth",onChange=()=>{}){
  if(!panel)return;
  const remove=panel.querySelector('[data-remove-beat]');
  const input=panel.querySelector('input'), slot=panel.querySelector('[data-beat-slot]'), label=panel.querySelector('[data-beat-name]'), control=panel.querySelector('[data-review-pair]');
  const refresh=()=>{label.textContent=source?'Selected: '+source.name:'No beat selected.';slot.replaceChildren(...(source?[track]:[]));remove.disabled=!source||['recording','finishing'].includes(offAir.view().phase);control.disabled=!source||offAir.view().phase!=='idle'||offAir.view().result?.room!=='booth';input.disabled=['recording','finishing'].includes(offAir.view().phase);};
  const busy=()=>monitoring||['recording','finishing'].includes(offAir.view().phase);
  remove.onclick=()=>{if(busy())return;clear();input.value='';refresh();onChange();};
  input.onchange=()=>{
   if(busy()||!input.files?.length)return;
   if(!select(input.files[0])){label.textContent='Choose an audio file under 50 MB.';input.value='';return;}
   refresh();onChange();
  };
  if(track)track.onerror=()=>{label.textContent='This browser could not read that beat. Try another audio file.';};
  control.onclick=()=>{
   const media=panel.closest('#screen')?.querySelector('[data-device-playback] audio');
   if(!source||!media||offAir.view().phase!=='idle')return;
   stop();const token=stamp;rewind(track);track.ontimeupdate=null;rewind(media);voice=media;
   media.addEventListener('ended',()=>{if(token===stamp)stop();},{once:true});
   Promise.all([track.play(),media.play()]).catch(()=>{if(token===stamp){stop();label.textContent='Could not play both tracks. Try the separate players.';}});
  };
  panel.updateBeat=()=>{remove.disabled=!source||['recording','finishing'].includes(offAir.view().phase);control.disabled=!source||offAir.view().phase!=='idle'||offAir.view().result?.room!=='booth';input.disabled=['recording','finishing'].includes(offAir.view().phase);};
  refresh();
 }
 async function start(offAir,room,screen){
  if(room!=='booth'||!source){offAir.start(room);return;}
  if(offAir.view().phase!=='preview'||monitoring)return;
  stop();const token=stamp;monitoring=true;rewind(track);track.currentTime=cue[0];track.ontimeupdate=()=>{if(track.currentTime>=cue[1])pause(track);};
  screen.querySelector('[data-device-playback] audio')?.pause();
  try{await track.play();if(token!==stamp)return;offAir.start(room);if(offAir.view().phase!=='recording')stop();}
  catch{if(token===stamp){stop();const label=screen.querySelector('[data-beat-name]');if(label)label.textContent='The beat did not start. Try another file or remove the beat and record vocals only.';}}
 }
 async function previewSection(a,b){if(!track||!source)throw Error('Load an instrumental above first.');stop();track.currentTime=a;track.ontimeupdate=()=>{if(track.currentTime>=b)pause(track);};await track.play();}
 return {mount,start,stop,clear,select,previewSection,setCue:(a,b)=>{cue=[a,b];},file:()=>source?.file??null,duration:()=>track?.duration,hasBeat:()=>Boolean(source),isMonitoring:()=>monitoring};
}
export const boothBeatPanel='<section class="panel stack" data-booth-beat aria-labelledby="booth-beat-title"><p class="eyebrow">Booth / Beat and vocals</p><h2 id="booth-beat-title">Record over a beat.</h2><p>Choose an audio file you’re allowed to use. Wear headphones, enable the mic below, then record. The beat plays in your headphones, and only the microphone is recorded.</p><label for="booth-beat-file">Choose a beat from this device</label><input id="booth-beat-file" type="file" accept="audio/*,.mp3,.m4a,.wav,.ogg,.flac"><p data-beat-name role="status">No beat selected.</p><div data-beat-slot></div><div class="row"><button type="button" class="button" data-remove-beat>Remove beat</button><button type="button" class="button" data-review-pair disabled>Play beat and take together</button></div><p class="notice">Playback together is a rough preview, not a finished mix. Save your vocal take separately. Nothing is uploaded.</p></section>';
