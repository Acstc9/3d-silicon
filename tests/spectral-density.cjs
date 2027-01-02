'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const src=['engine/spectral-bands.js','models/power-spectral-density/motion.js'].map(f=>fs.readFileSync(__dirname+'/../'+f,'utf8')).join('\n');
const {psdRecord,spectrumStage,psdFocus,psdRulers,psdLoad,psdComparison}=new Function(src+';return {psdRecord,spectrumStage,psdFocus,psdRulers,psdLoad,psdComparison}')();
const close=(a,b)=>assert(Math.abs(a-b)<1e-9,a+' vs '+b);
const run=(source,width,seed=471)=>psdRecord(source,seed,Array.from({length:64},(_,j)=>j%7-2),width);
test('Every band reconstructs the trace with its phases, independent of resolution',()=>{
 for(const signal of ['sine','tones','square','draw','white','flicker']){
   for(const width of [1,2,4,8]){
    const {bands,ac,rms}=run(signal,width);
    const area=bands.reduce((s,b)=>s+b.density*b.bandwidth,0);
    close(area,rms**2);
    for(let j=0;j<64;j++)close(ac[j],bands.reduce((s,b)=>s+b.series[j],0));
    for(const b of bands)close(b.meanSquare,b.series.reduce((s,x)=>s+x*x,0)/64);
   }
 }
});
test('An 8 V sine and shaped noise exercise the displayed mean square and PSD',()=>{
 const a=run('sine',4).bands[0];close(a.meanSquare,32);close(a.rms,Math.sqrt(32));close(a.density,8);
 close(run('sine',8).bands[0].density,4);
 const first=run('white',1),w=run('white',4),other=run('white',4,47);
 close(first.bands[0].rms,2);close(w.bands[0].rms,4);
 assert.notDeepEqual(w.ac,other.ac);
 for(const block of [...w.bands,...other.bands])close(block.density,4);
 const pink=run('flicker',1);close(pink.bands[1].density,12);close(pink.bands[7].density,3);
 assert.deepEqual(run('tones',1).bands.filter(b=>b.density>1e-8).map(b=>b.start),[3,10,18]);
 for(const x of [2,6,10])assert(run('square',1).bands[x-1].density>0.5);
 for(let i=0;i<6;i++)assert.deepEqual(spectrumStage(i),[0,1,2,3,4].map(j=>+(j<i)));
});

