// Route selection only. No token reading, member role decisions or auth bypass.
export const LIVE_APPS=Object.freeze({compbine:'compbine',workspace:'workspace',browser:'browser',booth:'booth',camera:'camera',studio:'studio-hub',media:'media',resume:'resume',crm:'crm',finance:'finance'});
export const ACCOUNT_TABS=Object.freeze(['profile','search','settings']);
export const appAvailable=id=>Object.hasOwn(LIVE_APPS,id)||ACCOUNT_TABS.includes(id);
export const RELEASE='20270101-walkthrough';
export const memberEntry=(params='',hash='')=>'/signup/?v='+RELEASE+(params?'&'+params:'')+hash;
export function launcherDestination(id){
 if(ACCOUNT_TABS.includes(id))return memberEntry('account=1&tab='+id);
 if(Object.hasOwn(LIVE_APPS,id))return memberEntry('','#room/'+LIVE_APPS[id]);
 return null;
}
export function shouldLandOnLauncher({view,embedded,sameMember,requested,hash,search,freshLogin=false}){
 if(view!=='member-home'||embedded)return false;
 if(freshLogin)return true;
 if(sameMember||requested||hash)return false;
 return new URLSearchParams(search||'').get('account')!=='1';
}
export function initialAccountTab(search){
 const p=new URLSearchParams(search||''),tab=p.get('tab');
 return p.get('account')==='1'&&ACCOUNT_TABS.includes(tab)?tab:null;
}

// Navigation metadata is presentation-only. Every destination still requires
// the original member verification. Only known same-origin routes are allowed.
export const COMPBINE_SECTIONS=Object.freeze(['home','explore','channels','studio','inbox','profile','profile.posts','profile.music','profile.art','profile.sites','profile.resume','profile.saved']);
export const MORE_DETAILS=Object.freeze({language:'Language',appearance:'Appearance',promote:'Promote a project',support:'Support & payouts',shop:'Sell on Merswel',business:'Business Suite',feedback:'Feedback'});
export function compbineSection(value){
 if(COMPBINE_SECTIONS.includes(value))return value;
 const m=typeof value==='string'&&value.match(/^more\.([a-z-]+)\.(.+)$/);
 return m&&Object.hasOwn(MORE_DETAILS,m[1])&&COMPBINE_SECTIONS.includes(m[2])?value:'home';
}
export function compbineHref(section='home'){return memberEntry('section='+encodeURIComponent(compbineSection(section)),'#room/compbine');}
const safeChild=/^#room\/(?:booth|camera|studio|studio-hub|media|workspace|browser|crm|finance|resume)$|^#member\/[a-z0-9_]{3,24}$/;
export function withCompbineOrigin(href,section){
 if(typeof href!=='string'||!href.startsWith('/signup/'))return href;
 const u=new URL(href,'https://merswel.invalid');
 if(u.origin!=='https://merswel.invalid'||u.pathname!=='/signup/')return href;
 const knownAccount=u.searchParams.get('account')==='1'&&ACCOUNT_TABS.includes(u.searchParams.get('tab'));
 if(!safeChild.test(u.hash)&&!knownAccount)return href;
 u.searchParams.set('v',RELEASE);u.searchParams.set('from','compbine:'+compbineSection(section));
 return u.pathname+u.search+u.hash;
}
export function compbineOrigin(search){
 const from=new URLSearchParams(search||'').get('from')||'';
 const prefix='compbine:';if(!from.startsWith(prefix))return null;
 const section=from.slice(prefix.length);return compbineSection(section)===section?section:null;
}
export function memberBackDestination({room,search='',state=null}){
 const origin=compbineOrigin(search);
 // A true nested visit returns to the immediate parent, preserving its own parent.
 const p=new URLSearchParams(search);p.set('v',RELEASE);
 if(room==='crm'&&state?.mwParentRoom==='workspace')return '/signup/?'+p.toString()+'#room/workspace';
 if(room==='resume'&&state?.mwParentRoom==='profile'){p.set('account','1');p.set('tab','profile');return '/signup/?'+p.toString();}
 if(['booth','camera','studio','media'].includes(room)&&state?.mwStudioOrigin)return '/signup/?'+p.toString()+'#room/studio-hub';
 if(origin!==null)return compbineHref(origin);
 if(['booth','camera','studio','studio-hub','media'].includes(room))return compbineHref('studio');
 if(room==='resume')return compbineHref('profile');
 if(room==='crm')return memberEntry('','#room/workspace');
 if(room==='finance')return compbineHref('more.business.home');
 return '/?v='+RELEASE;
}

// Record ordinary same-tab activation only. This gives the in-app Back button
// normal browser history semantics. A stale/new-tab/deep link uses the safe
// explicit parent URL instead, never an arbitrary external referrer.
const returnReceiptKey='merswel.navigation.return.v1';
export function recordCompbineNavigation(storage,child,section,now=Date.now()){
 const parent=compbineHref(section);if(withCompbineOrigin(child,section)!==child)return false;
 const u=new URL(child,'https://merswel.invalid');if(u.origin!=='https://merswel.invalid'||compbineOrigin(u.search)!==compbineSection(section))return false;
 try{storage.setItem(returnReceiptKey,JSON.stringify({child,parent,at:now}));return true}catch{return false}
}
export function consumeCompbineNavigation(storage,current,now=Date.now()){
 let receipt;try{receipt=JSON.parse(storage.getItem(returnReceiptKey)||'null');storage.removeItem(returnReceiptKey)}catch{return null}
 if(!receipt||receipt.child!==current||!Number.isFinite(receipt.at)||now-receipt.at<0||now-receipt.at>30000)return null;
 const section=compbineOrigin(new URL(current,'https://merswel.invalid').search);
 return section!==null&&receipt.parent===compbineHref(section)?receipt.parent:null;
}
