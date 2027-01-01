/* The approved Creator Studio structure and icons from member-studio-spaces.js.
   Member-room links point only to the currently available member tools. */
const studioIcons={
 booth:'<rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0m-7 7v3m-3 0h6"/>',
 effects:'<path d="m12 3 2.3 6.7L21 12l-6.7 2.3L12 21l-2.3-6.7L3 12l6.7-2.3L12 3z"/>',
 art:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8" cy="9" r="1.5"/><path d="m4 18 7-7 4 4 2-2 4 4"/>',
 live:'<circle cx="12" cy="12" r="2"/><path d="M7 17a7 7 0 0 1 0-10m10 0a7 7 0 0 1 0 10M4 20a11 11 0 0 1 0-16m16 0a11 11 0 0 1 0 16"/>'
};
const rooms=[
 ['booth','Booth','Record a take, pick a beat, and work on your mix.','Open Booth','booth',''],
 ['effects','Effects Lab','Try a camera look and check the framing off air.','Open Camera Lab','camera','The dedicated Effects Lab is not connected yet.'],
 ['live','LIVE desk','Plan the show and run a private rehearsal.','Open Camera Lab','camera','Camera tools are available; live broadcast and scheduling are not connected.'],
 ['art','Promo Studio','Make a flyer, social post, or product spotlight for what you sell.','Open Promo Studio','studio','Design workspace available; publishing connections are not enabled.']
];
const metricLabels=['Project views','Profile views','Likes','Published comments','Copied share links','Estimated earnings'];
export function mountApprovedStudio({doc,root,navLink,button,make}){
 if(!root)return;
 const el=(tag,text='',cls='')=>{
  const e=typeof make==='function'?make(tag,text):doc.createElement(tag);
  if(text)e.textContent=text;if(cls)e.className=cls;return e;
 };
 const zone=(title,id,cls='studio-zone')=>{
  const s=el('section','',cls),h=el('div','','channel-lane-head'),heading=el('h2',title);
  if(id){heading.id=id;s.setAttribute('aria-labelledby',id);}
  h.append(heading);s.append(h);return s;
 };
 const tool=(route,label,primary=false)=>{
  const e=navLink('/signup/#room/'+route,label);
  e.classList?.add('btn');if(primary)e.setAttribute('data-mw-primary','');else e.setAttribute('data-mw-secondary','');
  return e;
 };
 const disabled=(label,cls='btn')=>{const b=el('button',label,cls);b.type='button';b.disabled=true;return b;};
 const emblem=(kind)=>{
  const node=el('span','','studio-emblem studio-emblem-'+kind);node.setAttribute('aria-hidden','true');
  // Static, trusted SVG fragments copied from the approved Studio.
  node.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round">'+studioIcons[kind]+'</svg>';
  return node;
 };
 root.replaceChildren();
 const head=el('header','','studio-space-head'),title=el('div');
 title.append(el('p','Merswel / Create','eyebrow'),el('h1','Creator Studio','page-title'),el('p','Start a take, shape a post, or get ready to go live.','intro'));head.append(title);root.append(head);
 const roomSection=zone('Rooms','studio-rooms'),doors=el('div','','studio-doors');
 for(const [kind,name,copy,label,route,notice] of rooms){
  const card=el('article','','card studio-door'),content=el('div');
  content.append(el('h3',name),el('p',copy,'dim'),tool(route,label,true));if(notice)content.append(el('small',notice,'dim'));
  card.append(emblem(kind),content);doors.append(card);
 }
 roomSection.append(doors);root.append(roomSection);
 const drafts=zone('Drafts','studio-drafts');
 drafts.append(el('p','Your saved drafts are in their respective workspaces. A combined draft list is not connected.','dim'));
 const draftActions=el('div','','row');draftActions.append(tool('workspace','Open Workspace'),tool('media','Shared Media'));drafts.append(draftActions);root.append(drafts);
 // Preserve the approved Performance panel architecture; no sample figures,
 // charts, or implied metrics where the member analytics backend is absent.
 const performance=el('div','','studio-zone studio-performance'),insights=el('section','','insights stack'),insHead=el('div','','ins-head'),info=el('div');
 info.append(el('p','Creator Studio / Overview','eyebrow'),el('h2','Performance'),el('p','Live creator analytics are not connected.','dim'));insHead.append(info);insights.append(insHead);
 const kpis=el('div','','ins-kpis');kpis.setAttribute('role','group');kpis.setAttribute('aria-label','Metrics');
 for(const metric of metricLabels){const k=el('button','','ins-kpi');k.type='button';k.disabled=true;k.append(el('span',metric),el('strong','Not connected'));kpis.append(k);}insights.append(kpis);
 const trend=el('div','','card ins-trend'),empty=el('div','','empty-insight');trend.append(el('p','Browser activity','eyebrow'),el('h3','Project views'));empty.append(el('p','No verified activity data is connected.','dim'));trend.append(empty);insights.append(trend);
 const posts=el('div','','card ins-posts'),postHead=el('div','','ins-head'),postTitle=el('div');postTitle.append(el('p','Post breakdown','eyebrow'),el('h3','Showcase activity'));postHead.append(postTitle);posts.append(postHead,el('p','Post metrics are not connected.','dim'));insights.append(posts);performance.append(insights);root.append(performance);
 const support=zone('Support setup','');support.append(el('p','Tips, subscriptions, and payouts are not connected.','dim'),disabled('Preview support options'));root.append(support);
}

