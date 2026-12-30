import {activeOwner,createResumeService,fields,kind,clean} from './resume-core-v1.mjs';
const titles={summary:'Summary',experience:'Career experience',education:'Education',skills:'Skills'};
const labels={text:'Text',role:'Role',organization:'Organization',start:'Start date',end:'End date',location:'Location',responsibilities:'Responsibilities',degree:'Degree / credential',details:'Details'};
export function createMemberResumeRoom({doc=document,verify,service=createResumeService({verify}),win=window}={}){
 let owner=null,generation=0,model=null,locked=true,working=new Map(),failed=new Set();
 const get=id=>doc.getElementById('member-resume-'+id),status=t=>get('status').textContent=t;
 const node=(tag,t,cls)=>{let el=doc.createElement(tag);if(t!==undefined)el.textContent=t;if(cls)el.className=cls;return el;};
 const button=(text,fn)=>{let b=node('button',text);b.type='button';b.onclick=fn;return b;};
 function clearPrint(){doc.getElementById('member-resume-print-output')?.remove();doc.body.classList.remove('mw-resume-print');}
 function clearUI(){get('name').textContent='';get('sections').replaceChildren();['experience','education','export','print'].forEach(x=>get(x).disabled=true);clearPrint();status('');}
 function bind(a){let next=activeOwner(a);service.bind(a);if(next!==owner){owner=next;generation++;model=null;working.clear();failed.clear();clearUI();locked=true;}}
 function reset(){service.reset();owner=null;generation++;model=null;working.clear();failed.clear();locked=true;clearUI();}
 function suspend(){generation++;model=null;locked=true;clearUI();}
 const error=e=>String(e?.message||'Operation failed.');
 async function open(){const g=++generation;locked=true;clearUI();try{let m=await service.open();if(g!==generation||!owner)return;model=m;let retained=[...working.values()].filter(w=>failed.has(w.id));working=new Map([...m.working,...retained].map(w=>[w.id,w]));locked=false;render();if(m.storageWarning)status('Working draft storage is unavailable. Saved sections remain readable.');if(retained.length)status('Some latest edits are only in memory because device storage failed. Save or export before closing.');}catch(e){if(g===generation){locked=true;clearUI();status(error(e));}}}
 function persist(w){working.set(w.id,w);try{service.checkpoint(w.id,w.key,w.base,w.data);failed.delete(w.id);return true}catch{failed.add(w.id);status('Working edit not retained on disk. Save before closing this tab.');return false}}
 function edit(r,key){let w={id:crypto.randomUUID(),key,base:r?.revision??0,data:clean(key,r?.data??{})};persist(w);render();}
 function sectionCard(key,r,ws){let k=kind(key),el=node('article',undefined,'member-resume-section');el.append(node('h4',titles[k]+(r?.data?.role?' · '+r.data.role:r?.data?.degree?' · '+r.data.degree:'')));
 if(r&&!r.deleted){const txt=Object.entries(r.data).filter(([,v])=>v.trim()).map(([f,v])=>k==='summary'||k==='skills'?v:labels[f]+': '+v).join('\n');el.append(node('p',txt||'Empty saved section','member-resume-text'));}
 else if(!ws.length)el.append(node('p','Not entered'));
 if(!ws.length)el.append(button(r&&!r.deleted?'Edit section':'Add details',()=>edit(r,key)));
 for(const w of ws){let form=node('form'),stale=w.base!==(r?.revision??0),busy=false;form.append(node('p',stale?'Recovered draft conflicts with a newer saved revision. Review and copy your text or discard.':'Working draft · not a saved revision.'));
 for(const [f,n] of Object.entries(fields[k])){let label=node('label',labels[f]),input=node(['text','responsibilities','details'].includes(f)?'textarea':'input');input.maxLength=n;input.value=w.data[f];input.addEventListener('input',()=>{w.data[f]=input.value;persist(w)});label.append(input);form.append(label)}
 let save=button('Save section',()=>{});save.type='submit';save.disabled=stale;
 form.onsubmit=async e=>{e.preventDefault();if(busy||locked||stale)return;busy=true;save.disabled=true;const g=generation;try{const saved=await service.save(key,w.base,w.data,w.id);if(g!==generation)return;working.delete(w.id);failed.delete(w.id);await open();status(saved.cleanupWarning?'Section saved. Device storage could not remove its old working checkpoint; discard it later.':'Section saved.');}catch(e){if(g===generation)status(error(e));}finally{busy=false;save.disabled=stale;}};
 let discard=button('Discard working edit',async()=>{if(!win.confirm('Discard only this working edit?'))return;let g=generation;try{await service.discard(w.id);if(g!==generation)return;working.delete(w.id);failed.delete(w.id);await open();}catch(e){if(g===generation)status(error(e));}});form.append(save,discard);el.append(form)}
 if(r&&!r.deleted&&!ws.length&&['experience','education'].includes(k))el.append(button('Remove entry',async()=>{if(!win.confirm('Remove this saved entry from your résumé?'))return;let g=generation;try{await service.save(key,r.revision,r.data,null,true);if(g===generation){await open();status('Entry removed.');}}catch(e){if(g===generation)status(error(e));}}));
 return el;}
 function render(){if(locked||!model)return;get('name').textContent=model.name;let list=get('sections');list.replaceChildren();const rows=new Map(model.rows.map(r=>[r.key,r]));for(const k of ['summary','experience','education','skills']){let keys=['summary','skills'].includes(k)?[k]:[...new Set([...model.rows.filter(r=>!r.deleted&&kind(r.key)===k).map(r=>r.key),...[...working.values()].filter(w=>kind(w.key)===k).map(w=>w.key)])];for(const key of keys)list.append(sectionCard(key,rows.get(key),[...working.values()].filter(w=>w.key===key)));}
 ['experience','education','export','print'].forEach(x=>get(x).disabled=false);}
 const add=k=>{if(!locked)edit(null,k+':'+crypto.randomUUID())};
 get('experience').onclick=()=>add('experience');get('education').onclick=()=>add('education');
 async function output(print){if(locked)return;let g=generation;try{let txt=await service.export();if(g!==generation||locked)return;if(print){clearPrint();const el=node('pre',txt);el.id='member-resume-print-output';doc.body.append(el);doc.body.classList.add('mw-resume-print');win.addEventListener('afterprint',clearPrint,{once:true});win.print();clearPrint();}else{const url=URL.createObjectURL(new Blob([txt],{type:'text/plain;charset=utf-8'}));const a=node('a');a.href=url;a.download='merswel-resume.txt';doc.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000);status('Saved résumé text download started.');}}catch(e){if(g===generation)status(error(e));}}
 get('export').onclick=()=>output(false);get('print').onclick=()=>output(true);
 clearUI();return {bind,reset,open,suspend,close:suspend,canLeave:()=>failed.size===0};
}