test('Complete and per-band power agree on average for all four widths and six input records',()=>{
 for(const r of [0,-1,NaN,Infinity])assert.throws(()=>psdLoad('voltage',r,'load'),RangeError);
 for(const source of ['sine','tones','square','white','flicker','draw']){
  for(const width of [1,2,4,8]){
   const record=run(source,width);
   for(const drive of ['voltage','current'])for(const r of [.1,.5,1,2,10]){
    const load=psdLoad(drive,r,'load'),signal=psdLoad(drive,r,'signal');
    const convert=sq=>drive==='voltage'?sq/r:sq*r;
    let full=0,sum=0;
    for(let j=0;j<64;j++){
     const sample=psdComparison(record,load,1,j,0);
     const squared=psdComparison(record,load,2,j,0);
     const power=psdComparison(record,load,3,j,0);
     close(sample.full,sample.sum);
     close(squared.full,sample.full**2);close(squared.band,sample.band**2);
     close(power.full,convert(record.ac[j]**2));
     close(power.sum,convert(squared.sum));
     close(power.band,convert(record.bands[0].series[j]**2));
     if(source==='square')close(power.full,convert(64));
     full+=power.full/64;sum+=power.sum/64;
    }
    const avg=psdComparison(record,load,4,0,0);
    close(full,avg.full);close(sum,avg.sum);close(full,sum);close(avg.band,convert(record.bands[0].meanSquare));
    for(const mode of [load,signal]){
     const area=record.bands.reduce((s,b)=>s+b.bandwidth*b.density*mode.psdFactor,0);
     close(area,mode===load?full:record.rms**2);
     assert.equal(mode.psdUnit,mode===load?'W/Hz':drive==='voltage'?'V²/Hz':'A²/Hz');
     const range=psdRulers(record,false,0,mode);
     assert(Math.max(...record.peaks)**2*load.factor<=range.watts+1e-9);
     for(const band of record.bands)assert(band.density*mode.psdFactor<=range.density+1e-9);
    }
   }
  }
 }
});
test('The time cursor shows cancellation and reinforcement in the actual lesson',()=>{
 const record=run('tones',4),load=psdLoad('voltage',1,'load');
 const at=(stage,j)=>psdComparison(record,load,stage,j,0);
 const v=at(1,8);
 assert.equal(v.full.toFixed(2),'3.02');
 assert.deepEqual(v.parts.filter(x=>Math.abs(x)>1e-8).map(x=>x.toFixed(3)),['4.243','-2.869','1.651']);
 const a=at(3,8),b=at(3,16);
 assert(a.full<a.sum);assert(b.full>b.sum);
 assert.deepEqual([a.full,a.sum,b.full,b.sum].map(x=>x.toFixed(2)),['9.14','28.96','58.64','45.04']);
 const mean=at(4,0);
 close(mean.full,28);close(mean.sum,28);close(mean.band,18);
 const offset=psdRecord('draw',1,Array.from({length:64},(_,i)=>7+2*Math.sin(i*Math.PI/8)),4);
 close(offset.dc,7);
 close(psdComparison(offset,psdLoad('voltage',2,'load'),4,0,0).full,1);
});
test('Startup computes readouts before the viewer is ready and does not request a premature frame',()=>{
 const scene=fs.readFileSync(__dirname+'/../models/power-spectral-density/scene.js','utf8');
 const range=['range-control','editable-range'].map(name=>fs.readFileSync(__dirname+'/../engine/'+name+'.js','utf8')).join('\n');
 const buttons=Array.from({length:6},()=>({setAttribute(){}}));
 const nodes={},document={getElementById(id){
   return nodes[id]??={type:'range',value:id==='band'?'1':id==='sample'?'8':'0',min:'0',max:'63',get valueAsNumber(){return Number(this.value)},
     setAttribute(){},addEventListener(){},append(){},style:{setProperty(){}},
     querySelectorAll:()=>buttons,querySelector:()=>({}),getContext:()=>({})};
 }};
 let ready=false,frames=0;
 const createViewer=spec=>{
   spec.controls({setPlaying(){},redraw(){assert(ready);frames++;}});
   ready=true;
 };
 new Function('document','createViewer',[src,range,scene].join('\n;\n'))(document,createViewer);
 assert.equal(nodes.original.hidden,false);
 assert.equal(nodes.numbers.hidden,true);
 assert.equal(nodes.spectrum.hidden,true);
 assert.equal(nodes.inputValue.textContent,'−3.74 V');
 buttons[1].onclick();assert.equal(nodes.phase.textContent,'Separate into frequency bands');
 nodes.source.onchange({target:{value:'sine'}});
 buttons[5].onclick();assert.equal(nodes.density.textContent,'8.00 W/Hz');
 nodes.widthHz.onchange({target:{value:'8'}});
 assert.equal(nodes.density.textContent,'4.00 W/Hz');assert(frames>0);
});

test('Dense traces retain every sample, phase and peak between samples at all four bandwidths',()=>{
 for(const width of [1,2,4,8]){
  const record=run('tones',width),{traces,ac,bands}=record,n=traces.ac.length;
  assert(n>=64*16);assert.equal(ac.length,64);
  const tones=[[3,6,18],[10,4,8],[18,2,2]];
  close(record.rms**2,28);
  for(const [hz,amplitude,power] of tones){
    const i=Math.floor((hz-1)/width),band=bands[i];
    assert.equal(psdFocus(record,band),hz);
    close(band.meanSquare,power);close(band.density,power/width);
    const wave=traces.bands[i];
    for(let j=0;j<n;j++){
      const angle=j*2*Math.PI*hz/n;
      const value=amplitude*(hz===10?Math.cos(angle+.8):Math.sin(angle-(hz===18?.6:0)));
      close(wave[j],value);
      if(j%(n/64)===0)close(wave[j],band.series[j*64/n]);
    }
    const peaks=x=>x.filter((v,j)=>v>x[(j+n-1)%n]&&v>=x[(j+1)%n]).length;
    assert.equal(peaks(wave),hz);
    assert.equal(peaks(wave.map(x=>x*x)),2*hz);
  }
  traces.ac.forEach((v,j)=>{
    const w=2*Math.PI*j/n;
    close(v,6*Math.sin(3*w)+4*Math.cos(10*w+.8)+2*Math.sin(18*w-.6));
  });
 }
});
test('Step edges, freehand knots, DC and the Nyquist mean use their own sample rules',()=>{
 const square=run('square',1);
 square.traces.ac.forEach((v,i)=>assert.equal(v,i%(square.traces.ac.length/2)<square.traces.ac.length/4?8:-8));
 const sketch=run('draw',4),stride=sketch.traces.ac.length/64;
 sketch.ac.forEach((v,i)=>{
   close(sketch.traces.ac[stride*i],v);
   close(sketch.traces.ac[stride*(i+.5)],(v+sketch.ac[(i+1)%64])/2);
 });
 const dc=psdRecord('draw',1,Array(64).fill(10.789),1);
 assert.equal(dc.rms,0);assert(dc.bands.every(b=>b.density===0));
 const ny=psdRecord('draw',1,Array.from({length:64},(_,i)=>i%2?3:-3),1);
 assert.equal(psdFocus(ny),32);close(ny.bands[31].meanSquare,9);
 assert.equal(psdFocus(run('white',8)),1);
});

