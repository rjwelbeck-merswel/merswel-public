// Route selection only. No token reading, member role decisions or auth bypass.
export const LIVE_APPS=Object.freeze({compbine:'compbine',workspace:'workspace',browser:'browser',booth:'booth',camera:'camera',studio:'studio-hub',media:'media',resume:'resume',crm:'crm',finance:'finance'});
export const ACCOUNT_TABS=Object.freeze(['profile','search','settings']);
export const appAvailable=id=>Object.hasOwn(LIVE_APPS,id)||ACCOUNT_TABS.includes(id);
export const RELEASE='20270101-search';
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
