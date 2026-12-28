/* Firelit room: source-matched, seamless repeating flame animation and reflected
   light, with a still frame for reduced motion. No sound, no network dependency. */
(()=>{
 const canvas=document.getElementById('furnace-motion'); if(!canvas)return;
 const ctx=canvas.getContext('2d',{alpha:true}); if(!ctx)return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),mobile=matchMedia('(max-width:700px)');
 const assetBase=new URL('.',document.currentScript.src);
 const scenes=[
  {file:'lounge-window.webp',iw:1672,ih:941,l:394,r:1287,t:458,b:558,coal:548,reflectY:655,reflectH:180},
  {file:'lounge-window-mobile.webp',iw:941,ih:1672,l:200,r:776,t:1090,b:1185,coal:1173,reflectY:1270,reflectH:160}
 ];
 let scene,photo,fire,light,ready=false,raf=0,last=0,w=0,h=0,dpr=1,generation=0;
 const tau=2*Math.PI,period=16;
 const wave=(x,t)=>.51*Math.sin(x*.034+t*11*tau)+.28*Math.sin(x*.067-t*19*tau)+.21*Math.sin(x*.015+t*7*tau);
 const canvas2=(width,height)=>{const c=document.createElement('canvas');c.width=width;c.height=height;return c};
 function prepare(){
  const {l,r,t,b,iw,ih,reflectY,reflectH}=scene;
  fire=canvas2(r-l,b-t);light=canvas2(iw,Math.min(ih-b,reflectY+reflectH-b));
  const lc=light.getContext('2d');
  lc.drawImage(photo,0,b,iw,light.height,0,0,iw,light.height);
  lc.globalCompositeOperation='destination-in';
  lc.save();lc.translate(iw/2,reflectY-b);lc.scale((r-l)*.68,reflectH);
  const mask=lc.createRadialGradient(0,0,.05,0,0,1);
  mask.addColorStop(0,'rgba(0,0,0,.88)');mask.addColorStop(.45,'rgba(0,0,0,.65)');mask.addColorStop(1,'transparent');
  lc.fillStyle=mask;lc.fillRect(-1,-1,2,2);lc.restore();
 }
 function load(){
  // Portrait viewport uses the pre-rendered native image loop. No rAF,
  // viewport canvas resizes, or start-up CPU load on phones.
  if(mobile.matches){++generation;ready=false;cancelAnimationFrame(raf);raf=0;return}
  const mine=++generation;scene=scenes[mobile.matches?1:0];ready=false;cancelAnimationFrame(raf);raf=0;photo=new Image();
  photo.onload=()=>{if(mine!==generation)return;prepare();ready=true;resize();sync()};
  photo.src=new URL(scene.file,assetBase).href;
 }
 function resize(){
  w=canvas.clientWidth;h=canvas.clientHeight;dpr=Math.min(devicePixelRatio||1,1.75);
  canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
 }
 function frame(ms){
  if(!ready||!w||!h)return;
  const {iw,ih,l,r,t,b,coal}=scene,fw=r-l,fh=b-t,flameH=coal-t;
  // Integer harmonics of the 16-second period make the loop continuous at its seam.
  const phase=(ms/1000%period)/period,fc=fire.getContext('2d');
  fc.globalCompositeOperation='source-over';fc.clearRect(0,0,fw,fh);
  fc.drawImage(photo,l,t,fw,fh,0,0,fw,fh);
  for(let x=0;x<fw;x+=5){
   const sw=Math.min(5,fw-x),q=wave(x,phase),q2=wave(x+87,phase),lift=1+q*.40;
   const sx=Math.max(0,Math.min(fw-sw,x+q2*5));
   fc.drawImage(photo,l+sx,t,sw,flameH,x,flameH*(1-lift),sw,flameH*lift);
  }
  // Anchor the coal bed; flickering radiance stays in the furnace opening.
  fc.drawImage(photo,l,coal,fw,b-coal,0,coal-t,fw,b-coal);
  fc.globalCompositeOperation='destination-in';
  const edge=fc.createLinearGradient(0,0,0,fh);edge.addColorStop(0,'transparent');edge.addColorStop(.18,'black');edge.addColorStop(.91,'black');edge.addColorStop(1,'transparent');
  fc.fillStyle=edge;fc.fillRect(0,0,fw,fh);fc.globalCompositeOperation='source-over';
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
  const s=Math.max(w/iw,h/ih);ctx.translate((w-iw*s)/2,(h-ih*s)/2);ctx.scale(s,s);
  const flicker=.82+.12*Math.sin(phase*13*tau)+.06*Math.sin(phase*23*tau+.9);
  ctx.globalAlpha=.38+.18*flicker;ctx.drawImage(light,0,b);ctx.globalAlpha=1;
  ctx.drawImage(fire,l,t);
  // Soft flame light spills onto the immediate surround, not over the whole wall.
  ctx.save();ctx.globalCompositeOperation='screen';
  for(let k=0;k<5;k++){
   const x=l+(r-l)*(k+.5)/5,rr=fw*.16;
   const glow=ctx.createRadialGradient(x,b-3,0,x,b+10,rr);
   const a=.055+.04*(wave(k*83,phase)+1)/2;
   glow.addColorStop(0,'rgba(250,102,23,'+a+')');glow.addColorStop(1,'rgba(250,102,23,0)');
   ctx.fillStyle=glow;ctx.fillRect(x-rr,b-rr,rr*2,rr*2);
  }ctx.restore();ctx.globalAlpha=1;
 }
 function tick(ms){raf=0;if(!ready||document.hidden||reduced.matches)return;if(ms-last>=40){last=ms;frame(ms)}raf=requestAnimationFrame(tick)}
 function sync(){cancelAnimationFrame(raf);raf=0;if(!ready)return;frame(reduced.matches?3400:performance.now());if(!reduced.matches&&!document.hidden)raf=requestAnimationFrame(tick)}
 window.addEventListener('resize',()=>{resize();sync()},{passive:true});document.addEventListener('visibilitychange',sync);
 reduced.addEventListener?.('change',sync);mobile.addEventListener?.('change',load);load();
})();
