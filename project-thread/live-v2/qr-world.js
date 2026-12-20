// Small low-poly scene renderer. Models live in x/y/z; the camera projects them onto canvas.
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const l=Math.hypot(...a);return a.map(v=>v/l);};
const shades=(c,k)=>'#'+c.match(/.{2}/g).map(x=>Math.min(255,Math.round(parseInt(x,16)*k)).toString(16).padStart(2,'0')).join('');
export function worldModel(scene,props={}){
 const p=[];
 const box=(x,y,z,w,h,d,c)=>{
  const a=[x,y,z], b=[x+w,y,z], g=[x+w,y,z+d], j=[x,y,z+d], off=[0,h,0];
  const A=add(a,off), B=add(b,off), G=add(g,off), J=add(j,off);
  [[A,B,G,J,1.14],[a,A,J,j,.82],[b,g,G,B,.72],[j,J,G,g,.94],[a,b,B,A,.79]].forEach(([a,b,d,e,k])=>p.push({v:[a,b,d,e],c:shades(c,k),layer:y<.15&&y+h<.16?0:1}));
 };
 const disk=(x,y,z,rx,rz,c,h=.05,n=18)=>{
  const v=Array.from({length:n},(_,i)=>{const a=i*2*Math.PI/n;return [x+rx*Math.cos(a),y,z+rz*Math.sin(a)];});
  p.push({v:v.map(a=>add(a,[0,h,0])),c:'#'+c});
  v.forEach((a,i)=>{const b=v[(i+1)%n];p.push({v:[a,b,add(b,[0,h,0]),add(a,[0,h,0])],c:shades(c,.68+i/n*.2)});});
 };
 if(scene==='egg'){
  box(-4,0,-3,8,1,5,'473135');box(-2.4,1,-1.7,4.8,.19,3.1,'1e2330');
  disk(-.45,1.2,-.15,1.6,1.19,'b36448',.1);
  disk(-.45,1.32,-.15,1.46,1.04,'3d4859',.28);
  box(.97,1.46,-.28,2,.18,.26,'242737');
  disk(-.48,1.62,-.12,1,.72,props.points>6?'9d653f':props.points>3?'fff0c8':'bfc0ae',.055,13);
  disk(-.48,1.68,-.12,.37,.30,'f0a23e',.16,12);
  for(let i=0;i<7;i++)box(-3.7+i*1.15,0,2,.037,1,.03,'a37b72');
 }else if(scene==='penalty'){
  box(-6,-.28,-6.6,12,.28,14,'365d56');
  for(let i=0;i<6;i++)box(-5.75+i*2,.015,-6,1,.013,12,'42746a');
  box(-5,.025,-4.9,10,.03,.07,'f7e5be');
  box(-5,.025,-4.9,.06,.03,9.3,'f7e5be');box(5,.025,-4.9,.06,.03,9.3,'f7e5be');
  box(-2.4,0,-4.92,.13,2,.12,'f0eadd');box(2.25,0,-4.92,.13,2,.12,'f0eadd');box(-2.4,1.92,-4.92,4.78,.13,.12,'f0eadd');
  for(let i=0;i<12;i++)box(-2.3+i*.41,0,-5.36,.028,1.92,.028,'8baea4');
  let keeper=props.keeper??0;
  box(keeper-.24,.53,-4.68,.48,.61,.26,'e96951');box(keeper-.16,1.14,-4.66,.32,.3,.29,'b87e68');box(keeper-.29,.03,-4.67,.21,.5,.23,'242938');box(keeper+.08,.03,-4.67,.21,.5,.23,'242938');
  const position=props.ball??[0,.08,2.4];disk(...position,.19,.19,'f6dec2',.24,12);
 }else{
  box(-7,-.24,-6,14,.24,12,'312e39');box(-7,.012,1.2,14,.01,1.9,'242930');box(1.8,.018,-6,1.24,.01,12,'242930');
  for(let i=0;i<13;i++)box(-6.5+i,.032,2.06,.45,.012,.035,'bf9766');
  const houses=[[-6,-3.7,2.8,1.6,2.5,'b26758'],[-2.7,-4,2.8,2.15,2.7,'b78a5f'],[3.28,-4,3.0,1,2.65,'777389'],[-5.4,3.55,3.8,1.17,1.55,'696e8e']];
  houses.forEach(([x,z,w,h,d,c],i)=>{
   box(x,0,z,w,h,d,c);box(x-.07,h,z-.07,w+.14,.12,d+.14,'363144');box(x+.18,h+.12,z+.12,w-.36,.15,d-.24,c);
   for(let j=0;j<3;j++)box(x+.23+j*w/3,.63,z+d,.31,.31,.026,i===2?'ffc983':'ffe0a1');
  });
  box(3.6,0,2,3.15,.09,3.6,'4c725c');box(4,.11,2.4,2.35,.05,2.7,'628a6c');
  box(4,.17,3.72,2.35,.01,.03,'c3c7a5');
  for(const [x,z] of [[-6.3,-.4],[.75,3.65],[6.5,.5],[3.6,5.55],[-.8,-5.3]]){
   box(x-.08,0,z-.08,.16,.8,.16,'6f5050');disk(x,.67,z,.36,.36,'567960',.37,8);disk(x,.99,z,.25,.26,'6e8f6b',.25,8);
  }
 }
 return p;
}
export function paintWorld(ctx,width,height,scene,props={}){
 const grad=ctx.createLinearGradient(0,0,0,height);
 const sky=props.look==='Daylight'?['#264962','#c58d70','#3b4358']:props.look==='Neon'?['#111733','#3f3471','#121429']:[scene==='egg'?'#201f2d':'#1f1a28','#5b3b49','#14151c'];
 grad.addColorStop(0,sky[0]);grad.addColorStop(.56,sky[1]);grad.addColorStop(1,sky[2]);ctx.fillStyle=grad;ctx.fillRect(0,0,width,height);
 const narrow=height>width;
 const camera=scene==='egg'?[5,6,9]:scene==='penalty'?[0,4.1,10]:[12,13,16];
 const target=scene==='egg'?[0,1,0]:scene==='penalty'?[0,.05,-1.4]:[0,0,0];
 const look=unit(sub(target,camera)), right=unit(cross(look,[0,1,0])), up=cross(right,look), zoom=scene==='menu'?Math.min(width*.99,height*1.55):Math.min(width*.96,height*1.53);
 const cy=height*(scene==='menu'?(narrow?.47:.56):(narrow?.46:.53));
 const sx=width*(scene==='menu'&&!narrow?.67:.5);
 if(scene==='menu'){ctx.fillStyle=props.look==='Daylight'?'#ffce91':props.look==='Neon'?'#ef8ca5':'#d68870';ctx.globalAlpha=.73;ctx.beginPath();ctx.arc(width*.74,height*.29,Math.min(width,height)*.115,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;}
 const screen=p=>{const q=sub(p,camera), z=dot(q,look);return [sx+dot(q,right)*zoom/z,cy-dot(q,up)*zoom/z,z];};
 const faces=worldModel(scene,props).map(({v,c,layer=1})=>{const a=v.map(screen);return {a,c,layer,z:a.reduce((s,q)=>s+q[2],0)/a.length};}).filter(({a})=>a.every(q=>q[2]>.4)).sort((a,b)=>a.layer-b.layer||b.z-a.z);
 for(const {a,c} of faces){ctx.beginPath();a.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=c;ctx.fill();ctx.strokeStyle=c;ctx.lineWidth=.65;ctx.stroke();}
}
