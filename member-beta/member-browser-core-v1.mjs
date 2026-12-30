// Canonical member tab-only link helper. No external network access, proxy or scraping.
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ownerOf=a=>a?.view==='member-home'&&UUID.test(a.userId||'')&&['member','founder'].includes(a.memberRole)?a.userId.toLowerCase():null;
export const BROWSER_KEY_PREFIX='merswel.member.browser.tab.v1:';
const stale=()=>Object.assign(Error('Account access changed. Reopen Browser from your verified Home.'),{code:'ACCOUNT_CHANGED'});
export function keyForOwner(owner){if(typeof owner!=='string'||!UUID.test(owner))throw stale();return BROWSER_KEY_PREFIX+owner.toLowerCase();}
export const ADDRESS_LIMIT=2048,LIST_LIMIT=30;
const own=(value,key)=>!!value&&typeof value==='object'&&Object.hasOwn(value,key);
export function prepareAddress(input){
 if(typeof input!=='string'||/[\p{Cc}\u200e\u200f\u202a-\u202e\u2066-\u2069]/u.test(input))return null;
 const raw=input.trim();
 if(!raw||raw.length>ADDRESS_LIMIT||/[\p{White_Space}\p{Cc}\u200e\u200f\u202a-\u202e\u2066-\u2069\\]/u.test(raw))return null;
 // Require a complete HTTPS authority, or a plain host/path shorthand. No
 // protocol-relative, malformed scheme, relative, or userinfo forms.
 if(/^[/?#]/.test(raw))return null;
 let full;
 if(/^https:\/\//i.test(raw))full=raw;
 else{
  if(/^[a-z][a-z0-9+.-]*:/i.test(raw)&&!/^([a-z0-9.-]+):\d+(?:[/?#]|$)/i.test(raw))return null;
  full='https://'+raw;
 }
 const authority=full.slice(full.indexOf('//')+2).split(/[/?#]/,1)[0];
 if(!authority||authority.includes('@')||authority.includes('%'))return null;
 try{
  const url=new URL(full);
  if(url.protocol!=='https:'||url.username||url.password||!url.hostname||url.href.length>ADDRESS_LIMIT)return null;
  // Reject single-word search queries and browser-normalized numeric aliases.
  // Explicit valid literal IP addresses remain links, not requests by this app.
  const host=url.hostname,typedHost=authority.startsWith('[')?authority.slice(0,authority.indexOf(']')+1):authority.split(':')[0];
  if(!host.startsWith('[')&&!host.includes('.'))return null;
  if(/^\d+\.\d+\.\d+\.\d+$/.test(host)&&typedHost!==host)return null;
  return Object.freeze({href:url.href,authority:url.host,hasQueryOrFragment:!!(url.search||url.hash)});
 }catch{return null;}
}
const normalizedList=list=>{
 if(!Array.isArray(list))return [];
 const result=[];
 // Bound hydration work as well as output; never blindly render stored objects.
 for(const raw of list.slice(0,LIST_LIMIT*4)){
  const address=prepareAddress(raw)?.href;
  if(address&&!result.includes(address))result.push(address);
  if(result.length===LIST_LIMIT)break;
 }
 return result;
};

export function normalizeLists(value){
 return {history:normalizedList(own(value,'history')?value.history:[]),bookmarks:normalizedList(own(value,'bookmarks')?value.bookmarks:[])};
}
export function loadLists(storage,owner){
 const key=keyForOwner(owner);
 try{return {lists:normalizeLists(JSON.parse(storage.getItem(key)||'null')),stored:true};}
 catch{return {lists:normalizeLists(null),stored:false};}
}
export function persistLists(storage,owner,lists){
 const key=keyForOwner(owner);
 try{storage.setItem(key,JSON.stringify(normalizeLists(lists)));return true}catch{return false}
}
export function clearLists(storage,owner){
 const key=keyForOwner(owner);
 try{storage.removeItem(key);return storage.getItem(key)===null;}catch{return false}
}
export function addList(lists,key,address){
 const href=prepareAddress(address)?.href;
 if(!href||!['history','bookmarks'].includes(key))return null;
 const normalized=normalizeLists(lists);return {...normalized,[key]:[href,...normalized[key].filter(x=>x!==href)].slice(0,LIST_LIMIT)};
}
export function removeList(lists,key,address){
 if(!['history','bookmarks'].includes(key))return null;
 const normalized=normalizeLists(lists);return {...normalized,[key]:normalized[key].filter(x=>x!==address)};
}
export function createBrowserVault({verify,storage,onInvalidate=()=>{}}){
 if(typeof verify!=='function')throw Error('Browser workspace requires verified member context.');
 let owner=null,generation=0;
 function bind(account){const next=ownerOf(account);if(next!==owner){owner=next;generation++;onInvalidate();}return !!owner;}
 function reset({clearOwner=false}={}){const previous=owner;owner=null;generation++;onInvalidate();return previous&&clearOwner?clearLists(storage,previous):true;}
 function ticket(){if(!owner)throw stale();return {owner,generation}}
 function current(t){if(!owner||owner!==t?.owner||generation!==t?.generation)throw stale();return true;}
 async function checked(t){current(t);let a;try{a=await verify()}catch{current(t);reset();throw stale()}current(t);if(ownerOf(a)!==t.owner){reset();throw stale()}return t}
 return {bind,reset,ticket,current,checked,
 async load(){const t=ticket();await checked(t);return loadLists(storage,t.owner)},
 async save(lists){const t=ticket();await checked(t);return persistLists(storage,t.owner,lists)},
 async clear(){const t=ticket();await checked(t);return clearLists(storage,t.owner)}
 };
}
