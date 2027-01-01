import {compbineSection,withCompbineOrigin,compbineHref,MORE_DETAILS,recordCompbineNavigation} from "./launcher-routing-v2.mjs?v=20270101-walkthrough";
import {mountApprovedStudio,mountApprovedStudioPicker} from "./approved-studio-view.mjs";
import {mountApprovedProfile} from "./approved-profile-view.mjs?v=20270101-walkthrough";
import {mountApprovedInbox} from "./approved-inbox-view.mjs";
import {mountApprovedMore,mountMoreDetail} from "./approved-more-view.mjs";
import {mountMediaSections,setMediaCollapsed,refreshMediaSwipe} from "./approved-compbine-media-sections.mjs";
import {nav as approvedNav,paths as approvedPaths} from "./approved-compbine-nav.mjs";
import {channelWordmark} from "./channel-wordmark-v42.mjs";
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ownerOf=a=>a?.view==='member-home'&&UUID.test(a.userId||'')&&['member','founder'].includes(a.memberRole)?a.userId:null;
const storagePrefix='merswel.compbine.curated.v1.';
export const NASA_URL='https://images-api.nasa.gov/search?q=Earth&media_type=video&page=1&page_size=8';
export const USGS_URL='https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_day.geojson';
const clean=(v,n)=>typeof v==='string'?v.trim().slice(0,n):'';
const handle=/^[a-zA-Z0-9_.-]{1,60}$/;
const ytId=/^[a-zA-Z0-9_-]{11}$/;
const tiktokID=/^[0-9]{8,24}$/;
function httpsUrl(input){try{const u=new URL(input);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port?u:null}catch{return null}}
function labelProvider(provider,id,link,embed=''){return {provider,id,link,embed}}
export function canonicalProviderLink(input){
 const raw=clean(input,1000),u=httpsUrl(raw);if(!u)return null;
 let host=u.hostname,path=u.pathname.replace(/\/+$/,'')||'/';const p=path.split('/').filter(Boolean);
 if(['youtube.com','www.youtube.com','m.youtube.com','youtu.be','www.youtube-nocookie.com'].includes(host)){
  let id='';
  if(host==='youtu.be'&&p.length===1)id=p[0];
  else if(host!=='youtu.be'&&host!=='www.youtube-nocookie.com'&&path==='/watch')id=u.searchParams.get('v')||'';
  else if(host!=='youtu.be'&&p.length===2&&(host==='www.youtube-nocookie.com'?p[0]==='embed':['shorts','live','embed'].includes(p[0])))id=p[1];
  if(ytId.test(id))return labelProvider('YouTube',id,'https://www.youtube.com/watch?v='+id,'https://www.youtube-nocookie.com/embed/'+id+'?autoplay=0');
  if(host!=='youtu.be'&&host!=='www.youtube-nocookie.com'&&((p.length===1&&p[0].startsWith('@')&&handle.test(p[0].slice(1)))||(p.length===2&&['channel','c','user'].includes(p[0])&&handle.test(p[1]))))return labelProvider('YouTube',path,'https://www.youtube.com'+path);
  return null;
 }
 if(['kick.com','www.kick.com','player.kick.com'].includes(host)&&p.length===1&&/^[A-Za-z0-9_]{1,40}$/.test(p[0])&&!['browse','categories','login','register','settings','search','subscriptions','following','dashboard','privacy','terms'].includes(p[0].toLowerCase())){
  const id=p[0].toLowerCase();return labelProvider('Kick',id,'https://kick.com/'+id,'https://player.kick.com/'+id+'?autoplay=false&muted=true');
 }
 if(['rumble.com','www.rumble.com'].includes(host)){
  if(p.length===2&&p[0]==='embed'&&/^(?:u[a-z0-9]+\.)?v[a-z0-9]+$/i.test(p[1]))return labelProvider('Rumble',p[1],'https://rumble.com/embed/'+p[1]+'/','https://rumble.com/embed/'+p[1]+'/');
  if(p.length===1&&/^v[a-z0-9]+(?:-[A-Za-z0-9_.-]+)?\.html$/i.test(p[0]))return labelProvider('Rumble',p[0],'https://rumble.com/'+p[0]);
  if(p.length===2&&['c','user'].includes(p[0])&&handle.test(p[1]))return labelProvider('Rumble',path,'https://rumble.com'+path);
  return null;
 }
 if(['tiktok.com','www.tiktok.com','m.tiktok.com'].includes(host)){
  if(p.length===3&&p[0][0]==='@'&&handle.test(p[0].slice(1))&&['video','photo'].includes(p[1])&&tiktokID.test(p[2]))return labelProvider('TikTok',p[2],'https://www.tiktok.com'+path,'https://www.tiktok.com/player/v1/'+p[2]+'?autoplay=0');
  if(p.length===3&&p[0]==='player'&&p[1]==='v1'&&tiktokID.test(p[2]))return labelProvider('TikTok',p[2],'https://www.tiktok.com/player/v1/'+p[2],'https://www.tiktok.com/player/v1/'+p[2]+'?autoplay=0');
  if(p.length===1&&p[0][0]==='@'&&handle.test(p[0].slice(1)))return labelProvider('TikTok',p[0],'https://www.tiktok.com'+path);
  return null;
 }
 if(['facebook.com','www.facebook.com','m.facebook.com'].includes(host)){
  const fb=['reel','videos','posts','watch','share','groups','pages','profile.php'];const n=/^[A-Za-z0-9_.-]{1,100}$/;
  if(path==='/watch'&&/^[0-9]{1,25}$/.test(u.searchParams.get('v')||'')){const id=u.searchParams.get('v');return labelProvider('Facebook',id,'https://www.facebook.com/watch/?v='+id)}
  if(path==='/profile.php'&&/^[0-9]{1,25}$/.test(u.searchParams.get('id')||'')){const id=u.searchParams.get('id');return labelProvider('Facebook',id,'https://www.facebook.com/profile.php?id='+id)}
  if((p.length===1&&handle.test(p[0])&&!['login','logout','l.php','sharer.php','settings','help'].includes(p[0].toLowerCase())&&!fb.includes(p[0]))||(p.length===2&&['reel','videos','share','posts'].includes(p[0])&&n.test(p[1]))||(p.length===3&&n.test(p[0])&&['videos','posts','reel'].includes(p[1])&&n.test(p[2]))||(p.length===4&&p[0]==='groups'&&n.test(p[1])&&p[2]==='posts'&&n.test(p[3])))return labelProvider('Facebook',path,'https://www.facebook.com'+path);
  return null;
 }
 if(['instagram.com','www.instagram.com'].includes(host)){
  if(p.length===2&&['p','reel','tv'].includes(p[0])&&/^[A-Za-z0-9_-]{1,40}$/.test(p[1]))return labelProvider('Instagram',p[1],'https://www.instagram.com/'+p[0]+'/'+p[1]+'/');
  if(p.length===1&&handle.test(p[0])&&!['accounts','explore','reels','stories','direct','about','developer','legal','oauth','api'].includes(p[0].toLowerCase()))return labelProvider('Instagram',p[0],'https://www.instagram.com/'+p[0]+'/');
 }
 return null;
}
function youtubeThumb(value,id){
 const u=httpsUrl(value);return u&&u.hostname==='i.ytimg.com'&&new RegExp('^/vi(?:_webp)?/'+id.replace(/[.*+?^$\{\}()|[\]\\]/g,'\\$&')+'/[a-zA-Z0-9_-]+\\.(?:jpg|jpeg|png|webp)$','i').test(u.pathname)?u.origin+u.pathname:'';
}
export function normalizeYoutubeDiscovery(json,requested){
 if(json?.configured!==true||json?.source!=='YouTube'||!Array.isArray(json?.items))throw Error('YouTube discovery unavailable.');
 const target=canonicalProviderLink(requested);if(!target||target.provider!=='YouTube')throw Error('Choose a saved YouTube link.');
 const seen=new Set();
 return json.items.slice(0,50).flatMap(item=>{
  const id=item?.id,title=clean(item?.title,220),watch=canonicalProviderLink(item?.watchUrl);
  if(typeof id!=='string'||!ytId.test(id)||!title||!watch||watch.provider!=='YouTube'||watch.id!==id||!watch.embed||seen.has(id)||(target.embed&&target.id!==id))return [];
  seen.add(id);
  const audience=typeof item.madeForKids==='boolean'?item.madeForKids:null,embeddable=item.embeddable===true;
  return [{id,title,channelTitle:clean(item.channelTitle,120)||'YouTube',publishedAt:timestamp(item.publishedAt),thumbnail:audience===false?youtubeThumb(item.thumbnail,id):'',watchUrl:watch.link,embed:audience===false&&embeddable?watch.embed:'',madeForKids:audience,embeddable}];
 });
}
function timestamp(v){const d=new Date(v);return (typeof v==='number'||typeof v==='string')&&Number.isFinite(d.getTime())?d.toISOString():''}
// NASA-hosted spacecraft camera footage is specifically reviewed; other entries retain source detail only.
const NASA_NATIVE=new Set(['FD 19 Earth','art002m1200962241_Goodnight-Earth']);
export const FEATURED_YOUTUBE=Object.freeze([
 {label:'News & politics · PBS NewsHour',link:'https://www.youtube.com/channel/UC6ZFN9Tx6xh-skXCuRHCDpQ'},
 {label:'Entertainment · Variety',link:'https://www.youtube.com/channel/UCgRQHK8Ttr1j9xCEpCAlgbQ'},
 {label:'Finance · Yahoo Finance',link:'https://www.youtube.com/channel/UCEAZeUIeJs0IjQiqTCdVSIg'},
 {label:'Science · NASA',link:'https://www.youtube.com/@NASA'}
]);
export function nasaCollection(id){return NASA_NATIVE.has(id)?'https://images-assets.nasa.gov/video/'+encodeURIComponent(id)+'/collection.json':'';}
export function nasaPlayableAsset(raw,id){if(!NASA_NATIVE.has(id)||!Array.isArray(raw))return '';const rank=['mobile','small','medium','large'];for(const suffix of rank){for(const href of raw){if(typeof href!=='string')continue;let u;try{u=new URL(href)}catch{continue}if(!['http:','https:'].includes(u.protocol)||u.hostname!=='images-assets.nasa.gov'||u.username||u.password||u.port||u.search||u.hash)continue;let path;try{path=decodeURIComponent(u.pathname)}catch{continue}if(path!=='/video/'+id+'/'+id+'~'+suffix+'.mp4')continue;return 'https://images-assets.nasa.gov'+u.pathname;}}return '';}
const nasaDetail=id=>typeof id==='string'&&/^[A-Za-z0-9_. -]{1,180}$/.test(id)?'https://images.nasa.gov/details/'+encodeURIComponent(id):'';
function nasaThumb(h){const u=httpsUrl(h);return u&&u.hostname==='images-assets.nasa.gov'&&/\.(?:jpg|jpeg|png|webp)$/i.test(u.pathname)?u.origin+u.pathname:''}
export function normalizeNASA(json){
 if(!Array.isArray(json?.collection?.items))throw Error('NASA response could not be read.');
 return json.collection.items.slice(0,8).flatMap(item=>{
  const d=item?.data?.[0];if(d?.media_type!=='video')return [];
  const link=nasaDetail(d.nasa_id),title=clean(d.title,220);if(!link||!title)return [];
  const image=(Array.isArray(item.links)?item.links:[]).find(x=>x?.rel==='preview'&&nasaThumb(x.href));
  return [{nasaId:d.nasa_id,title,link,thumb:nasaThumb(image?.href),created:timestamp(d.date_created),credit:clean(d.center,80)||'NASA',description:clean(d.description,500)}];
 });
}
function quakeLink(h){const u=httpsUrl(h);return u&&u.hostname==='earthquake.usgs.gov'&&/^\/earthquakes\/eventpage\/[a-z0-9_-]+(?:\/[a-z0-9_-]+)?\/?$/i.test(u.pathname)?u.origin+u.pathname:''}
export function normalizeUSGS(json){
 if(!Array.isArray(json?.features))throw Error('USGS response could not be read.');
 const rows=json.features.flatMap(f=>{
  const p=f?.properties;const link=quakeLink(p?.url),location=clean(p?.place,220);
  if(!link||!location||!Number.isFinite(p.mag)||!timestamp(p.time))return [];
  return [{link,location,magnitude:p.mag,created:timestamp(p.time),updated:timestamp(p.updated)}];
 }).sort((a,b)=>b.created.localeCompare(a.created)).slice(0,10);
 return {rows,updated:timestamp(json?.metadata?.generated)};
}
export function readCurated(storage,id){
 if(!UUID.test(id||''))throw Error('Verified member required.');
 let raw;try{raw=storage.getItem(storagePrefix+id)}catch{throw Error('Device storage unavailable.')}
 if(raw==null)return [];
 try{
  const r=JSON.parse(raw);if(r.owner!==id||!Array.isArray(r.items))throw Error();
  return r.items.slice(0,100).flatMap(item=>{const c=canonicalProviderLink(item.link);return c?[{...c,label:clean(item.label,80)}]:[]});
 }catch{throw Error('Saved channels could not be read. Nothing overwritten.');}
}
export function saveCurated(storage,id,items){
 if(!UUID.test(id||''))throw Error('Verified member required.');
 const rows=items.slice(0,100).map(item=>{const c=canonicalProviderLink(item.link);if(!c)throw Error('Unsupported provider link.');return {link:c.link,label:clean(item.label,80)}});
 try{storage.setItem(storagePrefix+id,JSON.stringify({owner:id,items:rows}))}catch{throw Error('Unable to save on this device. Previous entries are unchanged.')}
}
export function createMemberCompbineRoom({doc,verify,storage=null,fetchImpl=globalThis.fetch,discoverYoutube=null,autoDiscover=false,searchMembers=null}){
 const root=doc.getElementById('compbine-content');if(!root)throw Error('Compbine content unavailable.');
 const make=(tag,label)=>{const e=doc.createElement(tag);if(label!=null)e.textContent=label;return e};
 const button=(label,fn)=>{const e=make('button',label);e.type='button';e.onclick=fn;return e};
 const external=(href,label)=>{const e=make('a',label);e.href=href;e.target='_blank';e.rel='noopener noreferrer';return e};
 const link=(href,label,fn)=>{const e=make('a',label);e.href=href;e.onclick=event=>{event?.preventDefault?.();return guarded((t,id)=>fn?fn(t,id):openSource({title:label,link:href},t,id))};return e};
 const panel=(cls)=>{const e=make('section');e.className=cls;return e};
 let owner='',generation=0,active=false,curated=[],controllers=[],openedPlayer=null,youtubeRequest=0,youtubeBusy=false,youtubeRows=[],featuredRows=[],viewerTicket=0,viewerAbort=null,profile=null,lookupScope=null,currentView='home',currentSection='home',mediaControlsMounted=false;
 const store=()=>storage??globalThis.localStorage;
 root.classList?.add('approved-compbine-root');root.replaceChildren();
 const svg=(d)=>{if(!doc.createElementNS)return null;const v=doc.createElementNS('http://www.w3.org/2000/svg','svg');v.setAttribute('viewBox','0 0 24 24');v.setAttribute('aria-hidden','true');const path=doc.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d',d);v.append(path);return v;};
 const shell=make('div'),rail=make('aside'),desk=make('div'),content=make('div');shell.className='shell';rail.className='rail';desk.className='desk';content.id='content';content.className='approved-compbine-content';content.tabIndex=-1;
 const lockup=make('a');lockup.className='brand signature-mark channel-lockup';lockup.href='#room/compbine';lockup.setAttribute('aria-label','Compbine Home');lockup.onclick=e=>{e?.preventDefault?.();show('home');};const seal=make('span');seal.className='seal-frame';seal.setAttribute('aria-hidden','true');const logo=make('img');logo.src='/compbine/merswel-mark.svg';logo.alt='';seal.append(logo);const stroke=make('span');stroke.className='channel-stroke';stroke.setAttribute('aria-hidden','true');const nameWindow=make('span');nameWindow.className='channel-name-window';nameWindow.setAttribute('aria-hidden','true');const wordmark=make('span','Merswel');wordmark.id='sidebar-channel-name';wordmark.className='channel-name-reveal';nameWindow.append(wordmark);lockup.append(seal,stroke,nameWindow);
 const railStroke=make('span');railStroke.className='rail-stroke rail-stroke-brand';railStroke.setAttribute('aria-hidden','true');const railFoot=make('div');railFoot.className='rail-foot';const osReturn=make('a','Merswel OS');osReturn.className='btn os-return';osReturn.href='/?v=20270101-walkthrough';osReturn.setAttribute('aria-label','Merswel OS');railFoot.append(osReturn);
 const head=make('h1','Compbine');head.className='sr';
 const approvedStyles=async(t,id)=>{root.removeAttribute?.('data-ui-ready');root.removeAttribute?.('data-ui-load-error');const styles=[...(doc.querySelectorAll?.('link[data-approved-compbine]')||[])];const ready=await Promise.all(styles.map(link=>new Promise(resolve=>{let done=false,timer;const finish=ok=>{if(done)return;done=true;clearTimeout(timer);link.removeEventListener('load',loaded);link.removeEventListener('error',failed);resolve(ok);};const loaded=()=>finish(true),failed=()=>finish(false);link.addEventListener('load',loaded,{once:true});link.addEventListener('error',failed,{once:true});link.media='all';if(link.sheet)finish(true);else timer=setTimeout(()=>finish(!!link.sheet),8000);})));if(!active||generation!==t||owner!==id)return false;if(ready.some(ok=>!ok)){for(const link of styles)link.media='not all';root.setAttribute('data-ui-load-error','true');return false;}doc.body?.classList?.add('member-darkroom');root.setAttribute('data-ui-ready','true');return true;};
 const disableApprovedStyles=()=>{root.removeAttribute?.('data-ui-ready');root.removeAttribute?.('data-ui-load-error');for(const link of doc.querySelectorAll?.('link[data-approved-compbine]')||[])link.media='not all';doc.body?.classList?.remove('member-darkroom');};
 const intro=make('p','Your channels, discovery and current events in one place.');intro.className='member-compbine-subtitle';
 const status=make('p','');status.setAttribute('role','status');status.className='member-compbine-status';
 const privatePanel=panel('member-compbine-private');privatePanel.hidden=true;
 const tabs=make('nav');tabs.id='nav';tabs.setAttribute('aria-label','Workspace');
 const navButtons=new Map();for(const [id,label] of approvedNav){const b=button(label,()=>show(id));b.className='nav-link'+(id==='more'?' more-toggle':'');b.setAttribute('aria-label',label);if(id==='more'){b.id='more-toggle';b.setAttribute('aria-controls','more-drawer');}b.setAttribute('aria-pressed','false');if(doc.createElementNS){b.textContent='';b.append(svg(approvedPaths[id]),make('span',label));}navButtons.set(id,b);tabs.append(b);}const navStroke=make('span');navStroke.className='rail-stroke rail-stroke-nav';navStroke.setAttribute('aria-hidden','true');rail.append(lockup,railStroke,tabs,navStroke,railFoot);
 const home=panel('approved-home'),explore=panel('approved-explore'),studio=panel('approved-studio'),inbox=panel('approved-inbox'),profileView=panel('approved-profile'),more=panel('more-directory');
 const views={home,explore,studio,inbox,profile:profileView};
 function rememberSection(section){currentSection=compbineSection(section);if(doc.location?.hash==='#room/compbine'&&doc.defaultView?.history){const u=new URL(doc.location.href);u.searchParams.set('v','20270101-walkthrough');u.searchParams.set('section',currentSection);doc.defaultView.history.replaceState(doc.defaultView.history.state,'',u.pathname+u.search+u.hash);}}
 // Capture the link activation before its existing picker/drawer handler, so every
 // approved child link records the current tab (including a More detail).
 function tagChildLink(event){const a=event.target?.closest?.('a[href]');if(!a||!root.contains?.(a))return;const href=a.getAttribute('href');const target=withCompbineOrigin(href,currentSection);if(target!==href)a.setAttribute('href',target);if(event.type==='click'&&!peoplePanel.hidden&&/^\/signup\/.*#member\//.test(target||'')){const h=doc.defaultView?.history;if(h)h.replaceState({...h.state,mwPeopleSearch:{owner,section:currentSection,query:String(peopleInput.value||'').slice(0,50)}},'',doc.location.href)}if(event.type==='click'&&event.button===0&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&!event.altKey&&(!a.target||a.target==='_self')&&target?.startsWith('/signup/'))recordCompbineNavigation(doc.defaultView?.sessionStorage,target,currentSection);}
 root.addEventListener?.('click',tagChildLink,true);root.addEventListener?.('contextmenu',tagChildLink,true);
  const navLink=(href,label)=>{const a=make('a',label);if(href==='/')href='/?v=20270101-walkthrough';if(/^\/signup\/(?:[?#]|$)/.test(href)){const u=new URL(href,'https://merswel.invalid'),q=new URLSearchParams();q.set('v','20270101-walkthrough');u.searchParams.forEach((value,key)=>{if(key!=='v')q.append(key,value)});href=u.pathname+'?'+q.toString()+u.hash;}a.href=href;a.className='btn';return a;};
 // Restore the approved magnifier only within Home / Explore. The existing
 // member-directory RPC supplies real public names and handles.
 let peopleTicket=0;
 const peopleTools=make('div');peopleTools.className='compbine-people-tools';
 const peopleSearchButton=button('Search',()=>{if(!active||!['home','explore'].includes(currentView))return;const next=peoplePanel.hidden;resetPeopleSearch();peoplePanel.hidden=!next;peopleSearchButton.setAttribute('aria-expanded',String(next));if(next)peopleInput.focus?.();});
 peopleSearchButton.className='nav-link search-launch';peopleSearchButton.setAttribute('aria-label','Search');peopleSearchButton.setAttribute('aria-controls','compbine-people-search');peopleSearchButton.setAttribute('aria-expanded','false');peopleSearchButton.title='Search';
 if(doc.createElementNS){peopleSearchButton.textContent='';peopleSearchButton.append(svg('M15.1 15.1 19.5 19.5 M16.75 10.5a6.25 6.25 0 1 1-12.5 0 6.25 6.25 0 0 1 12.5 0'),make('span','Search'));}
 const peoplePanel=panel('compbine-people-panel search-stack');peoplePanel.id='compbine-people-search';peoplePanel.hidden=true;
 const peopleForm=make('form');peopleForm.className='compbine-people-form';
 const peopleInput=make('input');peopleInput.type='search';peopleInput.maxLength=50;peopleInput.placeholder='Name or @handle';peopleInput.setAttribute('aria-label','Search members');peopleInput.autocomplete='off';
 const peopleSubmit=button('Search people',()=>{});peopleSubmit.type='submit';peopleSubmit.className='btn';
 const peopleResults=make('div');peopleResults.className='compbine-people-results';peopleResults.setAttribute('aria-live','polite');peopleForm.append(peopleInput,peopleSubmit);peoplePanel.append(peopleForm,peopleResults);peopleTools.append(peopleSearchButton,peoplePanel);
 function resetPeopleSearch(){peopleTicket++;peoplePanel.hidden=true;peopleSearchButton.setAttribute('aria-expanded','false');peopleInput.value='';peopleResults.replaceChildren();}
 peopleForm.onsubmit=async(event)=>{event?.preventDefault?.();if(!active||peoplePanel.hidden||!['home','explore'].includes(currentView))return false;const query=String(peopleInput.value||'').trim();const ticket=++peopleTicket,view=currentView,id=owner,t=generation;const still=()=>active&&owner===id&&generation===t&&peopleTicket===ticket&&currentView===view&&!peoplePanel.hidden;peopleResults.replaceChildren();if(query.replace(/^@/,'').length<2||query.length>50){peopleResults.append(make('p','Enter at least two characters.'));return false;}peopleResults.append(make('p','Searching…'));try{if(!await valid(t,id)||!still())return false;if(typeof searchMembers!=='function')throw Error('Search unavailable');const rows=await searchMembers(query);if(!still())return false;peopleResults.replaceChildren();const seen=new Set();for(const row of (Array.isArray(rows)?rows:[]).slice(0,20)){const memberHandle=row?.handle,name=clean(row?.display_name,256);if(!name||typeof memberHandle!=='string'||!/^[a-z0-9_]{3,24}$/.test(memberHandle)||seen.has(memberHandle))continue;seen.add(memberHandle);const result=navLink('/signup/#member/'+memberHandle,'');result.className='compbine-people-result';result.append(make('strong',name),make('small','@'+memberHandle));peopleResults.append(result);}if(!seen.size)peopleResults.append(make('p','No matching members.'));return true;}catch{if(still()){peopleResults.replaceChildren(make('p','Search unavailable. Try again.'));}return false;}};
 const studioUI=mountApprovedStudio({doc,root:studio,navLink,button,make});
 const inboxUI=mountApprovedInbox({doc,root:inbox,navLink,button,make,searchMembers});
 const profileUI=mountApprovedProfile({doc,root:profileView,navLink,button,make,openInbox:()=>show('inbox'),onTabChange:tab=>{if(active&&currentView==='profile'&&moreDetail.hidden)rememberSection('profile.'+tab)}});
 const moreDetail=panel('approved-more-detail');moreDetail.hidden=true;let theme='night',themeOwned=false;
 const applyTheme=value=>{theme=value;const html=doc.documentElement;if(html?.dataset){html.dataset.theme=value==='system'?(globalThis.matchMedia?.('(prefers-color-scheme: light)').matches?'light':'night'):value;themeOwned=true;}};
 const themeKey=()=>`merswel.compbine.theme.v1.${owner}`;
 function chooseTheme(value){if(!active||!owner||!['night','midnight','system','light'].includes(value))return false;try{store().setItem(themeKey(),value);}catch{}applyTheme(value);return true;}
 const moreTools=make('div');moreTools.id='more-drawer-body';moreTools.className='more-drawer-body';const moreDrawer=make('aside');moreDrawer.id='more-drawer';moreDrawer.className='more-drawer';moreDrawer.setAttribute('aria-label','More');moreDrawer.setAttribute('aria-hidden','true');moreDrawer.dataset&&(moreDrawer.dataset.open='false');moreDrawer.inert=true;const moreHead=make('div');moreHead.className='more-drawer-head';const drawerTitles=make('div'),drawerTitle=make('h2','Settings'),drawerCopy=make('p','Account, privacy, and preferences');drawerTitle.id='more-drawer-title';drawerCopy.className='dim';drawerTitles.append(drawerTitle,drawerCopy);const closeMore=button('×',()=>setMore(false));closeMore.className='icon-tile mw-close';closeMore.setAttribute('aria-label','Close More');moreHead.append(drawerTitles,closeMore);moreDrawer.append(moreHead,moreTools);
 function setMore(open){moreDrawer.dataset&&(moreDrawer.dataset.open=String(open));moreDrawer.setAttribute('aria-hidden',String(!open));moreDrawer.inert=!open;navButtons.get('more').setAttribute('aria-expanded',String(open));navButtons.get('more').setAttribute('aria-pressed',String(open));}
 function openMoreDetail(id,label){if(!active)return;resetPeopleSearch();const previous=currentSection;closePlayer();inboxUI.close();rememberSection('more.'+id+'.'+previous);for(const [key,view] of Object.entries(views)){view.hidden=true;navButtons.get(key).setAttribute('aria-pressed','false');navButtons.get(key).removeAttribute?.('aria-current');}studioPicker.setVisible(false);moreDetail.hidden=false;mountMoreDetail({root:moreDetail,doc,make,navLink,button,id,label,theme,chooseTheme,onBack:()=>show(previous)});}
 mountApprovedMore({root:moreTools,make,navLink,button,onStudio:()=>show('studio'),onDetail:openMoreDetail,onSignOut:()=>doc.getElementById('signout')?.click(),onClose:()=>setMore(false)});
 const sectionHead=(id,label,action=null)=>{const h=make('div');h.className='home-section-head';const title=make('h2',label);title.id=id;h.append(title);if(action)h.append(action);return h;};
 const watch=panel('home-watch');watch.id='home-watch';const watchHead=sectionHead('home-watch-title','Watch',button('My channels',()=>show('channels')));watch.append(watchHead);
 const featuredButtons=make('div');featuredButtons.className='tabs explore-section-links';const featuredResults=panel('approved-source-feed');const featuredHeader=make('h4','YouTube'),featuredStatus=make('p','Choose a video category.');featuredStatus.setAttribute('role','status');const featuredCards=make('div');featuredCards.className='home-watch-wheel member-carousel watch';featuredResults.append(featuredHeader,featuredStatus,featuredCards);featuredResults.hidden=true;
 for(const item of FEATURED_YOUTUBE){const b=button(item.label,()=>guarded((t,id)=>lookupYoutube(item,t,id,true)));featuredButtons.append(b);}
 const following=make('div'),followingRows=make('div');followingRows.className='home-watch-wheel member-carousel watch';following.append(make('h4','Following'),followingRows);following.hidden=true;watch.append(featuredButtons,featuredResults,following);
 const nasaSection=panel('approved-source-feed');const discoverHead=make('div');discoverHead.className='home-section-head';discoverHead.append(make('h3','NASA · Science'),button('Refresh',()=>refresh('nasa')));
 const nasaStatus=make('p','Not loaded.');const nasaRows=make('div');nasaRows.className='home-watch-wheel member-carousel watch';nasaSection.append(discoverHead,nasaStatus,nasaRows,link('https://images.nasa.gov/','NASA Image and Video Library'));
 const usgsSection=panel('approved-source-feed');const quakeHead=make('div');quakeHead.className='home-section-head';quakeHead.append(make('h3','USGS · Current events'),button('Refresh',()=>refresh('usgs')));
 const quakeStatus=make('p','Not loaded.');const quakeRows=make('div');quakeRows.className='home-feed-stack member-carousel social';usgsSection.append(quakeHead,quakeStatus,quakeRows,link('https://earthquake.usgs.gov/earthquakes/map/','USGS earthquake map'));
 const reelSection=panel('home-feed home-reels'),socialSection=panel('home-feed home-social'),beatSection=panel('home-music');beatSection.id='home-music';
 const officialCard=make('article');officialCard.className='card home-media social approved-official';officialCard.append(make('strong','Merswel'),make('small','Official platform page'),button('Open page',()=>guarded((t,id)=>{if(!active||owner!==id||generation!==t)return false;viewerStart('Merswel','Official page',null);playerPanel.append(make('p','Create, connect and showcase on Merswel OS.'),make('h4','Live tools'),navLink('/','Merswel OS'),navLink('/signup/#room/booth','Booth'),navLink('/signup/#room/camera','Camera Lab'),navLink('/signup/#room/workspace','Workspace'),navLink('/privacy/','Privacy'));return true;})));
 const reelRows=make('div'),socialRows=make('div');reelRows.className='home-feed-stack member-carousel reels';socialRows.className='home-feed-stack member-carousel social';const beatWheel=make('div');beatWheel.className='home-beat-wheel';const empty=make('p','Shared studio beats are not available yet.');empty.className='dim';beatWheel.append(empty,navLink('/signup/#room/booth','Open Booth'));reelSection.append(sectionHead('home-reels-title','Reels'),reelRows);socialSection.append(sectionHead('home-feed-title','Social'),socialRows,usgsSection);beatSection.append(sectionHead('home-music-title','Trending Beats'),beatWheel);watch.append(nasaSection);
 const channels=panel('card channel-connections');channels.hidden=true;channels.append(make('h3','Your channels'),make('p','Save public creator links. This list stays on this device; provider accounts are not connected yet.'));
 const urlInput=make('input');urlInput.type='url';urlInput.placeholder='Paste a public channel or video URL';urlInput.setAttribute('aria-label','Provider link');
 const labelInput=make('input');labelInput.type='text';labelInput.maxLength=80;labelInput.placeholder='Name (optional)';labelInput.setAttribute('aria-label','Channel label');
 const add=button('Add',()=>guarded(saveLink));const form=make('div');form.className='approved-channels-form';form.append(urlInput,labelInput,add);channels.append(form);
 const channelRows=make('div');channelRows.className='approved-channel-list';channels.append(channelRows);
 const youtubeSection=panel('approved-source-feed');youtubeSection.hidden=true;const youtubeHeader=make('h4','YouTube videos');const youtubeStatus=make('p','');youtubeStatus.setAttribute('role','status');const youtubeCards=make('div');youtubeCards.className='home-watch-wheel member-carousel watch';youtubeSection.append(youtubeHeader,youtubeStatus,youtubeCards);channels.append(youtubeSection);
 const playerPanel=make('div');playerPanel.className='card watch-stage approved-veil-view';playerPanel.hidden=true;playerPanel.setAttribute('aria-label','Veil media viewer');
 const info=make('p','Public sources · provider account connections are separate.');info.className='member-compbine-note';channels.append(info);
 const exploreHead=make('h1','Explore');exploreHead.className='page-title';const exploreNav=make('nav');exploreNav.className='tabs explore-section-links';exploreNav.setAttribute('aria-label','Explore sections');const arcadeSection=panel('channel-lane');arcadeSection.append(sectionHead('explore-arcade-title','Arcade'),make('p','Arcade is not open to members yet.'));for(const [label,section] of [['Watch',watch],['Reels',reelSection],['Social',socialSection],['Trending Beats',beatSection],['Arcade',arcadeSection]]){const b=button(label,()=>section.scrollIntoView?.({block:'start',behavior:'smooth'}));b.className='btn';exploreNav.append(b);}explore.append(exploreHead,exploreNav,channels);privatePanel.append(...Object.values(views),moreDetail);content.append(head,status,privatePanel,playerPanel);const studioPicker=mountApprovedStudioPicker({doc,root:content,navLink,button,make});desk.append(content);shell.append(rail,desk);root.append(shell,moreDrawer);setMore(false);studioPicker.setVisible(false);
 function show(view){if(!active)return;if(view.startsWith('profile.')){const tab=view.slice(8);show('profile');profileUI.selectTab(tab);return;}if(view==='more'){studioPicker.close();setMore(moreDrawer.dataset?.open!=='true');return;}setMore(false);const target=view==='channels'?'explore':view;if(!views[target])return;resetPeopleSearch();if(currentView==='inbox'&&target!=='inbox')inboxUI.close();moreDetail.hidden=true;currentView=target;rememberSection(target==='profile'?'profile.'+profileUI.currentTab():view);closePlayer();studioPicker.setVisible(['home','explore','profile'].includes(target));for(const [id,node] of Object.entries(views)){node.hidden=id!==target;navButtons.get(id).setAttribute('aria-pressed',String(id===target));if(id===target)navButtons.get(id).setAttribute('aria-current','page');else navButtons.get(id).removeAttribute?.('aria-current');}channels.hidden=view!=='channels';if(target==='home'||target==='explore'){const panel=views[target];if(target==='home'){panel.append(peopleTools,beatSection,reelSection,socialSection,watch);}else{panel.append(peopleTools,watch,reelSection,socialSection,beatSection,arcadeSection,channels);};if(view==='channels'){channels.hidden=false;panel.append(peopleTools,channels,watch,reelSection,socialSection,beatSection,arcadeSection);}if(target==='home'&&!mediaControlsMounted&&typeof content.querySelector==='function'){mediaControlsMounted=true;for(const section of mountMediaSections(content,'home',[])){const toggle=section.querySelector('.media-collapse');toggle?.addEventListener('click',()=>setMediaCollapsed(section,section.dataset.collapsed!=='true'));for(const control of section.querySelectorAll('[data-media-swipe]'))control.addEventListener('click',()=>{const track=section.querySelector('[data-media-track]');track?.scrollBy({left:Number(control.dataset.mediaSwipe)*Math.max(180,(track.clientWidth||0)*.8),behavior:'smooth'});refreshMediaSwipe(section);});}}}}

 function cancel(){generation++;clearYoutube();for(const c of controllers){try{c.abort()}catch{}}controllers=[];closePlayer();}
 function clearYoutube(all=true){if(all||lookupScope==='saved'){youtubeRequest++;youtubeBusy=false;lookupScope=null;}youtubeRows=[];youtubeSection.hidden=true;youtubeStatus.textContent='';youtubeCards.replaceChildren();if(all){featuredRows=[];featuredResults.hidden=true;featuredStatus.textContent='';featuredCards.replaceChildren()}}
 function closePlayer(){viewerTicket++;if(viewerAbort){try{viewerAbort.abort()}catch{}viewerAbort=null}if(openedPlayer){try{openedPlayer.pause?.();if(openedPlayer.tagName?.toLowerCase()==='video'){openedPlayer.removeAttribute('src');openedPlayer.load?.()}}catch{}openedPlayer.remove();openedPlayer=null;}playerPanel.replaceChildren();playerPanel.hidden=true;privatePanel.hidden=!active;if(active)studioPicker.setVisible(['home','explore','profile'].includes(currentView)&&moreDetail.hidden);}
 function viewerStart(title,provider,href){resetPeopleSearch();closePlayer();studioPicker.setVisible(false);const heading=make('div');heading.className='member-compbine-veil-head';const back=button('‹',closePlayer);back.setAttribute('aria-label','Back to Compbine');back.title='Back to Compbine';heading.append(back,make('strong','Veil · '+provider));const name=make('h3',title);playerPanel.append(heading,name);if(href)playerPanel.append(external(href,'Open original site (leaves Merswel)'));privatePanel.hidden=true;playerPanel.hidden=false;return viewerTicket;}
 function openSource(item,t,id){if(!active||generation!==t||owner!==id)return false;viewerStart(item.title||'Source',item.provider||'Source',item.link);if(item.description)playerPanel.append(make('p',item.description));playerPanel.append(make('small','This source does not offer verified in-workspace playback.'));return true;}
 // These two official camera-footage assets are matched to their collection metadata; never guess other media URLs.
 const NASA_VERIFIED_URLS={ 'FD 19 Earth':'https://images-assets.nasa.gov/video/FD%2019%20Earth/FD%2019%20Earth~mobile.mp4', 'art002m1200962241_Goodnight-Earth':'https://images-assets.nasa.gov/video/art002m1200962241_Goodnight-Earth/art002m1200962241_Goodnight-Earth~mobile.mp4' };
 async function openNASA(item,t,id){if(!active||generation!==t||owner!==id)return false;const ticket=viewerStart(item.title,'NASA',item.link);if(item.description)playerPanel.append(make('p',item.description));const info=make('p','NASA · archive footage');playerPanel.append(info);const source=NASA_VERIFIED_URLS[item.nasaId],url=nasaPlayableAsset([source],item.nasaId);if(!url){info.textContent='This item remains at NASA; in-workspace playback has not been cleared.';return true;}const video=make('video');video.controls=true;video.preload='none';video.playsInline=true;video.src=url;video.setAttribute('aria-label','NASA-hosted archive footage');video.onerror=()=>{if(ticket===viewerTicket)info.textContent='NASA playback unavailable; use the original source.'};playerPanel.append(video);openedPlayer=video;info.textContent='Official NASA-hosted footage · press Play';return true;}
 function clear(){resetPeopleSearch();setMore(false);studioPicker.setVisible(false);moreDetail.hidden=true;profileUI.clear();inboxUI.clear();if(themeOwned&&doc.documentElement?.dataset)delete doc.documentElement.dataset.theme;themeOwned=false;theme='night';disableApprovedStyles();cancel();following.hidden=true;followingRows.replaceChildren();owner='';active=false;profile=null;curated=[];urlInput.value='';labelInput.value='';privatePanel.hidden=true;nasaRows.replaceChildren();quakeRows.replaceChildren();channelRows.replaceChildren();reelRows.replaceChildren();socialRows.replaceChildren();nasaStatus.textContent='Not loaded.';quakeStatus.textContent='Not loaded.';status.textContent='';}
 function close(){const id=owner;clear();owner=id}
 function reset(){clear()}
 function bind(account){const id=ownerOf(account);if(id!==owner){clear();owner=id||'';}profile=id?account.profile:null;wordmark.textContent=channelWordmark(profile?.display_name);profileUI.bind(account);inboxUI.bind(account);return !!id}
 async function valid(t,id){
  if(!active||generation!==t||owner!==id)return false;
  try{const a=await verify();if(generation!==t)return false;if(ownerOf(a)!==id){clear();status.textContent='Your account changed. Reopen Compbine.';return false;}return true;}catch{if(generation===t){clear();status.textContent='Account verification unavailable.';}return false}
 }
 function drawCurated(){
  channelRows.replaceChildren();if(!curated.length)channelRows.append(make('p','No saved channels yet.'));const followed=curated.filter(x=>['YouTube','Kick','Rumble'].includes(x.provider));following.hidden=!followed.length;followingRows.replaceChildren();for(const item of followed){const card=make('article');card.className='card home-media';card.append(make('strong',item.label||item.provider),make('small','Saved · '+item.provider),link(item.link,'View in Veil',(t,id)=>{if(item.provider==='YouTube'){show('channels');return lookupYoutube(item,t,id);}return item.embed?loadPlayer(item,t,id):openSource({...item,title:item.label||item.provider},t,id);}));followingRows.append(card);}
  for(const [rows,list,empty] of [[reelRows,curated.filter(x=>x.provider==='TikTok'&&x.embed||x.provider==='Instagram'&&x.link.includes('/reel/')||x.provider==='Facebook'&&x.link.includes('/reel/')),'No saved short videos yet.'],[socialRows,curated.filter(x=>['Facebook','Instagram','TikTok'].includes(x.provider)&&!x.embed&&!x.link.includes('/reel/')),'No saved social sources yet.']]){rows.replaceChildren();if(rows===socialRows)rows.append(officialCard);const shorts=rows===reelRows?featuredRows.filter(x=>/(?:^|\s)#shorts\b/i.test(x.title)):[];for(const item of shorts){const viewer=(t,id)=>item.embed?loadYoutube(item,t,id):openSource({title:item.title,provider:'YouTube',link:item.watchUrl},t,id);rows.append(mediaCard({title:item.title,source:'YouTube · Shorts',detail:item.channelTitle,thumbnail:item.thumbnail,href:item.watchUrl,viewer,kind:'reel'}));}if(!list.length&&!shorts.length){rows.append(make('p',empty));}for(const item of list){const card=make('article');card.className='card home-media';card.append(make('strong',item.label||item.provider),make('small','Saved · '+item.provider),link(item.link,'View in Veil',(t,id)=>item.embed?loadPlayer(item,t,id):openSource({...item,title:item.label||item.provider},t,id)));rows.append(card);}}
  for(const item of curated){
   const row=make('div');row.className='channel-card card';row.append(make('strong',item.label||item.provider),make('small',item.provider+' · '+item.id));
   const actions=make('div');actions.className='card-action-row';actions.append(link(item.link,'View in Veil',(t,id)=>item.embed&&item.provider!=='YouTube'?loadPlayer(item,t,id):item.provider==='YouTube'?lookupYoutube(item,t,id):openSource({...item,title:item.label||item.provider},t,id)));
   // YouTube requires the Made for Kids lookup before enabling an embed:
   // until a Data API backend is configured, public watch links remain usable.
   if(item.embed&&item.provider!=='YouTube')actions.append(button('Play here',()=>guarded((t,id)=>loadPlayer(item,t,id))));
   if(item.provider==='YouTube'){
    if(typeof discoverYoutube==='function'){const lookup=button(item.embed?'Verify video':'Find videos',()=>guarded((t,id)=>lookupYoutube(item,t,id)));lookup.disabled=youtubeBusy;actions.append(lookup);}
    else row.append(make('small','YouTube discovery requires API setup.'));
   }
   actions.append(button('Remove',()=>guarded(()=>removeLink(item))));row.append(actions);channelRows.append(row);
  }
 }
 async function guarded(fn){if(!active||!owner)return false;const t=generation,id=owner;if(!await valid(t,id))return false;try{return await fn(t,id)}catch(e){if(generation===t)status.textContent=e.message||'Action unavailable.';return false}}
 function persist(next){saveCurated(store(),owner,next);curated=next;drawCurated()}
 function saveLink(){const item=canonicalProviderLink(urlInput.value);if(!item)throw Error('Use a supported HTTPS public link from YouTube, Kick, Rumble, TikTok, Facebook or Instagram.');
  const latest=readCurated(store(),owner);if(latest.some(x=>x.link===item.link))throw Error('Already saved on this device.');
  if(latest.length>=100)throw Error('Device list is full (100 saved links).');
  persist([...latest,{...item,label:clean(labelInput.value,80)}]);urlInput.value=labelInput.value='';status.textContent='Channel saved on this device.';return true;
 }
 function removeLink(item){clearYoutube(false);persist(readCurated(store(),owner).filter(x=>x.link!==item.link));closePlayer();status.textContent='Removed from this device.';return true}
 async function lookupYoutube(item,t,id,featured=false){
  if(typeof discoverYoutube!=='function'||youtubeBusy)return false;
  const target=canonicalProviderLink(item.link);if(!target||target.provider!=='YouTube'||!(featured?FEATURED_YOUTUBE.some(x=>x.link===target.link):curated.some(x=>x.link===target.link)))return false;
  const ticket=++youtubeRequest;const section=featured?featuredResults:youtubeSection,header=featured?featuredHeader:youtubeHeader,caption=featured?featuredStatus:youtubeStatus,cards=featured?featuredCards:youtubeCards;youtubeBusy=true;lookupScope=featured?'featured':'saved';if(featured)featuredRows=[];else youtubeRows=[];cards.replaceChildren();section.hidden=false;header.textContent=item.label||'YouTube videos';caption.textContent='Checking YouTube…';closePlayer();drawCurated();
  try{
   const json=await discoverYoutube(target.link);
   if(ticket!==youtubeRequest||!await valid(t,id)||ticket!==youtubeRequest)return false;
   const rows=normalizeYoutubeDiscovery(json,target.link);if(featured)featuredRows=rows;else youtubeRows=rows;drawYoutube(rows,cards);caption.textContent=rows.length?'YouTube · fetched '+renderDate(new Date().toISOString()):'No public videos returned for this link.';return true;
  }catch{
   if(ticket===youtubeRequest&&generation===t&&owner===id){cards.replaceChildren();caption.textContent='YouTube lookup unavailable. Open the original link or try again later.';cards.append(external(target.link,'Open original site (leaves Merswel)'));}
   return false;
  }finally{if(ticket===youtubeRequest&&generation===t&&owner===id){youtubeBusy=false;lookupScope=null;drawCurated();}}
 }
 function mediaCard({title,source,detail,thumbnail,href,viewer,kind='watch',play=null,notice=''}){const card=make('article');card.className='card home-media '+kind;const cover=link(href,'',viewer);cover.className='channel-cover '+(kind==='watch'?'watch-cover':'');cover.setAttribute('aria-label','View '+title+' in Veil');if(thumbnail){const img=make('img');img.src=thumbnail;img.loading='lazy';img.referrerPolicy='no-referrer';img.alt='';cover.append(img);}else{cover.append(make('span','▶'));}const meta=make('div');meta.className='channel-meta';const text=make('div');const src=make('p',source);src.className='channel-source';const name=make('h3',title);const desc=make('p',detail);desc.className='dim';text.append(src,name,desc);const actions=make('div');actions.className='card-action-row';if(play)actions.append(button('Play here',play));else actions.append(link(href,'View in Veil',viewer));if(notice)actions.append(make('small',notice));meta.append(text,actions);card.append(cover,meta);return card;}
 function drawYoutube(rows,cards){cards.replaceChildren();for(const item of rows){const viewer=(t,id)=>item.embed?loadYoutube(item,t,id):openSource({title:item.title,provider:'YouTube',link:item.watchUrl},t,id);cards.append(mediaCard({title:item.title,source:'YouTube',detail:item.channelTitle+' · '+renderDate(item.publishedAt),thumbnail:item.thumbnail,href:item.watchUrl,viewer,play:item.embed?()=>guarded(viewer):null,notice:item.embed?'':item.madeForKids===true?'Made for kids · watch at source.':item.madeForKids===null?'Audience status unavailable · watch at source.':'Embedded playback unavailable.'}));}if(mediaControlsMounted)refreshMediaSwipe(watch);}
 function loadYoutube(item,t,id){
  if(!(youtubeRows.includes(item)||featuredRows.includes(item))||item.madeForKids!==false||item.embeddable!==true||!item.embed||generation!==t||owner!==id||!active)return false;
  const c=canonicalProviderLink(item.watchUrl);if(!c||c.provider!=='YouTube'||!c.embed||c.id!==item.id)return false;
  viewerStart(item.title,'YouTube',item.watchUrl);const frame=make('iframe');frame.title='YouTube official player';frame.loading='lazy';frame.allow='fullscreen; encrypted-media; picture-in-picture';frame.allowFullscreen=true;frame.referrerPolicy='strict-origin-when-cross-origin';frame.src=c.embed;
  const note=make('p','Hosted by YouTube · '+item.channelTitle+'. Provider playback terms and availability apply.');playerPanel.append(frame,note);openedPlayer=frame;return true;
 }
 function loadPlayer(item,t,id){if(generation!==t||owner!==id||!active)return false;const c=canonicalProviderLink(item.link);if(!c?.embed||c.provider==='YouTube')return false;viewerStart(item.label||c.provider,c.provider,c.link);const frame=make('iframe');frame.title=c.provider+' official player';frame.loading='lazy';frame.allow='fullscreen; encrypted-media; picture-in-picture';frame.allowFullscreen=true;frame.referrerPolicy='strict-origin-when-cross-origin';frame.src=c.embed;
  // Only vetted provider endpoints can become an iframe. No script injection or raw media extraction.
  const note=make('p','Hosted by '+c.provider+'. The provider controls availability, advertising and playback.');playerPanel.append(frame,note);openedPlayer=frame;return true;
 }
 const renderDate=v=>v?new Date(v).toLocaleString():'Date unavailable';
 function drawNASA(rows){nasaRows.replaceChildren();if(!rows.length)nasaRows.append(make('p','No matching NASA videos in this response.'));
  for(const r of rows){nasaRows.append(mediaCard({title:r.title,source:'NASA',detail:r.credit+' · '+renderDate(r.created),thumbnail:r.thumb,href:r.link,viewer:(t,id)=>openNASA(r,t,id)}));}
 }
 function drawUSGS(rows){quakeRows.replaceChildren();if(!rows.length)quakeRows.append(make('p','No matching magnitude 4.5+ events in this response.'));
  for(const r of rows){const card=make('article');card.className='card home-media social';const meta=make('div');meta.className='channel-meta';meta.append(make('strong','M '+r.magnitude.toFixed(1)),make('span',r.location),make('small',renderDate(r.created)),link(r.link,'USGS event',(t,id)=>openSource({title:'M '+r.magnitude.toFixed(1)+' · '+r.location,provider:'USGS',link:r.link,description:renderDate(r.created)},t,id)));card.append(meta);quakeRows.append(card);}
 }
 const fetching=new Map();
 async function refresh(source){
  if(!active||!owner)return;const t=generation,id=owner;if(!await valid(t,id))return;
  if(fetching.get(source)===t)return;fetching.set(source,t);
  const isNASA=source==='nasa',rows=isNASA?nasaRows:quakeRows,caption=isNASA?nasaStatus:quakeStatus;
  rows.replaceChildren();caption.textContent='Loading official source…';const abort=new AbortController();controllers.push(abort);
  const timer=setTimeout(()=>abort.abort(),10000);timer.unref?.();
  try{
   const res=await fetchImpl(isNASA?NASA_URL:USGS_URL,{signal:abort.signal,credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});
   if(!res?.ok)throw Error('Official source unavailable (HTTP '+String(res?.status||'error')+').');
   const json=await res.json();if(!await valid(t,id))return;
   const fetched=renderDate(new Date().toISOString());
   if(isNASA){drawNASA(normalizeNASA(json));caption.textContent='Fetched '+fetched+' · NASA archive (not a live broadcast).'}
   else{const data=normalizeUSGS(json);drawUSGS(data.rows);caption.textContent='Source updated '+renderDate(data.updated)+' · fetched '+fetched+' · M4.5+ past day; informational, not an emergency warning.';}
  }catch(e){if(active&&generation===t&&owner===id){rows.replaceChildren();caption.textContent='Unable to load '+(isNASA?'NASA':'USGS')+'. Use the official link or try Refresh.';}}
  finally{clearTimeout(timer);controllers=controllers.filter(c=>c!==abort);if(fetching.get(source)===t)fetching.delete(source)}
 }
 async function open(){
  if(!owner){status.textContent='Verify your member account first.';return false;}
  if(active)return true;active=true;const t=++generation,id=owner;
  if(!await valid(t,id))return false;if(!await approvedStyles(t,id))return false;try{const saved=store().getItem(themeKey());applyTheme(['night','midnight','system','light'].includes(saved)?saved:'night');}catch{applyTheme('night');}privatePanel.hidden=false;const section=compbineSection(new URLSearchParams(doc.location?.search||'').get('section'));if(section.startsWith('more.')){const [,detail,...previousParts]=section.split('.'),previous=previousParts.join('.');show(previous);openMoreDetail(detail,MORE_DETAILS[detail]);}else show(section);const priorSearch=doc.defaultView?.history?.state?.mwPeopleSearch;if(priorSearch?.owner===owner&&priorSearch?.section===currentSection&&['home','explore','channels'].includes(currentSection)&&typeof priorSearch.query==='string'){peopleSearchButton.onclick();peopleInput.value=priorSearch.query;void peopleForm.onsubmit({preventDefault(){}});}
  try{curated=readCurated(store(),id);drawCurated();}
  catch(e){curated=[];drawCurated();status.textContent=e.message;}
  await Promise.allSettled([refresh('nasa'),refresh('usgs'),...(autoDiscover&&typeof discoverYoutube==='function'?[lookupYoutube(FEATURED_YOUTUBE[0],t,id,true)]:[])]);return active&&generation===t;
 }
 return {bind,open,close,reset};
}