/* The approved floating plus and four-room picker, separate from More. */
export function mountApprovedStudioPicker({doc,root,navLink,button,make}){
 const el=(tag,text='',cls='')=>{const e=make(tag,text);if(cls)e.className=cls;return e;};
 const launcher=button('+',()=>{if(picker.open)close();else open();});launcher.id='studio-launcher';launcher.className='studio-launcher';launcher.setAttribute('data-studio-launch','');launcher.setAttribute('aria-label','Open Studio rooms');launcher.setAttribute('aria-haspopup','dialog');launcher.setAttribute('aria-expanded','false');launcher.setAttribute('aria-controls','studio-room-picker');launcher.title='Studio rooms';
 if(doc.createElementNS){launcher.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>';}
 const picker=el('dialog','','studio-room-picker');picker.id='studio-room-picker';picker.setAttribute('aria-labelledby','studio-picker-title');const surface=el('div','','studio-picker-surface');const header=el('header'),titles=el('div'),title=el('h2','Choose a room');title.id='studio-picker-title';titles.append(el('p','Creator Studio','eyebrow'),title);const x=button('×',()=>close());x.className='icon-tile studio-picker-close';x.setAttribute('aria-label','Close Studio picker');header.append(titles,x);const shortcuts=el('nav');shortcuts.id='studio-room-shortcuts';shortcuts.setAttribute('aria-label','Creator Studio rooms');
 rooms.forEach(([kind,name,copy,,,notice],i)=>{const route=rooms[i][4],a=navLink('/signup/#room/'+route,name);a.className='studio-launch-choice';a.setAttribute('data-flight',String(i));a.textContent='';const emblem=el('span','','studio-emblem studio-emblem-'+kind);emblem.setAttribute('aria-hidden','true');emblem.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round">'+studioIcons[kind]+'</svg>';const desc=el('span','','room-shortcut-copy');desc.append(el('strong',name),el('small',copy));const arrow=el('span','›','room-shortcut-arrow');arrow.setAttribute('aria-hidden','true');a.append(emblem,desc,arrow);a.onclick=()=>close();shortcuts.append(a);});surface.append(header,shortcuts);picker.append(surface);root.append(launcher,picker);
 function open(){if(!picker.showModal)return;picker.showModal();launcher.setAttribute('aria-expanded','true');launcher.setAttribute('aria-label','Close Studio rooms');launcher.title='Close Studio rooms';}
 function close(){if(picker.open)picker.close?.();launcher.setAttribute('aria-expanded','false');launcher.setAttribute('aria-label','Open Studio rooms');launcher.title='Studio rooms';}
 picker.addEventListener?.('close',close);picker.addEventListener?.('click',e=>{if(e.target===picker)close();});
 function setVisible(visible){close();launcher.hidden=!visible;picker.hidden=!visible;}
 return {setVisible,close};
}
