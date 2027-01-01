/* Original approved More drawer groups and link typography, using live routes. */
const groups=[['Settings',[['general','General settings'],['language','Language'],['appearance','Appearance']]],['Creator tools',[['creator-studio','Creator Studio'],['effects','Effects Lab'],['promote','Promote a project'],['live','LIVE tools'],['support','Support & payouts'],['shop','Sell on Merswel'],['business','Business Suite']]],['Help & account',[['help','Help Center'],['feedback','Feedback'],['exit','Sign out'],['os','Merswel OS']]]];
const hrefs={general:'/signup/?account=1&tab=settings',effects:'/signup/#room/camera',live:'/signup/#room/camera',help:'/guest/#help',os:'/'};
export function mountApprovedMore({root,make,navLink,button,onStudio,onDetail,onSignOut,onClose}){
 const nav=make('nav');nav.className='more-drawer-menu';nav.setAttribute('aria-label','More shortcuts');
 for(const [index,[group,items]] of groups.entries()){
  const section=make('section');if(index)section.append(make('h3',group));
  for(const [id,label] of items){let a;if(hrefs[id]){a=navLink(hrefs[id],label);a.onclick=()=>onClose();}else{a=make('a',label);a.href='#room/compbine';a.onclick=e=>{e?.preventDefault?.();onClose();if(id==='creator-studio')onStudio();else if(id==='exit')onSignOut();else onDetail(id,label);};}a.className='';a.setAttribute('data-mw-choice','');a.textContent='';const span=make('span',label);span.className='more-drawer-label';a.append(span);section.append(a);}
  nav.append(section);
 }
 root.replaceChildren(nav);return {groups};
}
export function mountMoreDetail({root,doc,make,navLink,button,id,label,onBack,theme='night',chooseTheme}){
 root.replaceChildren();const backWrap=make('div');backWrap.className='more-back';const back=button('‹ Back',onBack);back.className='btn';back.setAttribute('aria-label','Back');backWrap.append(back);const title=make('h1',label);title.className='page-title';const screen=make('div');screen.className='more-destination';const detail=make('section');detail.className='card more-detail';
 const dim=text=>{const p=make('p',text);p.className='dim';return p;};const links=(list)=>{const row=make('div');row.className='row';for(const [text,href] of list)row.append(navLink(href,text));detail.append(row);};
 switch(id){
 case 'language':{const p=make('p');const lang=make('span','English (US) · Active');lang.className='label';p.append(lang);detail.append(p,dim('Additional interface languages are not connected yet.'));break;}
 case 'appearance':{detail.append(dim('Pick how the member workspace looks on this device.'));const tabs=make('div');tabs.className='tabs';tabs.setAttribute('aria-label','Appearance');const bs=[];for(const name of ['Night','Midnight','System','Light']){const b=button(name,()=>{const value=name.toLowerCase();if(chooseTheme(value))for(const [n,c] of bs)c.setAttribute('aria-pressed',String(n===name));});b.setAttribute('data-mw-choice','');b.setAttribute('aria-pressed',String(theme===name.toLowerCase()));bs.push([name,b]);tabs.append(b);}detail.append(tabs,dim('Night is the approved black-and-gold design. System follows your device.'));break;}
 case 'promote':detail.append(dim('Prepare the campaign in Workspace. Social publishing and advertising are not connected yet.'));links([['Open Workspace','/signup/#room/workspace']]);break;
 case 'support':detail.append(dim('Tips, subscriptions and creator payouts are not connected yet.'));break;
 case 'shop':detail.append(dim('Selling and checkout are not connected to member accounts yet.'));links([['Open Workspace','/signup/#room/workspace']]);break;
 case 'business':detail.append(dim('Manage your work, contacts and manual finances in the live member tools.'));links([['Workspace','/signup/#room/workspace'],['CRM','/signup/#room/crm'],['Finance','/signup/#room/finance']]);break;
 case 'feedback':detail.append(dim('Feedback submission is not connected yet. Use Help Center for current support information.'));links([['Open Help Center','/guest/#help']]);break;
 default:detail.append(dim('This service is not yet connected.'));
 }
 screen.append(detail);root.append(backWrap,title,screen);
}
