/* Bounded, device-local working metadata only. No media bytes, credentials or cloud state. */
const PREFIX='merswel.member.studio.working.v1:';
const ID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const COLOR=/^#[0-9a-f]{6}$/i;
const FORMATS=new Set(['square','portrait','landscape','story']);
const valid=(value,label)=>{if(typeof value!=='string'||!ID.test(value))throw Error('Invalid '+label+'.');return value.toLowerCase()};
const bounded=(value,max,name)=>{if(typeof value!=='string'||value.length>max||/[\u0000-\u001f\u007f]/.test(value))throw Error(name+' is invalid or too long.');return value};
// Permit temporarily empty text/spacing while typing; strict final save still uses checkedDesign.
export function checkedWorkingDesign(raw){
 if(!raw||typeof raw!=='object'||!FORMATS.has(raw.format)||!COLOR.test(raw.background||'')||!COLOR.test(raw.foreground||''))throw Error('Invalid working design format or colors.');
 return {title:bounded(raw.title,80,'Title'),headline:bounded(raw.headline,100,'Headline'),subtext:bounded(raw.subtext,200,'Subtext'),format:raw.format,background:raw.background.toLowerCase(),foreground:raw.foreground.toLowerCase(),imageId:raw.imageId?valid(raw.imageId,'image ID'):null};
}
export function checkedWorkingRecord(raw,{owner,allowUnstored=false}={}){
 if(!raw||typeof raw!=='object'||!Number.isSafeInteger(raw.baseRevision)||raw.baseRevision<0||raw.baseRevision>200||typeof raw.updatedAt!=='string'||!Number.isFinite(Date.parse(raw.updatedAt)))throw Error('Invalid working checkpoint revision or time.');
 const scope=valid(raw.owner,'owner ID');if(owner&&valid(owner,'owner ID')!==scope)throw Error('Working checkpoint belongs to another account.');
 return {owner:scope,projectId:valid(raw.projectId,'project ID'),baseRevision:raw.baseRevision,workId:valid(raw.workId,'working ID'),writeId:allowUnstored&&!raw.writeId?null:valid(raw.writeId,'checkpoint token'),updatedAt:raw.updatedAt,design:checkedWorkingDesign(raw.design)};
}
const unavailable=()=>Error('Working draft storage is unavailable. Save the project before leaving.');
const conflict=()=>Object.assign(Error('Another tab changed this working copy. Your current edits are still here; save as new or reopen its saved draft.'),{code:'WORK_CONFLICT'});
const key=(owner,workId)=>PREFIX+valid(owner,'owner ID')+':'+valid(workId,'working ID');
export function createWorkingCheckpointStore({storage}={}){
 function available(){if(!storage||typeof storage.getItem!=='function'||typeof storage.setItem!=='function'||typeof storage.removeItem!=='function')throw unavailable();}
 function read(owner,workId){available();const value=storage.getItem(key(owner,workId));if(value===null)return null;return checkedWorkingRecord(JSON.parse(value),{owner})}
 function list(owner){available();const scope=valid(owner,'owner ID'),prefix=PREFIX+scope+':',records=[];let corrupt=0;
  for(let i=0;i<storage.length;i++){const k=storage.key(i);if(!k?.startsWith(prefix))continue;try{const record=checkedWorkingRecord(JSON.parse(storage.getItem(k)),{owner:scope});if(key(scope,record.workId)!==k)throw Error('Checkpoint key mismatch');records.push(record)}catch{corrupt++}}
  records.sort((x,y)=>y.updatedAt.localeCompare(x.updatedAt));return {records,corrupt};
 }
 function put(raw,expectedWriteId=null){available();const record=checkedWorkingRecord(raw),previous=read(record.owner,record.workId);
  if(previous&&(previous.projectId!==record.projectId||previous.baseRevision!==record.baseRevision||previous.writeId!==expectedWriteId))throw conflict();
  if(!previous&&expectedWriteId)throw conflict();if(!previous&&list(record.owner).records.length>=100)throw Error('Working draft limit reached. Save or discard an older working draft before continuing.');const k=key(record.owner,record.workId),serialized=JSON.stringify(record);storage.setItem(k,serialized);if(storage.getItem(k)!==serialized)throw conflict();return record;
 }
 function remove(owner,projectId,workId,expectedWriteId){available();const existing=read(owner,workId);if(!existing)return true;if(existing.projectId!==valid(projectId,'project ID')||existing.writeId!==expectedWriteId)return false;storage.removeItem(key(owner,workId));return storage.getItem(key(owner,workId))===null;}
 return {list,put,remove,read};
}
