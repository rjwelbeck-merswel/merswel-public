export function microphoneLevel(samples){
 let squares=0;
 for(const s of samples)squares+=s*s;
 const rms=Math.sqrt(squares/(samples.length||1));
 return Math.max(0,Math.min(1,(20*Math.log10(Math.max(0.000001,rms))+65)/65));
}
export function createStudioMonitor({Context=globalThis.AudioContext??globalThis.webkitAudioContext, raf=globalThis.requestAnimationFrame,cancel=globalThis.cancelAnimationFrame}={}){
 let context=null,input=null,frame=0,current=null;
 const arm=()=>{try{if(Context){context??=new Context();void context.resume().catch(()=>{});}}catch{}};
 const stop=()=>{if(frame)cancel?.(frame);frame=0;input?.disconnect();input=null;current=null;};
 const release=()=>{stop();if(context){void context.close().catch(()=>{});context=null;}};
 function sync(root,state){
  const meter=root.querySelector('[data-booth-meter]'),msg=root.querySelector('[data-booth-signal]');
  if(!meter||!msg||!state.stream||!['preview','recording'].includes(state.phase)){
   stop();if(meter)meter.value=0;if(msg)msg.textContent=state.result?.room==='booth'?'Mic off · Your dry take is below.':'Mic off · Select Start Booth for a private soundcheck.';return;
  }
  if(current===state.stream){msg.textContent=state.phase==='recording'?'Recording · private mic input':'Mic on · Speak to check the level.';return;}
  stop();if(!context||!raf){msg.textContent='Mic on · Meter unavailable in this browser.';return;}
  try{
   const stream=state.stream;current=stream;input=context.createMediaStreamSource(stream);
   const analyser=context.createAnalyser();analyser.fftSize=512;input.connect(analyser);
   const samples=new Float32Array(analyser.fftSize);
   const tick=()=>{if(current!==stream||!meter.isConnected){stop();return;}analyser.getFloatTimeDomainData(samples);meter.value=microphoneLevel(samples);frame=raf(tick);};
   msg.textContent=state.phase==='recording'?'Recording · private mic input':'Mic on · Speak to check the level.';tick();
  }catch{stop();msg.textContent='Mic on · Meter unavailable for this input.';}
 }
 return {arm,sync,stop,release};
}
