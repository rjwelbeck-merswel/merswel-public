import {createBoothVault,createDryRecorder,captureName} from './member-booth-core-v1.mjs';
import {createBoothMixRoom} from './member-booth-mix-v1.mjs';
export function createMemberBoothRoom({doc,verify,mediaStore,devices=()=>globalThis.navigator?.mediaDevices,Recorder=()=>globalThis.MediaRecorder,url=URL,confirm=message=>globalThis.confirm(message)}){
 const get=id=>doc.getElementById('member-booth-'+id),make=(tag,value)=>{let e=doc.createElement(tag);if(value)e.textContent=value;return e};
 let active=false,busy=false,epoch=0,backingUrl=null,backingId="",takeUrls=new Map(),rendered=new Map();
 const status=s=>{get('status').textContent=s};
 function pauseBacking(){get('backing').pause()}
 function clearBacking(){backingId='';pauseBacking();get('backing').removeAttribute('src');get('backing').hidden=true;if(backingUrl)url.revokeObjectURL(backingUrl);backingUrl=null}
 function clearTakeViews(){for(let u of takeUrls.values())url.revokeObjectURL(u);takeUrls.clear();rendered.clear();get('takes').replaceChildren()}
 function option(label,value){let e=make('option',label);e.value=value;return e}
 function clear(){epoch++;active=false;busy=false;clearBacking();clearTakeViews();mix.reset();get('assets').replaceChildren(option('No backing track',''));recorder.reset();status('')}
 const vault=createBoothVault({verify,mediaStore,onInvalidate:clear});
 function button(label,fn){let e=make('button',label);e.type='button';e.onclick=fn;return e}
 async function job(fn){if(!active||busy||mix.busy())return;const token=epoch,ok=()=>active&&token===epoch;busy=true;update(recorder.view());try{await fn(ok)}catch(e){if(ok())status(e?.message||'Booth operation failed. Try again.')}finally{if(ok()){busy=false;update(recorder.view());}}}
 function update(v,syncMixer=true){const capturing=['recording','finishing'].includes(v.phase);
 get('mode').disabled=v.pending||!!v.stream||capturing;
 get('enable').disabled=!active||busy||mix.busy()||v.pending||!!v.stream||capturing||!devices()?.getUserMedia||!Recorder();
 get('release').disabled=!active||(!v.pending&&!v.stream&&!capturing);
 get('record').disabled=!active||busy||mix.busy()||v.phase!=='ready'||v.takes.some(t=>!t.saved);
 get('stop').disabled=v.phase!=='recording';get('load').disabled=busy||capturing||mix.busy();get('refresh').disabled=busy||capturing||mix.busy();
 if(syncMixer)mix.update();if(!active)return;const ids=new Set(v.takes.map(t=>t.id));
 for(let [id,row]of rendered){if(!ids.has(id)){row.remove();rendered.delete(id);url.revokeObjectURL(takeUrls.get(id));takeUrls.delete(id);}}
 for(let t of v.takes){let row=rendered.get(t.id);if(!row){row=make('article');const label=make('strong',t.partial?'Interrupted dry capture':'Dry vocal'),audio=make('audio');audio.controls=true;audio.preload='metadata';audio.onplay=()=>{doc.getElementById('member-booth-mix-preview').pause();pauseBacking()};let u=url.createObjectURL(t.blob);takeUrls.set(t.id,u);audio.src=u;audio.onerror=()=>status('Preview unavailable. Keep original and download it if needed.');let actions=make('div');actions.className='member-booth-actions';let save=button('Save to Media',()=>job(async ok=>{const result=await vault.save(t);if(ok()){recorder.markSaved(t.id);status('Saved to Media: '+result.name);}}));let download=button('Download original',()=>job(async ok=>{let ticket=vault.ticket();await vault.checked(ticket);if(!ok())return;let a=make('a');a.href=takeUrls.get(t.id);a.download=captureName(t);doc.body.append(a);a.click();a.remove();status('Original download requested. Keep take until you confirm it.')}));let remove=button('Clear preview',()=>{let latest=recorder.view().takes.find(x=>x.id===t.id);if(latest&&(latest.saved||confirm('Discard this unsaved local recording?'))){recorder.clear(t.id);}});actions.append(save,download,remove);row.append(label,audio,actions);row._controls={save,download,remove};get('takes').append(row);rendered.set(t.id,row);}
 row._controls.save.disabled=busy||mix.busy()||t.saved||capturing;row._controls.save.textContent=t.saved?'Saved to Media':'Save to Media';row._controls.download.disabled=busy||mix.busy()||capturing;row._controls.remove.disabled=busy||mix.busy()||capturing;
 }
 }
 const recorder=createDryRecorder({devices,Recorder,observe:v=>{if(v.phase==='idle'||v.phase==='finishing')pauseBacking();update(v);if(active)status(v.msg)}});
 const mix=createBoothMixRoom({doc,verify,mediaStore,url,confirm,available:()=>active&&!busy&&!doc.hidden&&!recorder.view().stream&&!recorder.view().pending&&recorder.view().phase==='idle',changed:()=>update(recorder.view(),false),onAccessLost:()=>vault.reset(),pauseOther:()=>{pauseBacking();for(let row of rendered.values())row.querySelector('audio')?.pause()}});
 async function list(ok){let rows=await vault.list();if(!ok())return;const s=get('assets'),previous=s.value;s.replaceChildren(option('No backing track',''));for(let r of rows)s.append(option(r.name,r.id));if(rows.some(r=>r.id===previous))s.value=previous;status('Choose an audio file from your device-local Media library.');}
 get('refresh').onclick=()=>job(list);
 get('load').onclick=()=>job(async ok=>{const id=get('assets').value;clearBacking();if(!id)return;const item=await vault.read(id);if(!ok())return;backingId=item.id;backingUrl=url.createObjectURL(item.blob);const a=get('backing');a.hidden=false;a.src=backingUrl;a.onerror=()=>status('This browser cannot play that backing format. Choose another.');status('Backing ready. Start playback manually; it is not included in dry capture.')});
 // Verify same member immediately before user-authorized microphone request.
 get('enable').onclick=()=>job(async ok=>{const t=vault.ticket();await vault.checked(t);if(!ok()||doc.hidden)return;mix.suspend();await recorder.enable(get('mode').value,'',()=>{try{vault.current(t);return ok()&&!doc.hidden}catch{return false}})});
 get('release').onclick=()=>{epoch++;busy=false;recorder.suspend();pauseBacking()};
 get('record').onclick=()=>job(async ok=>{let identity=await vault.newCapture();if(ok()&&!doc.hidden)recorder.start(identity)});
 get('stop').onclick=()=>recorder.stop();get('backing').onplay=()=>doc.getElementById('member-booth-mix-preview').pause();
 function suspend(){epoch++;busy=false;mix.suspend();recorder.suspend();pauseBacking();for(let row of rendered.values())row.querySelector('audio')?.pause()}
 function canLeave(){let v=recorder.view();return !busy&&!v.pending&&!['recording','finishing'].includes(v.phase)&&!v.takes.some(t=>!t.saved)&&mix.canLeave()}
 return {bind(account){let allowed=vault.bind(account);mix.bind(account);return allowed},reset:vault.reset,canLeave,suspend,resume(){update(recorder.view())},close:clear,async open(){if(active)return;active=true;update(recorder.view());await job(list);if(active)await mix.open(backingId)}};
}