test('Automatic limits follow the visible peaks and stay finite for empty bands and DC',()=>{
 for(const signal of ['sine','tones','square','draw','white','flicker']){
  for(const seed of [471,1408,2345]){
   const sketch=Array.from({length:64},(_,i)=>i%13===0?-16:16);
   for(const width of [1,2,4,8]){
    const record=psdRecord(signal,seed,sketch,width);
    const all=psdRulers(record,false,0);
    close(all.signal,record.signalPeak);
    record.bands.forEach((b,i)=>{
     assert.deepEqual(psdRulers(record,false,i),all);
     assert(record.peaks[i]<=all.current+1e-9);
     assert(record.peaks[i]**2<=all.squared+1e-9);
     assert(b.meanSquare<=all.mean+1e-9);
     assert(b.density<=all.density+1e-9);
     const fit=psdRulers(record,true,i);
     assert(Object.values(fit).every(x=>Number.isFinite(x)&&x>0));
     close(fit.signal,record.signalPeak);
     if(b.meanSquare>record.floor){
       close(fit.current,record.peaks[i]);
       close(fit.squared,record.peaks[i]**2);
       close(fit.mean,b.meanSquare);
       close(fit.density,b.density);
     }else assert(fit.current>record.peaks[i]*1e6);
    });
   }
  }
 }
 const flat=psdRecord('draw',0,new Float64Array(64),1);
 for(const solo of [false,true])assert(Object.values(psdRulers(flat,solo,0)).every(x=>Number.isFinite(x)&&x>0));
});
function renderedLesson(){
 const T=require('../engine/vendor/three-r160/three.min.js');
 const scene=fs.readFileSync(__dirname+'/../models/power-spectral-density/scene.js','utf8');
 const range=['range-control','editable-range'].map(name=>fs.readFileSync(__dirname+'/../engine/'+name+'.js','utf8')).join('\n');
 const buttons=['Signal','Bands','Square','Power','Mean','PSD'].map(textContent=>({textContent,setAttribute(){}}));
 const nodes={},meshes=[],ctx={clearRect(){},strokeText(){},fillText(){},
   beginPath(){},moveTo(){},lineTo(){},stroke(){},arc(){},fill(){}};
 const document={getElementById(id){
   const events={};
   return nodes[id]??={type:'range',value:id==='band'?'1':id==='sample'?'8':'0',min:'0',max:'63',get valueAsNumber(){return Number(this.value)},
    setAttribute(){},addEventListener(k,f){(events[k]??=[]).push(f)},append(){},style:{setProperty(){}},
    input(value){this.value=value;for(const f of events.input)f();},
    querySelectorAll:()=>buttons,querySelector:()=>({}),getContext:()=>ctx};
 }};
 let spec,mobile=false;
 new Function('document','createViewer','matchMedia',[src,range,scene].join('\n;\n'))(document,s=>spec=s,()=>({matches:mobile}));
 assert.equal(spec.home.lens,0,'A unit of height must project equally at all depths');
 const controls=spec.controls({setPlaying(){},redraw(){},reduced:{matches:true}});
 const texture=()=>{
   const ink={...ctx,fillText(value){this.value=value;}};
   return new T.Texture({getContext:()=>ink});
 };
 const view=spec.build({T,texture,add:(_,m)=>{meshes.push(m);return m;}});
 const paint=(i,state)=>{buttons[i].onclick();view.present(null,state);};
 const change=(id,value)=>nodes[id].onchange({target:{value}});
 return {T,spec,nodes,meshes,view,paint,change,reset:controls.reset,compact:v=>{mobile=v;}};
}

