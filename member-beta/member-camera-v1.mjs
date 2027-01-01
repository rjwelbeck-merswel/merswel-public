import {createCameraService,requestInput,stopTracks,liveTrack,readyVideo,validOutputType,recordingName,recorderMime,captureError,MAX_CAPTURE_MS,MAX_CAMERA_BYTES} from './member-camera-core-v1.mjs';
export function createMemberCameraRoom({doc,verify,mediaStore,mediaDevices=doc.defaultView.navigator.mediaDevices,Recorder=doc.defaultView.MediaRecorder,URLApi=doc.defaultView.URL}){
 const get=id=>doc.getElementById('member-camera-'+id),win=doc.defaultView,video=doc.createElement('video');
 video.muted=true;video.playsInline=true;
 const blank=()=>({title:'',visual:false,sound:false});let scene=blank(),active=false,busy=false,readOnlyBusy=false,owner=null,view=0,deviceEpoch=0,streams={video:null,audio:null},capture=null,take=null,receipt=null,playUrl=null,frame=0,devicesKnown=false;
 const status=msg=>{get('status').textContent=msg},valid=token=>active&&view===token,live=kind=>streams[kind]?.getTracks().some(t=>t.kind===kind&&liveTrack(t));
 const preview=()=>({title:get('title').value.trim().slice(0,100),visual:get('visual').checked,sound:get('sound').checked});
 const content=s=>!!s.title||(s.visual&&live('video')&&readyVideo(video))||(s.sound&&live('audio'));
 const programReady=()=>content(scene)&&(!scene.visual||live('video')&&readyVideo(video))&&(!scene.sound||live('audio'));
 const support=()=>typeof get('program').captureStream==='function'&&recorderMime(Recorder)!==null;
 const draw=(canvas,s)=>{const ctx=canvas.getContext('2d');if(!ctx)return;const w=canvas.width,h=canvas.height;ctx.fillStyle='#100e0c';ctx.fillRect(0,0,w,h);
  if(s.visual&&live('video')&&readyVideo(video)){const ratio=Math.min(w/video.videoWidth,h/video.videoHeight),vw=video.videoWidth*ratio,vh=video.videoHeight*ratio;ctx.drawImage(video,(w-vw)/2,(h-vh)/2,vw,vh);}
  if(s.title){ctx.font='600 42px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';if(s.visual){ctx.fillStyle='rgba(0,0,0,.68)';ctx.fillRect(40,h-110,w-80,80);}ctx.fillStyle='#f5e7cb';ctx.fillText(s.title,w/2,s.visual?h-70:h/2,w-112);}
 };
 function setText(el,text){if(el.textContent!==text)el.textContent=text}
 function render(){
  const p=preview();draw(get('preview'),p);draw(get('program'),scene);
  get('record').disabled=!active||busy||!!capture||!!take&&!receipt||!support()||!programReady();
  get('stop').disabled=!capture||capture.stopping;
  get('apply').disabled=!active||busy||!!capture;
  for(const k of ['video','audio']){setText(get(k),live(k)?'Disable '+(k==='video'?'camera':'microphone'):'Enable '+(k==='video'?'camera':'microphone'));get(k).disabled=!active||busy||!!capture||!mediaDevices?.getUserMedia;get(k+'-device').disabled=!active||busy||!!capture||!devicesKnown;}
  get('release').disabled=!active||(!streams.video&&!streams.audio);
  get('retry').disabled=!active||busy||!take||!!receipt;
  get('download').disabled=!active||busy||!take;
  get('discard').disabled=!active||busy||!take;
  get('take').hidden=!active||!take;
  setText(get('readiness'),!active?'Open Camera Lab from your signed-in member home.':!support()?'This browser cannot record Program video.':programReady()?'Program ready for offline recording.': 'Apply a title or enabled device in Preview. All selected sources must be available.');
  setText(get('clock'),capture?(capture.stopping?'Finishing original…': Math.floor((Date.now()-capture.started)/1000)+'s · OFF AIR'):'');
 }
 function loop(){if(!active)return;render();frame=win.requestAnimationFrame(loop);}
 function release(kind){const old=streams[kind];streams[kind]=null;stopTracks(old);if(kind==='video'){video.pause();video.srcObject=null;}}
 function releaseAll(){release('video');release('audio');}
 function clearTake(){if(playUrl)URLApi.revokeObjectURL(playUrl);playUrl=null;const player=get('playback');player.pause();player.removeAttribute('src');player.load();take=null;receipt=null;}
 function resetView(){view++;deviceEpoch++;active=false;busy=false;readOnlyBusy=false;win.cancelAnimationFrame(frame);releaseAll();if(capture){const c=capture;capture=null;clearTimeout(c.timer);try{if(c.rec.state!=='inactive')c.rec.stop()}catch{}stopTracks(c.output);}clearTake();scene=blank();devicesKnown=false;get('title').value='';get('visual').checked=false;get('sound').checked=false;for(const k of ['video','audio']){const opt=doc.createElement('option');opt.value='';opt.textContent='Default '+(k==='video'?'camera':'microphone');get(k+'-device').replaceChildren(opt);}status('');render();}
 const service=createCameraService({verify,mediaStore,onInvalidate:resetView});
 function bind(a){const prev=owner;const bound=service.bind(a);owner=bound?a.userId.toLowerCase():null;if(prev!==owner&&!bound)resetView();return bound}
 function reset(){owner=null;service.reset();}
 function close(){resetView();}
 function canLeave(){return !capture&&(!busy||readOnlyBusy)&&(!take||!!receipt)}
 async function job(fn,readOnly=false){if(!active||busy)return;const token=view,epoch=deviceEpoch;busy=true;readOnlyBusy=readOnly;render();try{const t=service.ticket();await service.checked(t);if(!valid(token))return;await fn(token,t,epoch)}catch(e){if(valid(token))status(e?.message||'Camera Lab action failed.')}finally{if(valid(token)){busy=false;readOnlyBusy=false;render();}}}
 async function enumerate(token){if(!mediaDevices?.enumerateDevices)return;try{const rows=await mediaDevices.enumerateDevices();if(!valid(token))return;devicesKnown=true;for(const k of ['video','audio']){const select=get(k+'-device'),previous=select.value;const defaultOption=doc.createElement('option');defaultOption.value='';defaultOption.textContent='Default '+(k==='video'?'camera':'microphone');const list=rows.filter(d=>d.kind===k+'input'&&d.deviceId);const options=list.map((d,i)=>{const o=doc.createElement('option');o.value=d.deviceId;o.textContent=d.label||((k==='video'?'Camera ':'Microphone ')+(i+1));return o});if(previous&&!options.some(o=>o.value===previous)){const unavailable=doc.createElement('option');unavailable.value=previous;unavailable.textContent='Previously selected device is unavailable';options.push(unavailable)}select.replaceChildren(defaultOption,...options);select.value=previous;}}catch{}}
 async function changeInput(kind,token,ticket,epoch){
  if(epoch!==deviceEpoch||doc.hidden)return;
  if(live(kind)){release(kind);status('Device released.');return;}
  try{const input=await requestInput({kind,deviceId:get(kind+'-device').value,mediaDevices,stillCurrent:()=>valid(token)&&epoch===deviceEpoch&&!doc.hidden});
   try{await service.checked(ticket);if(!valid(token)||epoch!==deviceEpoch||doc.hidden)throw Error('Camera room closed or backgrounded.');}catch(e){stopTracks(input);throw e}
   streams[kind]=input;for(const track of input.getTracks()){track.addEventListener('ended',()=>{if(streams[kind]!==input)return;release(kind);if(capture)stopRecording('Input disconnected; keeping the completed recording where possible.');else status('Input disconnected. Re-enable or choose another device.');render()},{once:true});}
   if(kind==='video'){video.srcObject=input;try{await video.play();if(!valid(token)||epoch!==deviceEpoch||doc.hidden||streams[kind]!==input){stopTracks(input);return;}}catch{release(kind);throw Error('Camera preview is unavailable. Retry the device.');}}
   get(kind==='video'?'visual':'sound').checked=true;await enumerate(token);if(valid(token))status('Device enabled locally. Apply Preview to Program.');
  }catch(e){if(valid(token))status(e?.code==='ACCOUNT_CHANGED'?e.message:captureError(e,kind));}
 }
 async function saveLatest(token){if(!take||!valid(token))return;try{const result=await service.save(take);if(!valid(token))return;receipt=result;status('Original saved and verified in your device-local Media.');}catch(e){if(valid(token))status('Original not yet saved to Media. '+(e?.message||'Try again.')+' Download or retry before leaving.');}}
 function stopRecording(message){const c=capture;if(!c||c.stopping)return;c.stopping=true;clearTimeout(c.timer);if(message)status(message);try{if(c.rec.state!=='inactive')c.rec.stop()}catch{stopTracks(c.output);capture=null;status('Recorder could not finish. Check browser support.');}render();}
 async function start(token,ticket,epoch){
  if(epoch!==deviceEpoch||doc.hidden||!programReady()||!support()||capture||take&&!receipt)return;
  const id=await service.newCapture();if(!valid(token)||epoch!==deviceEpoch||doc.hidden)return;
  clearTake();let output,rec;
  try{
   output=get('program').captureStream(30);if(!output.getVideoTracks().some(liveTrack))throw Error('Program video is unavailable.');
   if(scene.sound){const mic=streams.audio?.getAudioTracks().find(liveTrack);if(!mic)throw Error('Program microphone is unavailable.');output.addTrack(mic.clone());}
   const mime=recorderMime(Recorder);rec=mime?new Recorder(output,{mimeType:mime,videoBitsPerSecond:3000000}):new Recorder(output,{videoBitsPerSecond:3000000});
   const c={...id,output,rec,chunks:[],size:0,started:Date.now(),stopping:false,timer:null,token};capture=c;
   rec.ondataavailable=e=>{if(capture!==c||!e.data?.size)return;c.chunks.push(e.data);c.size+=e.data.size;if(c.size>=MAX_CAMERA_BYTES*.90)stopRecording('Local file limit approaching; finishing this original.');};
   rec.onerror=()=>{if(capture===c)stopRecording('Recorder interrupted; finishing any available original.');};
   rec.onstop=async()=>{clearTimeout(c.timer);stopTracks(c.output);if(capture!==c||!valid(token))return;capture=null;
    const type=validOutputType(rec.mimeType||c.chunks[0]?.type);if(!type||!c.size){status('No playable-format bytes were recorded. Retry with a ready Program.');render();return;}
    take={owner:c.owner,id:c.id,createdAt:c.createdAt,blob:new Blob(c.chunks,{type})};receipt=null;playUrl=URLApi.createObjectURL(take.blob);get('playback').src=playUrl;get('playback').load();busy=true;render();await saveLatest(token);if(valid(token)){busy=false;render();}
   };
   rec.start(1000);c.timer=setTimeout(()=>stopRecording('Two-minute local take limit reached; finishing original.'),MAX_CAPTURE_MS);status('Recording locally · OFF AIR.');render();
  }catch(e){stopTracks(output);capture=null;throw e}
 }
 get('video').onclick=()=>job((token,t,epoch)=>changeInput('video',token,t,epoch));get('audio').onclick=()=>job((token,t,epoch)=>changeInput('audio',token,t,epoch));
 for(const kind of ['video','audio'])get(kind+'-device').onchange=()=>{if(streams[kind]){release(kind);status('Device selection changed. Enable the selected input explicitly.');}render();};
 get('release').onclick=()=>{deviceEpoch++;if(capture)stopRecording('Stopping local recording and releasing devices.');releaseAll();render();};
 get('apply').onclick=()=>job(async()=>{const p=preview();if((p.visual&&(!live('video')||!readyVideo(video)))||(p.sound&&!live('audio'))){status('A selected Preview input is unavailable; Program unchanged.');return;}scene=p;status('Preview applied to offline Program.');render();});
 get('record').onclick=()=>job(start);get('stop').onclick=()=>stopRecording();get('retry').onclick=()=>job(saveLatest);
 get('download').onclick=()=>job(async()=>{if(!take)return;const a=doc.createElement('a'),href=URLApi.createObjectURL(take.blob);a.href=href;a.download=recordingName(take.id,take.blob.type);doc.body.append(a);a.click();a.remove();setTimeout(()=>URLApi.revokeObjectURL(href),1000);status('Original download started.');});
 get('discard').onclick=()=>{if(busy||!active)return;if(!receipt&&take&&!win.confirm('Discard this unsaved local original? Download or save it first to keep a copy.'))return;clearTake();status('Latest preview cleared. Saved Media files are unchanged.');render();};
 get('playback').onerror=()=>{if(active&&take)status('This browser could not preview the original. Download it to check the file; saved bytes are unchanged.');};
 function suspend(){// Backgrounding is intentionally off-air; never reacquire on return.
  if(!active)return;deviceEpoch++;if(capture)stopRecording('Page backgrounded; stopping and finishing local recording.');releaseAll();render();
 }
 async function open(){if(!owner)return;resetView();active=true;loop();await job(async()=>status('Off air. Start with a title or explicitly enable a device.'),true);}
 mediaDevices?.addEventListener?.('devicechange',()=>{if(active&&devicesKnown)void enumerate(view)});
 return {bind,reset,close,open,canLeave,suspend};
}
