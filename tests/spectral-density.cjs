'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const src=['engine/spectral-bands.js','models/power-spectral-density/motion.js'].map(f=>fs.readFileSync(__dirname+'/../'+f,'utf8')).join('\n');
const {psdRecord,spectrumStage}=new Function(src+';return {psdRecord,spectrumStage}')();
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
