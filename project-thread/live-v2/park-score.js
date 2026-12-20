const key='merswel.park.penalties.v1';
const empty={rounds:0,best:0,last:0};
let recent={...empty};
const score=x=>Math.min(5,Math.max(0,Number.isInteger(x)?x:0));
export function parkScores(store){
 try{
  store??=globalThis.localStorage;
  const parsed=JSON.parse(store.getItem(key));
  if(parsed&&Number.isSafeInteger(parsed.rounds)&&parsed.rounds>=0&&parsed.rounds>=recent.rounds){
   recent={rounds:parsed.rounds,best:score(parsed.best),last:score(parsed.last)};
  }
 }catch{}
 return {...recent};
}
export function saveParkRound(raw,store){
 const prev=parkScores(store), last=score(raw);
 recent={rounds:Math.min(Number.MAX_SAFE_INTEGER,prev.rounds+1),best:Math.max(prev.best,last),last};
 try{store??=globalThis.localStorage;store.setItem(key,JSON.stringify(recent));}catch{}
 return {...recent};
}
export const parkScoreText=(s=parkScores())=>s.rounds?'Last: '+s.last+'/5 · Best: '+s.best+'/5 · '+s.rounds+' '+(s.rounds===1?'round':'rounds')+' finished.':'No completed rounds on this device yet.';
