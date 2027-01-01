import {createBoothVault,createDryRecorder,captureName} from './member-booth-core-v1.mjs';
import {createBoothMixRoom} from './member-booth-mix-v1.mjs';
export function createMemberBoothRoom({doc,verify,mediaStore,devices=()=>globalThis.navigator?.mediaDevices,Recorder=()=>globalThis.MediaRecorder,url=URL,confirm=message=>globalThis.confirm(message)}){
 const get=id=>doc.getElementById('member-booth-'+id),make=(tag,value)=>{let e=doc.createElement(tag);if(value)e.textContent=value;return e};
 let active=false,busy=false,epoch=0,backingUrl=null,backingId="",takeUrls=new Map(),rendered=new Map(),libraryRows=[],libraryButtons=new Map();
 const status=s=>{get('status').textContent=s};
 const select=get('assets'),legacyLabel=select.parentElement,legacyLoad=get('load'),refresh=get('refresh');
 const library=make('section');library.className='member-booth-library';library.setAttribute('aria-label','Beats from Media');
 const panel=make('details');panel.className='member-booth-beat-panel';
 const summary=make('summary','Beats from Media');summary.className='member-booth-beat-summary';
 const header=make('div');header.className='member-booth-library-head';header.append(refresh);
 const search=make('input');search.type='search';search.placeholder='Search your beats';search.setAttribute('aria-label','Search saved audio');
 const rowsHost=make('div');rowsHost.className='member-booth-beat-list';rowsHost.setAttribute('aria-label','Saved audio tracks');
 const selectedTrack=make('p');selectedTrack.className='member-booth-loaded';selectedTrack.setAttribute('aria-live','polite');selectedTrack.textContent='No beat added';
 panel.append(summary,header,rowsHost);header.append(search);library.append(panel,selectedTrack);legacyLabel.before(library);legacyLabel.hidden=true;legacyLoad.hidden=true;legacyLoad.parentElement.hidden=true;refresh.textContent='Refresh';
 // Keep the existing audio player, microphone and take storage. Advanced
 // WAV-mix settings stay accessible without cluttering the recording flow.
 const rough=get('mix-heading')?.closest('.member-booth-mix');
 if(rough){const details=make('details');details.className='member-booth-advanced';details.append(make('summary','Mix saved recordings (optional)'));rough.before(details);details.append(rough);}
 function renderLibrary(){const query=search.value.trim().toLocaleLowerCase();rowsHost.replaceChildren();libraryButtons.clear();
  const result=libraryRows.filter(r=>!query||r.name.toLocaleLowerCase().includes(query));
  if(!result.length){rowsHost.append(make('p',libraryRows.length?'No matching tracks.':'No saved audio in Media on this device.'));return;}
  for(const r of result){const row=button('',()=>job(ok=>loadBacking(r.id,ok)));row.className='member-booth-beat-row';const title=make('span',r.name),state=make('small',r.id===backingId?'Selected':'Add');
   state.className='member-booth-beat-action';row._beatState=state;row.setAttribute('aria-label',(r.id===backingId?'Selected ':'Add ')+r.name);row.setAttribute('aria-pressed',String(r.id===backingId));
   row.append(title,state);rowsHost.append(row);libraryButtons.set(r.id,row);
  }syncLibraryButtons();
 }
 function syncLibraryButtons(){const capturing=['recording','finishing'].includes(recorder.view().phase);
  for(const [id,b]of libraryButtons){const added=id===backingId;b._beatState.textContent=added?'Selected':'Add';b.setAttribute('aria-pressed',String(added));b.setAttribute('aria-label',(added?'Selected ':'Add ')+(libraryRows.find(r=>r.id===id)?.name||'beat'));b.disabled=!active||busy||capturing||mix.busy()||added;}
 }
 search.oninput=renderLibrary;

 function pauseBacking(){get('backing').pause()}
 function clearBacking(){backingId='';pauseBacking();get('backing').removeAttribute('src');get('backing').hidden=true;if(backingUrl)url.revokeObjectURL(backingUrl);backingUrl=null;selectedTrack.textContent='No beat added';}
 function clearTakeViews(){for(let u of takeUrls.values())url.revokeObjectURL(u);takeUrls.clear();rendered.clear();get('takes').replaceChildren()}
 function option(label,value){let e=make('option',label);e.value=value;return e}
 function clear(){epoch++;active=false;busy=false;clearBacking();clearTakeViews();mix.reset();get('assets').replaceChildren(option('No backing track',''));libraryRows=[];search.value='';panel.open=false;rowsHost.replaceChildren();libraryButtons.clear();recorder.reset();status('')}
 const vault=createBoothVault({verify,mediaStore,onInvalidate:clear});
 function button(label,fn){let e=make('button',label);e.type='button';e.onclick=fn;return e}
 async function job(fn){if(!active||busy||mix.busy())return;const token=epoch,ok=()=>active&&token===epoch;busy=true;update(recorder.view());try{await fn(ok)}catch(e){if(ok())status(e?.message||'Booth operation failed. Try again.')}finally{if(ok()){busy=false;update(recorder.view());}}}
 function update(v,syncMixer=true){const capturing=['recording','finishing'].includes(v.phase);
 get('mode').disabled=v.pending||!!v.stream||capturing;
 get('enable').disabled=!active||busy||mix.busy()||v.pending||!!v.stream||capturing||!devices()?.getUserMedia||!Recorder();
 get('release').disabled=!active||(!v.pending&&!v.stream&&!capturing);
 get('record').disabled=!active||busy||mix.busy()||v.phase!=='ready'||v.takes.some(t=>!t.saved);
 get('stop').disabled=v.phase!=='recording';get('load').disabled=busy||capturing||mix.busy();get('refresh').disabled=busy||capturing||mix.busy();
 syncLibraryButtons();if(syncMixer)mix.update();if(!active)return;const ids=new Set(v.takes.map(t=>t.id));
 for(let [id,row]of rendered){if(!ids.has(id)){row.remove();rendered.delete(id);url.revokeObjectURL(takeUrls.get(id));takeUrls.delete(id);}}
 for(let t of v.takes){let row=rendered.get(t.id);if(!row){row=make('article');const label=make('strong',t.partial?'Interrupted dry capture':'Dry vocal'),audio=make('audio');audio.controls=true;audio.preload='metadata';audio.onplay=()=>{doc.getElementById('member-booth-mix-preview').pause();pauseBacking()};let u=url.createObjectURL(t.blob);takeUrls.set(t.id,u);audio.src=u;audio.onerror=()=>status('Preview unavailable. Keep original and download it if needed.');let actions=make('div');actions.className='member-booth-actions';let save=button('Save to Media',()=>job(async ok=>{const result=await vault.save(t);if(ok()){recorder.markSaved(t.id);status('Saved to Media: '+result.name);}}));let download=button('Download original',()=>job(async ok=>{let ticket=vault.ticket();await vault.checked(ticket);if(!ok())return;let a=make('a');a.href=takeUrls.get(t.id);a.download=captureName(t);doc.body.append(a);a.click();a.remove();status('Original download requested. Keep take until you confirm it.')}));let remove=button('Clear preview',()=>{let latest=recorder.view().takes.find(x=>x.id===t.id);if(latest&&(latest.saved||confirm('Discard this unsaved local recording?'))){recorder.clear(t.id);}});actions.append(save,download,remove);row.append(label,audio,actions);row._controls={save,download,remove};get('takes').append(row);rendered.set(t.id,row);}
 row._controls.save.disabled=busy||mix.busy()||t.saved||capturing;row._controls.save.textContent=t.saved?'Saved to Media':'Save to Media';row._controls.download.disabled=busy||mix.busy()||capturing;row._controls.remove.disabled=busy||mix.busy()||capturing;
 }
 }
 const recorder=createDryRecorder({devices,Recorder,observe:v=>{if(v.phase==='idle'||v.phase==='finishing')pauseBacking();update(v);if(active)status(v.msg)}});
 const mix=createBoothMixRoom({doc,verify,mediaStore,url,confirm,available:()=>active&&!busy&&!doc.hidden&&!recorder.view().stream&&!recorder.view().pending&&recorder.view().phase==='idle',changed:()=>update(recorder.view(),false),onAccessLost:()=>vault.reset(),pauseOther:()=>{pauseBacking();for(let row of rendered.values())row.querySelector('audio')?.pause()}});
 async function list(ok){let rows=await vault.list();if(!ok())return;libraryRows=rows;const s=get('assets');s.replaceChildren(option('No backing track',''));for(let r of rows)s.append(option(r.name,r.id));s.value=backingId;if(backingId&&!rows.some(r=>r.id===backingId))clearBacking();renderLibrary();status('Open Beats from Media, then tap a beat.');}
 async function loadBacking(id,ok){
  if(!id||['recording','finishing'].includes(recorder.view().phase))return;
  // Verify the owner and actual local file before replacing a currently
  // usable track. Do not upload, attach, duplicate or start playback.
  const item=await vault.read(id);if(!ok())return;
  const nextUrl=url.createObjectURL(item.blob);clearBacking();
  backingId=item.id;backingUrl=nextUrl;select.value=backingId;
  const a=get('backing');a.hidden=false;a.preload='metadata';a.src=backingUrl;
  a.onerror=()=>{if(active&&backingId===item.id)status('This browser cannot play that beat. Choose another.');};
  selectedTrack.textContent='Backing track: '+item.name;
  const mixBacking=get('mix-backing');
  if(!get('mix-result').hidden){/* Preserve any unsaved rendered mix. */}
  else if(Array.from(mixBacking.options||[]).some(o=>o.value===item.id))mixBacking.value=item.id;
  syncLibraryButtons();panel.open=false;summary.focus?.();status('Beat added. Press play when ready.');
 }
 get('refresh').onclick=()=>job(list);
 get('load').onclick=()=>job(ok=>loadBacking(select.value,ok));
 // Verify same member immediately before user-authorized microphone request.
 get('enable').onclick=()=>job(async ok=>{const t=vault.ticket();await vault.checked(t);if(!ok()||doc.hidden)return;mix.suspend();await recorder.enable(get('mode').value,'',()=>{try{vault.current(t);return ok()&&!doc.hidden}catch{return false}})});
 get('release').onclick=()=>{epoch++;busy=false;recorder.suspend();pauseBacking()};
 get('record').onclick=()=>job(async ok=>{let identity=await vault.newCapture();if(ok()&&!doc.hidden)recorder.start(identity)});
 get('stop').onclick=()=>recorder.stop();get('backing').onplay=()=>doc.getElementById('member-booth-mix-preview').pause();
 function suspend(){epoch++;busy=false;mix.suspend();recorder.suspend();pauseBacking();for(let row of rendered.values())row.querySelector('audio')?.pause()}
 function canLeave(){let v=recorder.view();return !busy&&!v.pending&&!['recording','finishing'].includes(v.phase)&&!v.takes.some(t=>!t.saved)&&mix.canLeave()}
 return {bind(account){let allowed=vault.bind(account);mix.bind(account);return allowed},reset:vault.reset,canLeave,suspend,resume(){update(recorder.view())},close:clear,async open(){if(active)return;active=true;update(recorder.view());await job(list);if(active)await mix.open(backingId)}};
}
