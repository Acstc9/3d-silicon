'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const src=['engine/spectral-bands.js','models/power-spectral-density/motion.js'].map(f=>fs.readFileSync(__dirname+'/../'+f,'utf8')).join('\n');
const {psdRecord,spectrumStage,psdFocus}=new Function(src+';return {psdRecord,spectrumStage,psdFocus}')();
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
 spec.controls({setPlaying(){},redraw(){}});
 const view=spec.build({T,texture:()=>new T.Texture({getContext:()=>ctx}),add:(_,m)=>{meshes.push(m);return m;}});
 const paint=i=>{buttons[i].onclick();view.present();};
 const markers=meshes.find(m=>m.isInstancedMesh);
 const trace=()=>meshes.find(m=>m.visible&&m.isMesh&&m.renderOrder===17).geometry.attributes.position;
 const dots=()=>Array.from(markers.instanceMatrix.array);
 const ymax=()=>Math.max(...dots().filter((_,i)=>i%16===13));
 const change=(id,value)=>nodes[id].onchange({target:{value}});
 nodes.progress.input(.38);assert.equal(nodes.phase.textContent,'Signal → Bands');
 change('source','sine');view.present();assert.equal(nodes.phase.textContent,'Time signal');
 assert.equal(markers.count,64);assert(markers.visible);
 change('widthHz','1');assert.equal(nodes.freq.textContent,'3 Hz');
 change('widthHz','8');change('widthHz','1');assert.equal(nodes.freq.textContent,'3 Hz');
 nodes.solo.onclick();paint(2);const peak=ymax(),sq=dots();
 paint(3);assert(!markers.visible);
 const p=trace(),mean=(p.getY(0)+p.getY(3))/2;
 assert(Math.abs((mean-.2)/(peak-.2)-.5)<1e-6);
 paint(2);assert.deepEqual(dots(),sq);
 change('source','tones');change('widthHz','4');paint(1);
 nodes.band.input(5);view.present();assert.equal(nodes.freq.textContent,'17–20 Hz');
 const line=trace(),pos=new T.Vector3().fromBufferAttribute(line,66).lerp(new T.Vector3().fromBufferAttribute(line,69),.5);
 nodes.band.input(1);view.present();
 spec.pick(new T.Ray(pos.clone().add(new T.Vector3(0,5,2)),new T.Vector3(0,-5,-2).normalize()));
 assert.equal(nodes.freq.textContent,'17–20 Hz');
 change('widthHz','1');assert.equal(nodes.freq.textContent,'18 Hz');
 paint(4);assert(!markers.visible);
 spec.pick(new T.Ray(new T.Vector3(10.4*(9.5/32-.5),1,5),new T.Vector3(0,0,-1)));
 assert.equal(nodes.freq.textContent,'10 Hz');
 assert.equal(nodes.density.textContent,'8 nA²/Hz');
 change('widthHz','8');assert.equal(nodes.freq.textContent,'9–16 Hz');
 assert.equal(nodes.density.textContent,'1 nA²/Hz');
 change('widthHz','1');assert.equal(nodes.freq.textContent,'10 Hz');
 assert.equal(nodes.power.textContent,'8 nA²');
});