test('The PSD panel names the operation, its units and only the measurements available at each step',()=>{
 const {nodes,paint,change,reset}=renderedLesson();
 const labels=()=>['fullLabel','sumLabel','bandReading'].map(id=>nodes[id].textContent);
 const visible=id=>!nodes[id].hidden;
 const compare=()=>['original','comparison','timeRow','meanRow','numbers','spectrum'].filter(visible);
 change('source','tones');paint(0);
 assert(nodes.phases.hidden);
 assert.deepEqual(compare(),['original','timeRow']);
 assert.equal(nodes.inputValue.textContent,'3.02 V');
 nodes.sample.input(16);
 assert.equal(nodes.sampleTime.textContent,'250 ms');
 assert.equal(nodes.phase.textContent,'Original waveform');
 assert.equal(nodes.inputValue.textContent,'−7.66 V');
 nodes.sample.input(8);change('widthHz','1');paint(1);
 assert.equal(nodes.bandLabel.textContent,'Selected frequency');
 assert.deepEqual(compare(),['comparison','timeRow']);
 assert.deepEqual(labels(),['Original voltage','Sum of band voltages','3 Hz component']);
 paint(2);
 assert.equal(nodes.phase.textContent,'Square each waveform');
 assert.deepEqual(labels(),['Square of sum','Sum of squares','3 Hz component squared']);
 paint(3);
 assert.deepEqual(labels(),['Power of combined signal','Sum of individual powers','Power of 3 Hz component']);
 nodes.progress.input(3.75);
 assert.equal(nodes.readingStage.textContent,'Power');
 assert.deepEqual(compare(),['comparison','timeRow']);
 assert.equal(nodes.bandValue.textContent,'18.00 W');
 paint(4);
 assert.deepEqual(compare(),['comparison','meanRow']);
 assert.deepEqual(labels(),['Average power','Sum of band averages','3 Hz average power']);
 assert.equal(nodes.meanRms.textContent,'4.24 V');
 change('widthHz','4');
 assert.equal(nodes.bandLabel.textContent,'Selected band');
 assert.equal(nodes.bandReading.textContent,'1–4 Hz average power');
 paint(5);
 assert.deepEqual(compare(),['numbers','spectrum']);
 assert.equal(nodes.signalPSD.textContent,'Voltage PSD · V²/Hz');
 change('spectrum','signal');
 assert.equal(nodes.density.textContent,'4.50 V²/Hz');
 assert.equal(nodes.formula.textContent,'⟨vₖ²⟩ / Δf');
 change('drive','current');
 assert.equal(nodes.signalPSD.textContent,'Current PSD · A²/Hz');
 assert.equal(nodes.density.textContent,'4.50 A²/Hz');
 assert.equal(nodes.formula.textContent,'⟨iₖ²⟩ / Δf');
 paint(0);assert.deepEqual(compare(),['original','timeRow']);
 assert.equal(nodes.inputLabel.textContent,'Current at cursor');
 assert.equal(nodes.inputValue.textContent,'3.02 A');
 const controls=fs.readFileSync(__dirname+'/../models/power-spectral-density/controls.html','utf8');
 assert.doesNotMatch(controls,/fitY|auto-scale vertical axis/i);
 assert(!('fitY' in nodes));
 nodes.solo.onclick();assert(nodes.solo.checked);
 assert(nodes.erase.hidden);
 change('source','draw');
 assert(!nodes.erase.hidden&&nodes.phases.hidden);
 nodes.erase.onclick();
 assert.equal(nodes.inputValue.textContent,'0.00 A');
 paint(5);assert.equal(nodes.density.textContent,'0.00 A²/Hz');
 nodes.rate={oninput(){}};
 reset();assert(!nodes.solo.checked&&!('fitY' in nodes));
 assert.deepEqual(compare(),['original','timeRow']);
 assert.equal(nodes.source.value,'white');assert.equal(nodes.phases.hidden,false);
 assert.equal(nodes.drive.value,'voltage');assert.equal(nodes.spectrum.value,'load');
 assert.equal(nodes.formula.textContent,'v(t)');
});

