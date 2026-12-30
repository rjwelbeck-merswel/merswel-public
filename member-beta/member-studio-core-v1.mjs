import {checkedWorkingDesign,checkedWorkingRecord} from './member-studio-working-v1.mjs';
/* Account-bound, device-local project metadata. No new Media database, API, or account. */
export const FORMATS=Object.freeze({square:Object.freeze([1080,1080]),portrait:Object.freeze([1080,1350]),landscape:Object.freeze([1280,720]),story:Object.freeze([1080,1920])});
export const STUDIO_DB='merswel.member.studio.v1';
const MEDIA_LIMIT=500*1024*1024, FILE_LIMIT=100*1024*1024, PROJECT_LIMIT=100, REVISION_LIMIT=200;
const ID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const IMAGE=new Set(['image/jpeg','image/png','image/webp']);
const COLOR=/^#[0-9a-f]{6}$/i;
const ownerOf=a=>a?.view==='member-home'&&ID.test(a.userId||'')&&['founder','member'].includes(a.memberRole)?a.userId.toLowerCase():null;
const authError=()=>Object.assign(new Error('Account access changed or could not be verified. Reopen Studio from your signed-in home.'),{code:'ACCOUNT_CHANGED'});
const conflict=()=>Object.assign(new Error('A newer version exists. Reopen it or save this design as a new project.'),{code:'REVISION_CONFLICT'});
const validId=(id,msg='Invalid project or asset ID.')=>{if(typeof id!=='string'||!ID.test(id))throw Error(msg);return id.toLowerCase()};
const validRevision=(r,zero=false)=>{if(!Number.isSafeInteger(r)||r<(zero?0:1)||r>REVISION_LIMIT)throw Error('Invalid project revision.');return r};
function bounded(value,max,field,required=false){if(typeof value!=='string'||value.length>max||/[\u0000-\u001f\u007f]/.test(value))throw Error(field+' is invalid or too long.');const s=value.trim();if(required&&!s)throw Error(field+' is required.');return s}
export function checkedDesign(value){
 if(!value||typeof value!=='object'||!Object.hasOwn(FORMATS,value.format)||!COLOR.test(value.background||'')||!COLOR.test(value.foreground||''))throw Error('Choose a valid format and colors.');
 return {title:bounded(value.title,80,'Title',true),headline:bounded(value.headline,100,'Headline',true),subtext:bounded(value.subtext,200,'Subtext'),format:value.format,background:value.background.toLowerCase(),foreground:value.foreground.toLowerCase(),imageId:value.imageId?validId(value.imageId,'Choose an image from your Media library.'):null};
}
export const defaultDesign=()=>({title:'Untitled design',headline:'Your headline',subtext:'',format:'square',background:'#16110e',foreground:'#f5e7cb',imageId:null});
const sameDesign=(a,b)=>JSON.stringify(checkedDesign(a))===JSON.stringify(checkedDesign(b));
function freshView(r){return {id:validId(r.id),revision:validRevision(r.revision),updatedAt:r.updatedAt,design:checkedDesign(r.design)}}
export const pngName=(title,revision)=>((String(title||'').replace(/[^\p{L}\p{N}_ -]+/gu,'').trim().slice(0,100)||'Merswel design')+'-r'+revision+'.png');
function imageValid(row,t,id){return row?.owner===t.owner&&row.id===id&&row.kind==='image'&&IMAGE.has(row.type)&&row.blob instanceof Blob&&row.blob.type===row.type&&row.blob.size===row.size&&row.size>0&&row.size<=FILE_LIMIT}
function sameLineage(a,b){return !!a&&a.version===b.version&&a.kind===b.kind&&a.projectId===b.projectId&&a.projectRevision===b.projectRevision&&a.width===b.width&&a.height===b.height&&a.reservedAt===b.reservedAt&&typeof a.renderedAt==='string'&&Number.isFinite(Date.parse(a.renderedAt))&&Array.isArray(a.sourceAssetIds)&&a.sourceAssetIds.length===b.sourceAssetIds.length&&a.sourceAssetIds.every((x,i)=>x===b.sourceAssetIds[i])}
export function makeLineage(project,reservation){const [width,height]=FORMATS[project.design.format];return {version:1,kind:'studio-png',projectId:project.id,projectRevision:project.revision,sourceAssetIds:project.design.imageId?[project.design.imageId]:[],width,height,reservedAt:reservation.createdAt};}
export async function checkPng(blob,width,height){
 if(!(blob instanceof Blob)||blob.type!=='image/png'||blob.size<45||blob.size>FILE_LIMIT)throw Error('The rendered PNG is empty, unsupported or too large.');
 const bytes=new Uint8Array(await blob.slice(0,33).arrayBuffer()),v=new DataView(bytes.buffer);
 if(![137,80,78,71,13,10,26,10].every((n,i)=>bytes[i]===n)||v.getUint32(8)!==13||String.fromCharCode(...bytes.slice(12,16))!=='IHDR'||v.getUint32(16)!==width||v.getUint32(20)!==height)throw Error('The PNG header or dimensions do not match this design.');
 return true;
}
/*
 * Service boundary. mediaStore MUST be the existing member Media indexedMediaStore()
 * (same origin, existing owner/id stores). No duplicate media store or asset migration.
 * Project metadata store below has no media bytes.
 */
