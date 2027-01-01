'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const src=['engine/spectral-bands.js','models/power-spectral-density/motion.js'].map(f=>fs.readFileSync(__dirname+'/../'+f,'utf8')).join('\n');
const {psdRecord,spectrumStage,psdFocus,psdRulers}=new Function(src+';return {psdRecord,spectrumStage,psdFocus,psdRulers}')();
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
test('An 8 nA sine and shaped noise exercise the displayed mean square and PSD',()=>{
 const a=run('sine',4).bands[0];close(a.meanSquare,32);close(a.rms,Math.sqrt(32));close(a.density,8);
 close(run('sine',8).bands[0].density,4);
 const first=run('white',1),w=run('white',4),other=run('white',4,47);
 close(first.bands[0].rms,2);close(w.bands[0].rms,4);
 assert.notDeepEqual(w.ac,other.ac);
 for(const block of [...w.bands,...other.bands])close(block.density,4);
 const pink=run('flicker',1);close(pink.bands[1].density,12);close(pink.bands[7].density,3);
 assert.deepEqual(run('tones',1).bands.filter(b=>b.density>1e-8).map(b=>b.start),[3,10,18]);
 for(const x of [2,6,10])assert(run('square',1).bands[x-1].density>0.5);
 for(let i=0;i<5;i++)assert.deepEqual(spectrumStage(i),[0,1,2,3].map(j=>+(j<i)));
});