test('Each step uses one automatic scale across bands for voltage and current',()=>{
 for(const source of ['sine','tones','square','draw','white','flicker']){
   for(const width of [1,2,4,8]){
     const rec=run(source,width);
     const peak=Math.max(...rec.peaks);
     const avg=Math.max(...rec.bands.map(b=>b.meanSquare));
     for(const drive of ['current','voltage'])for(const ohms of [1,50]){
       const mode=psdLoad(drive,ohms,'load');
       const r=psdRulers(rec,false,0,mode);
       close(r.signal,rec.signalPeak);
       close(r.current,peak);
       close(r.squared,peak**2);
       close(r.watts,peak**2*mode.factor);
       close(r.mean,avg*mode.factor);
       close(r.density,avg*mode.factor/width);
     }
   }
 }
});

test('Mean shows one fitted height per active band and keeps the total in Measurements',()=>{
 const {nodes,meshes,paint,change,reset}=renderedLesson();
 const dots=()=>meshes.filter(m=>m.visible&&m.isMesh&&m.renderOrder===26);
 const combined=()=>meshes.some(m=>m.visible&&m.renderOrder===8);
 change('source','white');change('widthHz','1');
 paint(4,{az:.7475,el:.037});
 assert.equal(nodes.fullValue.textContent,'128.00 W');
 assert.equal(nodes.bandValue.textContent,'4.00 W');
 assert.equal(combined(),false);
 assert.equal(dots().length,32);
 for(const dot of dots())close(dot.position.y-.2,3.84);
 const x=dots()[0].position.x;
 paint(4,{az:-Math.PI/2,el:0});
 close(dots()[0].position.x,-x);
 change('source','flicker');paint(4);
 dots().forEach((dot,i)=>close(dot.position.y-.2,3.84/(i+1)));
 change('source','tones');paint(4);
 assert.equal(dots().length,3);
 dots().forEach((dot,i)=>close(dot.position.y-.2,3.84*[18,8,2][i]/18));
 assert.equal(combined(),false);
 assert.equal(nodes.fullValue.textContent,'28.00 W');
 nodes.rate={oninput(){}};
 reset();paint(4);
 assert.equal(dots().length,8);
 for(const dot of dots())close(dot.position.y-.2,3.84);
 assert.equal(nodes.bandValue.textContent,'16.00 W');
});

test('Depth ticks follow the original input bands through all four intermediate stages',()=>{
 const {nodes,meshes,paint,change,compact}=renderedLesson();
 const ticks=()=>meshes.filter(m=>m.visible&&m.renderOrder===15);
 const captions=()=>meshes.filter(m=>m.visible&&m.isSprite).map(m=>m.material.map.image.getContext('2d'));
 const selected=()=>captions().find(c=>c.fillStyle==='#ffda88')?.value;
 change('source','tones');
 for(const narrow of [false,true]){
   compact(narrow);
   for(const [width,names] of [[1,['3','10','18']],[2,['3–4','9–10','17–18']],[4,['1–4','9–12','17–20']],[8,['1–8','9–16','17–24']]]){
     change('widthHz',String(width));
     nodes.band.input(Math.ceil(3/width));
     for(const stage of [1,2,3,4]){
       for(const [az,el] of [[.29,.73],[.9575,.191],[Math.PI/2,0],[-Math.PI/2,0]]){
         paint(stage,{az,el});
         const tags=captions();
         assert.equal(ticks().length,32/width);
         assert.equal(selected(),names[0]);
         for(const name of names.slice(1))assert(tags.some(t=>t.value===name&&t.fillStyle==='#b4e5ef'),
           JSON.stringify({name,narrow,width,stage,az,el,visible:tags.map(t=>t.value)}));
         if(stage===4)for(const watts of ['18 W','8 W','2 W'])assert(tags.some(t=>t.value===watts));
       }
     }
   }
 }
 change('widthHz','1');nodes.band.input(10);paint(3);
 assert.equal(selected(),'10');
 // A broadband record still has a tick per bin, including empty bins.
 change('source','white');nodes.band.input(31);paint(1);
 assert.equal(ticks().length,32);assert.equal(selected(),'31');
 nodes.solo.onclick();paint(1);assert.equal(ticks().length,0);assert.equal(selected(),'31 Hz');
 nodes.solo.onclick();paint(5);assert.equal(ticks().length,0);assert.equal(selected(),'31 Hz');
 paint(0);assert.equal(ticks().length,0);assert.equal(selected(),undefined);
});

