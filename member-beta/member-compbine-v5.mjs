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
export function createMemberCompbineRoom({doc,verify,storage=null,fetchImpl=globalThis.fetch,discoverYoutube=null,autoDiscover=false}){
 const root=doc.getElementById('compbine-content');if(!root)throw Error('Compbine content unavailable.');
 const make=(tag,label)=>{const e=doc.createElement(tag);if(label!=null)e.textContent=label;return e};
 const button=(label,fn)=>{const e=make('button',label);e.type='button';e.onclick=fn;return e};
 const external=(href,label)=>{const e=make('a',label);e.href=href;e.target='_blank';e.rel='noopener noreferrer';return e};
 const link=(href,label,fn)=>{const e=make('a',label);e.href=href;e.onclick=event=>{event?.preventDefault?.();return guarded((t,id)=>fn?fn(t,id):openSource({title:label,link:href},t,id))};return e};
 const panel=(cls)=>{const e=make('section');e.className=cls;return e};
 let owner='',generation=0,active=false,curated=[],controllers=[],openedPlayer=null,youtubeRequest=0,youtubeBusy=false,youtubeRows=[],featuredRows=[],viewerTicket=0,viewerAbort=null,profile=null,lookupScope=null,currentView='home';
 const store=()=>storage??globalThis.localStorage;
 root.classList?.add('member-compbine-room');root.replaceChildren();
 const head=panel('member-compbine-head');head.append(make('h2','Compbine'));
 const intro=make('p','Your channels, discovery and current events in one place.');intro.className='member-compbine-subtitle';
 const status=make('p','');status.setAttribute('role','status');status.className='member-compbine-status';
 const privatePanel=panel('member-compbine-private');privatePanel.hidden=true;
 const tabs=make('nav');tabs.className='member-compbine-tabs member-compbine-main-tabs';tabs.setAttribute('aria-label','Compbine navigation');
 const navNames=[['home','Home'],['explore','Explore'],['studio','Studio'],['inbox','Inbox'],['profile','Profile'],['more','More']];
 const navButtons=new Map();for(const [id,label] of navNames){const b=button(label,()=>show(id));b.setAttribute('aria-pressed','false');navButtons.set(id,b);tabs.append(b);}
 const home=panel('member-compbine-home'),explore=panel('member-compbine-explore'),studio=panel('member-compbine-section'),inbox=panel('member-compbine-section'),profileView=panel('member-compbine-section'),more=panel('member-compbine-section');
 const views={home,explore,studio,inbox,profile:profileView,more};
 const navLink=(href,label)=>{const a=make('a',label);a.href=href;a.className='member-compbine-tool';return a;};
 const studioLinks=make('div');studioLinks.className='member-compbine-tool-grid';for(const [label,href] of [['Booth','/signup/#room/booth'],['Camera Lab','/signup/#room/camera'],['Design','/signup/#room/studio'],['Media','/signup/#room/media']]) studioLinks.append(navLink(href,label));studio.append(make('h3','Studio'),studioLinks);
 inbox.append(make('h3','Inbox'),make('p','Messaging connections are not available yet.'));
 const displayName=make('strong',''),userHandle=make('small',''),profileTools=make('div');profileTools.className='member-compbine-tool-grid';profileTools.append(navLink('/signup/?account=1&tab=profile','My profile'),navLink('/signup/?account=1&tab=search','Find members'));profileView.append(make('h3','Profile'),displayName,userHandle,profileTools);
 const moreTools=make('div');moreTools.className='member-compbine-tool-grid';for(const [label,href] of [['Settings','/signup/?account=1&tab=settings'],['Workspace','/signup/#room/workspace'],['Veil','/signup/#room/browser'],['CRM','/signup/#room/crm'],['Finance','/signup/#room/finance']])moreTools.append(navLink(href,label));more.append(make('h3','More'),moreTools);
 const watch=panel('member-compbine-section member-compbine-watch'),watchHead=make('div');watchHead.className='member-compbine-section-head';watchHead.append(make('h3','Watch'),button('My channels',()=>show('channels')));watch.append(watchHead);
 const featuredButtons=make('div');featuredButtons.className='member-compbine-featured';const featuredResults=panel('member-compbine-youtube');const featuredHeader=make('h4','YouTube'),featuredStatus=make('p','Choose a video category.');featuredStatus.setAttribute('role','status');const featuredCards=make('div');featuredCards.className='member-compbine-row';featuredResults.append(featuredHeader,featuredStatus,featuredCards);featuredResults.hidden=true;
 for(const item of FEATURED_YOUTUBE){const b=button(item.label,()=>guarded((t,id)=>lookupYoutube(item,t,id,true)));featuredButtons.append(b);}
 const following=make('div'),followingRows=make('div');followingRows.className='member-compbine-row';following.append(make('h4','Following'),followingRows);following.hidden=true;watch.append(featuredButtons,featuredResults,following);
 const nasaSection=panel('member-compbine-section');const discoverHead=make('div');discoverHead.className='member-compbine-section-head';discoverHead.append(make('h3','NASA · Science'),button('Refresh',()=>refresh('nasa')));
 const nasaStatus=make('p','Not loaded.');const nasaRows=make('div');nasaRows.className='member-compbine-row';nasaSection.append(discoverHead,nasaStatus,nasaRows,link('https://images.nasa.gov/','NASA Image and Video Library'));
 const usgsSection=panel('member-compbine-section');const quakeHead=make('div');quakeHead.className='member-compbine-section-head';quakeHead.append(make('h3','USGS · Current events'),button('Refresh',()=>refresh('usgs')));
 const quakeStatus=make('p','Not loaded.');const quakeRows=make('div');quakeRows.className='member-compbine-row';usgsSection.append(quakeHead,quakeStatus,quakeRows,link('https://earthquake.usgs.gov/earthquakes/map/','USGS earthquake map'));
 const reelSection=panel('member-compbine-section'),socialSection=panel('member-compbine-section'),beatSection=panel('member-compbine-section');
 const officialCard=panel('member-compbine-card member-compbine-official');officialCard.append(make('strong','Merswel'),make('small','Official platform page'),button('Open page',()=>guarded((t,id)=>{if(!active||owner!==id||generation!==t)return false;viewerStart('Merswel','Official page',null);playerPanel.append(make('p','Create, connect and showcase on Merswel OS.'),make('h4','Live tools'),navLink('/','Merswel OS'),navLink('/signup/#room/booth','Booth'),navLink('/signup/#room/camera','Camera Lab'),navLink('/signup/#room/workspace','Workspace'),navLink('/privacy/','Privacy'));return true;})));
 const reelRows=make('div'),socialRows=make('div');reelRows.className=socialRows.className='member-compbine-row';reelSection.append(make('h3','Reels'),reelRows);socialSection.append(make('h3','Social'),officialCard,socialRows);beatSection.append(make('h3','Trending Beats'),make('p','Shared studio beats are not available yet.'),navLink('/signup/#room/booth','Open Booth'));
 const channels=panel('member-compbine-section');channels.hidden=true;channels.append(make('h3','Your channels'),make('p','Save public creator links. This list stays on this device; provider accounts are not connected yet.'));
 const urlInput=make('input');urlInput.type='url';urlInput.placeholder='Paste a public channel or video URL';urlInput.setAttribute('aria-label','Provider link');
 const labelInput=make('input');labelInput.type='text';labelInput.maxLength=80;labelInput.placeholder='Name (optional)';labelInput.setAttribute('aria-label','Channel label');
 const add=button('Add',()=>guarded(saveLink));const form=make('div');form.className='member-compbine-add';form.append(urlInput,labelInput,add);channels.append(form);
 const channelRows=make('div');channelRows.className='member-compbine-channels';channels.append(channelRows);
 const youtubeSection=panel('member-compbine-youtube');youtubeSection.hidden=true;const youtubeHeader=make('h4','YouTube videos');const youtubeStatus=make('p','');youtubeStatus.setAttribute('role','status');const youtubeCards=make('div');youtubeCards.className='member-compbine-row';youtubeSection.append(youtubeHeader,youtubeStatus,youtubeCards);channels.append(youtubeSection);
 const playerPanel=make('div');playerPanel.className='member-compbine-player';playerPanel.hidden=true;playerPanel.setAttribute('aria-label','Veil media viewer');
 const info=make('p','Public sources · provider account connections are separate.');info.className='member-compbine-note';channels.append(info);
 explore.append(channels);privatePanel.append(...Object.values(views),tabs);root.append(head,intro,status,privatePanel,playerPanel);
 function show(view){if(!active)return;const target=view==='channels'?'explore':view;if(!views[target])return;currentView=target;closePlayer();for(const [id,node] of Object.entries(views)){node.hidden=id!==target;navButtons.get(id).setAttribute('aria-pressed',String(id===target));}channels.hidden=view!=='channels';if(target==='home'||target==='explore'){const panel=views[target];if(target==='home'){panel.append(watch,nasaSection,usgsSection,reelSection,socialSection,beatSection);}else{panel.append(watch,nasaSection,usgsSection,reelSection,socialSection,beatSection,channels);};if(view==='channels'){channels.hidden=false;panel.append(channels,watch,nasaSection,usgsSection,reelSection,socialSection,beatSection);}}}

 function cancel(){generation++;clearYoutube();for(const c of controllers){try{c.abort()}catch{}}controllers=[];closePlayer();}
 function clearYoutube(all=true){if(all||lookupScope==='saved'){youtubeRequest++;youtubeBusy=false;lookupScope=null;}youtubeRows=[];youtubeSection.hidden=true;youtubeStatus.textContent='';youtubeCards.replaceChildren();if(all){featuredRows=[];featuredResults.hidden=true;featuredStatus.textContent='';featuredCards.replaceChildren()}}
 function closePlayer(){viewerTicket++;if(viewerAbort){try{viewerAbort.abort()}catch{}viewerAbort=null}if(openedPlayer){try{openedPlayer.pause?.();if(openedPlayer.tagName?.toLowerCase()==='video'){openedPlayer.removeAttribute('src');openedPlayer.load?.()}}catch{}openedPlayer.remove();openedPlayer=null;}playerPanel.replaceChildren();playerPanel.hidden=true;privatePanel.hidden=!active;}
 function viewerStart(title,provider,href){closePlayer();const heading=make('div');heading.className='member-compbine-veil-head';const back=button('‹',closePlayer);back.setAttribute('aria-label','Back to Compbine');back.title='Back to Compbine';heading.append(back,make('strong','Veil · '+provider));const name=make('h3',title);playerPanel.append(heading,name);if(href)playerPanel.append(external(href,'Open original site (leaves Merswel)'));privatePanel.hidden=true;playerPanel.hidden=false;return viewerTicket;}
 function openSource(item,t,id){if(!active||generation!==t||owner!==id)return false;viewerStart(item.title||'Source',item.provider||'Source',item.link);if(item.description)playerPanel.append(make('p',item.description));playerPanel.append(make('small','This source does not offer verified in-workspace playback.'));return true;}
 // These two official camera-footage assets are matched to their collection metadata; never guess other media URLs.
 const NASA_VERIFIED_URLS={ 'FD 19 Earth':'https://images-assets.nasa.gov/video/FD%2019%20Earth/FD%2019%20Earth~mobile.mp4', 'art002m1200962241_Goodnight-Earth':'https://images-assets.nasa.gov/video/art002m1200962241_Goodnight-Earth/art002m1200962241_Goodnight-Earth~mobile.mp4' };
 async function openNASA(item,t,id){if(!active||generation!==t||owner!==id)return false;const ticket=viewerStart(item.title,'NASA',item.link);if(item.description)playerPanel.append(make('p',item.description));const info=make('p','NASA · archive footage');playerPanel.append(info);const source=NASA_VERIFIED_URLS[item.nasaId],url=nasaPlayableAsset([source],item.nasaId);if(!url){info.textContent='This item remains at NASA; in-workspace playback has not been cleared.';return true;}const video=make('video');video.controls=true;video.preload='none';video.playsInline=true;video.src=url;video.setAttribute('aria-label','NASA-hosted archive footage');video.onerror=()=>{if(ticket===viewerTicket)info.textContent='NASA playback unavailable; use the original source.'};playerPanel.append(video);openedPlayer=video;info.textContent='Official NASA-hosted footage · press Play';return true;}
 function clear(){cancel();following.hidden=true;followingRows.replaceChildren();owner='';active=false;profile=null;displayName.textContent='';userHandle.textContent='';curated=[];urlInput.value='';labelInput.value='';privatePanel.hidden=true;nasaRows.replaceChildren();quakeRows.replaceChildren();channelRows.replaceChildren();reelRows.replaceChildren();socialRows.replaceChildren();nasaStatus.textContent='Not loaded.';quakeStatus.textContent='Not loaded.';status.textContent='';}
 function close(){const id=owner;clear();owner=id}
 function reset(){clear()}
 function bind(account){const id=ownerOf(account);if(id!==owner){clear();owner=id||'';}profile=id?account.profile:null;displayName.textContent=clean(profile?.display_name,120);userHandle.textContent=profile?.handle?'@'+clean(profile.handle,25):'';return !!id}
 async function valid(t,id){
  if(!active||generation!==t||owner!==id)return false;
  try{const a=await verify();if(generation!==t)return false;if(ownerOf(a)!==id){clear();status.textContent='Your account changed. Reopen Compbine.';return false;}return true;}catch{if(generation===t){clear();status.textContent='Account verification unavailable.';}return false}
 }
 function drawCurated(){
  channelRows.replaceChildren();if(!curated.length)channelRows.append(make('p','No saved channels yet.'));const followed=curated.filter(x=>['YouTube','Kick','Rumble'].includes(x.provider));following.hidden=!followed.length;followingRows.replaceChildren();for(const item of followed){const card=panel('member-compbine-card');card.append(make('strong',item.label||item.provider),make('small','Saved · '+item.provider),link(item.link,'View in Veil',(t,id)=>{if(item.provider==='YouTube'){show('channels');return lookupYoutube(item,t,id);}return item.embed?loadPlayer(item,t,id):openSource({...item,title:item.label||item.provider},t,id);}));followingRows.append(card);}
  for(const [rows,list,empty] of [[reelRows,curated.filter(x=>x.provider==='TikTok'&&x.embed||x.provider==='Instagram'&&x.link.includes('/reel/')||x.provider==='Facebook'&&x.link.includes('/reel/')),'No saved short videos yet.'],[socialRows,curated.filter(x=>['Facebook','Instagram','TikTok'].includes(x.provider)&&!x.embed&&!x.link.includes('/reel/')),'No saved social sources yet.']]){rows.replaceChildren();if(!list.length){rows.append(make('p',empty));}for(const item of list){const card=panel('member-compbine-card');card.append(make('strong',item.label||item.provider),make('small','Saved · '+item.provider),link(item.link,'View in Veil',(t,id)=>item.embed?loadPlayer(item,t,id):openSource({...item,title:item.label||item.provider},t,id)));rows.append(card);}}
  for(const item of curated){
   const row=make('div');row.className='member-compbine-channel';row.append(make('strong',item.label||item.provider),make('small',item.provider+' · '+item.id));
   const actions=make('div');actions.className='member-compbine-channel-actions';actions.append(link(item.link,'View in Veil',(t,id)=>item.embed&&item.provider!=='YouTube'?loadPlayer(item,t,id):item.provider==='YouTube'?lookupYoutube(item,t,id):openSource({...item,title:item.label||item.provider},t,id)));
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
 function drawYoutube(rows,cards){
  cards.replaceChildren();
  for(const item of rows){
   const card=panel('member-compbine-card');if(item.thumbnail){const img=make('img');img.src=item.thumbnail;img.loading='lazy';img.referrerPolicy='no-referrer';img.alt='';card.append(img);}
   card.append(make('strong',item.title),make('small','YouTube · '+item.channelTitle+' · '+renderDate(item.publishedAt)),link(item.watchUrl,item.embed?'Watch in Veil':'View in Veil',(t,id)=>item.embed?loadYoutube(item,t,id):openSource({title:item.title,provider:'YouTube',link:item.watchUrl},t,id)));
   if(item.embed)card.append(button('Play here',()=>guarded((t,id)=>loadYoutube(item,t,id))));
   else card.append(make('small',item.madeForKids===true?'Made for kids · watch at source.':item.madeForKids===null?'Audience status unavailable · watch at source.':'Embedded playback unavailable.'));
   cards.append(card);
  }
 }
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
  for(const r of rows){const card=panel('member-compbine-card');if(r.thumb){const img=make('img');img.src=r.thumb;img.loading='lazy';img.alt='';card.append(img)}card.append(make('strong',r.title),make('small',r.credit+' · '+renderDate(r.created)),link(r.link,NASA_NATIVE.has(r.nasaId)?'Watch in Veil':'View in Veil',(t,id)=>openNASA(r,t,id)));nasaRows.append(card);}
 }
 function drawUSGS(rows){quakeRows.replaceChildren();if(!rows.length)quakeRows.append(make('p','No matching magnitude 4.5+ events in this response.'));
  for(const r of rows){const card=panel('member-compbine-quake');card.append(make('strong','M '+r.magnitude.toFixed(1)),make('span',r.location),make('small',renderDate(r.created)),link(r.link,'USGS event',(t,id)=>openSource({title:'M '+r.magnitude.toFixed(1)+' · '+r.location,provider:'USGS',link:r.link,description:renderDate(r.created)},t,id)));quakeRows.append(card);}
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
  if(!await valid(t,id))return false;privatePanel.hidden=false;show('home');
  try{curated=readCurated(store(),id);drawCurated();}
  catch(e){curated=[];drawCurated();status.textContent=e.message;}
  await Promise.allSettled([refresh('nasa'),refresh('usgs'),...(autoDiscover&&typeof discoverYoutube==='function'?[lookupYoutube(FEATURED_YOUTUBE[0],t,id,true)]:[])]);return active&&generation===t;
 }
 return {bind,open,close,reset};
}
