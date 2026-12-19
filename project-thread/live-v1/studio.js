import {studioSignal} from './cinematic.js';
import {boothBeatPanel} from './booth-beat.js';

export function renderStudio(state){
 const booth=state.studioRoom==='booth';
 return '<header class="studio-stage panel"><div class="stack"><p class="eyebrow">01 / Studio</p><h1>Make the first take.</h1><p>Plan a stream in Camera Lab or try recording in Booth.</p></div><div class="studio-display">'+studioSignal()+'</div></header>'+
 '<nav class="row" aria-label="Studio rooms"><button type="button" class="button" data-action="studio-room" data-value="streaming" aria-pressed="'+!booth+'">Camera Lab</button><button type="button" class="button" data-action="studio-room" data-value="booth" aria-pressed="'+booth+'">Booth</button></nav>'+
 '<section class="panel stack" data-off-air aria-labelledby="room-title"><h2 id="room-title">'+(booth?'Make space for a good take.':'Get your shot ready.')+'</h2>'+
 '<p>'+(booth?'Record vocals, a voiceover, or a take over a beat. Booth asks for microphone access when you start.':'Set up your camera and microphone, frame your shot, and record on this device. Streaming to multiple platforms is planned.')+'</p>'+
 '<div><button type="button" class="button primary" data-device="enable">'+(booth?'Start Booth':'Start Camera Lab')+'</button></div>'+
 '<video muted autoplay playsinline hidden data-live-preview aria-label="Camera framing"></video>'+
 '<div class="row" data-device-controls hidden><button type="button" class="button primary" data-device="start" disabled>Record take</button><button type="button" class="button" data-device="stop" disabled>Stop recording</button><button type="button" class="button" data-device="release" disabled>Turn devices off</button></div>'+
 '<p data-device-status role="status"></p><div class="stack" data-device-playback data-url=""></div></section>'+
 (booth?boothBeatPanel:'');
}
