const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function recoverDraft(storage,key){
 try{const v=JSON.parse(storage.getItem(key));return v&&typeof v.title==='string'&&typeof v.body==='string'?{title:v.title.slice(0,100),body:v.body.slice(0,2000)}:null;}catch{return null;}
}
export function writeRecovery(storage,key,value){
 try{storage.setItem(key,JSON.stringify(value));return true;}catch{return false;}
}
export function clearRecovery(storage,key){
 try{storage.removeItem(key);}catch{}
}
export const shouldHoldStudio=phase=>phase==='recording'||phase==='finishing';
export function renderExport(title,body,template){
 const bg=template==='portfolio'?'#23182b':template==='blank'?'#151519':'#251b1d';
 return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(title)+'</title><style>body{margin:0;background:'+bg+';color:#fff5ea;font:1rem/1.65 system-ui,sans-serif}main{max-width:52rem;margin:auto;padding:clamp(1rem,7vw,5rem)}h1{font-size:clamp(2rem,8vw,4.5rem);line-height:1.04;overflow-wrap:anywhere}p{white-space:pre-wrap;overflow-wrap:anywhere}</style></head><body><main><h1>'+esc(title)+'</h1><p>'+esc(body)+'</p></main></body></html>';
}
