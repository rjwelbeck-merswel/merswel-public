import {studioSignal} from './cinematic.js';
import {boothBeatPanel} from './booth-beat.js';
import {mixPanel} from './booth-mix.js';

export function renderStudio(state){
 const booth=state.studioRoom==='booth';
 return '<header class="studio-stage panel"><div class="stack"><p class="eyebrow">01 / Studio</p><h1>'+(booth?'Recording Booth':'Camera Lab')+'</h1><p class="lead">Guest workspace · Off air</p><p>'+(booth?'Test your mic, pick an instrumental, then record and listen back.':'Check your camera framing and record off-air.')+'</p></div><div class="studio-display">'+studioSignal()+'</div></header>'+
 '<nav class="row" aria-label="Studio rooms"><button type="button" class="button" data-action="studio-room" data-value="streaming" aria-pressed="'+!booth+'">Camera Lab</button><button type="button" class="button" data-action="studio-room" data-value="booth" aria-pressed="'+booth+'">Booth</button></nav>'+
 '<section class="panel stack" data-off-air aria-labelledby="room-title"><div class="room-preflight"><span class="badge">Off air</span><span class="notice">Nothing is broadcast or uploaded.</span></div><h2 id="room-title">'+(booth?'Make space for a good take.':'Get your shot ready.')+'</h2>'+
 '<p>'+(booth?'Record vocals, a voiceover, or a take over a beat. Booth asks for microphone access when you start.':'Check your camera and microphone, record a take, then play it back or download it. Multistreaming isn’t available yet.')+'</p>'+
 '<div><button type="button" class="button primary" data-device="enable">'+(booth?'Start Booth':'Start Camera Lab')+'</button></div>'+
 (booth?'<div class="stack"><label for="booth-meter">Live microphone level</label><meter id="booth-meter" data-booth-meter min="0" max="1" value="0"></meter><p data-booth-signal>Mic off · Select Start Booth for a private soundcheck.</p></div>':'')+
 '<video muted autoplay playsinline hidden data-live-preview aria-label="Camera framing"></video>'+
 '<div class="row" data-device-controls hidden><button type="button" class="button primary" data-device="start" disabled>Record take</button><button type="button" class="button" data-device="stop" disabled>Stop recording</button><button type="button" class="button" data-device="release" disabled>Turn devices off</button></div>'+
 '<p data-studio-guidance class="notice">Record up to two minutes. Download the take before closing or refreshing this page.</p><p data-device-status role="status"></p><p data-record-guard role="status"></p><h3>'+(booth?'Dry vocal playback':'Camera take playback')+'</h3><p data-take-empty>No take ready yet. Record and stop to listen back.</p><div class="stack" data-device-playback data-url=""></div></section>'+
 (booth?boothBeatPanel+mixPanel:'');
}
