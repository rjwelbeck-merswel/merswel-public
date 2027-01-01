import {createBoothVault,createDryRecorder,captureName} from './member-booth-core-v1.mjs';
import {createBoothMastering} from './member-booth-mastering-v1.mjs';
import {createBoothProjects} from './member-booth-projects-v1.mjs?v=20270101-rehearsal';
import {createArrangement} from './member-booth-arranger-v1.mjs?v=20270101-rehearsal';
import {createBoothMixRoom} from './member-booth-mix-v1.mjs?v=20270101-return';
export function createMemberBoothRoom({doc,verify,mediaStore,devices=()=>globalThis.navigator?.mediaDevices,Recorder=()=>globalThis.MediaRecorder,AudioContext=()=>globalThis.AudioContext||globalThis.webkitAudioContext,now=()=>performance.now(),tick=setInterval,untick=clearInterval,url=URL,confirm=message=>globalThis.confirm(message)}){
 const get=id=>doc.getElementById('member-booth-'+id),make=(tag,value)=>{let e=doc.createElement(tag);if(value)e.textContent=value;return e};
 let active=false,busy=false,readOnlyBusy=false,epoch=0,backingUrl=null,backingId="",takeUrls=new Map(),rendered=new Map(),libraryRows=[],libraryButtons=new Map(),activeStem=0,stemCount=0,importMode='',stemCounters={},stemButtons=new Map(),attemptedAutoSaves=new Set(),autoSaveScheduled=false,beatDuration=0,beatName="",beatBlob=null,restoredTakes=[],projectTakes=new Map(),mastering=null,projects=null,focusMode='timeline',productionButtons=null,productionHint=null,productionReady={selectedReady:false,hasAudio:false};
 const status=s=>{get('status').textContent=s};
 const select=get('assets'),legacyLabel=select.parentElement,legacyLoad=get('load'),refresh=get('refresh');
 const library=make('section');library.className='member-booth-library';library.setAttribute('aria-label','Merswel sound library');
 const panel=make('details');panel.className='member-booth-beat-panel';
 const summary=make('summary','Merswel sound library');summary.className='member-booth-beat-summary';
 const header=make('div');header.className='member-booth-library-head';header.append(refresh);
 const search=make('input');search.type='search';search.placeholder='Search beats';search.setAttribute('aria-label','Search your available beats');
 const rowsHost=make('div');rowsHost.className='member-booth-beat-list';rowsHost.setAttribute('aria-label','Your saved beats');
 const selectedTrack=make('p');selectedTrack.className='member-booth-loaded';selectedTrack.setAttribute('aria-live','polite');selectedTrack.textContent='';selectedTrack.hidden=true;
 const sharedNotice=make('p','Studio library not yet available.');sharedNotice.className='member-booth-library-notice';sharedNotice.setAttribute('role','status');const ownedLabel=make('p','My Media');ownedLabel.className='member-booth-owned-label';panel.append(summary,header,sharedNotice,ownedLabel,rowsHost);header.append(search);library.append(panel,selectedTrack);legacyLabel.before(library);legacyLabel.hidden=true;legacyLoad.hidden=true;legacyLoad.parentElement.hidden=true;refresh.textContent='Refresh';
 // Keep the existing audio player, microphone and take storage. Advanced
 // WAV-mix settings stay accessible without cluttering the recording flow.
 // A compact recording console: transport up top, two track lanes, and
 // device settings and rough mixing secondary. Existing capture/storage
 // controls are moved, not replaced, so all original lifecycle guards stay.
 const record=get('record'),stop=get('stop'),enable=get('enable'),release=get('release'),audio=get('backing');
 const booth=doc.getElementById('booth-content');if(booth){const title=booth.querySelector('.member-booth-head h2');if(title)title.textContent='Booth';const label=booth.querySelector('.member-booth-head small');if(label)label.hidden=true;const hint=booth.querySelector(':scope > p');if(hint){hint.className='member-booth-brief';hint.textContent='';hint.hidden=true;}}
 enable.textContent='Enable mic';release.textContent='Release mic';enable.hidden=true;stop.hidden=true;release.hidden=true;
 const formatTime=seconds=>Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0');
 const clock=make('output','0:00');clock.className='member-booth-clock';clock.setAttribute('aria-label','Elapsed recording time');
 const transport=make('div');transport.className='member-booth-transport';transport.hidden=true;record.classList?.add('member-booth-record');stop.classList?.add('member-booth-stop');
 const micStatus=make('span','Mic off');micStatus.className='member-booth-mic-state';micStatus.setAttribute('aria-live','polite');transport.append(clock,micStatus,record,stop,enable,release);
 const laneStack=make('div');laneStack.className='member-booth-track-stack';
 const beatLane=make('section');beatLane.className='member-booth-picker';beatLane.append(library,audio);beatLane.hidden=true;
 const vocalLane=make('section');vocalLane.className='member-booth-take-tools';
 const vocalHeader=make('h3','02 · Vocals');
 const stemRack=make('div');stemRack.className='member-booth-stems';stemRack.setAttribute('role','group');stemRack.setAttribute('aria-label','Vocal layers');
 const stemHint=make('p','');stemHint.hidden=true;stemHint.className='member-booth-stem-hint';
 const isImported=n=>['imported-vocal','effect'].includes(projectTakes.get(n)?.sourceKind);
 const stemName=n=>projectTakes.get(n)?.sourceKind==='effect'?'Effect '+n:projectTakes.get(n)?.sourceKind==='imported-vocal'?'Vocal '+n+' (imported)':'Vocal '+n;
 const addStem=button('Vocal',()=>{if(stemCount>=5||busy||mix.busy()||['recording','finishing'].includes(recorder.view().phase)||recorder.view().takes.some(t=>!t.saved))return;activeStem=++stemCount;addMenu.open=false;renderStems();update(recorder.view());status('');});addStem.className='member-booth-add-stem';
 const stemControl=make('div');stemControl.className='member-booth-stem-controls';stemControl.append(stemRack);stemControl.hidden=true;
 function renderStems(){stemRack.replaceChildren();stemButtons.clear();for(let n=1;n<=stemCount;n++){const b=button(stemName(n),()=>{if(b.disabled)return;activeStem=n;update(recorder.view());status(stemName(n)+' selected.');});b.className='member-booth-stem';b.setAttribute('aria-pressed',String(n===activeStem));stemRack.append(b);stemButtons.set(n,b);}}
 renderStems();const meterWrap=make('div');meterWrap.className='member-booth-meter';
 const meter=make('meter');meter.min=0;meter.max=1;meter.value=0;meter.setAttribute('aria-label','Microphone input peak');const meterText=make('span','Enable mic to check level');meterText.className='member-booth-meter-label';meterWrap.append(meter,meterText);
 const originals=make('details');originals.className='member-booth-originals';originals.append(make('summary','Original takes'),get('takes'));originals.hidden=true;vocalLane.append(stemControl,originals);laneStack.append(beatLane,vocalLane);
 legacyLabel.before(transport);
 const arranger=createArrangement({doc,AudioContext,make,url,report:status,onDirty:()=>mastering?.reset(),onState:s=>{productionReady=s;paintProduction();},onEditorClose:()=>{focusMode='timeline';paintProduction();},onTrackSelect:key=>{activeStem=key.startsWith('vocal')?Number(key.slice(5)):0;update(recorder.view());status('');},canPreview:()=>active&&!busy&&!mix.busy()&&!['recording','finishing'].includes(recorder.view().phase),verify:async()=>{const t=vault.ticket();await vault.checked(t)},stopOther:()=>{pauseBacking();get('mix-preview').pause();for(const row of rendered.values())row.querySelector('audio')?.pause()}});
 legacyLabel.before(laneStack);vocalLane.before(arranger.host);vocalLane.before(arranger.editorHost);
 const addMenu=make('details');addMenu.className='member-booth-add-menu';
 const addSummary=make('summary','+');addSummary.setAttribute('aria-label','Add track');
 const menuItems=make('div');menuItems.className='member-booth-add-options';
 function openMediaPicker(mode){if(!focusAvailable()||(mode&&stemCount>=(mode==='effect'?6:5)))return;importMode=mode;summary.textContent=mode==='effect'?'Choose effect / background audio':mode==='imported-vocal'?'Choose imported dry vocal':'Merswel sound library';search.placeholder=mode?'Search your audio':'Search beats';rowsHost.setAttribute('aria-label',mode?'Available Media audio':'Your saved beats');addMenu.open=false;beatLane.hidden=false;panel.open=true;renderLibrary();search.focus?.();}
 const addBeat=button('Beat',()=>openMediaPicker(''));
 const importVocal=button('Vocal from Media',()=>openMediaPicker('imported-vocal'));
 const importEffect=button('Effect from Media',()=>openMediaPicker('effect'));
 importVocal.setAttribute('aria-label','Import vocal from Media');importEffect.setAttribute('aria-label','Import effect from Media');
 addBeat.setAttribute('aria-label','Add beat');addStem.setAttribute('aria-label','Add vocal');menuItems.append(addBeat,addStem,importVocal,importEffect);addMenu.append(addSummary,menuItems);
 arranger.toolbar.children[0].before(addMenu);arranger.toolbar.append(record,clock);arranger.host.append(meterWrap);arranger.tracksHost.before(beatLane);
 const closePicker=()=>{panel.open=false;beatLane.hidden=true;};
 panel.ontoggle=()=>{if(!panel.open&&!(!audio.hidden&&recorder.view().phase==='recording'))beatLane.hidden=true;};

 function syncArrangement(v){if(!active)return;const tracks=backingId?[{key:'beat',id:backingId,name:beatName||'Beat',blob:beatBlob}]:[];for(let n=1;n<=stemCount;n++){const t=projectTakes.has(n)?projectTakes.get(n):([...v.takes].reverse().find(t=>t.stemNumber===n&&(t.backingId||'')===backingId)||restoredTakes.filter(t=>t.stemNumber===n).sort((a,b)=>b.takeNumber-a.takeNumber)[0]);tracks.push({key:'vocal'+n,id:t?.id||'',name:stemName(n),blob:t?.blob,...(t?.sourceKind?{sourceKind:t.sourceKind}:{})});}const pending=arranger.sync(tracks);arranger.select(activeStem?'vocal'+activeStem:(backingId?'beat':''));return pending;}
 const settingsBody=make('section');settingsBody.className='member-booth-settings-body';settingsBody.hidden=true;
 const gear=button('⚙',()=>{settingsBody.hidden=!settingsBody.hidden;gear.setAttribute('aria-expanded',String(!settingsBody.hidden));});gear.className='member-booth-gear';gear.setAttribute('aria-label','Booth settings');gear.setAttribute('aria-expanded','false');
 const boothHead=booth?.querySelector('.member-booth-head');if(boothHead)boothHead.append(gear);else arranger.toolbar.append(gear);vocalLane.append(settingsBody);
 const modeLabel=get('mode').parentElement;if(modeLabel){const advanced=make('details');advanced.className='member-booth-input-settings';advanced.append(make('summary','Microphone settings'));settingsBody.append(advanced);advanced.append(modeLabel);}
 const rough=get('mix-heading')?.closest('.member-booth-mix');
 const focusAvailable=()=>active&&!busy&&!doc.hidden&&!mix.busy()&&!['recording','finishing'].includes(recorder.view().phase)&&!recorder.view().pending&&!recorder.view().takes.some(t=>!t.saved);
 async function checkedMember(){const ticket=vault.ticket();await vault.checked(ticket);const account=await verify();await vault.checked(ticket);return account;}
 const getMix=()=>arranger.getMix();
 mastering=createBoothMastering({doc,make,verify:checkedMember,getMix,report:status,url,available:focusAvailable});
 let focusShell=make('section');focusShell.className='member-booth-focus-panel';focusShell.hidden=true;
 const focusHead=make('div');focusHead.className='member-booth-focus-head';const focusTitle=make('h3','');const focusBack=button('‹',()=>showFocus('timeline'));focusBack.setAttribute('aria-label','Back to timeline');focusHead.append(focusBack,focusTitle);
 projects=createBoothProjects({doc,make,verify:checkedMember,report:status,getSnapshot:()=>({backingId,trackSettings:arranger.snapshot(),stemCount,activeStem}),restoreSnapshot:restoreProject,getMix:async()=>await mastering.getMaster()||await getMix(),url,available:focusAvailable});
 focusShell.append(focusHead,projects.host,mastering.host);vocalLane.before(focusShell);
 // One persistent, compact production strip exposes the existing real tools.
 const production=make('nav');production.className='member-booth-production-strip';production.setAttribute('aria-label','Booth production tools');productionButtons=new Map();
 for(const [key,label]of [['timeline','Tracks'],['edit','Edit / FX'],['master','Master'],['projects','Projects'],['release','Release']]){const b=button(label,()=>showFocus(key));b.setAttribute('aria-label',key==='edit'?'Edit selected track and effects':label);b.setAttribute('aria-pressed',String(key==='timeline'));productionButtons.set(key,b);production.append(b);}
 productionHint=make('p','Add a beat or record vocals to unlock Edit / FX and Master.');productionHint.className='member-booth-production-hint';productionHint.setAttribute('role','status');
 arranger.host.before(production);arranger.host.before(productionHint);
 function paintProduction(){if(!productionButtons)return;const unlocked=focusAvailable();for(const [key,b]of productionButtons){b.setAttribute('aria-pressed',String(key===focusMode));b.disabled=!unlocked||(key==='edit'&&!productionReady.selectedReady)||(key==='master'&&!productionReady.hasAudio);}productionHint.hidden=focusMode!=='timeline'||productionReady.hasAudio;}
 async function showFocus(mode){if(!focusAvailable())return;if(!projects.canLeave()||!mastering.canLeave()){status('Save or finish the current action first.');return;}if(mode==='edit'&&!productionReady.selectedReady)return;if(mode==='master'&&!productionReady.hasAudio)return;
  arranger.closeEditor();pauseBacking();mastering.pause();projects.suspend();closePicker();focusMode=mode;focusShell.hidden=['timeline','edit'].includes(mode);arranger.host.hidden=mode!=='timeline';projects.host.hidden=mode==='master';mastering.host.hidden=mode!=='master';focusTitle.textContent={projects:'Projects',master:'Mastering',release:'Release'}[mode]||'';if(mode==='edit'&&!arranger.openEditor()){focusMode='timeline';arranger.host.hidden=false;}paintProduction();if(mode==='projects'||mode==='release')await projects.open(mode);}
 async function restoreProject(snapshot){
   if(!focusAvailable())throw Error('Finish the current action first.');
   const token=epoch,ticket=vault.ticket(),ok=()=>active&&epoch===token&&!doc.hidden;busy=true;update(recorder.view());
   try{await vault.checked(ticket);const exact=new Map(),rows=Array.isArray(snapshot.trackSettings)?snapshot.trackSettings:[];if(snapshot.backingId){const beat=await vault.read(snapshot.backingId);if(beat.lineage?.kind==='booth-dry')throw Error('Backing file is not available.');}
    for(let n=1;n<=snapshot.stemCount;n++){const ref=rows.find(x=>x.key==='vocal'+n);if(n===6&&(!ref?.id||ref.sourceKind!=='effect'))throw Error('The sixth slot is for an imported effect only.');if(!ref?.id){exact.set(n,null);continue;}const row=await vault.read(ref.id);if(ref.sourceKind){
      const imported=importedReference(row,ref.sourceKind,n);exact.set(n,imported);continue;
     }
     if(row.lineage?.kind!=='booth-dry'||row.lineage?.captureId!==row.id||row.lineage?.stemNumber!==n||(row.lineage.backingId||'')!==(snapshot.backingId||''))throw Error('A saved vocal is no longer available.');exact.set(n,{id:row.id,blob:row.blob,backingId:row.lineage.backingId||'',stemNumber:n,takeNumber:row.lineage.takeNumber});}
    await vault.checked(ticket);if(!ok())throw Error('Member access changed.');if(snapshot.backingId)await loadBacking(snapshot.backingId,ok);else clearBacking();if(!ok())throw Error('Member access changed.');projectTakes=exact;stemCount=snapshot.stemCount;activeStem=snapshot.activeStem;for(const [n,t]of exact)if(t)stemCounters[n]=Math.max(stemCounters[n]||0,t.takeNumber||0);renderStems();await syncArrangement(recorder.view());if(!ok())throw Error('Member access changed.');arranger.restoreSettings(rows);return true;
   }finally{if(ok()){busy=false;update(recorder.view());}}
 }

 let micStream=null,context=null,analyser=null,source=null,buffer=null,interval=null,recordStarted=null,lastElapsed=0;
 function resetMonitor(){
  if(interval!==null)untick(interval);interval=null;micStream=null;
  try{source?.disconnect();analyser?.disconnect();const promise=context?.close();promise?.catch?.(()=>{});}catch{}
  context=analyser=source=buffer=null;meter.value=0;
 }
 function importedReference(row,kind,n){
  if(!['imported-vocal','effect'].includes(kind)||row?.lineage?.kind==='booth-dry'||row?.lineage?.kind==='booth-rough-mix'||row?.lineage?.kind==='booth-master'||!(row?.blob instanceof Blob)||row.blob.size<=0||row.blob.size>30*1024*1024)throw Error('Choose an existing original audio file in your own Media (up to 30 MB).');
  return {id:row.id,blob:row.blob,sourceKind:kind,stemNumber:n,name:row.name};
 }
 async function loadImported(id,kind,ok){
  if(stemCount>=(kind==='effect'?6:5)||!['imported-vocal','effect'].includes(kind))return;
  const ticket=vault.ticket();await vault.checked(ticket);const row=await vault.read(id);const next=importedReference(row,kind,stemCount+1);
  await vault.checked(ticket);if(!ok())return;
  if(id===backingId||[...projectTakes.values()].some(t=>t?.id===id))throw Error('That source is already on the timeline. Select a different original.');
  activeStem=++stemCount;projectTakes.set(activeStem,next);renderStems();closePicker();importMode='';status(kind==='effect'?'Effect layer added. Original Media file unchanged.':'Imported dry vocal added. Original Media file unchanged.');
  await syncArrangement(recorder.view());
 }
 function paintConsole(v){
  micStatus.textContent=v.pending?'Mic permission…':v.phase==='recording'?'Recording':v.phase==='finishing'?'Finishing':v.stream?'Mic ready':'Mic off';
  record.textContent=v.phase==='recording'?'■':'●';record.setAttribute('aria-label',v.phase==='recording'?'Stop recording':'Record selected vocal');record.hidden=(!activeStem||activeStem>5||isImported(activeStem))&&!['recording','finishing'].includes(v.phase);record.title=v.phase==='recording'?'Stop recording':(activeStem?'Record Vocal '+activeStem:'Add or select a vocal track');clock.hidden=!['recording','finishing'].includes(v.phase);meterWrap.hidden=!v.stream;arranger.setRecording(!clock.hidden);stop.textContent='■ Stop';
  if(v.phase==='recording'&&recordStarted===null){recordStarted=now();lastElapsed=0;}
  else if(v.phase!=='recording'&&recordStarted!==null){lastElapsed=Math.max(0,now()-recordStarted);recordStarted=null;}
  if(micStream!==v.stream){resetMonitor();micStream=v.stream;if(micStream){
   try{const C=AudioContext();if(C){context=new C();source=context.createMediaStreamSource(micStream);analyser=context.createAnalyser();analyser.fftSize=1024;buffer=new Float32Array(analyser.fftSize);source.connect(analyser);context.resume?.()?.catch?.(()=>{});}}catch{resetMonitor();micStream=v.stream;}
  }}
  function sample(){
   const elapsed=recordStarted===null?lastElapsed:Math.max(0,now()-recordStarted);const secs=Math.floor(elapsed/1000);clock.textContent=formatTime(secs)+(beatDuration?' / '+formatTime(beatDuration):'');
   if(!micStream){meter.value=0;meterText.textContent='Enable mic to check level';return;}
   if(!analyser||context?.state!=='running'){meter.value=0;meterText.textContent='Mic ready · input meter unavailable';return;}
   try{analyser.getFloatTimeDomainData(buffer);let peak=0;for(const n of buffer)peak=Math.max(peak,Math.abs(n));meter.value=Math.min(1,peak);meterText.textContent=peak>=.98?'Clipping · reduce input':(peak>.000001?Math.round(20*Math.log10(peak))+' dBFS':'Silent');}catch{meter.value=0;meterText.textContent='Input meter unavailable';}
  }
  sample();if(micStream&&interval===null)interval=tick(sample,100);
 }

 if(rough){const details=make('details');details.className='member-booth-advanced';details.append(make('summary','Advanced mix'));settingsBody.append(details);details.append(rough);}
 function renderLibrary(){const query=search.value.trim().toLocaleLowerCase();rowsHost.replaceChildren();libraryButtons.clear();
  const result=libraryRows.filter(r=>!query||r.name.toLocaleLowerCase().includes(query));
  if(!result.length){rowsHost.append(make('p',libraryRows.length?'No matching tracks.':'No saved beats on this account yet.'));return;}
  for(const r of result){const row=button('',()=>{const kind=importMode;return job(ok=>kind?loadImported(r.id,kind,ok):loadBacking(r.id,ok));});row.className='member-booth-beat-row';const title=make('span',r.name),state=make('small',r.id===backingId||([...projectTakes.values()].some(t=>t?.id===r.id)&&importMode)?'Selected':'Add');
   state.className='member-booth-beat-action';row._beatState=state;row.setAttribute('aria-label',(r.id===backingId?'Selected ':'Add ')+r.name);row.setAttribute('aria-pressed',String(r.id===backingId));
   row.append(title,state);rowsHost.append(row);libraryButtons.set(r.id,row);
  }syncLibraryButtons();
 }
 function syncLibraryButtons(){const capturing=['recording','finishing'].includes(recorder.view().phase);
  for(const [id,b]of libraryButtons){const added=id===backingId||!!(importMode&&[...projectTakes.values()].some(t=>t?.id===id));b._beatState.textContent=added?'Selected':'Add';b.setAttribute('aria-pressed',String(added));b.setAttribute('aria-label',(added?'Selected ':'Add ')+(libraryRows.find(r=>r.id===id)?.name||'beat'));b.disabled=!active||busy||capturing||mix.busy()||added||!!(importMode&&stemCount>=(importMode==='effect'?6:5));}
 }
 search.oninput=renderLibrary;

 function pauseBacking(){get('backing').pause()}
 function clearBacking(){backingId='';beatDuration=0;beatName='';beatBlob=null;restoredTakes=[];projectTakes.clear();pauseBacking();get('backing').removeAttribute('src');get('backing').hidden=true;if(backingUrl)url.revokeObjectURL(backingUrl);backingUrl=null;selectedTrack.textContent='No beat added';}
 function clearTakeViews(){for(let u of takeUrls.values())url.revokeObjectURL(u);takeUrls.clear();rendered.clear();get('takes').replaceChildren()}
 function option(label,value){let e=make('option',label);e.value=value;return e}
 function clear(){epoch++;active=false;arranger.reset();mastering?.reset();projects?.reset();focusMode='timeline';focusShell.hidden=true;arranger.host.hidden=false;busy=false;readOnlyBusy=false;resetMonitor();recordStarted=null;lastElapsed=0;activeStem=stemCount=0;stemCounters={};attemptedAutoSaves.clear();autoSaveScheduled=false;renderStems();clearBacking();clearTakeViews();mix.reset();get('assets').replaceChildren(option('No backing track',''));libraryRows=[];search.value='';importMode='';closePicker();addMenu.open=false;originals.open=false;settingsBody.hidden=true;gear.setAttribute('aria-expanded','false');rowsHost.replaceChildren();libraryButtons.clear();recorder.reset();paintProduction();status('')}
 const vault=createBoothVault({verify,mediaStore,onInvalidate:clear});
 function button(label,fn){let e=make('button',label);e.type='button';e.onclick=fn;return e}
 async function job(fn,readOnly=false){if(!active||busy||mix.busy())return;const token=epoch,ok=()=>active&&token===epoch;busy=true;readOnlyBusy=readOnly;update(recorder.view());try{await fn(ok)}catch(e){if(ok())status(e?.message||'Booth operation failed. Try again.')}finally{if(ok()){busy=false;readOnlyBusy=false;update(recorder.view());maybeAutoSave(recorder.view());}}}
 function update(v,syncMixer=true){paintConsole(v);const capturing=['recording','finishing'].includes(v.phase);
 get('mode').disabled=v.pending||!!v.stream||capturing;
 const blocked=!active||busy||mix.busy()||capturing||v.pending||v.takes.some(t=>!t.saved);
 for(const [n,b]of stemButtons){b.disabled=blocked;b.setAttribute('aria-pressed',String(n===activeStem));const count=v.takes.filter(t=>t.stemNumber===n).length;b.textContent=stemName(n)+(count?' · '+count:'');}
 addStem.disabled=blocked||stemCount>=5;importVocal.disabled=blocked||stemCount>=5;importEffect.disabled=blocked||stemCount>=6;addBeat.disabled=blocked;addSummary.setAttribute('aria-disabled',String(blocked));if(blocked)addMenu.open=false;originals.hidden=!v.takes.length;if(v.takes.some(t=>!t.saved)&&!capturing)originals.open=true;
 get('enable').disabled=!active||busy||mix.busy()||v.pending||!!v.stream||capturing||!devices()?.getUserMedia||!Recorder();
 get('release').disabled=!active||(!v.pending&&!v.stream&&!capturing);
 get('record').disabled=v.phase==='recording'?false:!active||busy||mix.busy()||v.pending||v.phase==='finishing'||!activeStem||activeStem>5||isImported(activeStem)||v.takes.some(t=>!t.saved)||!!(backingId&&!beatDuration)||!devices()?.getUserMedia||!Recorder();
 get('stop').disabled=v.phase!=='recording';get('load').disabled=busy||capturing||mix.busy();get('refresh').disabled=busy||capturing||mix.busy();
 syncLibraryButtons();if(syncMixer)mix.update();arranger.setEnabled(!blocked);paintProduction();if(!active)return;syncArrangement(v);const ids=new Set(v.takes.map(t=>t.id));
 for(let [id,row]of rendered){if(!ids.has(id)){row.remove();rendered.delete(id);url.revokeObjectURL(takeUrls.get(id));takeUrls.delete(id);}}
 for(let t of v.takes){let row=rendered.get(t.id);if(!row){row=make('article');const label=make('strong',(t.stemNumber?'Vocal '+t.stemNumber+' · Take '+t.takeNumber:'Dry vocal')+(t.partial?' · interrupted':'')),audio=make('audio');audio.controls=true;audio.preload='metadata';audio.onplay=()=>{arranger.halt();doc.getElementById('member-booth-mix-preview').pause();pauseBacking()};let u=url.createObjectURL(t.blob);takeUrls.set(t.id,u);audio.src=u;audio.onerror=()=>status('Preview unavailable. Keep original and download it if needed.');let actions=make('div');actions.className='member-booth-actions';let save=button('Save to Media',()=>job(async ok=>{const result=await vault.save(t);if(ok()){recorder.markSaved(t.id);status('Saved '+(t.stemNumber?'Vocal '+t.stemNumber:'dry vocal')+' to Media.');}}));let download=button('Download original',()=>job(async ok=>{let ticket=vault.ticket();await vault.checked(ticket);if(!ok())return;let a=make('a');a.href=takeUrls.get(t.id);a.download=captureName(t);doc.body.append(a);a.click();a.remove();status('Original download requested. Keep take until you confirm it.')}));let remove=button('Clear preview',()=>{let latest=recorder.view().takes.find(x=>x.id===t.id);if(latest&&(latest.saved||confirm('Discard this unsaved local recording?'))){recorder.clear(t.id);}});actions.append(save,download,remove);row.append(label,audio,actions);row._controls={save,download,remove};get('takes').append(row);rendered.set(t.id,row);}
 row._controls.save.disabled=busy||mix.busy()||t.saved||capturing;row._controls.save.textContent=t.saved?'Saved to Media':'Save to Media';row._controls.download.disabled=busy||mix.busy()||capturing;row._controls.remove.disabled=busy||mix.busy()||capturing;
 }
 }
 function maybeAutoSave(v){
  if(!active||busy||mix.busy()||autoSaveScheduled||!['ready','idle'].includes(v.phase))return;
  const t=v.takes.find(x=>!x.saved&&!attemptedAutoSaves.has(x.id));if(!t)return;
  const token=epoch;autoSaveScheduled=true;attemptedAutoSaves.add(t.id);
  queueMicrotask(()=>{if(!active||token!==epoch)return;autoSaveScheduled=false;
   return job(async ok=>{await vault.save(t);if(ok()){recorder.markSaved(t.id);status('Saved');originals.open=false;}});
  });
 }
 const recorder=createDryRecorder({devices,Recorder,keepReadyAfterTake:false,observe:v=>{if(v.phase==='idle'||v.phase==='finishing'){pauseBacking();audio.hidden=true;closePicker();}update(v);if(active)status(v.phase==='recording'?'':v.msg);maybeAutoSave(v)}});
 const mix=createBoothMixRoom({doc,verify,mediaStore,url,confirm,available:()=>active&&!busy&&!doc.hidden&&!recorder.view().stream&&!recorder.view().pending&&recorder.view().phase==='idle',changed:()=>update(recorder.view(),false),onAccessLost:()=>vault.reset(),pauseOther:()=>{arranger.halt();pauseBacking();for(let row of rendered.values())row.querySelector('audio')?.pause()}});
 async function list(ok){let rows=await vault.list();if(!ok())return;libraryRows=rows;const s=get('assets');s.replaceChildren(option('No backing track',''));for(let r of rows)s.append(option(r.name,r.id));s.value=backingId;if(backingId&&!rows.some(r=>r.id===backingId)){const preserved=new Map([...projectTakes].filter(([,t])=>t?.sourceKind));clearBacking();projectTakes=preserved;}renderLibrary();status('');}
 async function loadBacking(id,ok){
  if(!id||['recording','finishing'].includes(recorder.view().phase))return;
  // Verify the owner and actual local file before replacing a currently
  // usable track. Do not upload, attach, duplicate or start playback.
  const item=await vault.read(id);const saved=await vault.listTakes(id);if(!ok())return;
  const preserved=new Map([...projectTakes].filter(([,t])=>t?.sourceKind));const nextUrl=url.createObjectURL(item.blob);clearBacking();projectTakes=preserved;
  backingId=item.id;backingUrl=nextUrl;beatName=item.name;beatBlob=item.blob;restoredTakes=saved;for(const t of saved){stemCount=Math.max(stemCount,t.stemNumber);stemCounters[t.stemNumber]=Math.max(stemCounters[t.stemNumber]||0,t.takeNumber);}if(stemCount&&!activeStem)activeStem=1;renderStems();select.value=backingId;
  const a=get('backing');a.hidden=true;a.preload='metadata';a.src=backingUrl;
  a.onloadedmetadata=()=>{if(!active||backingId!==item.id||a.src!==backingUrl)return;const d=a.duration;beatDuration=Number.isFinite(d)&&d>0?d:0;selectedTrack.textContent='Backing track: '+beatName+(beatDuration?' · '+formatTime(beatDuration):' · duration unavailable');update(recorder.view());};
  a.onerror=()=>{if(active&&backingId===item.id){beatDuration=0;update(recorder.view());status('This browser cannot play that beat. Choose another.');}};
  a.onended=()=>{if(active&&backingId===item.id&&recorder.view().phase==='recording')recorder.stop();};
  selectedTrack.textContent='Backing track: '+item.name;
  const mixBacking=get('mix-backing');
  if(!get('mix-result').hidden){/* Preserve any unsaved rendered mix. */}
  else if(Array.from(mixBacking.options||[]).some(o=>o.value===item.id))mixBacking.value=item.id;
  syncLibraryButtons();closePicker();addSummary.focus?.();status('');
 }
 get('refresh').onclick=()=>job(list,true);
 get('load').onclick=()=>job(ok=>loadBacking(select.value,ok));
 // Verify same member immediately before user-authorized microphone request.
 get('enable').onclick=()=>job(async ok=>{const t=vault.ticket();await vault.checked(t);if(!ok()||doc.hidden)return;mix.suspend();await recorder.enable(get('mode').value,'',()=>{try{vault.current(t);return ok()&&!doc.hidden}catch{return false}})});
 get('release').onclick=()=>{epoch++;busy=false;readOnlyBusy=false;recorder.suspend();pauseBacking();if(active)void mix.refresh(backingId);};
 get('record').onclick=()=>{if(recorder.view().phase==='recording'){recorder.stop();return;}if(!activeStem||activeStem>5||isImported(activeStem))return;return job(async ok=>{
  if(!recorder.view().stream){const t=vault.ticket();await vault.checked(t);if(!ok()||doc.hidden)return;mix.suspend();await recorder.enable(get('mode').value,'',()=>{try{vault.current(t);return ok()&&!doc.hidden}catch{return false}});if(!ok()||recorder.view().phase!=='ready')return;}
  let identity=await vault.newCapture();if(!ok()||doc.hidden)return;const stem=activeStem;identity={...identity,stemNumber:stem,takeNumber:(stemCounters[stem]||0)+1,backingId,beatDurationMs:Math.round(beatDuration*1000)};
  const selected=backingId,track=get('backing');pauseBacking();
  if(selected)try{track.currentTime=0;}catch{}
  if(selected&&!beatDuration){status('Wait for the beat duration to load.');return;}
  // End with backing playback; a small wall-time guard covers an interrupted player.
  if(!recorder.start(identity,{durationMs:selected?Math.ceil(beatDuration*1000)+1500:120000}))return;projectTakes.delete(stem);stemCounters[stem]=identity.takeNumber;
  if(selected){try{await track.play();if(!ok()||recorder.view().phase!=='recording'||backingId!==selected){pauseBacking();return;}status('');}catch{if(ok()&&recorder.view().phase==='recording'){beatLane.hidden=false;track.hidden=false;status('Tap play on the beat to hear it.');}}}
 });};
 get('stop').onclick=()=>recorder.stop();get('backing').onplay=()=>{arranger.halt();if(!active){pauseBacking();return;}doc.getElementById('member-booth-mix-preview').pause();};
 async function createPrivateSession({name='Digital Dawn — Booth production rehearsal',backing='',tracks}={}){
  if(!focusAvailable()||!projects.canLeave()||!mastering.canLeave())throw Error('Finish the current Booth action first.');
  if(!Array.isArray(tracks)||tracks.length<1||tracks.length>6||tracks.slice(0,6).some((t,i)=>!t||typeof t.id!=='string'||!t.id||!['imported-vocal','effect'].includes(t.sourceKind)||(i===5&&t.sourceKind!=='effect')))throw Error('Choose up to five source layers plus a sixth imported effect.');
  const ids=[...tracks.map(t=>t.id),...(backing?[backing]:[])];if(new Set(ids).size!==ids.length)throw Error('Choose separate originals for each layer.');
  const rows=[...(backing?[{key:'beat',id:backing}]:[]),...tracks.map((t,i)=>({key:'vocal'+(i+1),id:t.id,sourceKind:t.sourceKind,volume:typeof t.volume==='number'?t.volume:.7,settings:t.settings||{}}))];
  const token=epoch;
  await restoreProject({backingId:backing,stemCount:tracks.length,activeStem:1,trackSettings:rows});
  if(epoch!==token||!active)throw Error('Member access changed.');
  await showFocus('projects');
  if(epoch!==token||!active)throw Error('Member access changed.');
  const saved=await projects.saveNamed(name);if(!saved)throw Error('The session is loaded, but local save was not confirmed.');
  return {saved:true,name,backingId:backing,tracks:arranger.snapshot().filter(t=>t.key!=='beat')};
 }
 function suspend(){arranger.halt();mastering?.suspend();projects?.suspend();epoch++;busy=false;readOnlyBusy=false;mix.suspend();recorder.suspend();pauseBacking();for(let row of rendered.values())row.querySelector('audio')?.pause()}
 function canLeave(){let v=recorder.view();return (!busy||readOnlyBusy)&&!v.pending&&!['recording','finishing'].includes(v.phase)&&!v.takes.some(t=>!t.saved)&&mix.canLeave()&&mastering.canLeave()&&projects.canLeave()}
 return {createPrivateSession,bind(account){let allowed=vault.bind(account);mix.bind(account);return allowed},reset:vault.reset,canLeave,suspend,resume(){update(recorder.view())},close:clear,async open(){if(active)return;active=true;const token=epoch;update(recorder.view());await job(list,true);if(active&&token===epoch)await mix.open(backingId)}};
}