export function createStudioService({verify,store,mediaStore,render,verifyOutput=checkPng,newId=()=>crypto.randomUUID(),now=()=>new Date().toISOString(),workingStore,onInvalidate=()=>{}}){
 if(typeof verify!=='function'||!store||!mediaStore||typeof render!=='function')throw Error('Studio requires the canonical account and Media services.');
 let owner=null,generation=0;const known=new Set(),knownKey=(id,revision)=>id+':'+revision;
 function bind(account){const next=ownerOf(account);if(next!==owner){owner=next;generation++;known.clear();onInvalidate();}return !!owner}
 function reset(){owner=null;generation++;known.clear();onInvalidate()}
 function ticket(){if(!owner)throw authError();return {owner,generation}}
 function current(t){if(owner!==t.owner||generation!==t.generation)throw authError()}
 async function verified(t){current(t);let a;try{a=await verify()}catch{current(t);reset();throw authError()}current(t);if(ownerOf(a)!==t.owner){reset();throw authError()}}
 async function readImage(t,id){if(!id)return null;const image=await mediaStore.read(t.owner,id);current(t);if(!imageValid(image,t,id))throw Error('The linked image is unavailable. Replace it in Media or explicitly choose No image.');return image.blob}
 async function readProject(t,id,revision){const rec=revision===undefined?await store.read(t.owner,id):await store.revision(t.owner,id,revision);current(t);if(!rec||rec.owner!==t.owner||rec.id!==id||revision!==undefined&&rec.revision!==revision)throw Error('This project version is unavailable.');const p=freshView(rec);known.add(knownKey(p.id,p.revision));return p}
 async function renderChecked(t,design){const image=await readImage(t,design.imageId);await verified(t);const blob=await render(design,image);current(t);const [width,height]=FORMATS[design.format];await verifyOutput(blob,width,height);current(t);return blob}
 async function existing(t,reservation,lineage){const m=await mediaStore.read(t.owner,reservation.assetId);current(t);if(!m)return null;if(m.owner!==t.owner||m.id!==reservation.assetId||m.kind!=='image'||m.type!=='image/png'||m.blob?.size!==m.size||!sameLineage(m.lineage,lineage))throw Error('The reserved export no longer matches its project. No media was overwritten.');await verifyOutput(m.blob,lineage.width,lineage.height);current(t);return m}
 async function recoverRecord(t,record,stored){
  const checked=checkedWorkingRecord(record,{owner:t.owner,allowUnstored:!stored});
  const head=await store.read(t.owner,checked.projectId);current(t);
  if(head&&head.owner!==t.owner)throw authError();
  const stale=(head?.revision||0)!==checked.baseRevision;
  known.add(knownKey(checked.projectId,checked.baseRevision));
  return {...checked,id:checked.projectId,revision:checked.baseRevision,stale,stored};
 }
 function exported(m,lineage,reused){return {assetId:m.id,name:m.name,size:m.size,lineage:{...m.lineage,sourceAssetIds:[...lineage.sourceAssetIds]},reused,blob:m.blob}}
 return {bind,reset,
  async newDraft(){const t=ticket();await verified(t);const p={id:validId(newId()),revision:0,design:defaultDesign()};known.add(knownKey(p.id,p.revision));return p},
  async list(){const t=ticket();await verified(t);const rows=await store.list(t.owner);current(t);await verified(t);return rows.filter(r=>r.owner===t.owner).map(freshView)},
  async read(id,revision){const t=ticket();id=validId(id);if(revision!==undefined)validRevision(revision);await verified(t);const rec=await readProject(t,id,revision);await verified(t);return rec},
  newWorkId(){ticket();return validId(newId())},
  // Synchronous device-only checkpoint, scoped to a project opened/created under
  // this generation of a verified identity. Recheck remote membership on restore.
  checkpoint(id,revision,workId,raw,expectedWriteId=null){
   const t=ticket();id=validId(id);validRevision(revision,true);if(!known.has(knownKey(id,revision)))throw authError();
   if(!workingStore)throw Error('Working draft storage is unavailable. Save before leaving.');
   const record={owner:t.owner,projectId:id,baseRevision:revision,workId:validId(workId),writeId:validId(newId()),updatedAt:now(),design:checkedWorkingDesign(raw)};
   const saved=workingStore.put(record,expectedWriteId);current(t);return saved;
  },
  async workingDrafts(){
   const t=ticket();await verified(t);if(!workingStore)throw Error('Working draft storage is unavailable. Save before leaving.');
   const {records,corrupt}=workingStore.list(t.owner),drafts=[];for(const record of records)drafts.push(await recoverRecord(t,record,true));
   await verified(t);return {drafts,corrupt};
  },
  async recoverInMemory(record){
   const t=ticket();await verified(t);const recovered=await recoverRecord(t,record,false);await verified(t);return recovered;
  },
  async discardCheckpoint(id,workId,writeId){
   const t=ticket();id=validId(id);await verified(t);if(!writeId)return true;if(!workingStore)throw Error('Working checkpoint removal could not be verified.');
   const removed=workingStore.remove(t.owner,id,validId(workId),validId(writeId));current(t);await verified(t);return removed;
  },
  async listImages(){const t=ticket();await verified(t);const rows=await mediaStore.list(t.owner);current(t);await verified(t);return rows.filter(r=>r.owner===t.owner&&r.kind==='image'&&IMAGE.has(r.type)&&ID.test(r.id||'')).map(r=>({id:r.id,name:String(r.name||'Image'),derived:!!r.lineage}))},
  async save(id,revision,raw){const t=ticket();id=validId(id);validRevision(revision,true);const design=checkedDesign(raw);await verified(t);await readImage(t,design.imageId);await verified(t);
   const r=await store.commit(t.owner,id,revision,design,now());current(t);await verified(t);if(r.owner!==t.owner||r.id!==id)throw authError();const saved=freshView(r);known.add(knownKey(saved.id,saved.revision));return saved},
  async preview(raw){const t=ticket();const design=checkedDesign(raw);await verified(t);const blob=await renderChecked(t,design);await verified(t);return {blob,design}},
  async readExport(id,revision){const t=ticket();id=validId(id);validRevision(revision);await verified(t);const project=await readProject(t,id,revision);
   const reservation=await store.receipt(t.owner,id,revision);current(t);if(!reservation||reservation.owner!==t.owner||reservation.projectId!==id||reservation.revision!==revision||!ID.test(reservation.assetId))throw Error('No saved PNG exists for this revision. Export it explicitly first.');
   const lineage=makeLineage(project,reservation),saved=await existing(t,reservation,lineage);if(!saved)throw Error('The saved PNG was removed. Export it explicitly to make a new local copy.');await verified(t);return exported(saved,lineage,true)
  },
  async export(id,revision){const t=ticket();id=validId(id);validRevision(revision);await verified(t);const project=await readProject(t,id,revision);
   // Reserve one immutable asset ID for this saved revision. A previous reservation alone isn't a successful export.
   const candidate=validId(newId());await verified(t);
   const reservation=await store.reserve(t.owner,id,revision,candidate,now());current(t);
   if(reservation.owner!==t.owner||reservation.projectId!==id||reservation.revision!==revision||!ID.test(reservation.assetId))throw authError();
   const lineage=makeLineage(project,reservation);
   const prior=await existing(t,reservation,lineage);
   if(prior){await verified(t);return exported(prior,lineage,true)}
   const blob=await renderChecked(t,project.design);
   const renderedAt=now(),meta={owner:t.owner,id:reservation.assetId,name:pngName(project.design.title,revision),type:'image/png',kind:'image',size:blob.size,createdAt:renderedAt,lineage:{...lineage,renderedAt}};
   await verified(t);
   try {await mediaStore.add(meta,blob,MEDIA_LIMIT);current(t)}
   catch(e){current(t);const recovered=await existing(t,reservation,lineage);if(!recovered)throw e;await verified(t);return exported(recovered,lineage,true)}
   // Re-read the exact existing Media object; no "saved" claim on an unconfirmed local write.
   const saved=await existing(t,reservation,lineage);if(!saved)throw Error('The Media save could not be verified; retry this revision.');await verified(t);return exported(saved,lineage,false)
  }
 };
}

