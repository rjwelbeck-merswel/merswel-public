/* Canonical signed-in local Media, additive v1 IDB contract. No network, cloud backup,
   encryption or external/provider storage claims. Manual import receipts are not tool lineage. */
export const MAX_FILE=100*1024*1024, MAX_ACCOUNT=500*1024*1024;
const ACCEPT=new Set(['audio/mpeg','audio/wav','audio/x-wav','audio/mp4','audio/aac','audio/ogg','audio/flac','audio/webm','video/mp4','video/webm','video/quicktime','image/jpeg','image/png','image/webp']);
const OWNER=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const HASH=/^[0-9a-f]{64}$/;
const isMember=a=>a?.view==='member-home'&&OWNER.test(a.userId||'')&&['founder','member'].includes(a.memberRole);
const problem=(code,text)=>Object.assign(Error(text),{code});
const stale=()=>problem('ACCOUNT_CHANGED','Account changed. Reopen Media from your signed-in home.');
const mismatch=()=>problem('INTEGRITY_MISMATCH','The available local bytes do not match the original receipt. Keep your backed-up original. You can explicitly download the Unverified recovery copy if bytes remain; nothing was overwritten or deleted.');
const missing=()=>problem('ORIGINAL_MISSING','This asset’s original bytes are unavailable in this browser. Re-import your backed-up original; no cloud copy was created.');
const reimport=()=>problem('IMPORT_RECONCILE','An existing receipt-matched asset is unavailable or changed during import. Keep the selected original and retry after refreshing your library. No prior file was removed or overwritten.');
const hashError=()=>problem('HASH_UNAVAILABLE','Could not calculate or recheck an exact SHA-256 receipt on this device. Keep the selected original and retry in a supported secure browser; a local save may already exist.');
const message=e=>e?.name==='QuotaExceededError'?'Device storage is full. Download a copy before removing an asset.':
 e?.code&&['ACCOUNT_CHANGED','INTEGRITY_MISMATCH','ORIGINAL_MISSING','IMPORT_RECONCILE','HASH_UNAVAILABLE','MEDIA_LIMIT','INVALID_FILE','INVALID_RECEIPT'].includes(e.code)?e.message:'Media action failed. Keep your original and try again.';
const mime=f=>String(f?.type||'').split(';')[0].toLowerCase();
export function fileDetails(file){
 if(!(file instanceof Blob)||!file.size||file.size>MAX_FILE||!ACCEPT.has(mime(file)))throw problem('INVALID_FILE','Choose a nonempty supported audio, video or JPEG/PNG/WebP file, up to 100 MB.');
 let name=String(file.name||'Media file').replace(/[\x00-\x1f\x7f]/g,' ').trim().slice(0,240)||'Media file';
 return {name,type:mime(file),size:file.size,kind:mime(file).split('/')[0]};
}
export async function sha256Blob(blob,{subtle=globalThis.crypto?.subtle}={}){
 // SubtleCrypto digest is exact original bytes: no transform, filename or MIME.
 // One bounded file is processed at a time. WebCrypto is not streaming here; fail
 // closed if a mobile/browser cannot allocate this file, do not silently skip hashing.
 if(!(blob instanceof Blob)||!blob.size||blob.size>MAX_FILE||typeof subtle?.digest!=='function')throw hashError();
 try{
  const digest=await subtle.digest('SHA-256',await blob.arrayBuffer());
  if(!(digest instanceof ArrayBuffer)||digest.byteLength!==32)throw hashError();
  return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
 }catch{throw hashError();}
}
export function makeManualReceipt(sha256,size){
 if(typeof sha256!=='string'||!HASH.test(sha256)||!Number.isSafeInteger(size)||size<1||size>MAX_FILE)throw problem('INVALID_RECEIPT','A valid manual-original SHA-256 receipt is required.');
 return {version:1,kind:'manual-original',algorithm:'SHA-256',sha256,byteLength:size};
}
export function manualReceipt(row){
 // Legacy rows and any derived lineage (Studio, Camera, Booth and future tool output)
 // are NOT manual-import dedup candidates, even when their bytes happen to be identical.
 if(!row||Object.hasOwn(row,'lineage'))return null;
 const r=row.integrityReceipt;
 return r?.version===1&&r?.kind==='manual-original'&&r?.algorithm==='SHA-256'&&
  typeof r.sha256==='string'&&HASH.test(r.sha256)&&Number.isSafeInteger(r.byteLength)&&
  r.byteLength>=1&&r.byteLength<=MAX_FILE&&r.byteLength===row.size? r:null;
}
const claimsManual=row=>!Object.hasOwn(row,'lineage')&&Object.hasOwn(row,'integrityReceipt');
const sameReceipt=(a,b)=>!!a&&!!b&&a.sha256===b.sha256&&a.byteLength===b.byteLength;
const validOwnedBlob=(row,owner,id)=>row?.owner===owner&&row.id===id&&row.blob instanceof Blob;
const rowMeta=({owner,blob,...meta})=>meta;

