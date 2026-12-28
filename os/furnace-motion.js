/* Photo-based fire movement. Every flame remains inside the photographed furnace.
   Warm reflection is painted on the lounge surfaces, never on the app UI. */
(()=>{
 const canvas=document.getElementById('furnace-motion'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
 if(!canvas)return; const ctx=canvas.getContext('2d',{alpha:true}); if(!ctx)return;
 const mobile=matchMedia('(max-width:700px)');const scenes=[
 {src:'/os/lounge-window.webp',iw:1672,ih:941,left:397,right:1285,top:465,base:557,reflectionY:596,radius:225},
 {src:'/os/lounge-window-mobile.webp',iw:941,ih:1672,left:202,right:774,top:1105,base:1175,reflectionY:1250,radius:186}];
 let scene=scenes[mobile.matches?1:0],photo=new Image();
 function loadScene(){scene=scenes[mobile.matches?1:0];ready=false;if(raf)cancelAnimationFrame(raf);raf=0;photo=new Image();photo.onload=()=>{ready=true;resize();sync()};photo.onerror=()=>{canvas.hidden=true};photo.src=scene.src;if(photo.complete&&photo.naturalWidth){ready=true;resize();sync()}}
 let raf=0,last=-1000,w=0,h=0,dpr=1,ready=false;
 function resize(){dpr=Math.min(devicePixelRatio||1,1.8);w=canvas.clientWidth;h=canvas.clientHeight;canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)}
 const wobble=(x,t)=>Math.sin(x*.034+t*4.2)*.47+Math.sin(x*.067-t*6.4)*.32+Math.sin(x*.018+t*2.1)*.21;
 function draw(ms){
  raf=0;if(!ready||reduced.matches||document.hidden)return;
  if(ms-last<42){raf=requestAnimationFrame(draw);return}last=ms;
  const {iw,ih,left,right,top,base,reflectionY,radius}=scene;const t=ms/1000,s=Math.max(w/iw,h/ih),ox=(w-iw*s)/2,oy=(h-ih*s)/2;
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
  ctx.translate(ox,oy);ctx.scale(s,s);
  // Smooth per-column flame deformation anchored at the ember bed. Use the photographed pixels, not flat graphics.
  ctx.save();ctx.beginPath();ctx.rect(left,top,right-left,base-top);ctx.clip();
  ctx.globalAlpha=.9;
  for(let x=left;x<right;x+=12){
   const seg=Math.min(12,right-x),f=wobble(x,t),q=wobble(x+128,t*.83);
   const lift=1+f*.135;const srcX=Math.max(left,Math.min(right-seg,x+q*2.3));
   // Slightly irregular height, light and lateral drift, with the embers stationary.
   ctx.filter='brightness('+(1+q*.11).toFixed(3)+')';
   ctx.drawImage(photo,srcX,top,seg,base-top,x,base-(base-top)*lift,seg,(base-top)*lift);
  }
  ctx.filter='none';ctx.restore();
  // Local diffuse flicker, spread across floor and the front face of the sofa rather than the screen.
  ctx.save();ctx.globalCompositeOperation='screen';
  for(let j=0;j<4;j++){
   const x=left+(right-left)*(j+.5)/4,a=.045+.026*(Math.sin(t*(1.7+j*.24)+j*2.3)+1)/2+.016*(Math.sin(t*5.1+j*1.5)+1)/2;
   const g=ctx.createRadialGradient(x,reflectionY,12,x,reflectionY+50,radius);g.addColorStop(0,'rgba(242,99,17,'+a.toFixed(3)+')');g.addColorStop(.45,'rgba(221,77,12,'+(a*.45).toFixed(3)+')');g.addColorStop(1,'rgba(221,77,12,0)');ctx.fillStyle=g;ctx.fillRect(x-radius,base-12,radius*2,radius*1.5);
  }
  ctx.restore();raf=requestAnimationFrame(draw);
 }
 function sync(){if(raf)cancelAnimationFrame(raf);raf=0;ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);if(ready&&!reduced.matches&&!document.hidden)raf=requestAnimationFrame(draw)}
 
 window.addEventListener('resize',()=>{resize();sync()},{passive:true});document.addEventListener('visibilitychange',sync);reduced.addEventListener?.('change',sync);
 mobile.addEventListener?.('change',loadScene);loadScene();
})();