// The compact wordmark is presentation only. Never shorten the profile data.
export const WORDMARK_MAX=7;
export const PROFILE_NAME_MAX=256;
const clusters=value=>typeof Intl.Segmenter==='function'
 ? Array.from(new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(value),x=>x.segment)
 : Array.from(value);
export function channelWordmark(value){
 const name=String(value??'').trim().replace(/\s+/gu,' ');
 if(!name)return 'Merswel';
 if(clusters(name).length<=WORDMARK_MAX)return name;
 const words=name.match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}'’]*/gu)||[];
 const initials=words.length?words.map(word=>clusters(word)[0].toLocaleUpperCase()):[clusters(name)[0]];
 return initials.slice(0,Math.floor((WORDMARK_MAX+1)/2)).join(' ');
}
