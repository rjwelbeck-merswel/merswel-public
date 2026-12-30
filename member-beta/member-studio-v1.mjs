import {createStudioService,indexedStudioStore} from './member-studio-core-v1.mjs';
import {createWorkingCheckpointStore} from './member-studio-working-v1.mjs';
import {createCanvasRenderer,verifyDecodedPng} from './member-studio-render-v1.mjs';
/* Bind this room only via the existing verified canonical member account. */
function browserWorkingStore(doc){let storage;try{storage=doc.defaultView.localStorage}catch{}return createWorkingCheckpointStore({storage})}
export function createMemberStudioRoom({doc,verify,mediaStore,projectStore=indexedStudioStore(),workingStore=browserWorkingStore(doc),render=createCanvasRenderer(),verifyOutput=verifyDecodedPng,url=URL}){
 const get=id=>doc.getElementById('member-studio-'+id),make=(tag,text)=>{const e=doc.createElement(tag);if(text)e.textContent=text;return e};
 const button=(label,fn)=>{const b=make('button',label);b.type='button';b.onclick=fn;return b};
 let account=null,view=0,active=false,busy=false,dirty=false,project=null,images=[],previewUrl=null,receipt=null,workId=null,writeId=null,checkpointOk=false,staleWorking=false,fallback=null,preserveFallback=false;
 const fields=['title','headline','subtext','format','background','foreground','image'];
 const status=message=>{get('status').textContent=message};
 const value=()=>({title:get('title').value,headline:get('headline').value,subtext:get('subtext').value,format:get('format').value,background:get('background').value,foreground:get('foreground').value,imageId:get('image').value||null});
 const confirm=message=>doc.defaultView.confirm(message);
 function clearPreview(){if(previewUrl){url.revokeObjectURL(previewUrl);previewUrl=null}receipt=null;get('preview').replaceChildren();get('download').disabled=true;}
 function enable(){get('fields').disabled=busy||!active||!project;get('new').disabled=busy||!active;get('refresh-images').disabled=busy||!active;get('save-copy').disabled=busy||!active||!project;get('discard').disabled=busy||!active||!project||!dirty;get('preview-button').disabled=busy||!active||!project;get('export').disabled=busy||!active||!project?.revision||dirty;get('download').disabled=busy||!active||!receipt;}
 function clearEditor(){dirty=false;project=null;workId=null;writeId=null;checkpointOk=false;staleWorking=false;for(const key of fields)if(!['format','background','foreground','image'].includes(key))get(key).value='';get('format').value='square';get('background').value='#16110e';get('foreground').value='#f5e7cb';get('image').value='';get('revision').textContent='';clearPreview();enable()}
 function clear(){view++;active=false;busy=false;images=[];get('list').replaceChildren();get('working-list').replaceChildren();get('image').replaceChildren();clearEditor();status('');enable();}
 function invalidate(){if(!preserveFallback)fallback=null;account=null;clear();status('Account access must be verified. Reopen Studio from Home.')}
 const service=createStudioService({verify,store:projectStore,mediaStore,workingStore,render,verifyOutput,onInvalidate:invalidate});
 function bind(a){const previous=account,next=typeof a?.userId==='string'?a.userId.toLowerCase():null;if(fallback&&fallback.owner!==next)fallback=null;
  preserveFallback=!!fallback&&fallback.owner===next;let bound;try{bound=service.bind(a)}finally{preserveFallback=false}
  if(!bound){fallback=null;account=null;clear();return false}account=next;if(previous!==account)clear();return true
 }
 const revisionMessage=()=>{
  if(!project)return '';
  if(!dirty)return 'Saved revision '+project.revision+' · this device only';
  const base=project.revision?'Working copy of revision '+project.revision:'New working project';
  return base+' · '+(checkpointOk?'kept on this device, not a saved revision':'working draft NOT retained; save before leaving')+(staleWorking?' · a newer saved version exists; save as new or reopen it.':'');
 };
 function persistCurrent(){if(!active||!project||!dirty||!account)return true;
  const design=value();try{const saved=service.checkpoint(project.id,project.revision,workId,design,writeId);writeId=saved.writeId;checkpointOk=true;if(fallback?.workId===workId)fallback=null;get('revision').textContent=revisionMessage();return true}
  catch(e){checkpointOk=false;fallback={owner:account,projectId:project.id,baseRevision:project.revision,workId,writeId,updatedAt:new Date().toISOString(),design};get('revision').textContent=revisionMessage();status(e?.message||'Working draft could not be retained. Save before leaving.');return false}
 }
 function stash(){if(active&&dirty&&!checkpointOk)persistCurrent()}
 function close(){stash();clear()}
 function reset(){fallback=null;service.reset();account=null;clear()}
 function canLeave(){return !active||!dirty||checkpointOk}
 function suspend(){stash();preserveFallback=true;try{service.reset()}finally{preserveFallback=false}account=null;clear()}
 function mayReplace(){if(!active||!dirty||checkpointOk)return true;if(!confirm('Your latest working changes could not be kept. Discard these in-memory changes and continue?'))return false;fallback=null;return true}
 function selectImages(selected){const select=get('image');select.replaceChildren();const none=make('option','No image');none.value='';select.append(none);
  for(const image of images){const op=make('option',image.name+(image.derived?' (Studio export)':''));op.value=image.id;select.append(op)}
  if(selected&&!images.some(x=>x.id===selected)){const missing=make('option','Linked image unavailable — replace or choose No image');missing.value=selected;select.append(missing)}
  select.value=selected||'';
 }
 function assign(p,{working=false}={}){project={id:p.id,revision:p.revision,design:p.design};dirty=working||p.revision===0;const d=p.design;workId=working?p.workId:service.newWorkId();writeId=working?p.writeId:null;checkpointOk=working&&p.stored;staleWorking=working&&p.stale;
  for(const key of ['title','headline','subtext','format','background','foreground'])get(key).value=d[key];selectImages(d.imageId);clearPreview();get('revision').textContent=revisionMessage();enable()
 }
 function markDirty(){if(!project||!active)return;dirty=true;clearPreview();persistCurrent();enable()}
 function showPreview(blob,alt){clearPreview();previewUrl=url.createObjectURL(blob);const img=make('img');img.src=previewUrl;img.alt=alt;get('preview').append(img);}
 async function job(work){if(busy||!active)return;const token=view,keep=()=>active&&view===token;busy=true;enable();
  try{await work(keep)}catch(e){if(keep())status(e?.name==='QuotaExceededError'?'Device storage is full. Keep a backup and free space before retrying.':e?.message||'Studio action failed. Try again.')}
  finally{if(keep()){busy=false;enable()}}
 }
 async function loadList(keep){const rows=await service.list();if(!keep())return;const host=get('list');host.replaceChildren();if(!rows.length)host.append(make('p','No saved design projects on this device yet.'));
  for(const p of rows){const row=make('div');row.className='member-studio-project';row.append(make('strong',p.design.title),make('small','Revision '+p.revision+' · this device'),button('Reopen',()=>job(async ok=>{if(!mayReplace())return;const latest=await service.read(p.id);if(ok()){assign(latest);status('Reopened saved revision '+latest.revision+'.');await loadWorking(ok)}})));host.append(row)}
 }
 async function loadWorking(keep){
  let entries;try{entries=await service.workingDrafts()}catch(e){if(e?.code==='ACCOUNT_CHANGED')throw e;if(keep())get('working-list').textContent='Device-local working checkpoints could not be read. Save changes before leaving.';return {drafts:[],error:true}}
  if(!keep())return {drafts:[]};const host=get('working-list');host.replaceChildren();
  if(entries.drafts.length)host.append(make('h3','Working drafts — not saved revisions'));
  for(const draft of entries.drafts){const row=make('div');row.className='member-studio-project';row.append(make('strong',draft.design.title.trim()||'Untitled working draft'),make('small',draft.revision?'Based on revision '+draft.revision+(draft.stale?' · newer save exists':''):'New unsaved project'),button('Resume draft',()=>job(async ok=>{if(!mayReplace())return;const fresh=await service.workingDrafts(),found=fresh.drafts.find(d=>d.workId===draft.workId);if(!found)throw Error('This working draft is no longer available. Refresh your Studio workspace.');if(ok()){assign(found,{working:true});status('Recovered your device-local working draft. Select Save project to create a saved revision.')}})));host.append(row)}
  if(entries.corrupt)host.append(make('p','Some working checkpoints could not be read. No checkpoint was deleted.'));
  return entries;
 }
 async function open(){if(!account)return;clear();active=true;status('Checking your Studio workspace…');await job(async keep=>{const fresh=await service.listImages();if(!keep())return;images=fresh;selectImages(null);await loadList(keep);if(!keep())return;const recovered=await loadWorking(keep);if(!keep())return;
   if(fallback&&fallback.owner===account){const memory=await service.recoverInMemory(fallback);if(!keep())return;assign(memory,{working:true});const stored=persistCurrent();if(stored)status('Recovered your working draft; it is kept on this device but not a saved revision.');else status('Recovered your in-memory draft. Device storage still failed; save before leaving.');return}
   const latest=recovered?.drafts?.[0];if(latest){assign(latest,{working:true});status('Recovered your device-local working draft. Select Save project to create a saved revision.');return}
   status('Saved projects and Media images are available on this device. Choose New project or reopen.'+(recovered?.error?' Working checkpoint storage could not be read; save changes before leaving.':''));
  })}
 get('new').onclick=()=>job(async keep=>{if(!mayReplace())return;const p=await service.newDraft();if(keep()){assign(p);if(persistCurrent())status('New working project. It is kept on this device but not a saved revision.');await loadWorking(keep)}});
 get('refresh-images').onclick=()=>job(async keep=>{const selected=get('image').value||null,fresh=await service.listImages();if(keep()){images=fresh;selectImages(selected);status('Media image list refreshed.')}});
 const captureWorking=()=>({id:project?.id,workId,writeId});
 async function removeCheckpoint(before){if(!before.writeId){if(fallback?.workId===before.workId)fallback=null;return ''}try{const removed=await service.discardCheckpoint(before.id,before.workId,before.writeId);if(!removed)return ' A newer working copy was preserved.';if(fallback?.workId===before.workId)fallback=null;return ''}catch(e){return ' Working checkpoint cleanup could not be confirmed; an older local draft may still appear.'}}
 get('form').oninput=markDirty;get('form').onchange=markDirty;
 get('form').onsubmit=e=>{e.preventDefault();if(!project)return;job(async keep=>{const before=captureWorking(),p=await service.save(project.id,project.revision,value());if(!keep())return;const cleanup=await removeCheckpoint(before);if(!keep())return;assign(p);status('Saved revision '+p.revision+' on this device.'+cleanup);await loadList(keep);if(keep())await loadWorking(keep)})};
 get('save-copy').onclick=()=>job(async keep=>{if(!project)return;const before=captureWorking(),data=value(),fresh=await service.newDraft(),saved=await service.save(fresh.id,0,data);if(!keep())return;const cleanup=await removeCheckpoint(before);if(!keep())return;assign(saved);status('Saved as a separate local project. The original is unchanged.'+cleanup);await loadList(keep);if(keep())await loadWorking(keep)});
 get('discard').onclick=()=>job(async keep=>{if(!project||!dirty||!confirm('Discard this working draft? Saved revisions and Media exports stay unchanged.'))return;const before=captureWorking(),rev=project.revision;
  const removed=await service.discardCheckpoint(before.id,before.workId,before.writeId);if(!keep())return;if(!removed)throw Error('A newer working copy exists; nothing was discarded. Reopen it.');
  if(fallback?.workId===before.workId)fallback=null;
  if(rev){try{const saved=await service.read(before.id);if(keep())assign(saved)}catch(e){if(e?.code==='ACCOUNT_CHANGED')throw e;if(keep())clearEditor()}}else clearEditor();
  if(keep()){status('Working draft discarded. Saved revisions and Media are unchanged.');await loadWorking(keep)}
 });
 get('preview-button').onclick=()=>job(async keep=>{if(!project)return;const p=await service.preview(value());if(keep()){showPreview(p.blob,'Design preview for '+p.design.title);status('Preview rendered. Save the project and export a PNG to your Media library.')}});
 get('export').onclick=()=>job(async keep=>{if(!project?.revision||dirty)return;const r=await service.export(project.id,project.revision);if(!keep())return;showPreview(r.blob,'Verified PNG export '+r.name);receipt=r;status((r.reused?'Reopened existing Media export: ':'Saved PNG to your device-local Media: ')+r.name+' · source revision '+r.lineage.projectRevision+'. '+(r.lineage.sourceAssetIds.length?'Linked original kept as a separate Media asset.':'No external image source.')+' Originals unchanged.');enable();});
 get('download').onclick=()=>job(async keep=>{
  if(!receipt||dirty)return;const r=await service.readExport(project.id,project.revision);if(!keep())return;
  showPreview(r.blob,'Verified PNG export '+r.name);receipt=r;
  const a=make('a');a.href=previewUrl;a.download=r.name;doc.body.append(a);a.click();a.remove();status('PNG download started. Check your device downloads.');enable();
 });
 clear();return {bind,close,open,reset,suspend,canLeave};
}
