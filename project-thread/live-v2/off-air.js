export function createOffAir({devices=()=>globalThis.navigator?.mediaDevices, Recorder=()=>globalThis.MediaRecorder, urls=globalThis.URL, observe=()=>{}}={}){
 let stream=null, rec=null, result=null, pending=false, ticket=0, timeout, phase='idle', status='';
 const view=()=>({stream,result,pending,phase,status});
 const update=(message)=>{if(message)status=message;observe(view(),message);};
 const stopTracks=s=>s?.getTracks().forEach(t=>t.stop());
 const release=()=>{stopTracks(stream);stream=null;};
 function discard(){if(result)urls.revokeObjectURL(result.url);result=null;}
 function leave(discardResult=false){
  ++ticket;pending=false;clearTimeout(timeout);
  const old=rec;rec=null;if(old&&old.state!=='inactive'){old.ondataavailable=old.onstop=old.onerror=null;try{old.stop()}catch{}}
  release();phase='idle';if(discardResult)discard();update(result?'Devices are off. Your last finished take is still available.':'Devices are off.');
 }
 async function enable(room){
  if(pending||stream||rec)return;
  if(!devices()?.getUserMedia||!Recorder()){update('Off-air recording needs a supported browser and secure connection.');return;}
  const t=++ticket;pending=true;update('Waiting for your browser permission.');
  try{
   const opened=await devices().getUserMedia({audio:true,video:room!=='booth'});
   if(t!==ticket){stopTracks(opened);return;}
   stream=opened;pending=false;phase='preview';
   for(const track of stream.getTracks())track.addEventListener('ended',()=>{if(stream!==opened)return;leave();update('A device disconnected. Start the room again to reconnect.');},{once:true});
   update(room==='booth'?'Microphone ready. You are off air.':'Camera and microphone ready. You are off air.');
  }catch(e){if(t!==ticket)return;pending=false;phase='idle';update(e?.name==='NotAllowedError'?'Camera or microphone access wasn’t granted. Open this site’s permissions in your browser, allow the device, then select Start again.':e?.name==='NotFoundError'?'No compatible device was found. Connect a camera or microphone and try again.':'Could not open your devices. Check permissions and whether another app is using them.');}
 }
 function start(room){
  if(!stream||rec||phase!=='preview')return;
  const C=Recorder();const chunks=[];
  try{
   const current=new C(stream);rec=current;
   current.ondataavailable=e=>{if(rec===current&&e.data?.size)chunks.push(e.data);};
   current.onerror=()=>{if(rec!==current)return;leave();update('The recorder stopped unexpectedly. Your previous finished take is still available.');};
   current.onstop=()=>{
    if(rec!==current)return;rec=null;clearTimeout(timeout);release();phase='idle';
    if(!chunks.length){update('The recording came back empty. Try a slightly longer take.');return;}
    const type=current.mimeType||chunks[0].type||'';
    const blob=new Blob(chunks,{type});const ext=type.includes('mp4')?(room==='booth'?'m4a':'mp4'):type.includes('ogg')?'ogg':'webm';
    discard();result={url:urls.createObjectURL(blob),room,blob,file:'merswel-off-air-take.'+ext};
    update('Take ready to play or save. Devices are off.');
   };
   current.start(200);phase='recording';update('Recording on this device only.');timeout=setTimeout(stop,120000);
  }catch{leave();update('Recording could not start. Start the room and try again.');}
 }
 function stop(){
  if(!rec||rec.state==='inactive'||phase!=='recording')return;
  phase='finishing';clearTimeout(timeout);update('Finishing your take on this device.');
  try{rec.stop()}catch{leave();update('Recording could not finish. Try again.');}
 }
 return {enable,start,stop,leave,view};
}
export function mountOffAir({screen,room,controller,startTake=()=>controller.start(room),beforeEnable=()=>true,onDownload=()=>{}}){
 const panel=screen.querySelector('[data-off-air]');if(!panel)return;
 const $=s=>panel.querySelector(s);
 panel.onclick=e=>{
  const a=e.target.closest('[data-device]')?.dataset.device;
  if(a==='enable'&&beforeEnable()){
   const trigger=$('[data-device=enable]');
   const ownedFocus=document.activeElement===trigger;
   void controller.enable(room).then(()=>{
    if(!ownedFocus||!panel.isConnected||![document.body,trigger].includes(document.activeElement))return;
    (controller.view().phase==='preview'?$('[data-device=start]'):trigger).focus({preventScroll:true});
   });
  }
  if(a==='start')startTake();
  if(a==='stop')controller.stop();
  if(e.target.closest('[data-record-download]'))onDownload();
  if(a==='release')controller.leave();
 };
 paintOffAir(screen,controller.view());
}
export function paintOffAir(screen,state,message){
 const panel=screen.querySelector('[data-off-air]');if(!panel)return;
 const $=s=>panel.querySelector(s);
 $('[data-device-status]').textContent=message||state.status;
 const enable=$('[data-device=enable]');
 enable.disabled=state.pending||Boolean(state.stream);
 enable.hidden=Boolean(state.stream);
 const controls=$('[data-device-controls]');
 if(controls)controls.hidden=!(state.pending||state.stream);
 const status=$('[data-device-status]');
 status.hidden=!status.textContent;
 $('[data-device=start]').disabled=state.phase!=='preview';
 $('[data-device=stop]').disabled=state.phase!=='recording';
 $('[data-device=release]').disabled=!(state.pending||state.phase==='preview');
 const video=$('[data-live-preview]');
 if(video.srcObject!==state.stream)video.srcObject=state.stream;
 video.hidden=!(state.stream&&state.stream.getVideoTracks().length);
 const empty=$('[data-take-empty]');if(empty)empty.hidden=Boolean(state.result);
 const playback=$('[data-device-playback]');
 if(playback.dataset.url!==(state.result?.url??'')){
  playback.replaceChildren();playback.dataset.url=state.result?.url??'';
  if(state.result){
   const media=document.createElement(state.result.room==='booth'?'audio':'video');media.controls=true;media.preload='metadata';media.src=state.result.url;media.setAttribute('aria-label','Off-air take playback');
   const a=document.createElement('a');a.className='button';a.href=state.result.url;a.download=state.result.file;a.textContent='Download take';a.dataset.recordDownload='';
   playback.append(media,a);
  }
 }
}
