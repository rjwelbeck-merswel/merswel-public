/* Canonical signed-in local Media room. No external API, credentials or cloud-sync claims. */
const MAX_FILE=100*1024*1024, MAX_ACCOUNT=500*1024*1024;
const ACCEPT=new Set(['audio/mpeg','audio/wav','audio/x-wav','audio/mp4','audio/aac','audio/ogg','audio/flac','audio/webm','video/mp4','video/webm','video/quicktime','image/jpeg','image/png','image/webp']);
const OWNER=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isMember=a=>a?.view==='member-home'&&OWNER.test(a.userId||'')&&['founder','member'].includes(a.memberRole);
const stale=()=>Object.assign(Error('Account changed. Reopen Media from your signed-in home.'),{code:'ACCOUNT_CHANGED'});
const message=e=>e?.name==='QuotaExceededError'?'Device storage is full. Download a copy before removing an asset.':e?.message||'Media action failed. Try again.';
const mime=f=>String(f?.type||'').split(';')[0].toLowerCase();
export function fileDetails(file){
 if(!(file instanceof Blob)||!file.size||file.size>MAX_FILE||!ACCEPT.has(mime(file)))throw Error('Choose a nonempty supported audio, video or JPEG/PNG/WebP file, up to 100 MB.');
 let name=String(file.name||'Media file').replace(/[\x00-\x1f\x7f]/g,' ').trim().slice(0,240)||'Media file';
 return {name,type:mime(file),size:file.size,kind:mime(file).split('/')[0]};
}
export function createAccountMediaVault({verify,store,newId=()=>crypto.randomUUID(),now=()=>new Date().toISOString()}){
 let owner=null,generation=0;
 function bind(account){const next=isMember(account)?account.userId:null;if(next!==owner){owner=next;generation++;}return !!owner;}
 function reset(){owner=null;generation++;}
 function ticket(){if(!owner)throw Error('Sign in to use Media.');return {owner,generation};}
 function current(t){if(owner!==t.owner||generation!==t.generation)throw stale();}
 async function checked(t){current(t);const account=await verify();current(t);if(!isMember(account)||account.userId!==t.owner){reset();throw stale();}}
 return {bind,reset,async list(){const t=ticket();await checked(t);const rows=await store.list(t.owner);current(t);return rows.filter(x=>x.owner===t.owner).map(({owner:_,...row})=>row);},
 async add(file){const d=fileDetails(file),t=ticket();await checked(t);const record={...d,id:newId(),owner:t.owner,createdAt:now()};await store.add(record,file,MAX_ACCOUNT);current(t);return {...d,id:record.id,createdAt:record.createdAt};},
 async read(id){const t=ticket();await checked(t);const row=await store.read(t.owner,String(id));current(t);if(!row||row.owner!==t.owner||!(row.blob instanceof Blob))throw Error('This asset is not available in your Media library.');return row;},
 async remove(id){const t=ticket();await checked(t);await store.remove(t.owner,String(id));current(t);}};
}
const request=r=>new Promise((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
const done=tx=>new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onabort=tx.onerror=()=>reject(tx.error||Error('Device storage transaction failed.'));});
export function indexedMediaStore({indexedDB:factory=globalThis.indexedDB}={}){
 let pending;
 function open(){if(!factory)return Promise.reject(Error('This browser does not support local Media storage.'));
  if(!pending)pending=new Promise((resolve,reject)=>{const r=factory.open('merswel.member.media.v1',1);r.onupgradeneeded=()=>{const db=r.result;db.createObjectStore('assets',{keyPath:['owner','id']}).createIndex('byOwner','owner');db.createObjectStore('bytes',{keyPath:['owner','id']});};r.onsuccess=()=>{const db=r.result;db.onversionchange=()=>{db.close();pending=null};resolve(db);};r.onerror=()=>{pending=null;reject(r.error)};r.onblocked=()=>{pending=null;reject(Error('Close other Media tabs and try again.'))};});return pending;}
 return {async list(owner){let db=await open(),tx=db.transaction('assets','readonly');let finish=done(tx);let data=await request(tx.objectStore('assets').index('byOwner').getAll(owner));await finish;return data.sort((a,b)=>b.createdAt.localeCompare(a.createdAt));},
 async add(meta,blob,max){let db=await open(),tx=db.transaction(['assets','bytes'],'readwrite'),finish=done(tx),assets=tx.objectStore('assets');let limitError=false;const r=assets.index('byOwner').getAll(meta.owner);r.onsuccess=()=>{if(r.result.reduce((n,x)=>n+x.size,0)+meta.size>max){limitError=true;tx.abort();return;}assets.add(meta);tx.objectStore('bytes').add({owner:meta.owner,id:meta.id,blob});};try{await finish;}catch(e){if(limitError)throw Error('Your device-local Media library has reached its 500 MB limit. Download and remove unused files.');throw e;}},
 async read(owner,id){let db=await open(),tx=db.transaction(['assets','bytes'],'readonly'),finish=done(tx);let [meta,bytes]=await Promise.all([request(tx.objectStore('assets').get([owner,id])),request(tx.objectStore('bytes').get([owner,id]))]);await finish;return meta&&bytes?{...meta,blob:bytes.blob}:null;},
 async remove(owner,id){let db=await open(),tx=db.transaction(['assets','bytes'],'readwrite'),finish=done(tx);tx.objectStore('assets').delete([owner,id]);tx.objectStore('bytes').delete([owner,id]);await finish;}};
}
const humanSize=n=>n>=1048576?(n/1048576).toFixed(1)+' MB':Math.max(1,Math.ceil(n/1024))+' KB';
export function createMediaRoom({doc,verify,store=indexedMediaStore(),url=URL}){
 const get=id=>doc.getElementById(id),make=(tag,text)=>{const e=doc.createElement(tag);if(text)e.textContent=text;return e;};
 const vault=createAccountMediaVault({verify,store});
 let view=0,busy=false,active=false,currentAccount=null,objectUrl=null,selected=null;
 const status=t=>{get('member-media-status').textContent=t;};
 function stopPreview(){const host=get('member-media-preview');host?.replaceChildren();if(objectUrl){url.revokeObjectURL(objectUrl);objectUrl=null;}selected=null;}
 function clear(){view++;busy=false;active=false;get('member-media-list')?.replaceChildren();get('member-media-file').value='';get('member-media-import').disabled=false;stopPreview();status('');}
 function bind(account){let next=isMember(account)?account.userId:null;if(next!==currentAccount){currentAccount=next;clear();}vault.bind(account);}
 function close(){clear();}
 function button(label,fn){let b=make('button',label);b.type='button';b.onclick=fn;return b;}
 async function job(fn){if(busy||!active)return;let token=view;busy=true;get('member-media-import').disabled=true;try{await fn(()=>active&&view===token);}catch(e){if(active&&view===token){if(e?.code==='ACCOUNT_CHANGED'){vault.reset();currentAccount=null;clear();}status(message(e));}}finally{if(view===token){busy=false;get('member-media-import').disabled=false;}}}
 async function render(keep){let rows=await vault.list();if(!keep())return;let host=get('member-media-list');host.replaceChildren();if(!rows.length){host.append(make('p','No files yet. Add a media file from this device.'));return;}
  for(let row of rows){let e=make('article');e.className='member-media-row';let meta=make('div');meta.append(make('strong',row.name),make('p',row.kind.toUpperCase()+' · '+humanSize(row.size)+' · '+new Date(row.createdAt).toLocaleDateString()));let controls=make('div');controls.className='member-media-actions';controls.append(button('Preview',()=>job(async ok=>{let item=await vault.read(row.id);if(!ok())return;stopPreview();let host=get('member-media-preview'),el=make(item.kind==='image'?'img':item.kind);selected=row.id;objectUrl=url.createObjectURL(item.blob);el.src=objectUrl;if(item.kind==='image')el.alt=item.name;else{el.controls=true;el.preload='metadata';if(item.kind==='video')el.playsInline=true;}el.onerror=()=>{if(ok())status('This browser cannot preview that format. Download the original instead.');};host.append(make('p',item.name),el,button('Close preview',stopPreview));status('Preview ready.');})),button('Download',()=>job(async ok=>{let item=await vault.read(row.id);if(!ok())return;let u=url.createObjectURL(item.blob),a=make('a');a.href=u;a.download=item.name;doc.body.append(a);a.click();a.remove();setTimeout(()=>url.revokeObjectURL(u),30000);status('Original download started.');})),button('Remove',()=>{if(busy||!active)return;controls.replaceChildren(make('span','Remove this device-local copy?'),button('Remove file',()=>job(async ok=>{await vault.remove(row.id);if(!ok())return;if(selected===row.id)stopPreview();await render(ok);if(ok())status('Removed from this Media library.');})),button('Cancel',()=>job(render)));}));e.append(meta,controls);host.append(e);}
 }
 async function open(){if(!currentAccount)return;clear();active=true;status('Checking your Media library…');await job(async ok=>{await render(ok);if(ok())status('Saved on this device only.');});}
 get('member-media-form').onsubmit=e=>{e.preventDefault();const files=[...get('member-media-file').files];if(!files.length){status('Choose at least one file.');return;}job(async ok=>{let saved=0,failed=[];for(const file of files){if(!ok())return;try{await vault.add(file);saved++;}catch(e){failed.push(file.name+': '+message(e));}}if(!ok())return;get('member-media-file').value='';await render(ok);if(ok())status(saved+' file'+(saved===1?'':'s')+' saved on this device.'+(failed.length?' '+failed.join(' · '):''));});};
 return {bind,close,open,reset(){vault.reset();currentAccount=null;clear();}};
}
