/* Synchronous device-local working checkpoints. Never a saved revision or approval. */
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const prefix='merswel.member.workspace.work.v1:';
const projectId=id=>id===null||(typeof id==='string'&&id.trim()===id&&id.length>0&&id.length<=140);
const field=(v,max)=>{if(typeof v!=='string'||[...v].length>max)throw Error('Working draft field exceeds its limit.');return v;};
export function workingFields(data){
 const {name,brief,criteria,targetDate,status,assetIds}=data;
 if(!['planned','active','completed','archived'].includes(status)||!Array.isArray(assetIds)||assetIds.length>1000||assetIds.some(id=>id===null||!projectId(id))||new Set(assetIds).size!==assetIds.length)throw Error('Invalid working draft selection.');
 return {name:field(name,140),brief:field(brief,3000),criteria:field(criteria,3000),targetDate:field(targetDate,10),status,assetIds:[...assetIds]};
}
export function workingStore(storage){
 const local=()=>storage??globalThis.localStorage;
 const ownerKey=(owner,id)=>{if(!uuid.test(owner)||!uuid.test(id))throw Error('Verified draft owner required.');return prefix+owner+':'+id;};
 function check(owner,record){if(!record||!uuid.test(record.id)||!projectId(record.projectId)||!Number.isSafeInteger(record.base)||record.base<0||(!record.projectId&&record.base!==0)||!Number.isSafeInteger(record.version)||record.version<1||typeof record.updatedAt!=='string'||!Number.isFinite(Date.parse(record.updatedAt)))throw Error('Invalid working checkpoint.');return {id:record.id,projectId:record.projectId,base:record.base,version:record.version,updatedAt:record.updatedAt,data:workingFields(record.data)};}
 function get(owner,id){const raw=local().getItem(ownerKey(owner,id));return raw?check(owner,JSON.parse(raw)):null;}
 return {get,list(owner){if(!uuid.test(owner))throw Error('Verified draft owner required.');const records=[];for(let i=0;i<local().length;i++){const key=local().key(i);if(!key?.startsWith(prefix+owner+':'))continue;const id=key.slice((prefix+owner+':').length);try{const r=get(owner,id);if(r&&r.id===id)records.push(r);}catch{}}return records.sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt));},
 put(owner,r,expected){const old=get(owner,r.id);if((old?.version??0)!==expected)throw Error('Working checkpoint changed in another window.');const next=check(owner,{...r,version:expected+1});local().setItem(ownerKey(owner,r.id),JSON.stringify(next));return next;},
 remove(owner,id,expected){const old=get(owner,id);if(!old)return false;if(old.version!==expected)throw Error('Working checkpoint changed in another window; it was kept.');local().removeItem(ownerKey(owner,id));return true;}};
}
