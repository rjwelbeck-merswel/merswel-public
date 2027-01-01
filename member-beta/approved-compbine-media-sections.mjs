// Shared compact header, disclosure and carousel controls for actual media lanes.
const home={music:'#home-music',reels:'.home-reels',social:'.home-social',watch:'.home-watch'};
const explore={watch:'#explore-watch',reels:'#explore-reels',social:'#explore-social',music:'#explore-music',arcade:'#explore-arcade'};
export const mediaLanes=['music','reels','social','watch','arcade'];
export const collapsedMedia=value=>Array.isArray(value)?mediaLanes.filter(id=>value.includes(id)):[];
export function toggleMediaLane(value,lane){
 const valid=collapsedMedia(value);
 return !mediaLanes.includes(lane)?valid:valid.includes(lane)?valid.filter(id=>id!==lane):[...valid,lane];
}
const chevron='<svg viewBox="0 0 24 24" aria-hidden="true" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';
const arrow=step=>'<svg viewBox="0 0 24 24" aria-hidden="true" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+(step<0?'m15 6-6 6 6 6':'m9 6 6 6-6 6')+'"/></svg>';
function make(tag,cls){const node=document.createElement(tag);node.className=cls;return node;}
export function setMediaCollapsed(section,collapsed){
 const body=section.querySelector(':scope > .media-section-body'),toggle=section.querySelector('.media-collapse'),title=toggle?.dataset.label;
 if(!body||!toggle)return;
 body.hidden=Boolean(collapsed);
 toggle.setAttribute('aria-expanded',String(!collapsed));
 toggle.setAttribute('aria-label',(collapsed?'Expand ':'Collapse ')+title);
 toggle.title=toggle.getAttribute('aria-label');
 section.dataset.collapsed=String(Boolean(collapsed));
 refreshMediaSwipe(section);
}
export function refreshMediaSwipe(section){
 const track=section.querySelector('[data-media-track]'),hidden=section.dataset.collapsed==='true';
 const width=track?.clientWidth||0,overflow=Math.max(0,(track?.scrollWidth||0)-width),left=Math.max(0,track?.scrollLeft||0);
 for(const button of section.querySelectorAll('[data-media-swipe]')){
  button.disabled=hidden||overflow<=2||(Number(button.dataset.mediaSwipe)<0?left<=2:left>=overflow-2);
 }
}
export function mountMediaSections(root,page,collapsed){
 const selectors=page==='home'?home:page==='explore'?explore:null;
 if(!selectors)return [];
 const sections=[];
 for(const [lane,selector] of Object.entries(selectors)){
  const section=root.querySelector(selector),header=section?.querySelector(':scope > .home-section-head,:scope > .channel-lane-head'),title=header?.querySelector('h2');
  if(!section||!header||!title)continue;
  section.dataset.mediaLane=lane;
  const cluster=make('div','media-title-cluster'),toggle=make('button','icon-tile media-collapse');
  toggle.type='button';toggle.dataset.act='media-collapse';toggle.dataset.val=lane;toggle.dataset.label=title.textContent;toggle.innerHTML=chevron;
  toggle.setAttribute('aria-controls',page+'-'+lane+'-body');
  const oldParent=title.parentElement;
  cluster.append(title,toggle);header.prepend(cluster);
  if(oldParent!==header&&!oldParent.children.length)oldParent.remove();
  const right=make('div','media-header-controls');
  const filters=section.querySelector('.shared-feed-tabs');
  if(filters)right.append(filters);
  for(const previous of header.querySelectorAll('.home-skip'))previous.remove();
  header.append(right);
  const body=make('div','media-section-body');body.id=page+'-'+lane+'-body';
  for(const child of [...section.children])if(child!==header)body.append(child);
  section.append(body);
  const track=body.querySelector('.home-beat-wheel,.home-watch-wheel,.home-feed-stack,.channel-cards,.arcade-track');
  if(track){track.dataset.mediaTrack='true';track.addEventListener('scroll',()=>refreshMediaSwipe(section),{passive:true});}
  // Both views use one arrow pair. Keep it visible even when no cards overflow.
  const controls=make('div','home-skip media-swipe-controls');controls.setAttribute('role','group');controls.setAttribute('aria-label',title.textContent+' carousel controls');
  for(const [step,label] of [[-1,'Previous'],[1,'Next']]){
   const button=make('button','icon-tile media-swipe-button');button.type='button';button.dataset.mediaSwipe=String(step);button.setAttribute('aria-label',label+' in '+title.textContent);button.title=button.getAttribute('aria-label');button.innerHTML=arrow(step);controls.append(button);
  }
  right.append(controls);
  setMediaCollapsed(section,collapsedMedia(collapsed).includes(lane));
  sections.push(section);
 }
 return sections;
}
