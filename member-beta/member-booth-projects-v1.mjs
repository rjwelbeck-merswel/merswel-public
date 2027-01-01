const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ownerOf=a=>a?.view==='member-home'&&UUID.test(a.userId||'')&&['member','founder'].includes(a.memberRole)?a.userId:null;
const prefix='merswel.booth.projects.v1.';
const safeId=v=>typeof v==='string'&&v.length<=180&&/^[a-zA-Z0-9_.:-]*$/.test(v)?v:'';
const safeText=(v,max)=>typeof v==='string'?v.trim().slice(0,max):'';
const num=(v,lo,hi,fallback)=>Number.isFinite(v)?Math.min(hi,Math.max(lo,v)):fallback;
const trackKey=k=>k==='beat'||/^vocal[1-6]$/.test(k);
export function cleanProjectSnapshot(s){
 if(!s||typeof s!=='object')throw Error('No arrangement to save.');
 const requestedRows=Array.isArray(s.trackSettings)?s.trackSettings:Object.entries(s.trackSettings||{}).map(([key,v])=>({key,...v}));
 const hasExtraEffect=requestedRows.some(t=>t?.key==='vocal6'&&t.sourceKind==='effect'&&safeId(t.id));
 const stemCount=Math.round(num(s.stemCount,0,hasExtraEffect?6:5,0)),activeStem=Math.round(num(s.activeStem,0,stemCount,0));
 const backingId=safeId(s.backingId);
 if(s.backingId&&!backingId)throw Error('Invalid backing media reference.');
 const array=Array.isArray(s.trackSettings), rows=array?s.trackSettings.map(t=>[t?.key,t]):Object.entries(s.trackSettings||{});
 const trackSettings=array?[]:{},seen=new Set();
 for(const [key,t] of rows){
  if(!trackKey(key)||seen.has(key)||!t||typeof t!=='object'||(key==='vocal6'&&(!hasExtraEffect||stemCount!==6||t.sourceKind!=='effect')))continue;seen.add(key);
  const id=safeId(t.id);if(t.id&&!id)throw Error('Invalid track media reference.');
  const f=t.settings||{};
  const settings={trimStart:num(f.trimStart,0,900,0),trimEnd:f.trimEnd==null?null:num(f.trimEnd,0,900,null),offset:num(f.offset,-30,30,0),fadeIn:num(f.fadeIn,0,10,0),fadeOut:num(f.fadeOut,0,10,0),highpass:num(f.highpass,0,250,0),presence:num(f.presence,-12,12,0),compression:num(f.compression,0,1,0),reverb:num(f.reverb,0,.45,0)};
  if(settings.trimEnd!==null&&settings.trimEnd<settings.trimStart)settings.trimEnd=settings.trimStart;
  const track={id,volume:num(t.volume,0,1,key==='beat'?.68:.7),mute:t.mute===true,solo:t.solo===true,settings};
  if(t.sourceKind!==undefined){
   if(!id||key==='beat'||!['imported-vocal','effect'].includes(t.sourceKind))throw Error('Invalid imported track reference.');
   track.sourceKind=t.sourceKind;
  }
  if(array)trackSettings.push({key,...track});else trackSettings[key]=track;
 }
 return {backingId,trackSettings,stemCount,activeStem};
}
const releaseDefaults=()=>({title:'',artist:'',genre:'',credits:'',description:'',visibility:'private',explicit:false,rights:false});
export function cleanReleaseDraft(r){
 const d=releaseDefaults();if(!r||typeof r!=='object')return d;
 for(const [k,n] of Object.entries({title:120,artist:120,genre:80,credits:500,description:1000}))d[k]=safeText(r[k],n);
 d.visibility=['private','unlisted','public'].includes(r.visibility)?r.visibility:'private';d.explicit=r.explicit===true;d.rights=r.rights===true;return d;
}
const initial=()=>({owner:'',revision:0,projects:[],release:releaseDefaults()});
export function readBoothProjects(storage,owner){
 if(!UUID.test(owner||''))throw Error('Verify your member account first.');
 let raw;
 try{raw=storage.getItem(prefix+owner);}catch{throw Error('Device storage unavailable.');}
 if(raw==null)return {...initial(),owner};
 try{
  const x=JSON.parse(raw);if(x.owner!==owner||!Array.isArray(x.projects)||!Number.isSafeInteger(x.revision)||x.revision<0)throw Error();
  const projects=x.projects.slice(0,30).map(p=>{
   if(!safeId(p.id)||!Array.isArray(p.revisions)||!p.revisions.length)throw Error();
   return {id:p.id,name:safeText(p.name,80)||'Untitled project',revisions:p.revisions.slice(-30).map((r,i)=>({number:Math.floor(num(r.number,1,1e9,i+1)),at:safeText(r.at,40),snapshot:cleanProjectSnapshot(r.snapshot)}))};
  });
  return {owner,revision:x.revision,projects,release:cleanReleaseDraft(x.release)};
 }catch{throw Error('Saved projects could not be read. Nothing was overwritten.');}
}
export function writeBoothProjects(storage,owner,record,base){
 const prior=readBoothProjects(storage,owner);
 if(prior.revision!==base)throw Error('Projects changed in another tab. Reopen to refresh.');
 if(record.owner!==owner)throw Error('Account changed. Reopen Projects.');
 const next={...record,revision:base+1};
 try{storage.setItem(prefix+owner,JSON.stringify(next));}catch{throw Error('Unable to save on this device. Your previous save is unchanged.');}
 return next;
}
export function createBoothProjects({doc,make,verify,report,getSnapshot,restoreSnapshot,getMix,storage=null,url=URL,available=()=>true}){
 // Access localStorage lazily: blocked storage must never prevent Booth from opening.
 const store=()=>storage??globalThis.localStorage;
 let owner='',record=initial(),generation=0,busy=false,opening=false,dirty=false,activeProject='',mixURL='',coverURL='';
 const host=make('section');host.className='member-booth-projects';host.setAttribute('aria-label','Booth projects and release review');
 const nav=make('div');nav.className='member-booth-project-nav';
 const button=(label,fn)=>{const b=make('button',label);b.type='button';b.onclick=fn;return b};
 const projectTab=button('Projects',()=>open('projects'));
 const releaseTab=button('Release review',()=>open('release'));
 const closeTab=button('Close',()=>{if(!canLeave()){report('Save or discard the release draft before closing.');return;}reset();});
 nav.append(projectTab,releaseTab,closeTab);
 const projectPanel=make('section'),releasePanel=make('section');projectPanel.className='member-booth-project-panel';releasePanel.className='member-booth-release-panel';projectPanel.hidden=releasePanel.hidden=true;closeTab.hidden=true;
 const notice=make('p','Saved on this device only. Cloud sync is not connected.');notice.className='member-booth-project-status';
 const pName=make('input');pName.type='text';pName.maxLength=80;pName.placeholder='Project name';pName.setAttribute('aria-label','Project name');
 const pList=make('div');pList.className='member-booth-project-list';
 const save=button('Save revision',()=>run(saveRevision)),saveNew=button('Save as new',()=>run(saveProject)),refresh=button('Refresh projects',()=>open('projects'));
 const projectActions=make('div');projectActions.append(saveNew,save,refresh);
 projectPanel.append(make('h3','Projects'),notice,pName,projectActions,pList);
 const releaseNotice=make('p','Release draft on this device. Not uploaded, published, or shared.');releaseNotice.className='member-booth-release-status';
 const fields={};
 function field(key,label,tag='input',limit=120){const wrap=make('label',label);const input=make(tag);input.maxLength=limit;input.setAttribute('aria-label',label);fields[key]=input;wrap.append(input);releasePanel.append(wrap);return input}
 releasePanel.append(make('h3','Release review'),releaseNotice);
 field('title','Song title');field('artist','Artist');field('genre','Genre','input',80);field('credits','Credits','textarea',500);field('description','Description','textarea',1000);
 const visibility=field('visibility','Intended visibility','select');for(const v of ['private','unlisted','public']){const opt=make('option',v);opt.value=v;visibility.append(opt);}
 field('explicit','Explicit content').type='checkbox';
 field('rights','I own or have permission to use the beat, vocals and artwork.').type='checkbox';
 const cover=field('cover','Optional cover preview (device only)');cover.type='file';cover.accept='image/jpeg,image/png,image/webp';
 const image=make('img');image.alt='Selected cover preview';image.hidden=true;
 const player=make('audio');player.controls=true;player.hidden=true;
 const releaseActions=make('div');const saveDraft=button('Save draft',()=>run(saveRelease)),preview=button('Preview mix',()=>run(reviewMix)),download=button('Export final WAV',()=>run(exportMix)),discard=button('Discard unsaved changes',()=>{populateRelease(record.release);dirty=false;clearPreview();paint()});releaseActions.append(saveDraft,preview,download,discard);
 releasePanel.append(image,player,releaseActions);
 host.append(nav,projectPanel,releasePanel);
 function revoke(u){if(u)try{url.revokeObjectURL(u)}catch{}}
 function clearPreview(){try{player.pause();player.removeAttribute('src');}catch{}revoke(mixURL);mixURL='';player.hidden=true;}
 function clearCover(){revoke(coverURL);coverURL='';image.hidden=true;image.removeAttribute?.('src');cover.value='';}
 function collectRelease(){const raw={};for(const k of ['title','artist','genre','credits','description','visibility'])raw[k]=fields[k].value;for(const k of ['explicit','rights'])raw[k]=fields[k].checked;return cleanReleaseDraft(raw)}
 function populateRelease(d){for(const k of ['title','artist','genre','credits','description','visibility'])fields[k].value=d[k];for(const k of ['explicit','rights'])fields[k].checked=d[k];}
 for(const [key,input] of Object.entries(fields))if(key!=='cover'){input.oninput=input.onchange=()=>{dirty=true;paint();}}
 cover.onchange=()=>{const file=cover.files?.[0];return run(async(t,user)=>{clearCover();if(!file)return false;if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>10*1024*1024){report('Choose a JPEG, PNG or WebP cover under 10 MB.');return false;}await check(t,user);coverURL=url.createObjectURL(file);image.src=coverURL;image.hidden=false;return true;});};
 let selectedView='';
 function paint(){
  projectTab.setAttribute('aria-pressed',String(selectedView==='projects'));releaseTab.setAttribute('aria-pressed',String(selectedView==='release'));closeTab.hidden=!selectedView;
  projectPanel.hidden=selectedView!=='projects'||!owner;releasePanel.hidden=selectedView!=='release'||!owner;
  const locked=!owner||busy||!available();
  save.disabled=locked||!activeProject;saveNew.disabled=locked;refresh.disabled=busy;saveDraft.disabled=locked;preview.disabled=locked;download.disabled=locked||!fields.rights.checked;discard.disabled=locked||!dirty;
  for(const input of Object.values(fields))input.disabled=locked;
 }
 function reset(){generation++;busy=false;opening=false;dirty=false;activeProject='';record=initial();owner='';selectedView='';pName.value='';pList.replaceChildren();populateRelease(releaseDefaults());clearCover();clearPreview();paint();}
 function suspend(){generation++;busy=false;opening=false;clearCover();clearPreview();paint();}
 function canLeave(){return (!busy||opening)&&!dirty}
 async function check(t,expected){const a=await verify();if(t!==generation)throw Error('Access changed.');const id=ownerOf(a);if(!id||id!==expected){reset();report('Account changed. Reopen Projects.');throw Error('Account changed. Reopen Projects.');}if(!available())throw Error('Finish the current Booth action first.');return id}
 async function open(view='projects'){
  if(!['projects','release'].includes(view)||!available())return false;
  if(busy)return false;
  if(dirty&&selectedView!==view){report('Save or discard the release draft before switching views.');return false;}
  const token=++generation;busy=true;opening=true;paint();
  try{
   const a=await verify();if(token!==generation)return false;
   const id=ownerOf(a);if(!id){reset();report('Verify your member account first.');return false;}
   if(owner!==id){clearCover();clearPreview();dirty=false;activeProject='';pName.value='';pList.replaceChildren();}
   owner=id;record=readBoothProjects(store(),owner);if(!dirty)populateRelease(record.release);
   if(selectedView!==view)clearPreview();selectedView=view;drawProjects();return true;
  }catch(e){if(token===generation){reset();report(e.message||'Projects unavailable.');}return false;}finally{if(token===generation){busy=false;opening=false;paint();}}
 }
 async function run(operation){
  if(busy||!owner||!available())return false;
  const t=generation,user=owner;busy=true;paint();
  try{await check(t,user);return await operation(t,user);}
  catch(e){if(t===generation)report(e.message||'Unable to complete this local action.');return false;}
  finally{if(t===generation){busy=false;paint();}}
 }
 function persist(t,user,next){if(t!==generation||owner!==user)throw Error('Access changed.');record=writeBoothProjects(store(),user,next,record.revision);return true;}
 function drawProjects(){
  pList.replaceChildren();
  if(!record.projects.length)pList.append(make('p','No saved projects.'));
  for(const p of record.projects){
   const card=make('section');card.className='member-booth-project-card';
   card.append(make('strong',p.name));
   const latest=p.revisions.at(-1);
   card.append(make('p','Revision '+latest.number+' · device only'));
   const reopen=button('Reopen '+p.name,()=>run((t,u)=>reopenRevision(t,u,p.id,latest.number)));card.append(reopen);
   if(p.revisions.length>1){const details=make('details');details.append(make('summary','Revisions'));for(const r of [...p.revisions].reverse())details.append(button('Revision '+r.number,()=>run((t,u)=>reopenRevision(t,u,p.id,r.number))));card.append(details);}
   pList.append(card);
  }
 }
 async function saveProject(t,user){
  const name=safeText(pName.value,80);if(!name)throw Error('Enter a project name.');
  if(record.projects.length>=30)throw Error('Local project limit reached (30).');
  const snapshot=cleanProjectSnapshot(getSnapshot());await check(t,user);
  const id=globalThis.crypto.randomUUID();const p={id,name,revisions:[{number:1,at:new Date().toISOString(),snapshot}]};
  persist(t,user,{...record,projects:[...record.projects,p]});activeProject=id;drawProjects();report('Project saved locally. Audio remains in Media.');return true;
 }
 async function saveRevision(t,user){
  const p=record.projects.find(x=>x.id===activeProject);if(!p)throw Error('Reopen an existing project first.');
  const snapshot=cleanProjectSnapshot(getSnapshot()),name=safeText(pName.value,80)||p.name,number=p.revisions.at(-1).number+1;await check(t,user);
  const next={...p,name,revisions:[...p.revisions,{number,at:new Date().toISOString(),snapshot}].slice(-30)};
  persist(t,user,{...record,projects:record.projects.map(x=>x.id===p.id?next:x)});drawProjects();report('Revision '+number+' saved locally.');return true;
 }
 async function reopenRevision(t,user,id,revision){
  const p=record.projects.find(x=>x.id===id),r=p?.revisions.find(x=>x.number===revision);if(!r)throw Error('Revision unavailable.');
  const ok=await restoreSnapshot(cleanProjectSnapshot(r.snapshot));await check(t,user);
  if(ok===false)throw Error('Cannot reopen: original audio may be missing on this device.');
  pName.value=p.name;activeProject=p.id;report('Opened '+p.name+' · revision '+r.number+'.');return true;
 }
 async function saveRelease(t,user){
  const release=collectRelease();await check(t,user);
  persist(t,user,{...record,release});dirty=false;report('Release draft saved on this device. Nothing published.');return true;
 }
 async function checkedMix(t,user){
  const mix=await getMix();await check(t,user);if(!(mix?.blob instanceof Blob)||!mix.blob.size||!['audio/wav','audio/wave','audio/x-wav'].includes(mix.blob.type))throw Error('Render a current owned WAV mix first.');
  return mix.blob;
 }
 async function reviewMix(t,user){const blob=await checkedMix(t,user);clearPreview();mixURL=url.createObjectURL(blob);player.src=mixURL;player.hidden=false;report('Mix loaded for local review. Press Play to listen.');return true;}
 async function exportMix(t,user){
  const draft=collectRelease();if(!draft.title||!draft.artist||!draft.rights)throw Error('Enter a title and artist and confirm rights before export.');
  const blob=await checkedMix(t,user);const current=collectRelease();if(!current.rights||current.title!==draft.title||current.artist!==draft.artist)throw Error('Review changed. Confirm export again.');
  const href=url.createObjectURL(blob),a=make('a');a.href=href;a.download=(draft.title.replace(/[^a-z0-9_-]+/gi,'-').replace(/^-+|-+$/g,'')||'Booth-Mix')+'.wav';doc.body.append(a);try{a.click()}finally{a.remove();setTimeout(()=>revoke(href),30000).unref?.()}report('WAV download requested. Nothing published.');return true;
 }
 paint();
 return {host,reset,canLeave,suspend,open,async saveNamed(name){if(!await open('projects'))return false;pName.value=name;return run(saveProject);}};
}
