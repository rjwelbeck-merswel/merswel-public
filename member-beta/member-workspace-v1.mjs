import {createWorkspaceService} from './member-workspace-core-v1.mjs';
export function createMemberWorkspaceRoom({doc,verify,mediaStore,store,url=URL}){
 const get=id=>doc.getElementById('member-workspace-'+id),make=(tag,text)=>{const e=doc.createElement(tag);if(text!==undefined)e.textContent=text;return e;},service=createWorkspaceService({verify,mediaStore,store});
 let owner=null,view=0,active=false,busy=false,dirty=false,selected=null,revision=0;const downloads=new Set();
 const status=s=>{get('status').textContent=s;};
 function download(json,name){const u=url.createObjectURL(new Blob([json],{type:'application/json'}));downloads.add(u);const link=make('a');link.href=u;link.download=name;doc.body.append(link);link.click();link.remove();globalThis.setTimeout(()=>{if(downloads.delete(u))url.revokeObjectURL(u);},30000);}
 const form=get('form'), ids=['name','brief','criteria','date','progress'];
 function clear(){view++;active=false;dirty=false;busy=false;selected=null;revision=0;get('list').replaceChildren();get('assets').replaceChildren();get('history').replaceChildren();for(const id of ids)get(id).value=id==='progress'?'planned':'';form.hidden=true;form.inert=false;get('list').inert=false;get('new').disabled=false;for(const u of downloads)url.revokeObjectURL(u);downloads.clear();status('');}
 const bind=a=>{const next=a?.view==='member-home'?a.userId:null;if(owner!==next){clear();owner=next;}service.bind(a);};
 const reset=()=>{service.reset();owner=null;clear();};
 const close=()=>{service.invalidate();clear();};
 function btn(label,fn){const b=make('button',label);b.type='button';b.onclick=fn;return b;}
 function canLeave(){return !dirty&&!busy;}
 async function job(fn){if(!active||busy)return;busy=true;const token=view;const ok=()=>active&&view===token;form.inert=true;get('list').inert=true;get('new').disabled=true;try{await fn(ok);}catch(e){if(ok()){if(e.code==='ACCOUNT_CHANGED'){reset();status('Account changed. Reopen Workspace.');}else status(e.message||'Workspace action failed.');}}finally{if(ok()){busy=false;form.inert=false;get('list').inert=false;get('new').disabled=false;}}}
 function read(){return {name:get('name').value,brief:get('brief').value,criteria:get('criteria').value,targetDate:get('date').value,status:get('progress').value,assetIds:[...get('assets').querySelectorAll('input:checked')].map(x=>x.value)};}
 async function editor(row,ok){const files=await service.media();if(!ok())return;selected=row?.id||null;revision=row?.revision||0;dirty=false;form.hidden=false;
 for(const id of ids)get(id).value=row?.[{date:'targetDate',progress:'status'}[id]||id]??(id==='progress'?'planned':'');
 const choices=get('assets');choices.replaceChildren();for(const id of row?.assetIds||[])if(!files.some(f=>f.id===id))files.push({id,name:'Unavailable Media ID '+id,kind:'missing'});
 if(!files.length)choices.append(make('p','No Media files yet. Import an original in Media first.'));
 for(const f of files){const l=make('label'),c=make('input');c.type='checkbox';c.value=f.id;c.checked=row?.assetIds.includes(f.id)||false;l.append(c,make('span',f.name+' · '+f.kind));choices.append(l);}
 get('review').disabled=!selected;
 const h=get('history');h.replaceChildren();for(const r of row?.reviews||[]){const a=make('article');a.append(make('strong','Self-review '+r.version+' · saved revision '+r.projectRevision),make('p',r.recordedAt+' · '+r.assets.length+' exact file receipts · not client approval'),btn('Export review JSON',()=>job(async ok2=>{const json=await service.exportReview(row.id,r.version);if(!ok2())return;download(json,'workspace-review-'+row.id+'-'+r.version+'.json');status('Local review manifest download started. Original Media files are not bundled.');})));h.append(a);}
 }
 async function list(ok){const rows=await service.list();if(!ok())return;const host=get('list');host.replaceChildren();if(!rows.length)host.append(make('p','No saved projects. Start with a blank project.'));
 for(const r of rows)host.append(btn(r.name+' · '+r.status,()=>{if(dirty){status('Save your draft before switching projects.');return;}return job(async ok2=>editor(await service.get(r.id),ok2));}));}
 get('backup').onclick=()=>{if(!active||busy||form.hidden)return;const draft=read();return job(async ok=>{await service.media();if(!ok())return;download(JSON.stringify({schema:'merswel-local-project-draft-v1',projectId:selected,expectedRevision:revision,project:draft},null,2),'workspace-draft.json');status('Draft JSON download started. Your editing state is unchanged; Media bytes are not bundled.');});};
 form.oninput=()=>{dirty=true;status('Unsaved changes. Save this project before leaving.');};
 get('new').onclick=()=>{if(dirty){status('Save your draft before starting another project.');return;}return job(ok=>editor(null,ok));};
 form.onsubmit=e=>{e.preventDefault();const draft=read();return job(async ok=>{const r=await service.save(selected,revision,draft);if(!ok())return;await list(ok);await editor(r,ok);if(ok())status('Project saved on this device · revision '+r.revision+'.');});};
 get('review').onclick=()=>{if(dirty){status('Save project changes before recording review.');return;}if(!selected)return;
 const yes=globalThis.confirm('Record an immutable local self-review snapshot of the saved revision and exact selected files? This is not a client approval or publication.');
 if(!yes)return;return job(async ok=>{const r=await service.review(selected,revision,true);if(!ok())return;await list(ok);await editor(r,ok);if(ok())status('Self-review recorded locally. It is not a client approval.');});};
 return {bind,close,reset,canLeave,async open(){if(!owner)return;clear();active=true;await job(list);}};
}
