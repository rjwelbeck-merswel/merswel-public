/* Local project metadata only. One canonical Media byte store, never copied. */
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const currentMember=a=>a?.view==='member-home'&&UUID.test(a.userId||'')&&['member','founder'].includes(a.memberRole);
const error=(code,msg)=>Object.assign(Error(msg),{code});
const stale=()=>error('ACCOUNT_CHANGED','Account changed. Reopen Workspace.');
const conflict=()=>error('REVISION_CONFLICT','This project changed in another tab. Your draft was not saved. Copy your draft if needed, then reopen.');
const validId=x=>typeof x==='string'&&x.trim()===x&&x.length>0&&x.length<=140;
const bounded=(s,n,label)=>{if(typeof s!=='string'||[...s].length>n)throw Error(label+' exceeds its limit.');return s.trim();};
const STATUSES=['planned','active','completed','archived'];
const req=r=>new Promise((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
const finished=tx=>new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onabort=tx.onerror=()=>reject(tx.error||Error('Local transaction aborted.'));});
export function projectFields(input){
 const name=bounded(input.name,140,'Project name'), brief=bounded(input.brief,3000,'Brief'), criteria=bounded(input.criteria,3000,'Criteria');
 if(!name)throw Error('Add a project name.');
 const date=input.targetDate||'';if(date&&(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date))throw Error('Choose a valid target date.');
 if(!STATUSES.includes(input.status))throw Error('Choose a project status.');
 if(!Array.isArray(input.assetIds)||input.assetIds.length>30||input.assetIds.some(x=>!validId(x))||new Set(input.assetIds).size!==input.assetIds.length)throw Error('Choose up to 30 distinct Media files.');
 return {name,brief,criteria,targetDate:date,status:input.status,assetIds:[...input.assetIds]};
}
export function indexedProjectStore({indexedDB:factory=globalThis.indexedDB}={}){
 let pending;
 const open=()=>pending??=new Promise((resolve,reject)=>{const r=factory.open('merswel.member.workspace.v1',1);r.onupgradeneeded=()=>{const s=r.result.createObjectStore('projects',{keyPath:['owner','id']});s.createIndex('byOwner','owner');};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
 return {
 async list(owner){const db=await open();return req(db.transaction('projects').objectStore('projects').index('byOwner').getAll(owner));},
 async get(owner,id){const db=await open();return req(db.transaction('projects').objectStore('projects').get([owner,id]));},
 async write(owner,id,expected,make,guard){
  const db=await open();guard();const tx=db.transaction('projects','readwrite'),done=finished(tx),s=tx.objectStore('projects');
  let result,problem;const r=s.get([owner,id]);r.onsuccess=()=>{try{guard();const old=r.result;if((old?.revision??0)!==expected)throw conflict();result=make(old);if(result.owner!==owner||result.id!==id||result.revision!==expected+1)throw Error('Invalid project revision');s.put(result);}catch(e){problem=e;tx.abort();}};
  try{await done;}catch(e){throw problem||e;}return result;
 }
 };
}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const metaOf=row=>({id:row.id,name:row.name,type:row.type,kind:row.kind,size:row.size,...(row.lineage?{lineage:structuredClone(row.lineage)}:{})});
async function hash(blob){if(!globalThis.crypto?.subtle||!(blob instanceof Blob)||blob.size===0||blob.size>100*1024*1024)throw Error('Original bytes cannot be verified.');return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())),n=>n.toString(16).padStart(2,'0')).join('');}
export function createWorkspaceService({verify,store=indexedProjectStore(),mediaStore,newId=()=>crypto.randomUUID(),now=()=>new Date().toISOString(),digest=hash}){
 let owner=null,epoch=0;
 function bind(a){const next=currentMember(a)?a.userId:null;if(next!==owner){owner=next;epoch++;}return !!owner;}
 function reset(){owner=null;epoch++;}
 function invalidate(){epoch++;}
 function ticket(){if(!owner)throw stale();return {owner,epoch};}
 function guard(t){if(owner!==t.owner||epoch!==t.epoch)throw stale();}
 async function check(t){guard(t);let a;try{a=await verify();}catch{guard(t);reset();throw stale();}guard(t);if(!currentMember(a)||a.userId!==t.owner){reset();throw stale();}}
 async function load(t,id){if(!validId(id))throw Error('Invalid project ID.');const row=await store.get(t.owner,id);guard(t);if(!row||row.owner!==t.owner)throw Error('Project not found.');return row;}
 async function listMedia(t){const rows=await mediaStore.list(t.owner);guard(t);return rows.filter(r=>r.owner===t.owner&&validId(r.id)).map(metaOf);}
 async function checkSelected(t,next,old){const available=new Set((await listMedia(t)).map(x=>x.id));for(const id of next.assetIds)if(!available.has(id)&&!old?.assetIds.includes(id))throw Error('Selected Media file is unavailable. No draft saved.');}
 return {bind,reset,invalidate,
 async list(){const t=ticket();await check(t);const r=await store.list(t.owner);await check(t);return r.filter(x=>x.owner===t.owner);},
 async media(){const t=ticket();await check(t);const r=await listMedia(t);await check(t);return r;},
 async get(id){const t=ticket();await check(t);const r=await load(t,id);await check(t);return r;},
 async save(id,expected,input,createId=null){
  const t=ticket();await check(t);const fields=projectFields(input);
  if(!Number.isSafeInteger(expected)||expected<0||(!id&&expected!==0))throw conflict();
  const key=id||createId||newId();if(!validId(key))throw Error('Invalid project ID.');
  const old=id?await load(t,id):null;if((old?.revision??0)!==expected)throw conflict();
  await checkSelected(t,fields,old);await check(t);
  const r=await store.write(t.owner,key,expected,prev=>({owner:t.owner,id:key,revision:expected+1,...fields,createdAt:prev?.createdAt||now(),updatedAt:now(),reviews:prev?.reviews||[]}),()=>guard(t));
  await check(t);return r;
 },
 async review(id,expected,confirmed){
  if(confirmed!==true)throw Error('Confirm self-review before recording a snapshot.');
  const t=ticket();await check(t);const old=await load(t,id);if(old.revision!==expected)throw conflict();if(!old.criteria.trim()||!old.assetIds.length)throw Error('Save review criteria and at least one Media file first.');
  const files=[];
  for(const assetId of old.assetIds){await check(t);const r=await mediaStore.read(t.owner,assetId);guard(t);if(r?.owner!==t.owner||r.id!==assetId||!(r.blob instanceof Blob)||r.size!==r.blob.size||r.type!==r.blob.type)throw Error('Selected Media bytes unavailable. No snapshot saved.');
   const sha256=await digest(r.blob);guard(t);if(!/^[0-9a-f]{64}$/.test(sha256))throw Error('Invalid integrity digest.');
   if(r.integrityReceipt?.kind==='manual-original'&&r.integrityReceipt.sha256!==sha256)throw Error('Original receipt mismatch. No snapshot saved.');
   files.push({...metaOf(r),sha256});
  }
  // Re-read each exact ID before committing. Cross-store transaction isn't atomic;
  // recorded manifest proves bytes read, not future availability or client approval.
  for(const f of files){const r=await mediaStore.read(t.owner,f.id);guard(t);if(r?.owner!==t.owner||!r.blob||!same(metaOf(r),Object.fromEntries(Object.entries(f).filter(([k])=>k!=='sha256')))||await digest(r.blob)!==f.sha256)throw Error('Media changed during review. No snapshot saved.');guard(t);}
  await check(t);const snapshot={schema:'merswel-local-self-review-v1',projectId:id,projectRevision:expected,version:old.reviews.length+1,recordedAt:now(),project:projectFields(old),assets:files,approval:'self-review-only'};
  const r=await store.write(t.owner,id,expected,p=>({...p,revision:expected+1,updatedAt:now(),reviews:[...p.reviews,snapshot]}),()=>guard(t));await check(t);return r;
 },
 async exportReview(id,version){const t=ticket();await check(t);const p=await load(t,id);const snapshot=p.reviews.find(r=>r.version===version);if(!snapshot)throw Error('Review not found.');await check(t);return JSON.stringify(snapshot,null,2);}
 };
}
