/* Merswel / Quickville dawn atmosphere. Original, silent, self-contained.
   Canvas data-cloud-window. Renderer supports setDescent(0..1) for game transition. */
(function(root){
'use strict';
const vertex=`attribute vec2 a; varying vec2 uv; void main(){uv=a;gl_Position=vec4(a,0.,1.);}`;
const fragment=`
precision highp float;
varying vec2 uv;
uniform vec2 res;
uniform float phase,descent,lightning;
float h(vec3 p){p=fract(p*0.3183099+vec3(.11,.23,.37));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float f(vec3 p){return .46*n(p)+.27*n(p*2.03)+.16*n(p*4.11)+.075*n(p*8.27)+.035*n(p*16.5);}
vec3 shift;
float density(vec3 p){
 float lower=smoothstep(-.45,-.1,p.y), upper=1.-smoothstep(.22,.95,p.y);
 vec3 q=p*vec3(.79,1.16,.79)+shift;
 vec3 warp=vec3(n(q*1.7+vec3(3.1,2.7,.3)),n(q*1.6+vec3(1.0,6.2,3.7)),n(q*1.8+vec3(8.2,4.5,.9)))-.5;
 float billow=f(q+warp*.42+vec3(0.,.2,0.));
 float coverage=n(q*.29+vec3(2.8,7.1,9.2));
 float cloud=clamp((billow-.48+.30*(coverage-.5))*6.6,0.,1.);
 return cloud*lower*upper;
}
void main(){
 vec2 p=uv*vec2(res.x/res.y,1.);
 float horizon=clamp(uv.y*.5+.5,0.,1.);
 vec3 sky=mix(vec3(.22,.25,.32),vec3(.036,.058,.102),pow(horizon,1.5));
 vec3 sunDir=normalize(vec3(-.8,.18,1.));
 vec3 rd=normalize(vec3(p.x,p.y*.60-.35,1.5));
 float glow=pow(max(dot(rd,sunDir),0.),10.);
 sky+=vec3(.39,.23,.12)*glow*.62;
 shift=vec3(cos(phase),0.,sin(phase))*.18;
 vec3 ro=vec3(0.,1.26-descent*1.50,-3.4+descent*1.8);
 vec4 acc=vec4(0.); float t=.18;
 for(int k=0;k<48;k++){
  vec3 pos=ro+rd*t;
  float d=density(pos);
  if(d>.015){
   float shade=clamp((d-density(pos+sunDir*.48))*3.4+.20,0.,1.);
   vec3 col=mix(vec3(.047,.065,.105),vec3(.61,.65,.75),shade);
   col+=vec3(.45,.24,.12)*shade*glow;
   // Distant in-cloud illumination, broad and restrained, never a strobe.
   float bank=exp(-dot(pos.xz-vec2(2.2,4.0),pos.xz-vec2(2.2,4.0))*.24);
   col+=vec3(.23,.31,.47)*bank*lightning*(.45+shade*.55);
   float a=1.-exp(-d*.85);
   acc.rgb+=(1.-acc.a)*col*a;acc.a+=(1.-acc.a)*a;
   if(acc.a>.985)break;
  }
  t+=.173+t*.012;
 }
 vec3 col=acc.rgb+sky*(1.-acc.a);
 // Keep central UI plane legible; peripheral light gives depth.
 float vignette=1.-.30*pow(length(uv*vec2(.76,1.)),1.6);
 col*=vignette*.83;
 col=pow(max(col,0.),vec3(.92));
 gl_FragColor=vec4(col,1.);
}`;
function attach(canvas){
 if(!canvas)return null;
 const document=root.document,clock=()=>root.performance.now();
 const reduced=root.matchMedia('(prefers-reduced-motion: reduce)');
 let gl=null,program=null,b=null,u=null,frame=0,resizeTimer=null,disposed=false,lost=false,drop=0;
 let rafTime=null,elapsed=0,lastDraw=null,cap=0,slowFrames=0,lastWidth=0,lastHeight=0;
 const fail=()=>{delete canvas.dataset.cloudReady;canvas.classList.add('cloud-unavailable');};
 const ready=()=>{if(canvas.dataset.cloudReady!=='true'){canvas.classList.remove('cloud-unavailable');canvas.dataset.cloudReady='true';}};
 function acquire(){
  try{gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false,preserveDrawingBuffer:false,powerPreference:'low-power'});}catch{return false}
  if(!gl)return false;
  let vs=null,fs=null;
  function shader(type,source){
   const shader=gl.createShader(type);if(!shader)throw Error('Cloud shader allocation failed');
   gl.shaderSource(shader,source);gl.compileShader(shader);
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){const message=gl.getShaderInfoLog(shader);gl.deleteShader(shader);throw Error(message);}
   return shader;
  }
  try{
   program=gl.createProgram();if(!program)throw Error('Cloud program allocation failed');
   vs=shader(gl.VERTEX_SHADER,vertex);fs=shader(gl.FRAGMENT_SHADER,fragment);gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
   if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
   gl.useProgram(program);b=gl.createBuffer();if(!b)throw Error('Cloud buffer allocation failed');
   gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
   const attr=gl.getAttribLocation(program,'a');gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,2,gl.FLOAT,false,0,0);
   u={};for(const key of ['res','phase','descent','lightning'])u[key]=gl.getUniformLocation(program,key);
   return true;
  }catch(err){
   if(b)gl.deleteBuffer(b);if(program)gl.deleteProgram(program);b=program=u=null;console.warn('Cloud window unavailable',err);return false;
  }finally{if(vs)gl.deleteShader(vs);if(fs)gl.deleteShader(fs);}
 }
 function size(){
  if(!gl||lost)return false;
  const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);
  // Keep the approved shader intact but start smaller on constrained mobile GPUs.
  const ceiling=cap||(w<700?360:500),s=Math.min(.62,ceiling/Math.max(w,h));
  const width=Math.max(1,Math.round(w*s)),height=Math.max(1,Math.round(h*s));
  if(canvas.width===width&&canvas.height===height&&lastWidth===width&&lastHeight===height)return false;
  if(canvas.width!==width)canvas.width=width;if(canvas.height!==height)canvas.height=height;
  lastWidth=width;lastHeight=height;gl.viewport(0,0,width,height);return true;
 }
 function draw(){
  if(disposed||lost||!gl||!program||document.hidden)return false;
  const sec=elapsed/1000,cycle=sec%24;
  gl.uniform2f(u.res,canvas.width,canvas.height);gl.uniform1f(u.phase,reduced.matches?0:sec*6.2831853/96);gl.uniform1f(u.descent,drop);
  // Original smooth distant illumination; phase freezes while backgrounded.
  const spark=cycle>13&&cycle<15.4?Math.pow(Math.sin((cycle-13)*Math.PI/2.4),2)*.58:0;
  gl.uniform1f(u.lightning,reduced.matches?0:spark);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);ready();return true;
 }
 function stop(){if(frame)root.cancelAnimationFrame(frame);frame=0;rafTime=null;lastDraw=null;}
 function schedule(){if(!disposed&&!lost&&!document.hidden&&!reduced.matches&&!frame)frame=root.requestAnimationFrame(run);}
 function run(t){
  frame=0;if(disposed||lost||document.hidden||reduced.matches)return;
  if(rafTime!==null){
   const gap=t-rafTime;
   // Long/resumed frames must not jump the cloud orbit or lightning cycle.
   elapsed+=Math.max(0,Math.min(gap,100));
   if(gap>45){slowFrames++;}else if(gap<24){slowFrames=Math.max(0,slowFrames-1);}
  }
  rafTime=t;
  if(slowFrames>=6){
   const current=cap||(canvas.clientWidth<700?360:500),next=Math.max(200,Math.floor(current*.8));
   if(next<current){cap=next;size();}slowFrames=0;
  }
  // A steady 20 fps is enough for the slow cloud drift, with reduced resolution
  // on slow GPUs. Never queue extra catch-up draws after a pause.
  if(lastDraw===null||t-lastDraw>=49){
   const before=clock();draw();lastDraw=t;
   if(clock()-before>48){slowFrames++;}
  }
  schedule();
 }
 function wake(){
  if(disposed||lost)return;stop();slowFrames=0;
  if(document.hidden)return;
  size();draw();lastDraw=clock();rafTime=lastDraw;schedule();
 }
 function applyResize(){
  if(resizeTimer!==null)root.clearTimeout(resizeTimer);resizeTimer=null;
  if(!disposed&&!lost&&size())draw();schedule();
 }
 function resize(){
  if(disposed||lost)return;
  // Browser chrome / orientation changes can deliver a burst of resize events.
  // Wait for a stable backing size instead of clearing it repeatedly.
  if(resizeTimer!==null)root.clearTimeout(resizeTimer);
  resizeTimer=root.setTimeout(applyResize,120);
 }
 function onLost(e){e.preventDefault();lost=true;stop();if(resizeTimer!==null)root.clearTimeout(resizeTimer);resizeTimer=null;
  // GPU resource handles are invalid after context loss.
  program=b=u=null;fail();
 }
 function onRestored(){
  if(disposed)return;lost=false;lastWidth=lastHeight=0;
  if(!acquire()){lost=true;fail();return;}wake();
 }
 function dispose(){
  if(disposed)return;disposed=true;stop();if(resizeTimer!==null)root.clearTimeout(resizeTimer);resizeTimer=null;
  root.removeEventListener('resize',resize);document.removeEventListener('visibilitychange',wake);reduced.removeEventListener?.('change',wake);
  canvas.removeEventListener('webglcontextlost',onLost);canvas.removeEventListener('webglcontextrestored',onRestored);
  if(gl&&!lost){if(b)gl.deleteBuffer(b);if(program)gl.deleteProgram(program);}b=program=u=null;fail();
 }
 if(!acquire()){fail();return null;}
 root.addEventListener('resize',resize);document.addEventListener('visibilitychange',wake);reduced.addEventListener?.('change',wake);
 canvas.addEventListener('webglcontextlost',onLost);canvas.addEventListener('webglcontextrestored',onRestored);
 wake();
 return {setDescent(v){
  if(disposed)return;const next=Math.max(0,Math.min(1,Number(v)||0));if(drop===next)return;drop=next;
  if(reduced.matches)draw();else schedule();
 },dispose};
}
root.MerswelCloudWindow={attach};
function ready(){for(const canvas of document.querySelectorAll('canvas[data-cloud-window]'))if(!canvas.cloudWindow)canvas.cloudWindow=attach(canvas);}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});else ready();
})(window);
