// Local Booth capture, canonical Media only. No cloud or monitoring.
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ownerOf=a=>a?.view==='member-home'&&UUID.test(a.userId||'')&&['member','founder'].includes(a.memberRole)?a.userId:null;
const stale=()=>Object.assign(Error('Member access changed. Reopen Booth from your Home.'),{code:'ACCOUNT_CHANGED'});
const typeOf=x=>String(x||'').split(';')[0].toLowerCase();
const ext={'audio/webm':'webm','audio/mp4':'m4a','audio/ogg':'ogg','audio/wav':'wav'};
const stemInfo=t=>Number.isInteger(t?.stemNumber)&&t.stemNumber>=1&&t.stemNumber<=5&&Number.isInteger(t.takeNumber)&&t.takeNumber>=1?{stemNumber:t.stemNumber,takeNumber:t.takeNumber}:null;
const backingLink=t=>typeof t?.backingId==='string'&&t.backingId.length>0&&t.backingId.length<=128&&Number.isSafeInteger(t.beatDurationMs)&&t.beatDurationMs>0?{backingId:t.backingId,beatDurationMs:t.beatDurationMs}:{};
const stemName=t=>{const x=stemInfo(t);return x?'Vocal '+x.stemNumber+' - Take '+x.takeNumber:null;};
const LIMIT=100*1024*1024, ACCOUNT_LIMIT=500*1024*1024;
export function createBoothVault({verify,mediaStore,newId=()=>crypto.randomUUID(),now=()=>new Date().toISOString(),onInvalidate=()=>{}}){
 let owner=null,generation=0;
 function bind(account){let next=ownerOf(account);if(next!==owner){owner=next;generation++;onInvalidate()}return !!owner}
 function reset(){owner=null;generation++;onInvalidate()}
 function current(t){if(t.owner!==owner||t.generation!==generation)throw stale()}
 function ticket(){if(!owner)throw stale();return{owner,generation}}
 async function checked(t){current(t);let fresh;try{fresh=await verify()}catch{current(t);reset();throw stale()}current(t);if(ownerOf(fresh)!==t.owner){reset();throw stale()}}
 const sameBytes=async(a,b)=>{for(let p=0;p<a.size;p+=1048576){let x=new Uint8Array(await a.slice(p,p+1048576).arrayBuffer()),y=new Uint8Array(await b.slice(p,p+1048576).arrayBuffer());if(x.length!==y.length||x.some((v,i)=>v!==y[i]))return false}return true};
 const matches=async(row,t,take,type)=>row?.owner===t.owner&&row.id===take.id&&row.type===type&&row.kind==='audio'&&row.size===take.blob.size&&row.blob instanceof Blob&&row.blob.size===take.blob.size&&row.blob.type===type&&row.lineage?.kind==='booth-dry'&&row.lineage.captureId===take.id&&row.lineage.partial===!!take.partial&&(!stemInfo(take)||(row.lineage.stemNumber===take.stemNumber&&row.lineage.takeNumber===take.takeNumber))&&Object.entries(backingLink(take)).every(([k,v])=>row.lineage?.[k]===v)&&await sameBytes(row.blob,take.blob);
 return {bind,reset,current,ticket,checked,
 async list(){const t=ticket();await checked(t);let rows=await mediaStore.list(t.owner);await checked(t);return rows.filter(x=>x.owner===t.owner&&x.kind==='audio'&&x.lineage?.kind!=='booth-dry').map(({id,name})=>({id,name}));},
 async listTakes(backingId){const t=ticket();await checked(t);let rows=await mediaStore.list(t.owner);await checked(t);return rows.filter(r=>r.owner===t.owner&&r.kind==='audio'&&r.lineage?.kind==='booth-dry'&&r.lineage.captureId===r.id&&r.lineage.backingId===backingId&&r.blob instanceof Blob&&stemInfo(r.lineage)&&!r.lineage.partial).map(r=>({id:r.id,owner:r.owner,blob:r.blob,createdAt:r.createdAt,...stemInfo(r.lineage),...backingLink(r.lineage)}));},
 async read(id){let t=ticket();await checked(t);let row=await mediaStore.read(t.owner,String(id));await checked(t);if(row?.owner!==t.owner||row.kind!=='audio'||!(row.blob instanceof Blob))throw Error('Choose audio in your own Media library.');return row;},
 async newCapture(){let t=ticket();await checked(t);return {owner:t.owner,id:newId(),createdAt:now()}},
 async save(take){let t=ticket();await checked(t);const type=typeOf(take?.blob?.type);if(take?.owner!==t.owner||!UUID.test(take.id||'')||!(take.blob instanceof Blob)||!take.blob.size||take.blob.size>LIMIT||!ext[type]||!take.createdAt)throw Error('Recording empty, unsupported or over 100 MB. Download original if available.');
 const blob=take.blob.slice(0,take.blob.size,type),read=()=>mediaStore.read(t.owner,take.id);
 let existing=await read();await checked(t);if(existing&&!await matches(existing,t,take,type))throw Error('Capture ID already in use. No file was overwritten.');
 if(!existing){const meta={owner:t.owner,id:take.id,name:stemName(take)?stemName(take)+(take.partial?' partial':'')+' - '+take.id+'.'+ext[type]:'Booth '+(take.partial?'partial ':'dry ')+take.id+'.'+ext[type],kind:'audio',type,size:blob.size,createdAt:take.createdAt,lineage:{kind:'booth-dry',captureId:take.id,partial:!!take.partial,...(stemInfo(take)||{}),...backingLink(take)}};try{await mediaStore.add(meta,blob,ACCOUNT_LIMIT)}catch(e){current(t);existing=await read();if(!await matches(existing,t,take,type))throw e;}}
 current(t);const confirmed=await read();await checked(t);if(!await matches(confirmed,t,take,type))throw Error('Media save not confirmed. Keep original and retry.');await checked(t);return {id:confirmed.id,name:confirmed.name};}
 };
}
export const stopTracks=s=>{for(const t of s?.getTracks?.()||[])try{t.stop()}catch{}};
export const captureName=t=>(stemName(t)?stemName(t)+(t.partial?' partial':'')+' - ':'Booth '+(t.partial?'partial ':'dry '))+t.id+'.'+(ext[typeOf(t.blob.type)]||'bin');
export function createDryRecorder({devices,Recorder,observe=()=>{},schedule=setTimeout,cancel=clearTimeout,finalMs=4000,keepReadyAfterTake=false}){
 let stream=null,job=null,takes=[],serial=0,pending=false,phase='idle',msg='',timer=null,watch=null;
 const view=()=>({stream,takes:[...takes],pending,phase,msg});
 function tell(s){msg=s;observe(view())}
 function release(){let s=stream;stream=null;stopTracks(s)}
 function clearTimers(){cancel(timer);cancel(watch);timer=watch=null}
 function finish(j,reason=''){if(job!==j)return;job=null;clearTimers();const partial=!!(reason||j.reason);
 const retained=keepReadyAfterTake&&!partial&&stream?.getAudioTracks()?.some(t=>t.readyState==='live');
 if(!retained)release();phase=retained?'ready':'idle';
 if(!j.chunks.length){tell('Recording empty. Earlier takes are unchanged.');return;}
 const type=typeOf(j.rec.mimeType||j.chunks.find(c=>c.type)?.type||''),blob=new Blob(j.chunks,{type});
 takes.push({...j.identity,blob,partial,saved:false});tell(partial?'Partial audio retained. Preview, download or save it before leaving.':(retained?'Dry vocal ready. Mic is still enabled for the next layer.':'Dry vocal ready. Microphone released.'));
 }
 function stop(reason=''){let j=job;if(!j)return;if(reason)j.reason=j.reason||reason;if(phase==='finishing'){if(reason)release();return;}
 phase='finishing';cancel(timer);timer=null;watch=schedule(()=>finish(j,'Recorder timeout'),finalMs);tell(reason?'Capture interrupted. Recovering audio…':'Finishing dry take…');
 try{if(j.rec.state!=='inactive')j.rec.stop()}catch{j.reason='Recorder stop error';release()}
 if(reason)release();
 }
 async function enable(mode,deviceId='',stillCurrent=()=>true){if(pending||stream||job)return;const id=++serial;pending=true;tell('Waiting for microphone permission…');
 const constraints=mode==='studio'?{echoCancellation:{ideal:false},noiseSuppression:{ideal:false},autoGainControl:{ideal:false}}:{};
 if(deviceId)constraints.deviceId={exact:deviceId};
 let s;try{s=await devices()?.getUserMedia({audio:Object.keys(constraints).length?constraints:true,video:false});
 if(id!==serial||!stillCurrent()){stopTracks(s);return;}pending=false;
 if(!s?.getAudioTracks()?.some(t=>t.readyState==='live')){stopTracks(s);tell('No active microphone.');return;}
 stream=s;phase='ready';for(const t of s.getAudioTracks())t.addEventListener('ended',()=>{if(stream!==s)return;if(job)stop('Microphone disconnected');else{release();phase='idle';tell('Microphone disconnected.');}},{once:true});
 const info=s.getAudioTracks()[0]?.getSettings?.()||{};tell('Microphone ready. Effective browser processing: '+['echoCancellation','noiseSuppression','autoGainControl'].map(k=>k+' '+(typeof info[k]==='boolean'?(info[k]?'on':'off'):'unknown')).join(' · '));
 }catch(e){if(id!==serial)return;pending=false;phase='idle';stopTracks(s);tell(e?.name==='NotAllowedError'?'Microphone access declined. Check browser settings; try again explicitly.':'Microphone unavailable. Check device and browser support.');}}
 function start(identity,{durationMs=120000}={}){if(!stream||phase!=='ready'||job||takes.some(t=>!t.saved))return false;
 let j;try{const C=Recorder(),candidate=['audio/webm;codecs=opus','audio/webm','audio/mp4','audio/ogg;codecs=opus','audio/ogg'].find(x=>C?.isTypeSupported?.(x));const rec=candidate?new C(stream,{mimeType:candidate}):new C(stream);j={identity,rec,chunks:[],bytes:0,reason:''};job=j;
 rec.ondataavailable=e=>{if(job===j&&e.data?.size){j.chunks.push(e.data);j.bytes+=e.data.size;if(j.bytes>=90*1024*1024)stop('Size limit');}};rec.onstop=()=>finish(j,phase==='recording'?'Unexpected recorder stop':'');rec.onerror=()=>stop('Recorder error');phase='recording';rec.start(200);timer=schedule(()=>stop(),Number.isFinite(durationMs)&&durationMs>0?Math.ceil(durationMs):120000);tell('Recording dry microphone only. Backing track is not included.');return true;
 }catch{if(j)stop('Recorder start error');else{release();phase='idle';tell('Could not start recorder.');}return false;}}
 function suspend(){serial++;pending=false;if(job){stop('Microphone released or room backgrounded');return;}release();phase='idle';tell('Microphone off.');}
 function reset(){++serial;pending=false;let j=job;job=null;clearTimers();release();if(j&&j.rec.state!=='inactive')try{j.rec.stop()}catch{};phase='idle';takes=[];tell('');}
 function markSaved(id){let t=takes.find(x=>x.id===id);if(t)t.saved=true;tell('Saved in Media on this device.')}
 function clear(id){if(job||pending)return;takes=takes.filter(t=>t.id!==id);tell('Preview cleared. Saved originals remain in Media.')}
 return {view,enable,start,stop,suspend,reset,markSaved,clear};
}
