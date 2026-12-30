/* Native silent video decoding, with a source-matched portrait/landscape still
   for reduced motion or unsupported autoplay. No JavaScript frame painting. */
(()=>{
 const video=document.getElementById('room-ambient');
 if(!video)return;
 const base=new URL('.',document.currentScript.src);
 const portrait=matchMedia('(max-aspect-ratio: 3/4)');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const clips={wide:'lounge-v33-wide.mp4',portrait:'lounge-v33-portrait.mp4'};
 let mode='',epoch=0;
 const conceal=()=>{delete video.dataset.playing};
 const show=()=>{if(!reduced.matches&&!document.hidden&&!video.paused&&video.readyState>=2)video.dataset.playing='true'};
 const play=async()=>{const mine=epoch;if(reduced.matches||document.hidden)return;try{await video.play();if(mine===epoch)show()}catch{if(mine===epoch)conceal()}};
 function sync(){
  const next=portrait.matches?'portrait':'wide';
  if(reduced.matches){epoch++;mode='';video.pause();conceal();video.removeAttribute('src');video.load();return}
  if(next!==mode){epoch++;mode=next;conceal();video.pause();video.src=new URL(clips[mode],base).href;video.load();}
  if(document.hidden){video.pause();conceal()}else void play();
 }
 video.muted=true;video.defaultMuted=true;video.loop=true;video.playsInline=true;
 video.addEventListener('playing',show);video.addEventListener('error',conceal);
 portrait.addEventListener?.('change',sync);reduced.addEventListener?.('change',sync);
 document.addEventListener('visibilitychange',sync);
 // Explicit user gestures may unlock playback on restrictive browsers.
 document.addEventListener('pointerdown',()=>{if(video.paused&&!reduced.matches)void play()},{passive:true});
 sync();
})();
