// Non-destructive owned-source WAV mixer. No recording, publication or external service.
export const RATE=44100,MAX_SECONDS=300,MAX_SOURCE_BYTES=30*1024*1024,MAX_ACCOUNT_BYTES=500*1024*1024;
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ownerValid=a=>a?.view==='member-home'&&UUID.test(a.userId||'')&&['member','founder'].includes(a.memberRole);
const typeOf=x=>String(x||'').split(';')[0].toLowerCase();
const stale=()=>Object.assign(Error('Member access changed. Reopen Booth from your Home.'),{code:'ACCOUNT_CHANGED'});
const cancelled=()=>Object.assign(Error('Mix rendering canceled. Sources are unchanged.'),{code:'MIX_CANCELLED'});
export function settingsOf(raw){let {backingGain,dryGain,offset}=raw||{};const safe=(x,min,max)=>typeof x==='number'&&Number.isFinite(x)&&x>=min&&x<=max;
 if(!safe(backingGain,0,1.5)||!safe(dryGain,0,1.5)||!safe(offset,-30,30))throw Error('Gain must be 0–150%; timing offset must be −30 to +30 seconds.');
 return {backingGain,dryGain,offset};}
export function encodeProtectedWav(buffer){
 let frames=buffer?.length;if(!Number.isSafeInteger(frames)||frames<1||frames>RATE*MAX_SECONDS||buffer.sampleRate!==RATE||![1,2].includes(buffer.numberOfChannels))throw Error('Unsupported PCM buffer.');
 let bytes=new ArrayBuffer(44+frames*4),v=new DataView(bytes),word=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i))};
 word(0,'RIFF');v.setUint32(4,bytes.byteLength-8,true);word(8,'WAVE');word(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,2,true);v.setUint32(24,RATE,true);v.setUint32(28,RATE*4,true);v.setUint16(32,4,true);v.setUint16(34,16,true);word(36,'data');v.setUint32(40,bytes.byteLength-44,true);
 let l=buffer.getChannelData(0),r=buffer.getChannelData(Math.min(1,buffer.numberOfChannels-1)),peak=0;const finite=x=>Number.isFinite(x)?x:0;
 for(let i=0;i<frames;i++)peak=Math.max(peak,Math.abs(finite(l[i])),Math.abs(finite(r[i])));
 const scale=peak>.98?.98/peak:1,pcm=x=>Math.round(Math.max(-1,Math.min(1,finite(x)*scale))*32767);
 for(let i=0,o=44;i<frames;i++,o+=4){v.setInt16(o,pcm(l[i]),true);v.setInt16(o+2,pcm(r[i]),true)}return {blob:new Blob([bytes],{type:'audio/wav'}),peak,scale,frames};
}
export function mixPlan(backingDuration,dryDuration,offset){
 if(!Number.isFinite(backingDuration)||!Number.isFinite(dryDuration)||backingDuration<=0||dryDuration<=0||backingDuration>MAX_SECONDS||dryDuration>MAX_SECONDS)throw Error('Use audio files of five minutes or less.');
 const at=Math.max(0,offset),skip=Math.max(0,-offset),voiceLength=dryDuration-skip;if(voiceLength<=0)throw Error('This negative offset removes the whole vocal. Choose a smaller shift.');
 const duration=Math.max(backingDuration,at+voiceLength),frames=Math.ceil(duration*RATE);
 if(frames>RATE*MAX_SECONDS)throw Error('Mix exceeds five minutes. Reduce the offset or use shorter sources.');
 return {at,skip,voiceLength,duration,frames};
}
export async function renderRoughMix({backing,dry,settings},Offline=globalThis.OfflineAudioContext??globalThis.webkitOfflineAudioContext,stillCurrent=()=>true){
 let s=settingsOf(settings);for(let x of [backing,dry])if(!(x instanceof Blob)||!x.size||x.size>MAX_SOURCE_BYTES||!typeOf(x.type).startsWith('audio/'))throw Error('Select supported audio originals up to 30 MB each.');
 if(!Offline)throw Error('This browser cannot render a local offline WAV.');
 const check=()=>{if(!stillCurrent())throw cancelled()},decode=new Offline(2,1,RATE);
 check();let b=await decode.decodeAudioData(await backing.arrayBuffer());check();let d=await decode.decodeAudioData(await dry.arrayBuffer());check();
 if(![1,2].includes(b.numberOfChannels)||![1,2].includes(d.numberOfChannels))throw Error('Use mono or stereo sources.');
 let plan=mixPlan(b.duration,d.duration,s.offset),ctx=new Offline(2,plan.frames,RATE);
 function add(buf,gain,start,skip,duration){let src=ctx.createBufferSource(),g=ctx.createGain();src.buffer=buf;g.gain.value=gain;src.connect(g);g.connect(ctx.destination);src.start(start,skip,duration)}
 add(b,s.backingGain,0,0,b.duration);add(d,s.dryGain,plan.at,plan.skip,plan.voiceLength);
 const rendered=await ctx.startRendering();check();return encodeProtectedWav(rendered);
}
const sameBytes=async(a,b)=>{if(!(a instanceof Blob)||!(b instanceof Blob)||a.size!==b.size)return false;for(let p=0;p<a.size;p+=1048576){let x=new Uint8Array(await a.slice(p,p+1048576).arrayBuffer()),y=new Uint8Array(await b.slice(p,p+1048576).arrayBuffer());if(x.some((v,i)=>v!==y[i]))return false}return true};
const validAudio=row=>row?.kind==='audio'&&row.blob instanceof Blob&&row.size===row.blob.size&&row.size>0&&row.size<=MAX_SOURCE_BYTES&&typeOf(row.type).startsWith('audio/')&&typeOf(row.blob.type)===typeOf(row.type);
async function verifyManualReceipt(row){
 if(Object.hasOwn(row,'lineage')||!Object.hasOwn(row,'integrityReceipt'))return;
 const r=row.integrityReceipt;if(r?.version!==1||r.kind!=='manual-original'||r.algorithm!=='SHA-256'||!(/^[0-9a-f]{64}$/).test(r.sha256||'')||r.byteLength!==row.blob.size)throw Error('Backing file receipt invalid. Re-import your backed-up original.');
 if(!globalThis.crypto?.subtle)throw Error('This browser cannot verify the original backing receipt.');
 const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',await row.blob.arrayBuffer())),hash=Array.from(digest,x=>x.toString(16).padStart(2,'0')).join('');
 if(hash!==r.sha256)throw Error('Backing no longer matches its original Media receipt. Re-import your backed-up original.');
}
const dryRow=row=>row?.lineage?.kind==='booth-dry'&&row.lineage.captureId===row.id;
export function createBoothMixService({verify,mediaStore,newId=()=>crypto.randomUUID(),now=()=>new Date().toISOString(),render=renderRoughMix,onInvalidate=()=>{},onAccessLost=()=>{}}){
 let owner=null,generation=0;
 function bind(account){let next=ownerValid(account)?account.userId:null;if(next!==owner){owner=next;generation++;onInvalidate()}return !!owner}
 function reset(){owner=null;generation++;onInvalidate()}
 function ticket(){if(!owner)throw stale();return {owner,generation}}
 function current(t){if(t.owner!==owner||t.generation!==generation)throw stale()}
 async function checked(t){current(t);let a;try{a=await verify()}catch{current(t);reset();onAccessLost();throw stale()}current(t);if(!ownerValid(a)||a.userId!==t.owner){reset();onAccessLost();throw stale()}}
 async function owned(t,id,kind){await checked(t);let row=await mediaStore.read(t.owner,id);await checked(t);if(row?.owner!==t.owner||row.id!==id||!validAudio(row)||(kind==='dry'&&!dryRow(row)))throw Error('That owned source is no longer available or unsupported. Refresh Media.');await verifyManualReceipt(row);await checked(t);return row}
 async function list(){let t=ticket();await checked(t);let rows=await mediaStore.list(t.owner);await checked(t);return rows.filter(x=>x.owner===t.owner&&x.kind==='audio'&&x.size>0&&x.size<=MAX_SOURCE_BYTES).map(r=>({id:r.id,name:r.name,dry:dryRow(r),partial:!!r.lineage?.partial}));}
 async function build({backingId,dryId,settings},stillCurrent=()=>true){
  let t=ticket(),s=settingsOf(settings);if(!backingId||!dryId||backingId===dryId)throw Error('Select distinct backing and saved dry vocal files.');
  const backing=await owned(t,backingId,'backing'),dry=await owned(t,dryId,'dry');const fresh=()=>{try{current(t);return stillCurrent()}catch{return false}};
  current(t);if(!fresh())throw cancelled();let result;try{result=await render({backing:backing.blob,dry:dry.blob,settings:s},undefined,fresh)}catch(e){current(t);throw e}await checked(t);if(!fresh())throw cancelled();
  if(!(result.blob instanceof Blob)||result.blob.type!=='audio/wav'||!result.blob.size)throw Error('WAV output unavailable.');
  return {owner:t.owner,id:newId(),createdAt:now(),blob:result.blob,settings:s,backingId,dryId,peak:result.peak,scale:result.scale,frames:result.frames};
 }
 async function save(out){
  let t=ticket();await checked(t);if(!out||out.owner!==t.owner||!UUID.test(out.id||'')||out.id===out.backingId||out.id===out.dryId||out.backingId===out.dryId||!(out.blob instanceof Blob)||out.blob.type!=='audio/wav'||out.blob.size<48||out.blob.size>44+4*RATE*MAX_SECONDS)throw Error('Mix output is invalid.');
  let s=settingsOf(out.settings),lineage={kind:'booth-rough-mix',mixId:out.id,backingId:out.backingId,dryId:out.dryId,...s},meta={owner:t.owner,id:out.id,name:'Booth rough mix '+out.id+'.wav',kind:'audio',type:'audio/wav',size:out.blob.size,createdAt:out.createdAt,lineage};
  const matches=async r=>r?.owner===t.owner&&r.id===out.id&&r.type==='audio/wav'&&r.kind==='audio'&&r.size===out.blob.size&&Object.keys(lineage).every(k=>r.lineage?.[k]===lineage[k])&&await sameBytes(r.blob,out.blob);
  let existing=await mediaStore.read(t.owner,out.id);await checked(t);
  if(existing&&!await matches(existing))throw Error('Mix ID conflicts with another asset. No file was overwritten.');
  if(!existing){await owned(t,out.backingId,'backing');await owned(t,out.dryId,'dry');await checked(t);try{await mediaStore.add(meta,out.blob,MAX_ACCOUNT_BYTES)}catch(e){current(t);existing=await mediaStore.read(t.owner,out.id);if(!await matches(existing))throw e}}
  let row=await mediaStore.read(t.owner,out.id);await checked(t);if(!await matches(row))throw Error('Media save not confirmed. Keep output and retry.');await checked(t);return {id:row.id,name:row.name};
 }
 return {bind,reset,list,build,save,ticket,checked,current};
}
