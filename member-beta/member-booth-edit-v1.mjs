// Non-destructive clip editing and native audio effects; applied identically to preview and export.
const num=(v,min,max,d=0)=>typeof v==='number'&&Number.isFinite(v)?Math.max(min,Math.min(max,v)):d;
export const DEFAULT_EDIT=Object.freeze({trimStart:0,trimEnd:null,offset:0,fadeIn:0,fadeOut:0,highpass:0,presence:0,compression:0,reverb:0});
export function trackSettings(raw={},duration=900){
 raw=raw&&typeof raw==='object'?raw:{};const d=num(duration,.001,900,900),start=num(raw.trimStart,0,Math.max(0,d-.005));
 const end=raw.trimEnd===null||raw.trimEnd===undefined?null:num(raw.trimEnd,start+.005,d,d),len=(end??d)-start;
 return {trimStart:start,trimEnd:end,offset:num(raw.offset,-30,30),fadeIn:num(raw.fadeIn,0,Math.min(10,len)),fadeOut:num(raw.fadeOut,0,Math.min(10,len)),highpass:num(raw.highpass,0,250),presence:num(raw.presence,-12,12),compression:num(raw.compression,0,1),reverb:num(raw.reverb,0,.45)};
}
export function clipPlan(duration,raw={},position=0,limit=Infinity){
 const s=trackSettings(raw,duration),length=(s.trimEnd??duration)-s.trimStart;
 const origin=s.offset,clipStart=Math.max(0,origin),clipEnd=Math.max(0,origin+length),start=Math.max(clipStart,position),end=Math.min(clipEnd,limit);
 if(end<=start)return null;return{start,delay:start-position,skip:s.trimStart+start-origin,duration:end-start,elapsed:start-origin,length,settings:s};
}
const impulse=(ctx)=>{const rate=ctx.sampleRate||44100,n=Math.round(rate*.65),buf=ctx.createBuffer(2,n,rate);let seed=971;for(let c=0;c<2;c++){const data=buf.getChannelData(c);for(let i=0;i<n;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;data[i]=(seed/4294967296*2-1)*Math.pow(1-i/n,3)*.45;}}return buf;};
export function connectTrack(ctx,track,{startTime=0,position=0,limit=Infinity,volume=track.volume,destination=ctx.destination}={}){
 const b=track.buffer;if(!b)return null;const p=clipPlan(b.duration,track.settings,position,limit);if(!p)return null;
 const s=p.settings,src=ctx.createBufferSource(),gain=ctx.createGain();src.buffer=b;gain.gain.value=volume;let node=src;const nodes=[src,gain];
 function link(next){node.connect(next);node=next;nodes.push(next);}
 if(s.highpass>0){const f=ctx.createBiquadFilter();f.type='highpass';f.frequency.value=s.highpass;f.Q.value=.707;link(f);}
 if(s.presence!==0){const f=ctx.createBiquadFilter();f.type='peaking';f.frequency.value=3200;f.Q.value=.9;f.gain.value=s.presence;link(f);}
 if(s.compression>0){const c=ctx.createDynamicsCompressor();c.threshold.value=-12-24*s.compression;c.ratio.value=1+5*s.compression;c.knee.value=12;c.attack.value=.008;c.release.value=.18;link(c);}
 const when=startTime+p.delay;
 if(s.fadeIn>0||s.fadeOut>0){const f=ctx.createGain(),fades=t=>Math.min(1,s.fadeIn>0?Math.max(0,t/s.fadeIn):1,s.fadeOut>0?Math.max(0,(p.length-t)/s.fadeOut):1);f.gain.setValueAtTime(fades(p.elapsed),when);const points=[s.fadeIn,p.length-s.fadeOut,p.elapsed+p.duration].filter(v=>v>p.elapsed&&v<=p.elapsed+p.duration).sort((a,b)=>a-b);for(const pt of points)f.gain.linearRampToValueAtTime(fades(pt),when+pt-p.elapsed);link(f);}
 if(s.reverb>0){const dry=ctx.createGain(),wet=ctx.createGain(),conv=ctx.createConvolver(),sum=ctx.createGain();dry.gain.value=1-s.reverb;wet.gain.value=s.reverb;conv.buffer=impulse(ctx);node.connect(dry);dry.connect(sum);node.connect(conv);conv.connect(wet);wet.connect(sum);nodes.push(dry,wet,conv,sum);node=sum;}
 node.connect(gain);gain.connect(destination);src.start(when,p.skip,p.duration);return{src,gain,track,nodes};
}
export function createTrackEditor({doc,make,report,onApply,onClose,onPreview}){
 const host=make('section');host.className='member-booth-focus-panel';host.hidden=true;const head=make('div');head.className='member-booth-focus-head';
 const button=(label,fn)=>{const b=make('button',label);b.type='button';b.onclick=fn;return b};
 const back=button('‹',()=>{host.hidden=true;onClose()});back.setAttribute('aria-label','Back to timeline');const title=make('h3','Track');head.append(back,title);const tabs=make('div');tabs.className='member-booth-focus-tabs';
 const edit=button('Edit',()=>show('edit')),fx=button('FX',()=>show('fx'));tabs.append(edit,fx);
 const waveform=make('div');waveform.className='member-booth-editor-wave';waveform.setAttribute('aria-label','Selected audio waveform');
 const editing=make('div'),effects=make('div');editing.className=effects.className='member-booth-focus-fields';
 const fields={};let track=null,mode='edit';
 function field(parent,key,label,min,max,step){const l=make('label',label),i=make('input');i.type='number';i.min=min;i.max=max;i.step=step;i.setAttribute('aria-label',label);l.append(i);parent.append(l);fields[key]=i;}
 field(editing,'trimStart','Start (s)',0,900,.01);field(editing,'trimEnd','End (s)',0,900,.01);field(editing,'offset','Timing (s)',-30,30,.01);field(editing,'fadeIn','Fade in (s)',0,10,.05);field(editing,'fadeOut','Fade out (s)',0,10,.05);
 field(effects,'highpass','Low cut (Hz)',0,250,10);field(effects,'presence','Presence (dB)',-12,12,.5);field(effects,'compression','Compression (%)',0,100,5);field(effects,'reverb','Room (%)',0,45,5);
 const presets=make('div');presets.className='member-booth-focus-tabs';for(const [name,patch] of [['Dry',{highpass:0,presence:0,compression:0,reverb:0}],['Clean',{highpass:75,presence:2,compression:.35,reverb:.04}],['Warm',{highpass:50,presence:-1.5,compression:.55,reverb:.12}],['Space',{highpass:85,presence:1,compression:.25,reverb:.28}]])presets.append(button(name,()=>{if(!track)return;const values=read();populate({...values,...patch});}));effects.append(presets);
 const actions=make('div');actions.className='member-booth-focus-tabs';actions.append(button('Reset',()=>{if(track)populate(DEFAULT_EDIT)}),button('Apply',()=>{if(track){const s=read();onApply(track.key,s);report('');}}),button('Preview / stop',()=>{if(track)onPreview(track.key,read())}));host.append(head,tabs,waveform,editing,effects,actions);
 function show(which){mode=which;editing.hidden=which!=='edit';effects.hidden=which!=='fx';edit.setAttribute('aria-pressed',String(which==='edit'));fx.setAttribute('aria-pressed',String(which==='fx'))}
 function populate(raw){const s=trackSettings(raw,track?.duration);for(const [k,i]of Object.entries(fields)){i.value=k==='trimEnd'?(s.trimEnd??track?.duration):['compression','reverb'].includes(k)?Math.round(s[k]*100):s[k];}fields.trimStart.max=Math.max(0,track.duration-.005);fields.trimEnd.max=track.duration;}
 function read(){const raw={};for(const [k,i]of Object.entries(fields))raw[k]=['compression','reverb'].includes(k)?Number(i.value)/100:Number(i.value);if(raw.trimEnd>=track.duration)raw.trimEnd=null;return trackSettings(raw,track.duration)}
 return{host,open(t){track=t;title.textContent=t.name;host.hidden=false;waveform.replaceChildren();for(const p of t.peaks||[]){const i=make('i');i.style.height=Math.max(2,p*100)+'%';waveform.append(i)}populate(t.settings);show('edit');},reset(){track=null;host.hidden=true;},suspend(){host.hidden=true;track=null;}};
}
