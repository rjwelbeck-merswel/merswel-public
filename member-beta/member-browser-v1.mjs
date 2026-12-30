import {prepareAddress,normalizeLists,addList,removeList,createBrowserVault} from './member-browser-core-v1.mjs';
function browserStorage(doc){try{return doc.defaultView.sessionStorage}catch{return null}}
export function createMemberBrowserRoom({doc,verify,storage=browserStorage(doc)}){
 const get=id=>doc.getElementById('member-browser-'+id),make=(tag,text)=>{const e=doc.createElement(tag);if(text)e.textContent=text;return e;};
 let active=false,busy=false,view=0,lists=normalizeLists(null),current=null,preparedTicket=null;
 const status=msg=>{get('status').textContent=msg},keep=token=>active&&token===view&&!doc.hidden;
 function clearView(){view++;active=false;busy=false;current=null;preparedTicket=null;lists=normalizeLists(null);get('address').value='';get('remember').checked=false;get('prepared').replaceChildren();get('history').replaceChildren();get('bookmarks').replaceChildren();enable();status('');}
 const vault=createBrowserVault({verify,storage,onInvalidate:clearView});
 function bind(a){return vault.bind(a)}
 function reset(options){return vault.reset(options);}
 function close(){clearView();}
 function suspend(){reset();}
 function enable(){for(const key of ['address','remember','prepare','clear'])get(key).disabled=!active||busy;}
 function button(label,fn,aria){const el=make('button',label);el.type='button';el.disabled=!active||busy;if(aria)el.setAttribute('aria-label',aria);el.onclick=fn;return el;}
 async function job(fn){if(!active||busy)return;const token=view;busy=true;render();
  try{const t=vault.ticket();await vault.checked(t);if(!keep(token))return;await fn(token,t)}
  catch(e){if(keep(token))status(e?.message||'Could not update the Browser workspace.');else if(!active&&e?.code==='ACCOUNT_CHANGED')status('Account access must be verified. Reopen Browser from your signed-in Home.');}
  finally{if(keep(token)){busy=false;render();}}
 }
 async function commit(token,message){
  const saved=await vault.save(lists);if(!keep(token))return;status(message+(saved?'':' Tab storage could not be updated; changes are only in this view and earlier lists may return after reload.'));
 }
 async function choose(raw,remember,token,ticket){
  current=prepareAddress(raw);preparedTicket=current?ticket:null;
  if(!current){status('Enter a complete HTTPS address without credentials, spaces or ambiguous syntax. No destination is prepared.');return;}
  get('address').value=current.href;
  if(remember){lists=addList(lists,'history',current.href);await commit(token,'Address prepared and remembered in this tab.');}
  else status('Address prepared without adding history. Review and explicitly open the original website if you choose.');
 }
 function render(){
  enable();get('prepared').replaceChildren();get('history').replaceChildren();get('bookmarks').replaceChildren();
  if(!active)return;
  const host=get('prepared');
  if(current){
   const href=current.href,authority=make('strong',current.authority),exact=make('p',href);exact.className='member-browser-destination';
   host.append(authority,exact);
   if(!busy){const link=make('a','Open original website in a new tab');link.className='member-browser-link';link.setAttribute('href',href);link.setAttribute('target','_blank');link.setAttribute('rel','noopener noreferrer');
    // The normal anchor remains available only after verification/explicit
    // preparation. Immediate auth invalidation clears the DOM, and this
    // synchronous check rejects detached/stale links. No app-generated
    // navigation to the external site, no async popup or preview requests.
    link.onclick=e=>{try{if(!active||busy||doc.hidden||current?.href!==href||!preparedTicket)throw Error();vault.current(preparedTicket)}catch{e.preventDefault();}};
    host.append(link);
   }
   host.append(make('p','HTTPS does not prove trustworthiness. Review the exact destination; external sites may redirect or retain records.'));
   if(current.hasQueryOrFragment)host.append(make('p','This address includes a query or fragment that may contain private link parameters. Only keep it in a list if you are comfortable saving the exact address in this tab.'));
   const marked=lists.bookmarks.includes(href);
   host.append(button(marked?'Remove temporary bookmark':'Save exact temporary bookmark',()=>job(async(token)=>{lists=marked?removeList(lists,'bookmarks',href):addList(lists,'bookmarks',href);await commit(token,marked?'Temporary bookmark removed.':'Exact bookmark saved for this member in this tab.');})));
  }else host.append(make('p','No address prepared.'));
  for(const [key,label]of [['bookmarks','session bookmarks'],['history','prepared address history']]){
   const pane=get(key);if(!lists[key].length)pane.append(make('p','Nothing saved yet.'));
   for(const href of lists[key]){const address=prepareAddress(href);if(!address)continue;
    const row=make('div');row.className='member-browser-row';row.append(button(address.authority,()=>job((token,t)=>choose(href,false,token,t)),'Prepare '+href),button('Remove',()=>job(async token=>{lists=removeList(lists,key,href);await commit(token,'Address removed from '+label+'.');}),'Remove '+href+' from '+label));pane.append(row);
   }
   if(lists[key].length)pane.append(button('Clear '+label,()=>job(async token=>{lists={...lists,[key]:[]};await commit(token,'Only '+label+' in this member workspace was cleared.');})));
  }
 }
 get('form').onsubmit=e=>{e.preventDefault();const raw=get('address').value,remember=get('remember').checked;return job((token,t)=>choose(raw,remember,token,t));};
 // An unsubmitted edit is not the previously prepared destination. Remove
 // its external anchor immediately, while leaving the explicit lists alone.
 get('address').oninput=()=>{current=null;preparedTicket=null;render();status('Address changed. Prepare it again before opening.');};
 get('clear').onclick=()=>job(async token=>{
  const cleared=await vault.clear();if(!keep(token))return;
  lists=normalizeLists(null);current=null;preparedTicket=null;get('address').value='';get('remember').checked=false;
  status(cleared?'Your Merswel tab lists were cleared. Other websites and browser data were not changed.':'Current view cleared, but tab storage removal could not be confirmed. Reload may restore earlier lists.');
 });
 async function open(){clearView();if(doc.hidden)return;active=true;render();status('Checking your member link workspace…');
  await job(async token=>{const result=await vault.load();if(!keep(token))return;lists=result.lists;status(result.stored?'Ready. History is off until selected; no address is prepared.':'Tab storage unavailable. You can prepare a link here, but saved lists may disappear when leaving.');});
 }
 return {bind,reset,close,suspend,open};
}
