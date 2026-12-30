import {FORMATS,checkedDesign,checkPng} from './member-studio-core-v1.mjs';
/* No network or external artwork. Render actual canvas PNG using owner's Media image bytes. */
export async function decodeLocalImage(blob){
 if(!(blob instanceof Blob)||!['image/png','image/jpeg','image/webp'].includes(blob.type))throw Error('Choose a supported Media image.');
 if(typeof createImageBitmap==='function'){
  let bitmap;try{bitmap=await createImageBitmap(blob)}catch{throw Error('The linked image could not be decoded. Choose another image.')}
  return {image:bitmap,width:bitmap.width,height:bitmap.height,dispose:()=>bitmap.close()};
 }
 if(typeof Image==='undefined')throw Error('Image decoding is unsupported on this device.');
 const url=URL.createObjectURL(blob),image=new Image();
 try{
  const ready=new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=()=>reject(Error('The linked image could not be decoded. Choose another image.'))});
  image.src=url;await ready;
  return {image,width:image.naturalWidth,height:image.naturalHeight,dispose:()=>{image.src='';URL.revokeObjectURL(url)}};
 }catch(e){URL.revokeObjectURL(url);throw e}
}
function splitWide(ctx,word,width){const out=[];let part='';for(const c of Array.from(word)){if(part&&ctx.measureText(part+c).width>width){out.push(part);part=c}else part+=c}if(part)out.push(part);return out}
export function wrapText(ctx,text,width){
 if(!text)return [];const lines=[];let line='';
 for(const word of text.split(/\s+/).flatMap(w=>ctx.measureText(w).width>width?splitWide(ctx,w,width):[w])){
  const next=line?line+' '+word:word;if(line&&ctx.measureText(next).width>width){lines.push(line);line=word}else line=next;
 }
 if(line)lines.push(line);return lines;
}
function drawFitted(ctx,text,{x,top,width,height,start,min,weight='600',leading=1.16}){
 if(!text)return;for(let size=start;size>=min;size-=2){ctx.font=weight+' '+size+'px sans-serif';const lines=wrapText(ctx,text,width),lineHeight=Math.ceil(size*leading);if(lines.length*lineHeight<=height&&lines.every(l=>ctx.measureText(l).width<=width)){ctx.textBaseline='top';for(const [n,line] of lines.entries())ctx.fillText(line,x,top+n*lineHeight);return}}
 throw Error('This text does not fit the selected format. Shorten it or choose a larger format.');
}
export function coverCrop(sw,sh,dw,dh){if(!Number.isFinite(sw)||!Number.isFinite(sh)||sw<1||sh<1||sw*sh>64_000_000)throw Error('Image is empty or too large to render safely.');const scale=Math.max(dw/sw,dh/sh),w=dw/scale,h=dh/scale;return [(sw-w)/2,(sh-h)/2,w,h]}
function toPng(canvas){return new Promise((resolve,reject)=>{if(typeof canvas.toBlob!=='function')return reject(Error('PNG export is unavailable in this browser.'));try{canvas.toBlob(blob=>blob?resolve(blob):reject(Error('PNG rendering failed. Try a smaller image.')),'image/png')}catch(e){reject(e)}})}
export function createCanvasRenderer({makeCanvas=()=>document.createElement('canvas'),decode=decodeLocalImage}={}){
 return async (raw,source)=>{
  const design=checkedDesign(raw),[width,height]=FORMATS[design.format],canvas=makeCanvas();canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas rendering is not available on this device.');
  const gutter=Math.round(Math.min(width,height)*.06);let top=gutter;let decoded;
  try{
   ctx.fillStyle=design.background;ctx.fillRect(0,0,width,height);
   if(design.imageId){if(!source)throw Error('The linked image is unavailable.');decoded=await decode(source);const imageH=Math.floor(height*.48),crop=coverCrop(decoded.width,decoded.height,width,imageH);ctx.drawImage(decoded.image,...crop,0,0,width,imageH);top=imageH+gutter;}
   ctx.fillStyle=design.foreground;const available=height-top-gutter,widthForText=width-2*gutter;
   const headlineHeight=design.subtext?Math.floor(available*.56):available;
   drawFitted(ctx,design.headline,{x:gutter,top,width:widthForText,height:headlineHeight,start:Math.round(width*.085),min:26,weight:'700'});
   if(design.subtext)drawFitted(ctx,design.subtext,{x:gutter,top:top+headlineHeight+Math.max(8,Math.floor(gutter*.25)),width:widthForText,height:available-headlineHeight-Math.max(8,Math.floor(gutter*.25)),start:Math.round(width*.04),min:20,weight:'400',leading:1.22});
   const blob=await toPng(canvas);await checkPng(blob,width,height);return blob;
  } finally{decoded?.dispose?.();canvas.width=0;canvas.height=0}
 };
}
export async function verifyDecodedPng(blob,width,height,decode=decodeLocalImage){
 await checkPng(blob,width,height);const image=await decode(blob);try{if(image.width!==width||image.height!==height)throw Error('The decoded PNG does not match the selected format.')}finally{image.dispose?.()}return true;
}
