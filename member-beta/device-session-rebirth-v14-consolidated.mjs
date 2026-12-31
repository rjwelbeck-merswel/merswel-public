/* Same-origin Merswel session persistence. No provider tokens or secrets are added here. */
export const TRUST_KEY='merswel.auth.trusted-device.v1';
export const SESSION_KEY='merswel.member.beta.session.v1';
export const APP_INTENT_KEY='merswel.requested-app.v1';
export const APPS=Object.freeze({compbine:'Compbine',camera:'Camera Lab',booth:'Booth',studio:'Studio',finance:'Finance',inbox:'Inbox',resume:'Résumé',crm:'CRM',workspace:'Workspace',arcade:'Arcade',browser:'Browser',media:'Media',profile:'Profile',settings:'Settings',remoteDesk:'Remote Desk',help:'Help & Support'});
export function deviceSession({local,session}){
 const get=(store,key)=>{try{return store.getItem(key)}catch{return null}};
 const put=(store,key,value)=>{try{store.setItem(key,value);return true}catch{return false}};
 const remove=(store,key)=>{try{store.removeItem(key)}catch{}};
 let trusted=get(local,TRUST_KEY)==='yes';
 // Keep an already-open old tab on its original session until the person chooses persistence at sign-in.
 const store=()=>trusted?local:session;
 const clearKey=key=>{remove(local,key);remove(session,key)};
 const authStorage={getItem:key=>get(store(),key),setItem:(key,value)=>{if(!put(store(),key,value))throw Error('Browser session storage is unavailable.');},removeItem:clearKey};
 function choose(remember){
  const desired=Boolean(remember);
  if(desired!==trusted){
   // Only called from sign-in before requesting a code or starting a provider consent.
   // Never move a prior user's token between storage areas.
   clearKey(SESSION_KEY);clearKey(SESSION_KEY+'-code-verifier');
  }
  trusted=desired&&put(local,TRUST_KEY,'yes');
  if(!trusted)remove(local,TRUST_KEY);
  return trusted;
 }
 function clear(){clearKey(SESSION_KEY);clearKey(SESSION_KEY+'-code-verifier');remove(local,TRUST_KEY);trusted=false;}
 return {storage:authStorage,choose,clear,remembered:()=>trusted};
}
export function requestedApp(session){try{let k=session.getItem(APP_INTENT_KEY);return Object.hasOwn(APPS,k)?k:null}catch{return null}}
export function requestApp(session,key){try{if(Object.hasOwn(APPS,key))session.setItem(APP_INTENT_KEY,key);else session.removeItem(APP_INTENT_KEY)}catch{}}
const founderURL='https://merswel-os-launcher-preview.merswel.chatgpt.site/#';
export function renderMemberApps(doc,account,session,openMedia,openStudio,openCamera,openBooth,openResume,openBrowser,openCrm,openFinance,openWorkspace,openStudioHub){
 const root=doc.getElementById('member-apps');if(!root)return;
 const selected=requestedApp(session);const status=doc.getElementById('app-intent');
 status.textContent=selected?'Your selected app: '+APPS[selected]+'. This is your shared verified identity; account-backed tool connections are being phased in.':'One verified Merswel identity; tools are being connected in stages.';
 root.replaceChildren();
 const top=["compbine","studio","inbox","resume","crm","workspace","arcade","browser","settings"];
 const settings=doc.getElementById("member-settings-tools"); if(settings)settings.replaceChildren();
 for(const key of [...top,"remoteDesk","help"]){const label=APPS[key];
  let el=doc.createElement('button');el.type='button';el.className='member-app';el.textContent=label;
  if(key===selected)el.setAttribute('aria-current','true');
  if(key==='workspace'&&typeof openWorkspace==='function'){el.onclick=openWorkspace;el.setAttribute('aria-label','Workspace — local creator projects');}else if(key==='media'&&typeof openMedia==='function'){el.onclick=openMedia;el.setAttribute('aria-label','Media — your device-local library');}else if(key==='studio'&&typeof openStudio==='function'){el.onclick=openStudioHub||openStudio;el.setAttribute('aria-label','Studio — Design, Camera Lab, Booth and Media');}else if(key==='booth'&&typeof openBooth==='function'){el.onclick=openBooth;el.setAttribute('aria-label','Booth — local dry vocal');}else if(key==='camera'&&typeof openCamera==='function'){el.onclick=openCamera;el.setAttribute('aria-label','Camera Lab — local off-air recording');}else if(key==='resume'&&typeof openResume==='function'){el.onclick=openResume;el.setAttribute('aria-label','Résumé — private device-local profile');}else if(key==='browser'&&typeof openBrowser==='function'){el.onclick=openBrowser;el.setAttribute('aria-label','Browser — member tab link workspace');}else if(key==='crm'&&typeof openCrm==='function'){el.onclick=openCrm;el.setAttribute('aria-label','CRM — device-local follow-ups');}else if(key==='finance'&&typeof openFinance==='function'){el.onclick=openFinance;el.setAttribute('aria-label','Finance — device-local manual ledger');}else if(key==='profile'||key==='settings')el.onclick=()=>{doc.getElementById(key+'-tab').click()};
  else if(account.memberRole==='founder'){
   el=doc.createElement('a');el.className='member-app';el.textContent=label;el.href=founderURL+key;
   el.setAttribute('aria-label',label+' — protected founder workspace');
   if(key===selected)el.setAttribute('aria-current','true');
  }else{el.disabled=true;el.title='Member connection not active yet';el.textContent=label+' — Not available yet';}
  if(key==='remoteDesk'||key==='help'){if(settings)settings.append(el);}else root.append(el);
 }
}