test('The rendered scene keeps 64 markers, fitted square and mean scales, correct picking and reversible stages',()=>{
 const {T,spec,nodes,meshes,view,paint,change}=renderedLesson();
 const setR=r=>{nodes.resistance.value=r;nodes.resistance.oninput();};
 const markers=meshes.find(m=>m.isInstancedMesh);
 const trace=()=>meshes.find(m=>m.visible&&m.isMesh&&m.renderOrder===17).geometry.attributes.position;
 const dots=()=>Array.from(markers.instanceMatrix.array);
 const ymax=()=>Math.max(...dots().filter((_,i)=>i%16===13));
 const maxY=()=>{
   const p=trace();
   let max=-Infinity;
   for(let i=0;i<p.count;i+=6)max=Math.max(max,(p.getY(i)+p.getY(i+3))/2);
   return max;
 };
 const checkY=(actual,expected)=>assert(Math.abs(actual-expected)<1e-5,actual+' vs '+expected);
 nodes.progress.input(.38);assert.equal(nodes.phase.textContent,'Separate into frequency bands');
 assert.equal(nodes.readingStage.textContent,'Signal');
 change('source','sine');view.present();assert.equal(nodes.phase.textContent,'Original waveform');
 assert.equal(markers.count,64);assert(markers.visible);
 const rawSine=maxY();checkY(rawSine,4.04);
 change('widthHz','1');assert.equal(nodes.freq.textContent,'3 Hz');
 change('widthHz','8');change('widthHz','1');assert.equal(nodes.freq.textContent,'3 Hz');
 paint(1);checkY(maxY(),rawSine);
 nodes.solo.onclick();paint(1);checkY(maxY(),rawSine);
 paint(2);const peak=ymax(),sq=dots();
 paint(4);assert(!markers.visible);
 const p=trace(),mean=(p.getY(0)+p.getY(3))/2;
 checkY(peak,4.04);checkY(mean,4.04);
 assert.equal(nodes.bandValue.textContent,'32.00 W');
 paint(2);assert.deepEqual(dots(),sq);
 change('source','tones');change('widthHz','4');paint(1);
 const tones=run('tones',4);
 for(const [band,amp] of [[1,6],[3,4],[5,2]]){
   nodes.band.input(band);paint(1);checkY(maxY()-2.12,tones.peaks[band-1]*1.92/6);
   nodes.solo.onclick();paint(1);checkY(maxY(),4.04);
   paint(2);checkY(maxY(),4.04);
   paint(4);checkY(maxY(),4.04);
   nodes.solo.onclick();paint(4);checkY(maxY()-.2,amp*amp*3.84/36);
 }
 nodes.band.input(1);paint(1);
 assert.equal(nodes.fullValue.textContent,'3.02 V');
 assert.equal(nodes.sumValue.textContent,'3.02 V');
 assert.equal(nodes.sampleTime.textContent,'125 ms');
 const atSample=(p,j)=>(p.getY(96*j)+p.getY(96*j+3))*.5;
 const checkBand=(record=tones,i=0)=>checkY(atSample(trace(),8),.2+record.bands[i].series[8]**2*3.84/36);
 paint(2);checkBand();
 assert.equal(nodes.fullValue.textContent,'9.14 V²');
 assert.equal(nodes.sumValue.textContent,'28.96 V²');
 paint(3);checkBand();
 assert.equal(nodes.phase.textContent,'Calculate instantaneous power');
 assert.equal(nodes.formula.textContent,'p(t) = v²(t) / R');
 assert.equal(nodes.fullValue.textContent,'9.14 W');
 assert.equal(nodes.sumValue.textContent,'28.96 W');
 assert.equal(nodes.bandValue.textContent,'18.00 W');
 nodes.sample.input(16);view.present();
 assert.equal(nodes.fullValue.textContent,'58.64 W');assert.equal(nodes.sumValue.textContent,'45.04 W');
 nodes.sample.input(8);setR(2);view.present();checkBand();
 assert.equal(nodes.fullValue.textContent,'4.57 W');assert.equal(nodes.sumValue.textContent,'14.48 W');
 paint(4);checkY(maxY(),4.04);
 assert.equal(nodes.fullValue.textContent,'14.00 W');assert.equal(nodes.sumValue.textContent,'14.00 W');
 assert.equal(nodes.bandValue.textContent,'9.00 W');
 change('drive','current');paint(3);
 assert.equal(nodes.phase.textContent,'Calculate instantaneous power');
 assert.equal(nodes.formula.textContent,'p(t) = i²(t) R');
 assert.equal(nodes.bandValue.textContent,'36.00 W');
 paint(4);assert.equal(nodes.fullValue.textContent,'56.00 W');assert.equal(nodes.sumValue.textContent,'56.00 W');
 paint(5);assert.equal(nodes.density.textContent,'9.00 W/Hz');
 change('spectrum','signal');assert.equal(nodes.density.textContent,'4.50 A²/Hz');
 setR(.1);assert.equal(nodes.density.textContent,'4.50 A²/Hz');
 assert.equal(nodes.watts.textContent,'1.80 W');
 setR(1);change('drive','voltage');change('spectrum','load');
 nodes.band.input(5);paint(1);assert.equal(nodes.freq.textContent,'17–20 Hz');
 const line=trace(),pos=new T.Vector3().fromBufferAttribute(line,66).lerp(new T.Vector3().fromBufferAttribute(line,69),.5);
 nodes.band.input(1);view.present();
 spec.pick(new T.Ray(pos.clone().add(new T.Vector3(0,5,2)),new T.Vector3(0,-5,-2).normalize()));
 assert.equal(nodes.freq.textContent,'17–20 Hz');
 change('widthHz','1');assert.equal(nodes.freq.textContent,'18 Hz');
 paint(5);assert(!markers.visible);
 const bars=()=>meshes.filter(m=>m.visible&&m.geometry?.type==='BoxGeometry'&&m.renderOrder===2&&m.scale.x>.1).sort((a,b)=>a.position.x-b.position.x);
 [18,8,2].forEach((height,i)=>checkY(bars()[i].scale.y,height*3.84/18));
 const atTen=y=>new T.Ray(new T.Vector3(10.4*(9.5/32-.5),y,5),new T.Vector3(0,0,-1));
 spec.pick(atTen(2.1));assert.equal(nodes.freq.textContent,'18 Hz','A tap above the short bar should miss it');
 spec.pick(atTen(.44));
 assert.equal(nodes.freq.textContent,'10 Hz');
 assert.equal(nodes.density.textContent,'8.00 W/Hz');
 change('widthHz','8');assert.equal(nodes.freq.textContent,'9–16 Hz');
 assert.equal(nodes.density.textContent,'1.00 W/Hz');
 change('widthHz','1');assert.equal(nodes.freq.textContent,'10 Hz');
 assert.equal(nodes.power.textContent,'8.00 V²');
 change('widthHz','4');paint(5);checkY(bars()[0].scale.y,3.84);
 assert.equal(nodes.density.textContent,'2.00 W/Hz');
 change('widthHz','8');paint(5);checkY(bars()[0].scale.y,3.84);
 assert.equal(nodes.density.textContent,'1.00 W/Hz');
 // At 1× the engine supplies one unit every four seconds. The new step
 // has the same duration as each existing stage and can be scrubbed back.
 paint(2);view.advance(1.45);view.present();
 assert.equal(nodes.phase.textContent,'Calculate instantaneous power');
 assert.equal(nodes.formula.textContent,'p(t) = v²(t) / R');
 view.advance(1.45);view.present();
 assert.equal(nodes.phase.textContent,'Average over time');
 view.advance(1.45);view.present();
 assert.equal(nodes.phase.textContent,'Calculate spectral density');
 nodes.progress.input(3.5);view.present();
 assert.equal(nodes.phase.textContent,'Average over time');
 assert.equal(nodes.readingStage.textContent,'Power');
 nodes.progress.input(3);view.present();
 assert.equal(nodes.fullValue.textContent,'9.14 W');
 nodes.solo.onclick();view.present();
 assert.equal(meshes.filter(m=>m.visible&&m.renderOrder===8).length,0);
 assert.equal(nodes.sumValue.textContent,'28.96 W');
 nodes.solo.onclick();view.present();
 assert.equal(nodes.freq.textContent,'9–16 Hz');
 checkBand(run('tones',8),1);
});
