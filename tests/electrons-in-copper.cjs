'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),vm=require('node:vm');
const read=p=>fs.readFileSync(path.resolve(__dirname,'../models/electrons-in-copper',p),'utf8');
const code=[read('../../engine/metal-flight.js'),read('motion.js'),read('scene.js')].join('\n;\n');
let spec;
const {wire,wireDimensions,wireTransport,wireDrive,cu,tauCu,inducedPosition,reflectEnd,flightView,crossSection}=
  vm.compileFunction(code+'; return {wire,wireDimensions,wireTransport,wireDrive,cu,tauCu,inducedPosition,reflectEnd,flightView,crossSection}',['createViewer'])(s=>{spec=s;});
const close=(a,b,t=1e-12)=>assert(Math.abs(a-b)<t,String(a)+' was expected near '+b);

test('The copper cylinder is fixed and opens at zero bias',()=>{
  assert.deepEqual(wire,{length:12,diameter:1.2});
  const {radius,half,round,barrel,endRadius,y}=wireDimensions(wire);
  close(2*half,12);close(y-radius,-1);close(barrel+2*round,12);close(2*(endRadius+round),1.2);
  assert.equal(wireDrive.mV,0);assert(spec.animation&&spec.orbitOnly);
  const html=read('controls.html');
  assert.doesNotMatch(html,/diameter|length/i);
  assert.match(html,/id="bias" type="range" min="-1" max="1" step="0.01" value="0"/);
  assert.deepEqual(JSON.parse(read('reuse.json')).promoted,['copper-wire']);
  assert(JSON.parse(read('modules.json')).includes('metal-flight'));
});
test('Circular reflection changes just the normal component, including repeated wall crossings',()=>{
  const p={y:.55,z:0},v={vy:2,vz:0};
  crossSection(p,.2,0,v,.6);close(p.y,.45,1e-9);close(v.vy,-2);
  const q={y:0,z:0},w={vy:1,vz:0};
  crossSection(q,3.1,0,w,.6);close(q.y,.50,1e-8);close(w.vy,-1);
});
test('Both end faces reflect without replacement or wraparound',()=>{
  for(const sign of [-1,1]){
    const p={x:sign*6.02},v={vx:sign*10};
    reflectEnd(p,v,6);close(p.x,sign*5.98);close(v.vx,-sign*10);
  }
});
test('Induced displacement is continuous, monotone, confined and reversible',()=>{
  for(const s of [-1,-.5,0,.5,1]){
    let last=-Infinity;
    for(let i=-600;i<=600;i++){
      const x=i/100,y=inducedPosition(x,s);
      assert(y>=-6&&y<=6&&y>last);
      close(y,-inducedPosition(-x,-s));last=y;
    }
    close(inducedPosition(0,s),s*.29);
  }
});
test('All particles remain inside copper, with no current through either end',()=>{
  const sim=wireTransport(600),before=sim.points.slice();
  for(const mV of [0,1,-1,0]){
    for(let k=0;k<140;k++){
      const xs=sim.points.map(p=>inducedPosition(p.x,sim.polarization));
      sim.advance(.014,{mV});
      sim.points.forEach((p,i)=>{
        const x=inducedPosition(p.x,sim.polarization);
        assert(Math.abs(x)<=6&&p.y**2+p.z**2<=.36000001);
        assert(Math.abs(x-xs[i])<.14);
        assert.equal(before[i],p);
      });
    }
    close(sim.polarization,mV);
    const settled=sim.polarization;
    sim.advance(.01,{mV});close(sim.polarization,settled);
  }
});
test('No sustained bulk drift, even under a retained plate voltage',()=>{
  const driven=wireTransport(300),neutral=wireTransport(300);
  for(let i=0;i<100;i++){
    driven.advance(.03,{mV:1});neutral.advance(.03,{mV:0});
  }
  assert.deepEqual(driven.states,neutral.states);
  assert.deepEqual(driven.points,neutral.points);
  const p=driven.polarization;
  driven.advance(0,{mV:-1});close(driven.polarization,p);
  driven.reset();close(driven.polarization,0);
});
