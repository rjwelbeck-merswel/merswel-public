// Public Camera Lab uses the existing canonical member Media vault; no new DB.
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const MAX_CAMERA_BYTES=100*1024*1024;
export const MAX_CAPTURE_MS=120000;
const MAX_MEDIA_BYTES=500*1024*1024;
const ownerOf=a=>a?.view==='member-home'&&UUID.test(a.userId||'')&&['member','founder'].includes(a.memberRole)?a.userId.toLowerCase():null;
const stale=()=>Object.assign(Error('Account access changed. Reopen Camera Lab from your signed-in Home.'),{code:'ACCOUNT_CHANGED'});
export const stopTracks=stream=>{for(const t of stream?.getTracks?.()||[]){try{t.stop()}catch{}}};
export const liveTrack=t=>t?.readyState==='live'&&t.enabled!==false;
export const readyVideo=video=>video?.readyState>=2&&video.videoWidth>0&&video.videoHeight>0;
export function validOutputType(type){const mime=String(type||'').split(';')[0].toLowerCase();return ['video/webm','video/mp4'].includes(mime)?mime:null}
export function recordingName(id,type){return 'Camera Lab '+id+(type==='video/mp4'?'.mp4':'.webm')}
export function captureError(error,kind){
 return (kind==='video'?'Camera':'Microphone')+' could not start. '+(({NotAllowedError:'Permission was declined. Enable it in the browser and try again.',NotFoundError:'No matching device was found.',NotReadableError:'Device unavailable or already in use.',OverconstrainedError:'The selected device is unavailable.',SecurityError:'This browser or page blocks capture.'})[error?.name]||'Check device and browser support.');
}
export function createCameraService({verify,mediaStore,newId=()=>crypto.randomUUID(),now=()=>new Date().toISOString(),onInvalidate=()=>{}}){
 if(typeof verify!=='function'||!mediaStore)throw Error('Camera Lab requires the canonical member and Media services.');
 let owner=null,generation=0;
 function bind(account){const next=ownerOf(account);if(owner!==next){owner=next;generation++;onInvalidate()}return !!owner}
 function reset(){owner=null;generation++;onInvalidate()}
 function ticket(){if(!owner)throw stale();return {owner,generation}}
 function current(t){if(t.owner!==owner||t.generation!==generation)throw stale();}
 async function checked(t){current(t);let fresh;try{fresh=await verify()}catch{current(t);reset();throw stale()}current(t);if(ownerOf(fresh)!==t.owner){reset();throw stale()}return t;}
 function validateTake(t,take){if(!take||take.owner!==t.owner||!UUID.test(take.id||'')||!(take.blob instanceof Blob)||!take.blob.size||take.blob.size>MAX_CAMERA_BYTES||!validOutputType(take.blob.type)||!take.createdAt)throw Error('This recording is unavailable, empty, or exceeds the 100 MB local file limit.');}
 function matches(row,t,take,type){return row?.owner===t.owner&&row.id===take.id&&row.kind==='video'&&row.type===type&&row.size===take.blob.size&&row.blob instanceof Blob&&row.blob.size===take.blob.size&&row.blob.type===type&&row.lineage?.kind==='camera-capture'&&row.lineage.captureId===take.id}
 return {bind,reset,ticket,checked,current,
 async newCapture(){const t=ticket();await checked(t);return {owner:t.owner,id:newId(),createdAt:now()};},
 async save(take){const t=ticket();await checked(t);validateTake(t,take);const type=validOutputType(take.blob.type),blob=take.blob.slice(0,take.blob.size,type);
  const read=()=>mediaStore.read(t.owner,take.id);
  let existing=await read();current(t);await checked(t);
  if(existing&&!matches(existing,t,take,type))throw Error('Recording ID is already used. No Media file was overwritten.');
  const reused=!!existing;
  if(!existing){const meta={owner:t.owner,id:take.id,name:recordingName(take.id,type),kind:'video',type,size:blob.size,createdAt:take.createdAt,lineage:{kind:'camera-capture',captureId:take.id}};
   try{await mediaStore.add(meta,blob,MAX_MEDIA_BYTES)}catch(error){current(t);existing=await read();current(t);if(!matches(existing,t,take,type))throw error;}
  }
  current(t);const confirmed=await read();current(t);await checked(t);if(!matches(confirmed,t,take,type))throw Error('Media save could not be confirmed. Keep your original and retry.');
  return {id:confirmed.id,name:confirmed.name,blob:confirmed.blob,reused};
 }};
}
// Only explicitly requested inputs; late permission resolution is disposed
// if the room/account changed before the browser returned the stream.
export async function requestInput({kind,deviceId,mediaDevices,stillCurrent}){
 if(!['video','audio'].includes(kind)||typeof mediaDevices?.getUserMedia!=='function')throw Error('Capture is not supported by this browser.');
 const spec=deviceId?{deviceId:{exact:deviceId}}:true;
 const stream=await mediaDevices.getUserMedia({video:kind==='video'?spec:false,audio:kind==='audio'?spec:false});
 if(!stillCurrent()||!stream.getTracks().some(t=>t.kind===kind&&liveTrack(t))){stopTracks(stream);throw stale();}
 return stream;
}
export function recorderMime(MediaRecorderCtor){if(typeof MediaRecorderCtor!=='function')return null;
 if(typeof MediaRecorderCtor.isTypeSupported!=='function')return '';
 for(const type of ['video/webm;codecs=vp8,opus','video/webm','video/mp4'])if(MediaRecorderCtor.isTypeSupported(type))return type;return null;
}
