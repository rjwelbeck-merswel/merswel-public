import {appAvailable,launcherDestination,memberEntry} from "/member-beta/launcher-routing-v2.mjs?v=20270101-sections";
const icons={
compbine:'<path d="M3 5h4c4 0 5 3 5 7s1 7 5 7h4M3 19h4c4 0 5-3 5-7s1-7 5-7h4"/><path d="m18 2 3 3-3 3m0 8 3 3-3 3"/>',
camera:'<rect x="3" y="6" width="15" height="13" rx="3"/><circle cx="10.5" cy="12.5" r="3.5"/><path d="m18 10 4-2v9l-4-2M7 6l2-3h4l2 3"/>',
booth:'<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2m-7 9v3m-4 0h8"/>',
studio:'<rect x="3" y="8" width="18" height="13" rx="2"/><path d="m3 8 17-5 1 5M7 7l-3-3M12 6l-3-3M17 4l-3-3m-4 11 6 3-6 3z"/>',
finance:'<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M3 10h18m-8 5h4m-8 2h1"/>',
inbox:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 7 9-7"/>',
resume:'<rect x="5" y="3" width="14" height="18" rx="2"/><circle cx="12" cy="8.5" r="2"/><path d="M8.5 14c0-3 7-3 7 0M8 17h8"/>',
crm:'<circle cx="12" cy="7" r="3"/><circle cx="5" cy="10" r="2"/><circle cx="19" cy="10" r="2"/><path d="M7 20v-3a5 5 0 0 1 10 0v3M2 19v-3a3 3 0 0 1 4-3m16 6v-3a3 3 0 0 0-4-3"/>',
workspace:'<path d="M3 7h18v14H3zM8 7V4h8v3M3 12h18M10 12h4v2h-4z"/>',
arcade:'<path d="M7 7h10c3 0 5 3 5 6s-1 5-3 5c-2 0-3-3-5-3h-4c-2 0-3 3-5 3-2 0-3-2-3-5s2-6 5-6Z"/><path d="M5 11h6m-3-3v6m8-3h.1m3 3h.1"/>',
browser:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c4 3 4 15 0 18m0-18c-4 3-4 15 0 18M5 7h14M5 17h14"/>',
media:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m10 9 6 3-6 3zM6 17h12"/>',
profile:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
settings:'<circle cx="12" cy="12" r="3"/><path d="m10 3 4 0 1 3 3 1 3 2-1 4 1 3-3 2-3 1-1 3h-4l-1-3-3-1-3-2 1-3-1-4 3-2 3-1z"/>',
remoteDesk:'<rect x="2" y="3" width="15" height="12" rx="2"/><path d="M9.5 15v5m-4 0h8"/><rect x="16" y="10" width="6" height="12" rx="1.3"/><path d="M18 19h2"/>',
help:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 0 1 6 0c0 2-3 2-3 5m0 3h.01"/>'
};

const apps=[['compbine','Compbine'],['inbox','Inbox'],['workspace','Workspace'],['arcade','Arcade'],['browser','Veil'],['booth','Booth'],['camera','Camera Lab'],['settings','Settings']];
const gate=document.getElementById('gate'),frame=document.getElementById('account-frame'),grid=document.getElementById('grid'),account=document.getElementById('sign-in'),note=document.getElementById('launcher-status');let prior=null,pendingApp=null,pendingAccountTab=null,verified=false;
function announce(message){note.textContent=message;note.hidden=!message;}
function rememberIntent(id){try{if(id)sessionStorage.setItem('merswel.requested-app.v1',id);else sessionStorage.removeItem('merswel.requested-app.v1')}catch{}}
function openGate(name,id,tab=null){
 if(id&&!appAvailable(id)){announce(name+' is not available to members yet. Compbine, Booth, Camera Lab, Workspace and Veil are available.');return;}
 announce('');pendingApp=id||null;pendingAccountTab=tab;rememberIntent(id);
 if(verified){if(tab)location.assign(launcherDestination(tab));else if(id)location.assign(launcherDestination(id));else location.assign(launcherDestination('profile'));return;}
 prior=document.activeElement;document.getElementById('gate-title').textContent=name?'Access '+name:'One Merswel account';
 frame.src=memberEntry('embed=1');gate.showModal();
}
for(const [id,name]of apps){const b=document.createElement('button');b.type='button';b.className='tile';b.setAttribute('aria-label',appAvailable(id)?name:name+' — coming soon');if(!appAvailable(id))b.title='Coming soon';b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[id]+'</svg><span>'+name+'</span>';b.onclick=()=>openGate(name,id);grid.append(b);}
account.onclick=e=>{e.preventDefault();openGate('')};document.getElementById('people-search').onclick=e=>{e.preventDefault();openGate('Find people',null,'search')};
document.getElementById('gate-close').onclick=()=>gate.close();
gate.addEventListener('close',()=>{frame.removeAttribute('src');prior?.focus();});
gate.addEventListener('click',e=>{if(e.target===gate){const r=gate.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)gate.close();}});
window.addEventListener('message',e=>{
 if(e.origin!==location.origin||e.source!==frame.contentWindow)return;const d=e.data;
 if(d?.type==='merswel:account-height'&&Number.isFinite(d.height)&&gate.open){frame.style.height=Math.min(Math.max(d.height,240),Math.round(innerHeight*.79))+'px';}
 if(d?.type!=='merswel:member-ready')return;
 verified=true;account.textContent=typeof d.handle==='string'&&/^[a-z0-9_]{3,24}$/.test(d.handle)?'@'+d.handle:'My account';
 if(d.probe===true)return;
 if(pendingAccountTab){location.assign(launcherDestination(pendingAccountTab));return;}
 if(pendingApp&&appAvailable(pendingApp)){location.assign(launcherDestination(pendingApp));return;}
 rememberIntent(null);if(gate.open)gate.close();announce('');pendingApp=null;
});
// Only ask the existing sign-in flow to verify a possible cached session.
// The launcher never grants tool access based on local storage or a UI flag.
try{if(localStorage.getItem('merswel.member.beta.session.v1')||sessionStorage.getItem('merswel.member.beta.session.v1'))frame.src=memberEntry('embed=1&probe=1');}catch{}
const legacy=new Set(['thread','studio','build','shop','arcade','help','accessibility','watch','play','live','project','business-workspaces']);
const hash=location.hash.slice(1).split('/')[0];if(legacy.has(hash)&&hash!=='thread')location.replace('/guest/'+location.hash);