export function createAccountMediaVault({verify,store,newId=()=>crypto.randomUUID(),now=()=>new Date().toISOString(),hash=sha256Blob,maxAccountBytes=MAX_ACCOUNT}){
 if(typeof verify!=='function'||typeof store?.addManualOriginal!=='function'||typeof hash!=='function'||
   !Number.isSafeInteger(maxAccountBytes)||maxAccountBytes<1||maxAccountBytes>MAX_ACCOUNT)throw TypeError('A verified owner and receipt-bearing manual Media store are required.');
 let owner=null,generation=0;
 function bind(account){const next=isMember(account)?account.userId:null;if(next!==owner){owner=next;generation++;}return !!owner;}
 function reset(){owner=null;generation++;}
 function invalidate(){generation++;}
 function ticket(){if(!owner)throw Error('Sign in to use Media.');return {owner,generation};}
 function current(t){if(owner!==t.owner||generation!==t.generation)throw stale();}
 async function checked(t){
  current(t);
  let account;
  try{account=await verify();}catch{current(t);reset();throw stale();}
  current(t);
  if(!isMember(account)||account.userId!==t.owner){reset();throw stale();}
 }
 async function digest(blob,t){current(t);let h;try{h=await hash(blob);}catch(e){current(t);throw hashError();}current(t);if(typeof h!=='string'||!HASH.test(h))throw hashError();return h;}
 async function readStored(t,id){
  current(t);
  const row=await store.read(t.owner,String(id));current(t);
  if(!validOwnedBlob(row,t.owner,String(id)))throw missing();
  return row;
 }
 async function verifyManualRow(t,row){
  const r=manualReceipt(row);
  if(!r||row.blob.size!==row.size)throw mismatch();
  const actual=await digest(row.blob,t);
  if(actual!==r.sha256)throw mismatch();
  return r;
 }
 return {
  bind,reset,invalidate,
  async list(){const t=ticket();await checked(t);const rows=await store.list(t.owner);current(t);await checked(t);return rows.filter(x=>x.owner===t.owner).map(rowMeta);},
  async add(file){
   const d=fileDetails(file),t=ticket();
   await checked(t);
   const sha256=await digest(file,t);await checked(t);
   const id=newId();
   if(typeof id!=='string'||!id)throw problem('INVALID_RECEIPT','Could not reserve an original asset ID.');
   const record={...d,id,owner:t.owner,createdAt:now(),integrityReceipt:makeManualReceipt(sha256,d.size)};
   const result=await store.addManualOriginal(record,file,maxAccountBytes,{assertCurrent:()=>current(t)});
   current(t);
   if(!result||!['saved','already_present'].includes(result.status)||result.record?.owner!==t.owner||
      !sameReceipt(manualReceipt(result.record),record.integrityReceipt)||typeof result.record.id!=='string'||
      (result.status==='saved'&&result.record.id!==id))throw reimport();
   // Confirm the selected/saved actual blob, not just receipt metadata. Verify
   // by ID after serialized transaction; stale or corrupt matches never say "already present".
   const stored=await readStored(t,result.record.id);
   const receipt=await verifyManualRow(t,stored);
   if(!sameReceipt(receipt,record.integrityReceipt))throw reimport();
   // A matching copy might have been removed during the hash in another tab.
   const latest=await readStored(t,stored.id);
   if(!sameReceipt(manualReceipt(latest),receipt)||latest.blob.size!==stored.blob.size)throw reimport();
   await checked(t);
   return {...rowMeta(latest),importStatus:result.status,integrityStatus:'verified'};
  },
  async read(id,{recovery=false}={}){
   const t=ticket();await checked(t);const row=await readStored(t,id);
   let integrityStatus=recovery?'unverified_recovery':Object.hasOwn(row,'lineage')?'derived_unverified':'legacy_unverified';
   if(!recovery&&claimsManual(row)){await verifyManualRow(t,row);integrityStatus='verified';}
   await checked(t);return {...row,integrityStatus};
  },
  async remove(id){const t=ticket();await checked(t);await store.remove(t.owner,String(id));current(t);await checked(t);}
 };
}
const request=r=>new Promise((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
const done=tx=>new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onabort=tx.onerror=()=>reject(tx.error||Error('Device storage transaction failed.'));});
const limitError=()=>problem('MEDIA_LIMIT','Your device-local Media library has reached its 500 MB limit. Download and remove unused files only if you choose.');
export function indexedMediaStore({indexedDB:factory=globalThis.indexedDB}={}){
 let pending;
 function open(){
  if(!factory)return Promise.reject(Error('This browser does not support local Media storage.'));
  if(!pending)pending=new Promise((resolve,reject)=>{
   const r=factory.open('merswel.member.media.v1',1); // SAME name/version/schema/stores
   r.onupgradeneeded=()=>{const db=r.result;db.createObjectStore('assets',{keyPath:['owner','id']}).createIndex('byOwner','owner');db.createObjectStore('bytes',{keyPath:['owner','id']});};
   r.onsuccess=()=>{const db=r.result;db.onversionchange=()=>{db.close();pending=null;};resolve(db);};
   r.onerror=()=>{pending=null;reject(r.error);};
   r.onblocked=()=>{pending=null;reject(Error('Close other Media tabs and try again.'));};
  });
  return pending;
 }
 return {
  async list(owner){let db=await open(),tx=db.transaction('assets','readonly');let finish=done(tx);let data=await request(tx.objectStore('assets').index('byOwner').getAll(owner));await finish;return data.sort((a,b)=>b.createdAt.localeCompare(a.createdAt));},
  // IDENTICAL v1 stable-ID write semantics for derived Studio/Camera/Booth:
  // no SHA-based merging, no change to lineage, no replacement, no new storage.
  async add(meta,blob,max){let db=await open(),tx=db.transaction(['assets','bytes'],'readwrite'),finish=done(tx),assets=tx.objectStore('assets');let limitError=false;const r=assets.index('byOwner').getAll(meta.owner);r.onsuccess=()=>{if(r.result.reduce((n,x)=>n+x.size,0)+meta.size>max){limitError=true;tx.abort();return;}assets.add(meta);tx.objectStore('bytes').add({owner:meta.owner,id:meta.id,blob});};try{await finish;}catch(e){if(limitError)throw Error('Your device-local Media library has reached its 500 MB limit. Download and remove unused files.');throw e;}},
  async addManualOriginal(meta,blob,max,{assertCurrent=()=>{}}={}){
   const r=manualReceipt(meta);
   if(!r||!OWNER.test(meta.owner||'')||typeof meta.id!=='string'||!meta.id||!(blob instanceof Blob)||
     blob.size!==r.byteLength||!Number.isSafeInteger(max)||max<1||max>MAX_ACCOUNT)
    throw problem('INVALID_RECEIPT','A valid owner-bound original and SHA-256 receipt are required.');
   assertCurrent();
   const db=await open();assertCurrent();
   // All new manual inserts scan and mutate both existing stores in ONE serialized
   // readwrite transaction, including across separate IndexedDB connections/tabs.
   // Never hash asynchronously inside an IDB transaction (it can auto-commit).
   const tx=db.transaction(['assets','bytes'],'readwrite'),finish=done(tx),assets=tx.objectStore('assets'),bytes=tx.objectStore('bytes');
   let outcome,why=null;
   const abort=e=>{why=e;try{tx.abort();}catch{/* Already aborted; preserve original error. */}};
   const scan=assets.index('byOwner').getAll(meta.owner);
   scan.onsuccess=()=>{
    try{
     assertCurrent();
     const rows=scan.result;
     // Only exact receipt-marked originals. Do not guess that legacy no-receipt
     // assets are duplicates; do not delete or backfill any existing record.
     const duplicates=rows.filter(row=>row.owner===meta.owner&&sameReceipt(manualReceipt(row),r))
      .sort((a,b)=>String(a.createdAt).localeCompare(String(b.createdAt))||String(a.id).localeCompare(String(b.id)));
     if(duplicates.length){
      // Check actual bytes remain in paired store; return the deterministic
      // earliest known matching receipt. The vault re-hashes outside the transaction.
      let cursor=0;
      const check=()=>{
       try{
        assertCurrent();
        if(cursor>=duplicates.length){abort(reimport());return;}
        const row=duplicates[cursor++],read=bytes.get([meta.owner,row.id]);
        read.onsuccess=()=>{
         try{
          assertCurrent();
          const saved=read.result;
          if(saved?.owner===meta.owner&&saved.id===row.id&&saved.blob instanceof Blob&&saved.blob.size===r.byteLength)
           outcome={status:'already_present',record:row};
          else check();
         }catch(e){abort(e);}
        };
       }catch(e){abort(e);}
      };
      check();return;
     }
     // Reuse isn't an added byte. Quota is checked only for a new original.
     let total=0;
     for(const row of rows){
      if(row.owner!==meta.owner||!Number.isSafeInteger(row.size)||row.size<1){abort(reimport());return;}
      total+=row.size;
     }
     if(!Number.isSafeInteger(total)||total+meta.size>max){abort(limitError());return;}
     assertCurrent();
     assets.add(meta);bytes.add({owner:meta.owner,id:meta.id,blob});
     outcome={status:'saved',record:meta};
    }catch(e){abort(e);}
   };
   try{await finish;}catch(e){throw why||e;}
   if(!outcome)throw reimport();
   assertCurrent();return outcome;
  },
  async read(owner,id){let db=await open(),tx=db.transaction(['assets','bytes'],'readonly'),finish=done(tx),[meta,bytes]=await Promise.all([request(tx.objectStore('assets').get([owner,id])),request(tx.objectStore('bytes').get([owner,id]))]);await finish;return meta&&bytes?{...meta,blob:bytes.blob}:null;},
  async remove(owner,id){let db=await open(),tx=db.transaction(['assets','bytes'],'readwrite'),finish=done(tx);tx.objectStore('assets').delete([owner,id]);tx.objectStore('bytes').delete([owner,id]);await finish;}
 };
}
const humanSize=n=>n>=1048576?(n/1048576).toFixed(1)+' MB':Math.max(1,Math.ceil(n/1024))+' KB';
export function createMediaRoom({doc,verify,store=indexedMediaStore(),url=URL,hash=sha256Blob,schedule=globalThis.setTimeout}){
 const get=id=>doc.getElementById(id),make=(tag,text)=>{const e=doc.createElement(tag);if(text)e.textContent=text;return e;};
 const vault=createAccountMediaVault({verify,store,hash});
 let view=0,busy=false,active=false,currentAccount=null,objectUrl=null,selected=null;
 const downloads=new Set();
 const status=t=>{get('member-media-status').textContent=t;};
 const revoke=u=>{if(downloads.delete(u))url.revokeObjectURL(u);};
 function stopPreview(){const host=get('member-media-preview');host?.replaceChildren();if(objectUrl){url.revokeObjectURL(objectUrl);objectUrl=null;}selected=null;}
 function clear(){view++;busy=false;active=false;get('member-media-list')?.replaceChildren();get('member-media-file').value='';get('member-media-import').disabled=false;stopPreview();for(const u of downloads)revoke(u);status('');}
 function bind(account){let next=isMember(account)?account.userId:null;if(next!==currentAccount){currentAccount=next;clear();}vault.bind(account);}
 function close(){vault.invalidate();clear();}
 function button(label,fn){let b=make('button',label);b.type='button';b.onclick=fn;return b;}
 function fileDownload(item){const u=url.createObjectURL(item.blob),a=make('a');downloads.add(u);a.href=u;a.download=item.name;doc.body.append(a);a.click();a.remove();schedule(()=>revoke(u),30000);}
 async function job(fn){if(busy||!active)return;let token=view;busy=true;get('member-media-import').disabled=true;try{await fn(()=>active&&view===token);}catch(e){if(active&&view===token){if(e?.code==='ACCOUNT_CHANGED'){vault.reset();currentAccount=null;clear();}status(message(e));}}finally{if(view===token){busy=false;get('member-media-import').disabled=false;}}}
 function recoveryOffer(row,actions){
  if(actions.querySelector('.member-media-recovery'))return;
  const area=make('div');area.className='member-media-recovery';
  area.append(make('p','Receipt mismatch? Keep your backed-up original. If this browser still has bytes, explicitly download an unverified recovery copy; verify it independently before use.'),
   button('Download unverified recovery copy',()=>job(async ok=>{
    const item=await vault.read(row.id,{recovery:true});if(!ok())return;fileDownload(item);
    status('Unverified recovery copy download started. Keep it separate from your original; no file was overwritten or deleted.');
   })));
  actions.append(area);
 }
 async function verifiedAction(row,actions,ok,fn){
  try{const item=await vault.read(row.id);if(!ok())return;await fn(item);}
  catch(e){if(ok()&&e?.code==='INTEGRITY_MISMATCH'){status(message(e));recoveryOffer(row,actions);return;}throw e;}
 }
 async function render(keep){
  const rows=await vault.list();if(!keep())return;
  const host=get('member-media-list');host.replaceChildren();
  if(!rows.length){host.append(make('p','No files yet. Add a media file from this device.'));return;}
  for(const row of rows){
   const e=make('article');e.className='member-media-row';const meta=make('div');meta.append(make('strong',row.name),make('p',row.kind.toUpperCase()+' · '+humanSize(row.size)+' · '+new Date(row.createdAt).toLocaleDateString()));
   const receipt=manualReceipt(row);
   if(receipt){
    const details=make('details');details.className='member-media-integrity';
    const code=make('code',receipt.sha256);
    details.append(make('summary','Original SHA-256 receipt'),make('p','Exact original byte count: '+receipt.byteLength+'. Rechecked on preview and download.'),code);
    meta.append(details);
   }else meta.append(make('p',Object.hasOwn(row,'lineage')?'Tool-created asset · lineage retained':'Earlier device-local original · no SHA-256 receipt'));
   const actions=make('div');actions.className='member-media-actions';
   actions.append(
    button('Preview',()=>job(async ok=>verifiedAction(row,actions,ok,async item=>{
     stopPreview();let host=get('member-media-preview'),el=make(item.kind==='image'?'img':item.kind);selected=row.id;objectUrl=url.createObjectURL(item.blob);el.src=objectUrl;
     if(item.kind==='image')el.alt=item.name;else{el.controls=true;el.preload='metadata';if(item.kind==='video')el.playsInline=true;}
     el.onerror=()=>{if(ok())status('This browser cannot preview that format. Download the original instead.');};
     host.append(make('p',item.name),el,button('Close preview',stopPreview));
     status(item.integrityStatus==='verified'?'Preview ready · original receipt verified.':'Preview ready · no original SHA-256 verification claimed.');
    }))),
    button('Download',()=>job(async ok=>verifiedAction(row,actions,ok,async item=>{
     fileDownload(item);status(item.integrityStatus==='verified'?'Verified original download started. Keep a backup outside this browser.':'Local file download started; no original SHA-256 verification claimed.');
    })))
   );
   if(receipt)actions.append(button('Verify original',()=>job(async ok=>verifiedAction(row,actions,ok,async()=>status('Original bytes match their SHA-256 receipt. Keep a separate backup.')))));
   actions.append(button('Remove',()=>{if(busy||!active)return;actions.replaceChildren(make('span','Remove this device-local copy? Download a backup first; this is not cloud storage.'),button('Remove file',()=>job(async ok=>{await vault.remove(row.id);if(!ok())return;if(selected===row.id)stopPreview();await render(ok);if(ok())status('Removed from this device-local Media library.');})),button('Cancel',()=>job(render)));}));
   e.append(meta,actions);host.append(e);
  }
 }
 async function open(){if(!currentAccount)return;clear();active=true;status('Checking your Media library…');await job(async ok=>{await render(ok);if(ok())status('Saved on this device only. Download important originals as backups. Matching verified manual receipts are reused; earlier files and tool-created assets are not automatically merged.');});}
 get('member-media-form').onsubmit=e=>{
  e.preventDefault();const files=[...get('member-media-file').files];
  if(!files.length){status('Choose at least one file.');return;}
  return job(async ok=>{
   let saved=0;const reused=[],failed=[];
   for(const file of files){if(!ok())return;
    try{const r=await vault.add(file);if(!ok())return;if(r.importStatus==='already_present')reused.push(r.name);else saved++;}
    catch(e){if(e?.code==='ACCOUNT_CHANGED')throw e;if(!ok())return;failed.push(String(file.name||'Media file').slice(0,240)+': '+message(e));}
   }
   if(!ok())return;get('member-media-file').value='';await render(ok);
   if(ok())status(saved+' new file'+(saved===1?'':'s')+' saved on this device.'+(reused.length?' Already present: '+reused.join(' · ')+'. Reused existing original IDs and names.':'')+(failed.length?' Could not add: '+failed.join(' · '):'')+' Keep a downloaded backup of important originals.');
  });
 };
 return {bind,close,open,reset(){vault.reset();currentAccount=null;clear();}};
}
