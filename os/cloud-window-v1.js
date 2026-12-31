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
 const gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false,preserveDrawingBuffer:false,powerPreference:'low-power'});
 if(!gl){canvas.classList.add('cloud-unavailable');return null;}
 function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
 let program;try{
 program=gl.createProgram();const vs=shader(gl.VERTEX_SHADER,vertex),fs=shader(gl.FRAGMENT_SHADER,fragment);gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
 gl.detachShader(program,vs);gl.detachShader(program,fs);gl.deleteShader(vs);gl.deleteShader(fs);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 }catch(err){if(program)gl.deleteProgram(program);canvas.classList.add('cloud-unavailable');console.warn('Cloud window unavailable',err);return null;}
 gl.useProgram(program); const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
 const attr=gl.getAttribLocation(program,'a');gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,2,gl.FLOAT,false,0,0);
 const u={};for(const key of ['res','phase','descent','lightning'])u[key]=gl.getUniformLocation(program,key);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');let frame=0,last=0,start=performance.now(),drop=0,disposed=false,cap=0,lag=0,prevRAF=0;
 function size(){const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight),s=Math.min(.62,(cap|| (w<700?460:540))/Math.max(w,h));canvas.width=Math.max(1,Math.round(w*s));canvas.height=Math.max(1,Math.round(h*s));gl.viewport(0,0,canvas.width,canvas.height);}
 function draw(time){const sec=(time-start)/1000,cycle=sec%24;gl.uniform2f(u.res,canvas.width,canvas.height);gl.uniform1f(u.phase,reduced.matches?0:sec*6.2831853/96);gl.uniform1f(u.descent,drop);
 // 2.4-second smooth glow once per 24 seconds; none in reduced motion.
 const spark=cycle>13&&cycle<15.4?Math.pow(Math.sin((cycle-13)*Math.PI/2.4),2)*.58:0;
 gl.uniform1f(u.lightning,reduced.matches?0:spark);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);canvas.dataset.cloudReady='true';}
 function run(t){frame=0;if(disposed||document.hidden||reduced.matches)return;prevRAF=t;if(t-last>=100){if(last&&t-last>165)lag++;else lag=Math.max(0,lag-1);if(lag>=4){const current=cap||(canvas.clientWidth<700?460:540);const next=Math.max(240,Math.floor(current*.8));if(next<current){cap=next;size();}lag=0;}last=t;draw(t);}frame=requestAnimationFrame(run);}
 function wake(){if(disposed)return;if(frame)cancelAnimationFrame(frame);frame=0;prevRAF=0;lag=0;last=0;draw(performance.now());if(!document.hidden&&!reduced.matches)frame=requestAnimationFrame(run);}
 const resize=()=>{size();wake();};window.addEventListener('resize',resize);document.addEventListener('visibilitychange',wake);reduced.addEventListener?.('change',wake);
 const lost=e=>{e.preventDefault();dispose();canvas.classList.add('cloud-unavailable');};canvas.addEventListener('webglcontextlost',lost);
 function dispose(){if(disposed)return;disposed=true;if(frame)cancelAnimationFrame(frame);window.removeEventListener('resize',resize);document.removeEventListener('visibilitychange',wake);reduced.removeEventListener?.('change',wake);canvas.removeEventListener('webglcontextlost',lost);gl.deleteBuffer(b);gl.deleteProgram(program);}
 size();wake();
 return {setDescent(v){if(disposed)return;drop=Math.max(0,Math.min(1,Number(v)||0));draw(performance.now());},dispose};
}
root.MerswelCloudWindow={attach};
function ready(){for(const canvas of document.querySelectorAll('canvas[data-cloud-window]'))if(!canvas.cloudWindow)canvas.cloudWindow=attach(canvas);}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});else ready();
})(window);
