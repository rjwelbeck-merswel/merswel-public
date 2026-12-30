import {createWorkspaceService} from './member-workspace-core-v2.mjs';
import {workingStore} from './member-workspace-working-v1.mjs';
export function createMemberWorkspaceRoom({doc,verify,mediaStore,store,working=workingStore(),url=URL,newId=()=>crypto.randomUUID()}){
 const get=id=>doc.getElementById('member-workspace-'+id),make=(tag,text)=>{const e=doc.createElement(tag);if(text!==undefined)e.textContent=text;return e;},service=createWorkspaceService({verify,mediaStore,store});
 let owner=null,view=0,active=false,busy=false,dirty=false,protectedDraft=false,selected=null,revision=0,workId=null,workVersion=0,staleDraft=false;const downloads=new Set();
 const status=s=>{get('status').textContent=s;};
 function download(json,name){const u=url.createObjectURL(new Blob([json],{type:'application/json'}));downloads.add(u);const link=make('a');link.href=u;link.download=name;doc.body.append(link);link.click();link.remove();globalThis.setTimeout(()=>{if(downloads.delete(u))url.revokeObjectURL(u);},30000);}
 const form=get('form'),ids=['name','brief','criteria','date','progress'];
 function clear(){view++;active=false;dirty=false;protectedDraft=false;busy=false;selected=null;revision=0;workId=null;workVersion=0;staleDraft=false;for(const id of ['drafts','list','assets','history'])get(id).replaceChildren();for(const id of ids)get(id).value=id==='progress'?'planned':'';form.hidden=true;form.inert=false;get('drafts').inert=false;get('list').inert=false;get('new').disabled=false;for(const u of downloads)url.revokeObjectURL(u);downloads.clear();status('');}
 const bind=a=>{const valid=service.bind(a),next=valid?a.userId:null;if(owner!==next){clear();owner=next;}};
 const reset=()=>{service.reset();owner=null;clear();};
 const close=()=>{service.invalidate();clear();};
 function btn(label,fn){const b=make('button',label);b.type='button';b.onclick=fn;return b;}
 function canLeave(){return !busy&&(!dirty||protectedDraft);}
 async function job(fn){if(!active||busy)return;busy=true;const token=view;const ok=()=>active&&view===token;form.inert=true;get('drafts').inert=true;get('list').inert=true;get('new').disabled=true;try{await fn(ok);}catch(e){if(ok()){if(e.code==='ACCOUNT_CHANGED'){reset();status('Account changed. Reopen Workspace.');}else status(e.message||'Workspace action failed.');}}finally{if(ok()){busy=false;form.inert=false;get('drafts').inert=false;get('list').inert=false;get('new').disabled=false;}}}
 function read(){return {name:get('name').value,brief:get('brief').value,criteria:get('criteria').value,targetDate:get('date').value,status:get('progress').value,assetIds:[...get('assets').querySelectorAll('input:checked')].map(x=>x.value)};}
 function backup(){const draft=read();return job(async ok=>{await service.media();if(!ok())return;download(JSON.stringify({schema:'merswel-local-project-draft-v1',projectId:selected,expectedRevision:revision,project:draft},null,2),'workspace-draft.json');status('Draft JSON download started. Your editing state is unchanged; Media bytes are not bundled.');});}
 function checkpoint(){
  if(!active||!owner||form.hidden)return;dirty=true;protectedDraft=false;
  try{workId??=newId();const p=working.put(owner,{id:workId,projectId:selected,base:revision,data:read(),updatedAt:new Date().toISOString()},workVersion);workVersion=p.version;protectedDraft=true;status(staleDraft?'Recovered draft checkpoint saved. The saved project changed; record a separate copy or download this draft.':'Working draft checkpointed on this device. Recover it after reopening Workspace, or save project to create a revision.');}
  catch{status('Working draft could not be updated on this device. Keep this page open, save the project or download your draft.');}
 }
 function updateButtons(){get('save').disabled=staleDraft;get('review').disabled=!selected||dirty||staleDraft;get('copy').hidden=!staleDraft;get('discard').hidden=!workId;}
 async function editor(row,ok,recovered=null,stale=false){const files=await service.media();if(!ok())return;selected=recovered?recovered.projectId:(row?.id||null);revision=recovered?recovered.base:(row?.revision||0);dirty=!!recovered;protectedDraft=!!recovered;workId=recovered?.id||null;workVersion=recovered?.version||0;staleDraft=stale;form.hidden=false;
 const data=recovered?.data||row;for(const id of ids)get(id).value=data?.[{date:'targetDate',progress:'status'}[id]||id]??(id==='progress'?'planned':'');
 const choices=get('assets');choices.replaceChildren();for(const id of data?.assetIds||[])if(!files.some(f=>f.id===id))files.push({id,name:'Unavailable Media ID '+id,kind:'missing'});
 if(!files.length)choices.append(make('p','No Media files yet. Import an original in Media first.'));
 for(const f of files){const l=make('label'),c=make('input');c.type='checkbox';c.value=f.id;c.checked=data?.assetIds.includes(f.id)||false;l.append(c,make('span',f.name+' · '+f.kind));choices.append(l);}
 updateButtons();
 const h=get('history');h.replaceChildren();for(const r of row?.reviews||[]){const a=make('article');a.append(make('strong','Self-review '+r.version+' · saved revision '+r.projectRevision),make('p',r.recordedAt+' · '+r.assets.length+' exact file receipts · not client approval'),btn('Export review JSON',()=>job(async ok2=>{const json=await service.exportReview(row.id,r.version);if(!ok2())return;download(json,'workspace-review-'+row.id+'-'+r.version+'.json');status('Local review manifest download started. Original Media files are not bundled.');})));h.append(a);}
 if(recovered)status(stale?'Recovered working draft. A saved revision already exists or has changed; you can download this draft or start it as a new copy.':'Recovered working draft. No saved revision or self-review was created.');
 }
 async function find(id){try{return await service.get(id);}catch(e){if(e.message==='Project not found.')return null;throw e;}}
 function maySwitch(){if(dirty&&!protectedDraft){status('Working draft was not checkpointed. Save or download before switching.');return false;}return true;}
 async function list(ok){const rows=await service.list();if(!ok())return;const host=get('list'),drafts=get('drafts');host.replaceChildren();drafts.replaceChildren();if(!rows.length)host.append(make('p','No saved projects. Start with a blank project.'));
 for(const r of rows)host.append(btn(r.name+' · '+r.status,()=>{if(!maySwitch())return;return job(async ok2=>{const row=await service.get(r.id);if(!ok2())return;await list(ok2);await editor(row,ok2);});}));
 try{for(const d of working.list(owner)){const article=make('article');article.append(make('strong',d.data.name.trim()||'Untitled working draft'),make('p','Unsaved working draft · '+(d.projectId?'based on revision '+d.base:'new project')),btn('Recover draft',()=>{if(!maySwitch())return;return job(async ok2=>{const latest=working.get(owner,d.id);if(!latest)throw Error('Working draft is no longer available. Reopen Workspace.');const row=await find(latest.projectId||latest.id);if(!ok2())return;const conflict=latest.projectId?(!row||row.revision!==latest.base):!!row;await editor(row,ok2,latest,conflict);});}));drafts.append(article);}}catch{status('Working draft storage is unavailable. Saved projects are still separate.');}
 }
 get('backup').onclick=()=>{if(!active||busy||form.hidden)return;return backup();};
 form.oninput=()=>{checkpoint();updateButtons();};
 get('new').onclick=()=>{if(!maySwitch())return;return job(async ok=>{await list(ok);await editor(null,ok);});};
 get('discard').onclick=()=>{if(!workId||!globalThis.confirm('Discard only this working draft? Saved projects and reviews remain unchanged.'))return;return job(async ok=>{await service.list();if(!ok())return;working.remove(owner,workId,workVersion);const row=selected?await find(selected):null;if(!ok())return;await list(ok);await editor(row,ok);if(ok())status('Working draft discarded. Saved revisions are unchanged.');});};
 get('copy').onclick=()=>{if(!staleDraft||!workId)return;return job(async ok=>{await service.list();if(!ok())return;const original={id:workId,version:workVersion,selected,revision};try{const id=newId(),next=working.put(owner,{id,projectId:null,base:0,data:read(),updatedAt:new Date().toISOString()},0);workId=next.id;workVersion=next.version;selected=null;revision=0;dirty=true;protectedDraft=true;staleDraft=false;get('history').replaceChildren();updateButtons();status('New working copy created. Save it explicitly as a separate project. The prior recovery draft remains available.');await list(ok);}catch(e){workId=original.id;workVersion=original.version;selected=original.selected;revision=original.revision;throw e;}});};
 form.onsubmit=e=>{e.preventDefault();if(staleDraft)return;const draft=read();return job(async ok=>{const id=workId||newId();const r=await service.save(selected,revision,draft,id);if(!ok())return;let cleanupWarning=false;if(workId)try{working.remove(owner,workId,workVersion);}catch{cleanupWarning=true;}await list(ok);await editor(r,ok);if(ok())status('Project saved on this device · revision '+r.revision+'.'+(cleanupWarning?' The prior checkpoint was kept; reopen to review it.':''));});};
 get('review').onclick=()=>{if(dirty){status('Save project changes before recording review.');return;}if(!selected)return;
 const yes=globalThis.confirm('Record an immutable local self-review snapshot of the saved revision and exact selected files? This is not a client approval or publication.');
 if(!yes)return;return job(async ok=>{const r=await service.review(selected,revision,true);if(!ok())return;await list(ok);await editor(r,ok);if(ok())status('Self-review recorded locally. It is not a client approval.');});};
 return {bind,close,reset,canLeave,async open(){if(!owner)return;clear();active=true;await job(list);}};
}
