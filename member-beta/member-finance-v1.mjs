import {activeOwner,createFinanceService,scopedRows,normalizeScope,totals,localDay,centsText,CATEGORIES,TYPES} from './member-finance-core-v1.mjs';
export function createMemberFinanceRoom({doc=document,verify,service=createFinanceService({verify}),win=window}={}){
 let owner=null,epoch=0,rows=[],visible=[],working=null,active=false,locked=true,busy=false,opening=false,scopeError='',urls=new Set();
 const get=id=>doc.getElementById('member-finance-'+id),status=t=>get('status').textContent=t;
 const node=(tag,t)=>{const el=doc.createElement(tag);if(t!==undefined)el.textContent=t;return el};
 const button=(text,fn)=>{const b=node('button',text);b.type='button';b.onclick=fn;return b};
 const inputScope=()=>({query:get('search').value,from:get('from').value,to:get('to').value,type:get('type').value,category:get('category').value});
 const current=g=>g===epoch&&active&&!!owner;
 function controls(){for(const k of ['add','refresh','csv','json','search','from','to','type','category','clear'])get(k).disabled=locked||busy||(['csv','json'].includes(k)&&!!scopeError);for(const el of get('list').querySelectorAll('button'))el.disabled=locked||busy;for(const el of get('editor').querySelectorAll('button,input,select,textarea'))el.disabled=locked||busy||el.dataset.stale==='true'}
 function purge(){for(const url of urls)URL.revokeObjectURL(url);urls.clear();}
 function clearScope(){for(const k of ['search','from','to','type','category'])get(k).value='';scopeError='';get('scope').textContent='';}
 function clearUI(){rows=[];visible=[];get('editor').replaceChildren();get('list').replaceChildren();get('summary').replaceChildren();get('scope').textContent='';status('');purge();controls();}
 function bind(account){const next=activeOwner(account);service.bind(account);if(next!==owner){owner=next;epoch++;active=false;locked=true;busy=false;opening=false;working=null;clearScope();clearUI();}}
 function reset(){service.reset();owner=null;epoch++;active=false;locked=true;busy=false;opening=false;working=null;clearScope();clearUI();}
 // A hidden room must not keep sensitive records or an old operation's authorization.
 function suspend(){reset();}
 function close(){reset();}
 async function open(){const g=++epoch;active=true;locked=true;busy=true;opening=true;clearUI();try{const x=await service.list();if(!current(g))return;rows=x;locked=false;render();editor();status('Ready. Ledger records stay on this device.');}catch(e){fail(e,g);}finally{if(current(g)){busy=false;opening=false;controls();}}}
 function fail(e,g){if(g!==epoch)return;if(e?.code==='ACCOUNT_CHANGED'){reset();status('Member access changed. Reopen after verification.');}else status(e?.message||'Device ledger unavailable.');}
 async function job(fn){if(locked||busy||!active)return;const g=epoch;busy=true;controls();try{await fn(g);}catch(e){fail(e,g);}finally{if(current(g)){busy=false;opening=false;controls();}}}
 async function fresh(g){const x=await service.list();if(!current(g))return false;rows=x;return true;}
 const conflict=()=>working&&((rows.find(r=>r.id===working.id)?.revision??0)!==working.revision);
 function begin(r){working={id:r?.id||crypto.randomUUID(),revision:r?.revision||0,dirty:false,fields:r?{...r.fields,amount:centsText(r.fields.amountCents)}:{date:localDay(),description:'',type:'Income',category:'Other',amount:'',notes:''}};editor();}
 function canReplace(){return !working?.dirty||win.confirm('Discard this unsaved ledger entry edit?');}
 function editor(){const root=get('editor');root.replaceChildren();if(!working||locked)return;const w=working,form=node('form'),stale=conflict();form.append(node('h3',w.revision?'Edit entry · revision '+w.revision:'New ledger entry'));if(stale)form.append(node('p','A newer revision exists. Your unsaved text is preserved; discard and reopen before saving.'));
 for(const [key,label,kind,max,values] of [['date','Date','date'],['description','Description','text',160],['type','Type','select',0,TYPES],['category','Category','select',0,CATEGORIES],['amount','Amount (USD)','text',12],['notes','Notes (optional)','textarea',1500]]){
  const l=node('label',label),el=node(kind==='select'?'select':kind==='textarea'?'textarea':'input');if(kind==='select'){for(const value of values){const opt=node('option',value);opt.value=value;el.append(opt)}}else if(kind!=='textarea')el.type=kind;
  if(max)el.maxLength=max;if(key==='amount')el.inputMode='decimal';el.required=key!=='notes';el.value=w.fields[key];el.oninput=()=>{w.fields[key]=el.value;w.dirty=true};l.append(el);form.append(l);}
 const save=button('Save entry',()=>{});save.type='submit';save.dataset.stale=String(Boolean(stale));form.onsubmit=e=>{e.preventDefault();if(stale)return;void job(async g=>{await service.save(w.id,w.revision,w.fields);if(!current(g))return;working=null;if(await fresh(g)){render();editor();status('Entry saved. Previous revisions retained.')}})};form.append(save,button('Discard edit',()=>{if(!canReplace())return;working=null;editor();controls()}));root.append(form);controls();}
 function render(){const list=get('list'),summary=get('summary');list.replaceChildren();summary.replaceChildren();if(locked)return;
 try{const s=normalizeScope(inputScope());visible=scopedRows(rows,s);scopeError='';const t=totals(visible);get('scope').textContent='Showing '+t.count+' of '+rows.length+' saved entries. Totals and exports use this same view.';for(const [label,value]of [['Income',t.income],['Expenses',t.expense],['Net (manual)',t.net]]){const d=node('div');d.append(node('span',label),node('strong',(value<0?'−':'')+'$'+centsText(Math.abs(value))));summary.append(d);}
 if(!visible.length)list.append(node('p',rows.length?'No matching entries. Change the filters.':'No entries yet. Add your first manual income or expense.'));
 for(const r of visible){const f=r.fields,a=node('article');a.append(node('h3',f.description),node('p',f.date+' · '+f.type+' · '+f.category+' · $'+centsText(f.amountCents)),node('p',f.notes||'No notes'),button('Edit entry',()=>void job(async g=>{if(!canReplace())return;if(await fresh(g)){render();const latest=rows.find(x=>x.id===r.id);if(latest?.revision!==r.revision){status('Entry changed. Review the latest saved revision.');return;}begin(latest);}})));const history=node('details');history.append(node('summary','Revisions · '+r.history.length));for(const h of [...r.history].reverse()){const v=h.fields;history.append(node('p','Revision '+h.revision+' · '+h.at+'\n'+v.date+' · '+v.description+' · '+v.type+' · '+v.category+' · $'+centsText(v.amountCents)+'\n'+v.notes));}a.append(history);list.append(a);}}
 catch(e){scopeError=e?.message||'Invalid filters.';visible=[];get('scope').textContent=scopeError;list.append(node('p','Correct the filters before viewing or exporting entries.'));}
 controls();}
 function refreshView(){void job(async g=>{if(await fresh(g)){render();editor();status(conflict()?'A newer revision exists; the unsaved edit is retained.':'Ledger refreshed.');}});}
 get('add').onclick=()=>void job(async g=>{if(!canReplace())return;if(await fresh(g)){render();begin(null);}});
 get('refresh').onclick=refreshView;for(const key of ['search','from','to','type','category'])get(key).onchange=refreshView;
 get('clear').onclick=()=>{clearScope();refreshView();};
 function output(format){void job(async g=>{const scope=normalizeScope(inputScope());const {text,rows:latest}=await service.export(format,scope);if(!current(g))return;rows=latest;render();editor();const url=URL.createObjectURL(new Blob([text],{type:format==='csv'?'text/csv;charset=utf-8':'application/json'}));urls.add(url);const a=node('a');a.href=url;a.download='merswel-current-ledger.'+format;doc.body.append(a);a.click();a.remove();setTimeout(()=>{URL.revokeObjectURL(url);urls.delete(url)},3000);status('Current saved view export started. Review before sharing.');});}
 get('csv').onclick=()=>output('csv');get('json').onclick=()=>output('json');clearUI();
 return {bind,reset,suspend,close,open,canLeave:()=>(!busy||opening)&&!working?.dirty};
}
