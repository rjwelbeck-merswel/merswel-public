import {createBoothMixService} from './member-booth-mix-core-v1.mjs';
export function createBoothMixRoom({doc,verify,mediaStore,url=URL,confirm=msg=>globalThis.confirm(msg),available=()=>true,changed=()=>{},onAccessLost=()=>{},pauseOther=()=>{},render}){
 const get=id=>doc.getElementById('member-booth-mix-'+id),status=s=>{get('status').textContent=s};
 let active=false,busy=false,readOnlyBusy=false,epoch=0,output=null,outputUrl=null,saved=false;
 function option(label,value){let e=doc.createElement('option');e.textContent=label;e.value=value;return e}
 function release(){get('preview').pause();get('preview').removeAttribute('src');if(outputUrl)url.revokeObjectURL(outputUrl);outputUrl=null;output=null;saved=false;get('result').hidden=true;get('details').textContent=''}
 function update(){let allowed=active&&!busy&&available();for(let k of ['backing','dry','bgain','vgain','offset','refresh'])get(k).disabled=!allowed||!!output;
 get('render').disabled=!allowed||!!output||!get('backing').value||!get('dry').value||get('backing').value===get('dry').value;
 get('save').disabled=!allowed||!output||saved;get('save').textContent=saved?'Saved to Media':'Save separate mix to Media';get('download').disabled=!allowed||!output;get('clear').disabled=!allowed||!output;changed();}
 function clear(){epoch++;busy=false;readOnlyBusy=false;active=false;release();get('backing').replaceChildren(option('Choose backing',''));get('dry').replaceChildren(option('Choose dry take',''));get('bgain').value='70';get('vgain').value='90';get('offset').value='0';status('');update()}
 const service=createBoothMixService({verify,mediaStore,render,onInvalidate:clear,onAccessLost});
 async function job(fn,readOnly=false){if(!active||busy||!available())return;const token=epoch,ok=()=>active&&token===epoch;busy=true;readOnlyBusy=readOnly;update();try{await fn(ok)}catch(e){if(e?.code==='ACCOUNT_CHANGED'){if(ok())status(e.message);}else if(ok())status(e?.name==='EncodingError'?'A source could not be decoded. Choose another saved audio file.':e?.message||'Mix action failed. Retry.')}finally{if(ok()){busy=false;readOnlyBusy=false;update()}}}
 async function populate(ok,selectedBacking=''){
 let rows=await service.list();if(!ok())return;
 const b=get('backing'),d=get('dry'),oldB=b.value||selectedBacking,oldD=d.value;
 b.replaceChildren(option('Choose backing',''));d.replaceChildren(option('Choose dry take',''));
 for(let r of rows){b.append(option(r.name,r.id));if(r.dry)d.append(option(r.name+(r.partial?' · partial':''),r.id))}
 if(rows.some(r=>r.id===oldB))b.value=oldB;if(rows.some(r=>r.id===oldD&&r.dry))d.value=oldD;
 status('Choose a backing and saved dry vocal. Refresh after saving a new dry take.');}
 get('refresh').onclick=()=>job(ok=>populate(ok),true);
 for(let key of ['backing','dry'])get(key).onchange=update;
 get('render').onclick=()=>job(async ok=>{if(output)return;pauseOther();const settings={backingGain:Number(get('bgain').value)/100,dryGain:Number(get('vgain').value)/100,offset:Number(get('offset').value)};
 if(['bgain','vgain','offset'].some(k=>get(k).value===''))throw Error('Enter all three settings.');status('Rendering locally…');const result=await service.build({backingId:get('backing').value,dryId:get('dry').value,settings},ok);if(!ok())return;output=result;saved=false;outputUrl=url.createObjectURL(result.blob);get('preview').src=outputUrl;get('result').hidden=false;get('details').textContent=(result.frames/44100).toFixed(2)+' s · stereo WAV · '+(result.scale<1?'Peak protected (whole-mix level reduced)':'Manual levels retained');status('Rough WAV ready. Save a separate copy to Media or download before clearing.')});
 get('preview').onplay=pauseOther;get('preview').onerror=()=>status('Browser preview failed. Keep original WAV and download if needed.');
 get('save').onclick=()=>job(async ok=>{if(!output||saved)return;const result=await service.save(output);if(!ok())return;saved=true;status('Saved separate Media mix: '+result.name)});
 get('download').onclick=()=>job(async ok=>{if(!output)return;let t=service.ticket();await service.checked(t);if(!ok())return;let a=doc.createElement('a');a.href=outputUrl;a.download='booth-rough-mix-'+output.id+'.wav';doc.body.append(a);a.click();a.remove();status('WAV download requested. Confirm download or save to Media before clearing.')});
 get('clear').onclick=()=>{if(output&&(saved||confirm('Discard this unsaved local mix?'))){release();update();status('Mix preview cleared. Original Media files are unchanged.')}};
 return {bind:service.bind,reset:service.reset,busy:()=>busy,canLeave:()=>(!busy||readOnlyBusy)&&(!output||saved),update,close:clear,async open(backingId=''){if(active)return;active=true;update();await job(ok=>populate(ok,backingId),true)},async refresh(backingId=''){if(active&&!output&&!busy&&available())await job(ok=>populate(ok,backingId),true)},suspend(){epoch++;busy=false;readOnlyBusy=false;get('preview').pause();update()}};
}
