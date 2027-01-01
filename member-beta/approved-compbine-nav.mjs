export const paths={
 home:'M3.5 10.1 11.1 4a1.45 1.45 0 0 1 1.8 0l7.6 6.1 M5.5 9.4v9.3a1.8 1.8 0 0 0 1.8 1.8h3.2v-5.75h3v5.75h3.2a1.8 1.8 0 0 0 1.8-1.8V9.4',
 explore:'M20.5 12a8.5 8.5 0 1 1-17 0 8.5 8.5 0 0 1 17 0Z M15.9 8.1l-2.05 5.75-5.75 2.05 2.05-5.75 5.75-2.05Z',
 studio:'M4.5 10h15v8.4a1.6 1.6 0 0 1-1.6 1.6H6.1a1.6 1.6 0 0 1-1.6-1.6V10Z M4.5 10l-.85-3.35a1.4 1.4 0 0 1 1-1.7L17.8 1.7l1.15 4.3L4.5 10Z M8 4.2l1.9 4.3m3-5.55 1.95 4.18 M10.1 13v4l3.8-2-3.8-2Z',
 inbox:'M20 10.9c0 4-3.58 7.1-8 7.1-1 0-1.94-.13-2.81-.43l-4.24 2 .73-3.71A6.71 6.71 0 0 1 4 10.9C4 6.95 7.58 3.8 12 3.8s8 3.15 8 7.1Z M8.5 10h7m-7 3h4.35',
 profile:'M15.65 8a3.65 3.65 0 1 1-7.3 0 3.65 3.65 0 0 1 7.3 0Z M5.5 20v-1.2c0-2.61 2.83-4.8 6.5-4.8s6.5 2.19 6.5 4.8V20',
 more:'M5 6.8h14M5 12h14M5 17.2h14'
};
export const nav=[['home','Home'],['explore','Explore'],['studio','Studio'],['inbox','Inbox'],['profile','Profile'],['more','More']];

export function safeMemberHash(value){
 const s=String(value??'');
 return /^#(?:home|studio|explore(?:\/(?:watch|reels|social|music|merswel|arcade))?|profile(?:\/(?:posts|music|art|sites|resume|saved))?|inbox(?:\/(?:founder|studio-demo|source\/(?:drafts|gmail|yahoo|outlook|facebook|site)))?|more\/(?:live|live-rehearsal|effects|camera-reaction|business|support|general(?:\/profile)?|appearance(?:\/profile)?|art-studio|store))$/.test(s)?s:'#home';
}
export function boothReturn(search){
 return '/compbine/members.html'+safeMemberHash(new URLSearchParams(search).get('from'));
}
export function boothLinkWithReturn(url,from){
 const next=new URL(url,'https://merswel.invalid');
 if(next.origin!=='https://merswel.invalid'||next.pathname!=='/compbine/ux-review/booth.html')return url;
 next.searchParams.set('from',safeMemberHash(from));
 return next.pathname+next.search+next.hash;
}
export function boothMemberNav(){
 return nav.map(([id,label])=>'<a href="/compbine/members.html#'+id+'"'+(id==='studio'?' aria-current="location"':'')+'><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[id]+'"/></svg><span>'+label+'</span></a>').join('');
}
