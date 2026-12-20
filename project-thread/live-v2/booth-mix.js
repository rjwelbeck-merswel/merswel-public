export function cueRange(start,end,duration){
 const a=Number(start), b=end===''||end==null?duration:Number(end);
 if(!Number.isFinite(duration)||!Number.isFinite(a)||!Number.isFinite(b)||a<0||a>=duration||b<=a||b>duration)throw Error('Choose a start and end inside the beat, with the end after the start.');
 return [a,b];
}
export function wavBytes(buffer){
 const frames=buffer.length, channels=2, data=44+frames*channels*2, bytes=new ArrayBuffer(data), v=new DataView(bytes);
 const word=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i));};
 word(0,'RIFF'); v.setUint32(4,data-8,true);word(8,'WAVE');word(12,'fmt ');v.setUint32(16,16,true);
 v.setUint16(20,1,true);v.setUint16(22,channels,true);v.setUint32(24,buffer.sampleRate,true);
 v.setUint32(28,buffer.sampleRate*4,true);v.setUint16(32,4,true);v.setUint16(34,16,true);word(36,'data');v.setUint32(40,data-44,true);
 const l=buffer.getChannelData(0),r=buffer.getChannelData(Math.min(1,buffer.numberOfChannels-1));let peak=0;
 for(let i=0;i<frames;i++)peak=Math.max(peak,Math.abs(l[i]),Math.abs(r[i]));
 const gain=peak>.98?.98/peak:1;
 for(let i=0,o=44;i<frames;i++,o+=4){v.setInt16(o,Math.round(l[i]*gain*32767),true);v.setInt16(o+2,Math.round(r[i]*gain*32767),true);}
 return bytes;
}
export async function mixWav({beat,vocal,start=0,end='',beatLevel=.7,vocalLevel=.9,offset=0}, Offline=globalThis.OfflineAudioContext??globalThis.webkitOfflineAudioContext){
 if(!Offline)throw Error('This browser does not support local WAV rendering.');
 if(!beat)throw Error('Load a beat first.');
 const safe=(n,min,max)=>Number.isFinite(n)&&n>=min&&n<=max;
 if(!safe(beatLevel,0,1.5)||!safe(vocalLevel,0,1.5)||!safe(offset,-480,480))throw Error('Check the levels and vocal timing.');
 const rate=44100, decoder=new Offline(2,1,rate);
 const b=await decoder.decodeAudioData(await beat.arrayBuffer());
 const [from,to]=cueRange(start,end,b.duration);const length=to-from;
 if(length>480)throw Error('Choose a beat section of eight minutes or less.');
 const voice=vocal?await decoder.decodeAudioData(await vocal.arrayBuffer()):null;
 const ctx=new Offline(2,Math.max(1,Math.ceil(length*rate)),rate);
 const add=(buf,level,at,skip,time)=>{if(!buf||time<=0)return;const s=ctx.createBufferSource(), g=ctx.createGain();s.buffer=buf;g.gain.value=level;s.connect(g).connect(ctx.destination);s.start(at,skip,time);};
 add(b,beatLevel,0,from,length);
 if(voice){const at=Math.max(0,offset),skip=Math.max(0,-offset);add(voice,vocalLevel,at,skip,Math.min(length-at,voice.duration-skip));}
 return new Blob([wavBytes(await ctx.startRendering())],{type:'audio/wav'});
}
export const mixPanel='<section class="panel stack" data-booth-mix aria-labelledby="mix-title"><h2 id="mix-title">Edit &amp; mix</h2><p>Cue or trim a section without changing the original file. Edit on this device; nothing is uploaded.</p><div class="grid"><label>Beat start (seconds)<input data-mix-start type="number" min="0" step=".01" value="0"></label><label>Beat end (seconds, optional)<input data-mix-end type="number" min=".01" step=".01" placeholder="End of file"></label></div><div class="row"><button type="button" class="button" data-mix-cue>Apply recording cue</button><button type="button" class="button" data-mix-listen>Preview beat section</button></div><p>Record in Booth or import a dry vocal. Positive timing delays the vocal; negative timing moves it earlier.</p><label>Import dry vocal (optional)<input data-mix-vocal type="file" accept="audio/*,.wav,.mp3,.m4a,.ogg,.webm"></label><div><button type="button" class="button" data-mix-clear-vocal>Use latest Booth take instead</button></div><div class="grid"><label>Beat level (percent)<input data-mix-beat-level type="number" min="0" max="150" value="70"></label><label>Vocal level (percent)<input data-mix-voice-level type="number" min="0" max="150" value="90"></label><label>Vocal timing (seconds)<input data-mix-offset type="number" min="-480" max="480" step=".01" value="0"></label></div><div class="row"><button type="button" class="button" data-mix-render>Render rough WAV</button><a class="button" data-mix-download hidden download="merswel-rough-mix.wav">Download WAV</a></div><audio data-mix-audio controls hidden aria-label="Rendered rough mix preview"></audio><p data-mix-status role="status">Load a beat to begin. Save the dry take separately.</p></section>';
export function createBoothMix(){
 let url=null,output=null,file=null,settings={start:'0',end:'',beatLevel:'70',voiceLevel:'90',offset:'0'},selected=null;
 const release=()=>{if(url)URL.revokeObjectURL(url);url=null;output=null;};
 function mount(panel,monitor,recorder){
  if(!panel)return;
  const $=s=>panel.querySelector('[data-mix-'+s+']');
  const controls={'start':'start','end':'end','beat-level':'beatLevel','voice-level':'voiceLevel','offset':'offset'};
  for(const [id,key] of Object.entries(controls)){const input=$(id);input.value=settings[key];input.oninput=()=>{settings[key]=input.value;invalidate();};}
  const status=text=>{$('status').textContent=text;};
  const busy=()=>['recording','finishing'].includes(recorder.view().phase)||monitor.isMonitoring();
  const reveal=()=>{for(const id of ['audio','download']){$(id).hidden=!url;if(url){if(id==='download')$(id).href=url;else $(id).src=url;}else $(id).removeAttribute(id==='download'?'href':'src');}};
  function invalidate(){release();reveal();}
  const readCue=()=>cueRange(settings.start,settings.end,monitor.duration());
  const guard=()=>{if(!monitor.file())throw Error('Load an instrumental above first.');if(busy())throw Error('Finish your take before editing the beat.');};
  const loaded=monitor.file();
  if(selected!==loaded){selected=loaded;release();settings.start='0';settings.end='';$('start').value='0';$('end').value='';}
  reveal();
  if(file)status('Dry vocal loaded: '+file.name);
  $('clear-vocal').onclick=()=>{if(!busy()){file=null;$('vocal').value='';invalidate();status('Using the most recent Booth take if available.');}};
  $('audio').onplay=()=>monitor.stop();
  $('vocal').onchange=()=>{if(busy())return;const pick=$('vocal').files[0];if(!pick)return;if(pick.size===0||pick.size>50*1024*1024){status('Choose a nonempty vocal file no larger than 50 MB.');return;}file=pick;invalidate();status('Dry vocal loaded: '+pick.name);};
  $('cue').onclick=()=>{try{guard();const [a,b]=readCue();monitor.setCue(a,b);status('Recording cue set at '+a+' seconds. Beat monitoring ends at '+b.toFixed(2)+' seconds.');}catch(e){status(e.message);}};
  $('listen').onclick=async()=>{try{guard();$('audio').pause();await monitor.previewSection(...readCue());status('Previewing the selected beat section.');}catch(e){status(e.message);}};
  $('render').onclick=async()=>{try{guard();const recorded=recorder.view().result;const voice=file??(recorded?.room==='booth'?recorded.blob:null);const input={beat:monitor.file(),vocal:voice,start:settings.start,end:settings.end,beatLevel:Number(settings.beatLevel)/100,vocalLevel:Number(settings.voiceLevel)/100,offset:Number(settings.offset)};const basis=JSON.stringify(settings);$('render').disabled=true;status('Rendering locally…');const wav=await mixWav(input);if(!panel.isConnected||voice!==(file??(recorder.view().result?.room==='booth'?recorder.view().result.blob:null))||basis!==JSON.stringify(settings)||input.beat!==monitor.file()||busy()){if(panel.isConnected)status('Settings changed; render again for the current selection.');return;}invalidate();output=wav;url=URL.createObjectURL(wav);reveal();status(voice?'Rough beat and vocal mix ready. Download the WAV before leaving.':'Edited beat ready. Add a vocal to make a mix.');}catch(e){status(e?.name==='EncodingError'?'This browser could not decode one of the audio files. Try WAV or MP3.':e.message);}finally{$('render').disabled=false;}};
 }
 return {mount,release,output:()=>output,loadVocal:f=>{release();file=f;},reset:()=>{release();file=null;selected=null;settings={start:'0',end:'',beatLevel:'70',voiceLevel:'90',offset:'0'};}};
}
