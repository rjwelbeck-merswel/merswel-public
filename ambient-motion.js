
"use strict";
(() => {
const url=new URL(location.href);
if(url.searchParams.get("motion")!=="1")return;
const art=document.querySelector(".full-frame-picture .lens-art"),pane=art?.parentElement,nav=document.querySelector(".full-frame-home .top .nav");
if(!art||!pane||!nav)return;
const mq=matchMedia("(prefers-reduced-motion: reduce)"), framing=matchMedia("(max-width: 739px)");
const canvas=document.createElement("canvas");canvas.id="night-motion";canvas.setAttribute("aria-hidden","true");
Object.assign(canvas.style,{position:"absolute",inset:"0",width:"100%",height:"100%",pointerEvents:"none",display:"none"});
pane.append(canvas);
const control=document.createElement("button");control.type="button";control.className="line";control.id="motion-control";control.textContent="Play motion";control.setAttribute("aria-pressed","false");
const panel=document.createElement("div");Object.assign(panel.style,{position:"fixed",right:".7rem",bottom:".7rem",zIndex:"6"});panel.append(control);document.body.append(panel);
const placeControl=()=>{const mobile=framing.matches;Object.assign(panel.style,{left:mobile?".7rem":"auto",right:mobile?"auto":".7rem",top:mobile?".78rem":"auto",bottom:mobile?"auto":".7rem"});};placeControl();
let active=false,frame=0,origin=0,last=0,pending=0,state,goldMotion;
const goldPattern=document.querySelector(".skyline-feature svg g[clip-path] > path");
function lightGold(){if(!goldPattern?.animate)return;goldMotion?.cancel();goldMotion=goldPattern.animate([{opacity:.58,strokeDasharray:"18 9 42 12",strokeDashoffset:"0"},{opacity:.96,strokeDasharray:"18 9 42 12",strokeDashoffset:"-39"},{opacity:.58,strokeDasharray:"18 9 42 12",strokeDashoffset:"-81"}],{duration:9200,iterations:Infinity,easing:"linear"});}
const V="attribute vec2 a; varying vec2 v; void main(){v=vec2((a.x+1.0)*.5,(1.0-a.y)*.5);gl_Position=vec4(a,0.,1.);}";
const F=
"precision highp float;varying vec2 v;uniform sampler2D img,sky,mask;uniform vec2 dim,moon;uniform vec3 lamp[5];uniform float t,phone;"+
"vec3 art(vec2 p){return texture2D(img,clamp(p,0.,1.)).rgb;} vec3 clean(vec2 p){return texture2D(sky,clamp(p,0.,1.)).rgb;} vec3 mat(vec2 p){return texture2D(mask,clamp(p,0.,1.)).rgb;}"+
"vec3 cloudDetail(vec2 p){vec3 at=clean(p);vec3 low=.5*(clean(p-vec2(0.,.025))+clean(p+vec2(0.,.025)));vec3 ink=at-low;return ink*smoothstep(.005,.019,length(ink));}"+
"float panel(vec2 p,vec4 r){vec2 q=(p-r.xy)/(r.zw-r.xy);return smoothstep(0.,.055,q.x)*smoothstep(0.,.075,q.y)*smoothstep(0.,.055,1.-q.x)*smoothstep(0.,.075,1.-q.y);}"+
"void main(){vec2 p=v;vec3 b=art(p);vec3 m=mat(p);float f=1.-exp(-t*1.4);"+
"float env=.72+.28*sin(t*.49);"+
"if(m.g>.002){float dep=mix(.45,1.,smoothstep(.68,.95,p.y));"+
"float waves=sin(p.y*302.-p.x*15.+t*1.52)+.52*sin(p.y*503.+p.x*31.-t*2.03)+.26*sin(p.y*796.-p.x*49.+t*2.67);"+
"float sw=sin(p.y*242.+p.x*18.-t*1.34)+.52*sin(p.y*465.-p.x*34.+t*1.99);"+
"vec2 rip=vec2(waves*2.55,sw*2.22)/dim*f*dep;"+
"b=mix(b,art(p+rip),m.g*.96);}"+
"if(m.b>.002){float leaf=(sin(t*1.26+p.x*10.+p.y*8.)+.37*sin(t*1.93-p.x*25.+p.y*14.))*env;"+
"vec2 grass=vec2(leaf*2.3,leaf*.75)/dim*f; b=mix(b,art(p+grass),m.b*.9);}"+
"if(p.y<mix(.27,.375,phone)){float boundary=mix(.248,.229,phone);"+
"float driftMask=smoothstep(.078,.12,p.y)*(1.-smoothstep(boundary-.04,boundary,p.y))*smoothstep(48.,82.,length((p-moon)*dim));"+
"float wind=mix(.25,1.,smoothstep(.06,.42,p.x)+phone*.36);"+
"vec2 tree=vec2(sin(t*.98+p.x*4.+p.y*7.)*2.2+sin(t*1.49+p.y*17.)*.64,sin(t*.83-p.x*5.+p.y*4.)*1.32);"+
"float anchor=smoothstep(.015,.17,p.x+p.y*.10); if(phone>.5){anchor=smoothstep(.004,.14,p.x);}"+
"vec2 d=tree*anchor*wind*f/dim; vec2 moved=p-d; float a=mat(moved).r;"+
"float cloudT=(1.-exp(-t*.55)); vec2 cDrift=vec2(sin(t*.139)*25.,sin(t*.087)*4.2)/dim*cloudT;"+
"vec3 sameSky=clean(p),cloudMove=cloudDetail(p-cDrift)-cloudDetail(p);"+
"vec3 baseSky=mix(art(p),sameSky,m.r)+ cloudMove*driftMask*.78;"+
"float canopy=max(m.r,a); if(driftMask>0.||canopy>0.){vec3 restore=mix(baseSky,art(moved),a);b=mix(b,restore,max(driftMask,step(.001,canopy))*f);}}"+
"if(p.y>.22&&p.y<.36){for(int i=0;i<5;i++){vec3 q=lamp[i];float dist=length((p-q.xy)*dim);float core=exp(-dist*dist/8.);float halo=exp(-dist*dist/24.);float phase=fract(t*q.z*.147+float(i)*.217+.09);float on=smoothstep(.075,.112,phase)*(1.-smoothstep(.23,.285,phase));b.r=mix(b.r,b.r*(.14+.86*on)+.52*on*core,core*f);b.gb*=1.-core*f*.36*(1.-on);b+=vec3(.11,.016,.006)*on*halo*f;}}"+
"if(p.y>.337&&p.y<.529){vec4 c=mix(vec4(.468,.393,.521,.436),vec4(.487,.345,.537,.373),phone);vec4 side=mix(vec4(.819,.371,.864,.425),vec4(.840,.341,.891,.367),phone);vec4 board=mix(vec4(.810,.432,.951,.523),vec4(.834,.365,.976,.422),phone);"+
"float m1=panel(p,c),m2=panel(p,side),m3=panel(p,board);float mAll=max(m1,max(m2,m3));"+
"if(mAll>.001){float pigment=smoothstep(.11,.28,b.r-max(b.g,b.b));float one=.55+.45*sin(p.x*160.+p.y*121.-t*1.13);float two=.53+.47*sin(-p.x*239.+p.y*175.-t*.91+2.2);float three=.50+.50*sin(-p.x*72.+p.y*149.-t*.74+4.7);"+
"float roll=pow(one,3.)*m1+pow(two,3.)*m2+pow(three,3.)*m3;"+
"vec2 wobble=vec2((one*m1-two*m2+three*m3)*1.65,(two*m1+three*m2-one*m3)*.68)/dim*f;"+
"vec3 native=art(p+wobble);b=mix(b,native,.52*pigment*mAll*f);b+=vec3(.39,.072,.024)*roll*pigment*f;}}"+
"gl_FragColor=vec4(clamp(b,0.,1.),1.);}";
const cfg={
 wide:{w:1448,h:1086,moon:[1238,160],top:[[0,0],[0,286],[91,286],[185,275],[234,183],[328,131],[493,116],[755,103],[770,0]],high:[[0,786],[1448,786]],low:[[0,856],[90,915],[237,947],[390,977],[550,989],[720,1015],[1000,1007],[1190,997],[1321,976],[1448,908]],grass:[[0,875],[90,919],[240,965],[400,981],[550,1004],[716,1030],[980,1031],[1160,1013],[1320,992],[1448,920]],lamps:[[446,312],[808,276],[1010,317],[1141,330],[1309,354]]},
 phone:{w:1024,h:1820,moon:[738,306],top:[[0,335],[0,665],[29,664],[45,623],[52,566],[93,549],[176,532],[146,438],[107,375],[50,355]],high:[[0,1046],[1024,1046]],low:[[0,1455],[115,1527],[248,1582],[372,1626],[516,1625],[700,1643],[887,1628],[1024,1619]],grass:[[0,1513],[125,1550],[230,1594],[370,1640],[525,1650],[714,1663],[886,1649],[1024,1665]],lamps:[[321,490],[603,454],[737,499],[850,507],[506,511]]}
};
function line(points,x){
 let j=1;while(j<points.length-1&&x>points[j][0])j++;
 const [a,b]=[points[j-1],points[j]];return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]);
}
function inPoly(poly,x,y){let hit=false;for(let j=poly.length-1,i=0;i<poly.length;j=i++){
 const a=poly[i],b=poly[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])hit=!hit;
 }return hit;
}
const sm=(x)=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
function masks(image,def,key){
 const {w,h}=def, c=document.createElement("canvas");c.width=w;c.height=h;
 const cx=c.getContext("2d",{willReadFrequently:true});cx.drawImage(image,0,0,w,h);
 const a=cx.getImageData(0,0,w,h).data,m=cx.createImageData(w,h),z=m.data;
 const bounds=Array.from({length:w},(_,x)=>[line(def.high,x),line(def.low,x),line(def.grass,x)]);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=(y*w+x)*4,[hi,lo,grass]=bounds[x],r=a[i],g=a[i+1],b=a[i+2];z[i+3]=255;
  if((key==="wide"?x<770&&y<287:x<177&&y>334&&y<665)&&inPoly(def.top,x,y)){
   const score=Math.max((r-b-2)*.18,(g-b-2)*.20);
   z[i]=255*sm(score)*sm((r+g-18)/17);
  }
  z[i+1]=255*sm((y-hi)/21)*sm((lo-y)/25)*sm(Math.min(x,w-x)/12);
  const green=sm((g-b-7)/13)*sm((g-r*.58)/15);
  const bank=sm((y-hi+(key==="wide"?50:56))/16)*sm((hi-6-y)/12);
  const near=sm((y-grass)/28);
  z[i+2]=255*green*Math.max(bank,near);
 }
 const pts=def.lamps.flatMap(([x,y],j)=>{let best=-1,bx=x,by=y;
  for(let yy=y-10;yy<=y+10;yy++)for(let xx=x-12;xx<=x+12;xx++){
   const i=(yy*w+xx)*4;const val=a[i]-Math.max(a[i+1],a[i+2])-.42*Math.hypot(x-xx,y-yy);
   if(val>best){best=val;bx=xx;by=yy;}
  }return [bx/w,by/h,[.98,1.36,.83,1.16,1.49][j]];
 });
 cx.putImageData(m,0,0);return {matte:c,pts};
}
const gl=canvas.getContext("webgl",{alpha:false,antialias:false,preserveDrawingBuffer:false});
if(!gl){control.hidden=true;return;}
function shader(kind,src){const s=gl.createShader(kind);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s;}
const prog=gl.createProgram();
try{gl.attachShader(prog,shader(gl.VERTEX_SHADER,V));gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,F));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(prog));}catch(e){control.hidden=true;return;}
gl.useProgram(prog);
const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
const attr=gl.getAttribLocation(prog,"a");gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,2,gl.FLOAT,false,0,0);
const loc={};for(const u of ["img","sky","mask","dim","moon","lamp[0]","t","phone"])loc[u]=gl.getUniformLocation(prog,u);
function tex(index,u,im){const a=gl.createTexture();gl.activeTexture(gl.TEXTURE0+index);gl.bindTexture(gl.TEXTURE_2D,a);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);gl.uniform1i(loc[u],index);return a;}
function cloudPlate(image,def){
 const {w,h,moon:[mx,my]}=def;
 const c=Object.assign(document.createElement("canvas"),{width:w,height:h});
 const cx=c.getContext("2d",{willReadFrequently:true});
 cx.drawImage(image,0,0,w,h);
 // The painted moon stays in the still. Only the sky-motion source is patched.
 const radius=36,wide=radius*2+1;
 const left=mx-radius,top=my-radius;
 const patch=cx.getImageData(left,top,wide,wide);
 const l=cx.getImageData(mx-radius-9,top,1,wide).data;
 const r=cx.getImageData(mx+radius+9,top,1,wide).data;
 for(let y=0;y<wide;y++)for(let x=0;x<wide;x++){
  const i=(y*wide+x)*4,weight=1-sm((Math.hypot(x-radius,y-radius)-19)/15),u=x/(wide-1);
  for(let j=0;j<3;j++)patch.data[i+j]=patch.data[i+j]*(1-weight)+(l[y*4+j]*(1-u)+r[y*4+j]*u)*weight;
 }
 cx.putImageData(patch,left,top);
 return c;
}
async function prepare(){
 const key=framing.matches?"phone":"wide",d=cfg[key];
 if(state?.key===key)return;
 const res=new Image(),fill=new Image();res.src="/merswel-texture-polish-"+key+".webp";fill.src="/scene-depth/motion-check/"+key+"-sky.webp";
 await Promise.all([res.decode(),fill.decode()]);
 if(state?.key===key)return;
 const {matte,pts}=masks(res,d,key);
 if(state)state.ts.forEach(t=>gl.deleteTexture(t));
 const ts=[tex(0,"img",res),tex(1,"sky",cloudPlate(fill,d)),tex(2,"mask",matte)];
 gl.uniform2f(loc.dim,d.w,d.h);gl.uniform2f(loc.moon,d.moon[0]/d.w,d.moon[1]/d.h);gl.uniform3fv(loc["lamp[0]"],pts);
 gl.uniform1f(loc.phone,key==="phone"?1:0);
 state={key,ts};
 const cap=key==="phone"?540:1024;
 canvas.width=cap;canvas.height=Math.round(d.h*cap/d.w);gl.viewport(0,0,canvas.width,canvas.height);
}
function tick(ms){if(!active)return;frame=requestAnimationFrame(tick);if(ms-last<42)return;last=ms;if(!origin)origin=ms;
 gl.uniform1f(loc.t,(ms-origin)/1000);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);canvas.dataset.frame=String((ms-origin)|0);
}
function stop(){goldMotion?.cancel();goldMotion=undefined;pending++;cancelAnimationFrame(frame);active=false;canvas.style.display="none";control.textContent="Play motion";control.setAttribute("aria-pressed","false");}
async function start(){if(active)return;const token=++pending;control.disabled=true;try{await prepare();if(token!==pending||document.hidden)return;
 origin=0;last=0;active=true;lightGold();canvas.style.display="block";control.textContent="Pause motion";control.setAttribute("aria-pressed","true");frame=requestAnimationFrame(tick);
 }catch(e){control.textContent="Motion unavailable";}finally{control.disabled=false;}}
control.addEventListener("click",()=>active?stop():start());
framing.addEventListener("change",()=>{placeControl();const was=active;stop();if(was)start()});
mq.addEventListener("change",e=>{if(e.matches)stop()});
document.addEventListener("visibilitychange",()=>{if(document.hidden)stop()});
canvas.addEventListener("webglcontextlost",()=>{stop();control.hidden=true});
if(!mq.matches)start();
})();
