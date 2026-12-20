const dots=[[12,69],[56,62],[106,43],[148,49],[198,17],[232,13]];
const line=dots.map(p=>p.join(',')).join(' ');
const bars=[9,14,26,48,28,16,30,67,88,56,30,16,24,48,77,57,26,16,43,68,41,23,12,9];
export const studioSignal=()=>'<svg class="studio-signal" viewBox="0 0 480 150" aria-hidden="true" focusable="false"><path class="signal-rule" d="M0 75H480"/><g>'+bars.map((h,i)=>'<rect x="'+(27+i*18)+'" y="'+(75-h/2)+'" width="5" height="'+h+'" rx="2.5" style="--beat:'+i+'"/>').join('')+'</g></svg>';
export const signalTrace=()=>'<svg class="signal-trace" viewBox="0 0 244 82" aria-hidden="true" focusable="false"><polyline points="'+line+'" class="trace-bed"/><polyline points="'+line+'" pathLength="1" class="trace-run"/>'+dots.map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="2.8"/>').join('')+'</svg>';
const stages={
 thread:['Start here','studio','Studio','build','Build'],
 build:['Next in this project','storefront','Create a shop','studio','Back to Studio'],
 shop:['Next in this project','audience','Plan your launch','build','Back to Build']
};
export function projectHandoff(route,member){
 const row=stages[route];if(!row||route==='thread')return '';
 const [label,next,copy,back,backCopy]=row;
 return '<nav class="signal-handoff" aria-label="Project handoff"><div class="signal-handoff-art">'+signalTrace()+'</div><div class="stack"><p class="eyebrow">'+label+'</p><div class="row"><a class="button primary" href="#'+next+'">'+copy+'</a><a class="button" href="#'+back+'">'+backCopy+'</a></div></div></nav>';
}