const request=r=>new Promise((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error||Error('Studio storage request failed.'))});
const done=tx=>new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onabort=tx.onerror=()=>reject(tx.error||Error('Studio storage transaction failed.'))});
/*
 * Real IndexedDB adapter. No blobs in this metadata-only database. Each commit's
 * head compare-and-swap + immutable revision write executes in one readwrite
 * transaction. No async network call inside an open transaction.
 */
export function indexedStudioStore({indexedDB:factory=globalThis.indexedDB}={}){
 let pending;
 function open(){if(!factory)return Promise.reject(Error('This browser cannot store Studio projects.'));if(!pending)pending=new Promise((resolve,reject)=>{const r=factory.open(STUDIO_DB,1);r.onupgradeneeded=()=>{const db=r.result;db.createObjectStore('projects',{keyPath:['owner','id']}).createIndex('byOwner','owner');db.createObjectStore('revisions',{keyPath:['owner','id','revision']});db.createObjectStore('exports',{keyPath:['owner','projectId','revision']});};r.onsuccess=()=>{const db=r.result;db.onversionchange=()=>{db.close();pending=null};resolve(db)};r.onerror=()=>{pending=null;reject(r.error||Error('Unable to open Studio storage.'))};r.onblocked=()=>{pending=null;reject(Error('Close other Studio tabs and retry.'))}});return pending}
 async function simple(name,key){const db=await open(),tx=db.transaction(name,'readonly'),finished=done(tx);const [result]=await Promise.all([request(tx.objectStore(name).get(key)),finished]);return result||null}
 async function list(owner){const db=await open(),tx=db.transaction('projects','readonly'),finished=done(tx);const [rows]=await Promise.all([request(tx.objectStore('projects').index('byOwner').getAll(owner)),finished]);return rows.sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt))}
 async function commit(owner,id,expected,raw,time){
  validId(owner);validId(id);validRevision(expected,true);const design=checkedDesign(raw);
  const db=await open(),tx=db.transaction(['projects','revisions'],'readwrite'),finished=done(tx),heads=tx.objectStore('projects'),versions=tx.objectStore('revisions');let issue,result;
  const fail=e=>{issue=e;try{tx.abort()}catch{}};
  const write=()=>{try{const next={owner,id,revision:expected+1,updatedAt:time,design};versions.add(next);heads.put(next);result=next}catch(e){fail(e)}};
  const head=heads.get([owner,id]);
  head.onsuccess=()=>{const previous=head.result;if((previous?.revision||0)!==expected){fail(conflict());return}if(previous&&sameDesign(previous.design,design)){result=previous;return}if(expected>=REVISION_LIMIT){fail(Error('Project has reached its 200-revision local limit. Save a new project.'));return}if(previous){write();return}const count=heads.index('byOwner').count(owner);count.onsuccess=()=>{if(count.result>=PROJECT_LIMIT)fail(Error('Your local library has reached its 100-project limit.'));else write()}};
  try{await finished}catch(e){throw issue||e}return result;
 }
 async function reserve(owner,projectId,revision,assetId,createdAt){
  validId(owner);validId(projectId);validId(assetId);validRevision(revision);
  const db=await open(),tx=db.transaction(['revisions','exports'],'readwrite'),finished=done(tx),versions=tx.objectStore('revisions'),receipts=tx.objectStore('exports');let issue,result;
  const fail=e=>{issue=e;try{tx.abort()}catch{}};
  const version=versions.get([owner,projectId,revision]);version.onsuccess=()=>{if(!version.result){fail(Error('This saved revision is unavailable.'));return}const old=receipts.get([owner,projectId,revision]);old.onsuccess=()=>{if(old.result){result=old.result;return}try{result={owner,projectId,revision,assetId,createdAt};receipts.add(result)}catch(e){fail(e)}}};
  try{await finished}catch(e){throw issue||e}return result;
 }
 return {list,read:(owner,id)=>simple('projects',[owner,id]),revision:(owner,id,rev)=>simple('revisions',[owner,id,rev]),receipt:(owner,id,rev)=>simple('exports',[owner,id,rev]),commit,reserve,async close(){if(pending){const db=await pending.catch(()=>null);db?.close();pending=null}}};
}