test('Startup computes readouts before the viewer is ready and does not request a premature frame',()=>{
 const scene=fs.readFileSync(__dirname+'/../models/power-spectral-density/scene.js','utf8');
 const range=fs.readFileSync(__dirname+'/../engine/range-control.js','utf8');
 const buttons=Array.from({length:5},()=>({setAttribute(){}}));
 const nodes={},document={getElementById(id){
   return nodes[id]??={type:'range',value:id==='band'?'1':'0',get valueAsNumber(){return Number(this.value)},
     setAttribute(){},addEventListener(){},append(){},style:{setProperty(){}},
     querySelectorAll:()=>buttons,querySelector:()=>({}),getContext:()=>({})};
 }};
 let ready=false,frames=0;
 const createViewer=spec=>{
   spec.controls({setPlaying(){},redraw(){assert(ready);frames++;}});
   ready=true;
 };
 new Function('document','createViewer',[src,range,scene].join('\n;\n'))(document,createViewer);
 assert.equal(nodes.density.textContent,'4 nA²/Hz');
 buttons[1].onclick();assert.equal(nodes.phase.textContent,'Frequency bands');
 nodes.source.onchange({target:{value:'sine'}});
 buttons[4].onclick();assert.equal(nodes.density.textContent,'8 nA²/Hz');
 nodes.widthHz.onchange({target:{value:'8'}});
 assert.equal(nodes.density.textContent,'4 nA²/Hz');assert(frames>0);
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

test('Fixed scales contain every band, including high peaks, independently of grouping, depth and Solo',()=>{
 for(const signal of ['sine','tones','square','draw','white','flicker']){
  for(const seed of [471,1408,2345]){
   const sketch=Array.from({length:64},(_,i)=>i%13===0?-16:16);
   const reference=psdRecord(signal,seed,sketch,1).scale;
   for(const width of [1,2,4,8]){
    const record=psdRecord(signal,seed,sketch,width);
    assert.deepEqual(record.scale,reference);
    assert(record.signalPeak<=reference.current+1e-9);
    record.bands.forEach((b,i)=>{
     const fixed=psdRulers(record,false,false,i);
     assert.deepEqual(fixed,psdRulers(record,false,true,i));
     assert.equal(fixed.current,fixed.signal);
     assert(record.peaks[i]<=fixed.current+1e-9);
     assert(record.peaks[i]**2<=fixed.squared+1e-9);
     assert(b.meanSquare<=fixed.squared+1e-9);
     assert(b.density<=fixed.density+1e-9);
     const fit=psdRulers(record,true,true,i);
     assert(Object.values(fit).every(x=>Number.isFinite(x)&&x>0));
     if(b.meanSquare>record.floor)close(fit.squared,record.peaks[i]**2);
    });
   }
  }
 }
 const flat=psdRecord('draw',0,new Float64Array(64),1);
 assert.deepEqual(psdRulers(flat,true,true,0),psdRulers(flat,false,true,0));
});
test('The rendered scene keeps 64 markers, true square/mean scale, correct picking and reversible stages',()=>{
 const T=require('../engine/vendor/three-r160/three.min.js');
 const scene=fs.readFileSync(__dirname+'/../models/power-spectral-density/scene.js','utf8');
 const range=fs.readFileSync(__dirname+'/../engine/range-control.js','utf8');
 const buttons=['Signal','Bands','Square','Mean','PSD'].map(textContent=>({textContent,setAttribute(){}}));
 const nodes={},meshes=[],ctx={clearRect(){},strokeText(){},fillText(){}};
 const document={getElementById(id){
   const events={};
   return nodes[id]??={type:'range',value:id==='band'?'1':'0',get valueAsNumber(){return Number(this.value)},
    setAttribute(){},addEventListener(k,f){(events[k]??=[]).push(f)},append(){},style:{setProperty(){}},
    input(value){this.value=value;for(const f of events.input)f();},
    querySelectorAll:()=>buttons,querySelector:()=>({}),getContext:()=>ctx};
 }};
 let spec;
 new Function('document','createViewer','matchMedia',[src,range,scene].join('\n;\n'))(document,s=>spec=s,()=>({matches:false}));
 assert.equal(spec.home.lens,0,'A unit of height must project equally at all depths');
 spec.controls({setPlaying(){},redraw(){}});
 const view=spec.build({T,texture:()=>new T.Texture({getContext:()=>ctx}),add:(_,m)=>{meshes.push(m);return m;}});
 const paint=i=>{buttons[i].onclick();view.present();};
 const markers=meshes.find(m=>m.isInstancedMesh);
 const trace=()=>meshes.find(m=>m.visible&&m.isMesh&&m.renderOrder===17).geometry.attributes.position;
 const dots=()=>Array.from(markers.instanceMatrix.array);
 const ymax=()=>Math.max(...dots().filter((_,i)=>i%16===13));
 const change=(id,value)=>nodes[id].onchange({target:{value}});
 const maxY=()=>{
   const p=trace();
   let max=-Infinity;
   for(let i=0;i<p.count;i+=6)max=Math.max(max,(p.getY(i)+p.getY(i+3))/2);
   return max;
 };
 const checkY=(actual,expected)=>assert(Math.abs(actual-expected)<1e-5,actual+' vs '+expected);
 nodes.progress.input(.38);assert.equal(nodes.phase.textContent,'Signal → Bands');
 change('source','sine');view.present();assert.equal(nodes.phase.textContent,'Time signal');
 assert.equal(markers.count,64);assert(markers.visible);
 const rawSine=maxY();checkY(rawSine,2.12+8*.16);
 change('widthHz','1');assert.equal(nodes.freq.textContent,'3 Hz');
 change('widthHz','8');change('widthHz','1');assert.equal(nodes.freq.textContent,'3 Hz');
 paint(1);checkY(maxY(),rawSine);
 nodes.solo.onclick();paint(1);checkY(maxY(),rawSine);
 paint(2);const peak=ymax(),sq=dots();
 paint(3);assert(!markers.visible);
 const p=trace(),mean=(p.getY(0)+p.getY(3))/2;
 assert(Math.abs((mean-.2)/(peak-.2)-.5)<1e-6);
 paint(2);assert.deepEqual(dots(),sq);
 change('source','tones');change('widthHz','4');paint(1);
 for(const [band,amp] of [[1,6],[3,4],[5,2]]){
   nodes.band.input(band);paint(1);checkY(maxY()-2.12,amp*.16);
   nodes.solo.onclick();paint(1);checkY(maxY()-2.12,amp*.16);
   paint(2);checkY(maxY()-.2,amp*amp*.06);
   paint(3);checkY(maxY()-.2,amp*amp*.03);
   nodes.solo.onclick();paint(3);checkY(maxY()-.2,amp*amp*.03);
 }
 nodes.band.input(5);paint(1);assert.equal(nodes.freq.textContent,'17–20 Hz');
 const line=trace(),pos=new T.Vector3().fromBufferAttribute(line,66).lerp(new T.Vector3().fromBufferAttribute(line,69),.5);
 nodes.band.input(1);view.present();
 spec.pick(new T.Ray(pos.clone().add(new T.Vector3(0,5,2)),new T.Vector3(0,-5,-2).normalize()));
 assert.equal(nodes.freq.textContent,'17–20 Hz');
 change('widthHz','1');assert.equal(nodes.freq.textContent,'18 Hz');
 paint(4);assert(!markers.visible);
 const bars=()=>meshes.filter(m=>m.visible&&m.geometry?.type==='BoxGeometry'&&m.renderOrder===2&&m.scale.x>.1).sort((a,b)=>a.position.x-b.position.x);
 [18,8,2].forEach((height,i)=>checkY(bars()[i].scale.y,height*.06));
 const atTen=y=>new T.Ray(new T.Vector3(10.4*(9.5/32-.5),y,5),new T.Vector3(0,0,-1));
 spec.pick(atTen(1));assert.equal(nodes.freq.textContent,'18 Hz','A tap above the short bar should miss it');
 spec.pick(atTen(.44));
 assert.equal(nodes.freq.textContent,'10 Hz');
 assert.equal(nodes.density.textContent,'8 nA²/Hz');
 change('widthHz','8');assert.equal(nodes.freq.textContent,'9–16 Hz');
 assert.equal(nodes.density.textContent,'1 nA²/Hz');
 change('widthHz','1');assert.equal(nodes.freq.textContent,'10 Hz');
 assert.equal(nodes.power.textContent,'8 nA²');
 change('widthHz','4');paint(4);const before=bars()[0].scale.y;
 checkY(before,4.5*.06);
 nodes.fitY.onclick();view.present();checkY(bars()[0].scale.y,3.84);
 assert.equal(nodes.density.textContent,'2 nA²/Hz');
 nodes.fitY.onclick();view.present();checkY(bars()[0].scale.y,before);
 change('widthHz','8');paint(4);checkY(bars()[0].scale.y,before/2);
});
