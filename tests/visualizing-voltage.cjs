'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=f=>fs.readFileSync(path.resolve(__dirname,'..',f),'utf8');
const folder='models/visualizing-voltage/';
function model(){
  const files=JSON.parse(read(folder+'modules.json')).map(m=>'engine/'+m+'.js');
  files.push(folder+'motion.js',folder+'scene.js');
  const api=vm.compileFunction(files.map(read).join('\n;\n')+
    '\nreturn {wireTransport,projectedElectron,rampVoltage,voltageSample,cableCharge,lineModel,wire,copper,drive,sectionSize,pointerVector,wireDimensions,tauCu,contactLength,sliceTracers,motionPhase,totalMobileCharge,inMetal,moveWire};',['createViewer']);
  let config;
  const result=api(spec=>config=spec);
  assert.equal(config.title,'Visualizing Voltage');
  return result;
}
function close(a,b,tol=1e-9){assert.ok(Math.abs(a-b)<=tol,a+' vs '+b+' ± '+tol);}
test('The guide reproduces potentials, polarities and the number of transferred electrons',()=>{
  const {voltageSample:at,cableCharge:Q,copper,lineModel}=model();
  close(lineModel.capacitancePerM*1e12,31.56,.001);
  close(Q(0),0);
  for(const sign of [1,-1]){
    const v=5*sign;
    close(Q(v)*1e12,1.894*sign,.0005);
    close(Q(v)/copper.q,sign*11818964,1);
    for(const r of [0,.26,.5999,.6])close(at(v,r).potential,v);
    close(at(v,.59).E,0);
    close(at(v,.6).sigma*1e9,sign*59.2,.005);
    close(at(v,.6,Math.PI).sigma*1e9,sign*29.6,.005);
    close(at(v,1.8).sigma*1e9,-sign*29.6,.005);
    close(at(v,1.8).potential,0);
    const air=at(v,1.2);
    close(air.potential,sign*2.10,.005);
    close(air.F*1e15,.612,.0005);
    close(air.ed*1e-3,sign*3.82,.005);
    assert.equal(air.sigma,0);
  }
});
test('Integrating the two surface distributions recovers opposite charges per meter',()=>{
  const {lineModel:line}=model();
  const M=1024,a=.6e-3,h=1.8e-3,V=3.15;
  let wire=0,plane=0;
  for(let i=0;i<M;i++){
    const phase=(i+.5)/M,theta=2*Math.PI*phase,t=Math.PI*(phase-.5);
    wire+=line.sample(V,a*Math.cos(theta),a*Math.sin(theta)).sigma*2*Math.PI*a/M;
    plane+=line.sample(V,h,h*Math.tan(t)).sigma*Math.PI*h/(M*Math.cos(t)**2);
  }
  close(wire,line.capacitancePerM*V,1e-20);
  close(plane,-wire,1e-20);
});
test('Both arrow components follow the potential gradient and reverse for an electron',()=>{
  const {lineModel:line,pointerVector,drive}=model();
  const step=1e-9,phi=(y,z)=>line.sample(3,y,z).potential;
  for(const [d,z] of [[.0008,0],[.00054,.00048],[-.001,.0002]]){
    const sample=line.sample(3,d,z);
    const ed=(phi(d-step,z)-phi(d+step,z))/(2*step);
    const ez=(phi(d,z-step)-phi(d,z+step))/(2*step);
    close(sample.ed,ed,1e-5);close(sample.ez,ez,1e-5);
    for(const mode of ['field','force']){
      drive.metric=mode;
      const direction=mode==='force'?-1:1;
      const [u,v]=pointerVector({...sample,E:Math.hypot(ed,ez)},(down,z)=>[-z,down]);
      close(u,-ez*direction/130,1e-6);close(v,ed*direction/130,1e-6);
    }
  }
});
test('Each sampled voltage has the same four complete rings at every section',()=>{
  const {wireTransport,sliceTracers,voltageSample,drive,inMetal}=model();
  const sim=wireTransport();
  for(let k=-100;k<=100;k++){
    const v=k*.05,pts=sim.sample(v);
    assert.ok(pts.length>150&&pts.every(inMetal));
    for(const x of [0,.45,3,6,11.2,12]){
      const sl=sliceTracers(pts,x);
      assert.equal(sl.length,48);
      assert.equal(new Set(sl.map(p=>p.ray)).size,48);
      const rs=sl.map(p=>Math.hypot(p.y,p.z)).sort((a,b)=>a-b);
      let j=0;
      for(let i=0;i<4;i++){
        const count=3*(2*i+1);
        for(let n=0;n<count;n++)
          close(rs[j++],(.125+.25*i)*.60*Math.exp(-.022*v),1e-8);
      }
      for(const axis of ['y','z'])close(sl.reduce((s,p)=>s+p[axis],0),0);
    }
    assert.equal(voltageSample(v,0).sigma,0);
    assert.equal(voltageSample(v,0).potential,v);
    assert.equal(voltageSample(v,0).E,0);
  }
  assert.equal(drive.random,false);
});
test('The positive-bias return trip reverses motion in the same contact, with no open-end exits',()=>{
  const {wireTransport,projectedElectron:at,contactLength}=model(),sim=wireTransport();
  const crossing=sim.rest.find(p=>p.x>0&&at(p,5).x< -6-contactLength);
  assert(crossing);
  const path=Array.from({length:101},(_,i)=>at(crossing,i*.05));
  for(let i=1;i<path.length;i++){
    const step=path[i-1].x-path[i].x;
    assert(step>0&&step<.028);
    if(path[i-1].x<=-6)close(path[i-1].y,path[i].y);
  }
  const returning=sim.rest.filter(p=>at(p,5).x< -6&&at(p,3).x> -6);
  assert(returning.length>=8);
  for(const p of sim.rest){
    const a=at(p,-5),b=at(p,3),c=at(p,5);
    assert(a.x<=6&&a.x>=b.x&&b.x>=c.x);
    if(p.x>3)assert(Math.hypot(b.y,b.z)>Math.hypot(c.y,c.z));
  }
  for(const v of [-5,0,5])close(at({x:12,y:.2,z:0},v).x,6);
});
test('Axial separation compensates radial motion at full display gain',()=>{
  const {projectedElectron:at,totalMobileCharge,cableCharge,moveWire,motionPhase}=model();
  close(cableCharge(5)/totalMobileCharge,1.028164e-14,1e-20);
  for(const v of [-5,-3,0,3,5]){
    const a=at({x:4,y:.35,z:0},v),b=at({x:8,y:.35,z:0},v);
    close((b.x-a.x)*Math.PI*a.y**2,4*Math.PI*.35**2,1e-10);
    const p={x:1,y:.43,z:-.25},u=motionPhase(v);
    const ret=moveWire(moveWire(p,u),-u);
    for(const axis of ['x','y','z'])close(ret[axis],p[axis]);
  }
});
test('At the shared 1× clock, a step reaches 99 percent in about two seconds and then stops',()=>{
  const {drive,wireTransport}=model(),sim=wireTransport();
  const clock=vm.compileFunction(read('engine/viewer.js')+';return playbackTime')();
  const dt=clock(1/60);
  drive.target=5;
  let frame=0;
  while(frame<360&&drive.V<4.95){frame++;sim.advance(dt,drive);}
  assert(frame>=96&&frame<=124);
  for(let i=0;i<180;i++)sim.advance(dt,drive);
  assert.equal(drive.V,5);
  const held=sim.sample(5);
  sim.advance(.5,drive);assert.deepEqual(sim.sample(5),held);
  drive.target=3;sim.advance(0,drive);assert.equal(drive.V,5);
  sim.advance(dt,drive);assert(drive.V<5&&drive.V>3);
});
test('Thermal motion starts in place, stays in the metal, freezes and restores the ordered view',()=>{
  const {wireTransport,drive,copper,tauCu,inMetal,sliceTracers}=model(),sim=wireTransport();
  close(tauCu*1e15,24.3,.1);close(copper.vF*tauCu*1e9,38.2,.4);
  const initial=structuredClone(sim.points);
  drive.random=true;sim.advance(0,drive);
  assert.deepEqual(sim.points,initial);
  for(let i=0;i<360;i++){
    drive.target=[5,-5,3,-3,0][Math.floor(i/72)];
    sim.advance(.012,drive);
    assert.ok(sim.sample(drive.V).every(inMetal));
    for(const p of sim.points)assert(p.x<=12&&Math.hypot(p.y,p.z)<=.60000001);
  }
  for(const a of ['x','y','z'])assert.ok(sim.points.some((p,i)=>Math.abs(p[a]-initial[i][a])>.25));
  const held=sim.sample(drive.V);
  sim.advance(0,drive);assert.deepEqual(sim.sample(drive.V),held);
  drive.random=false;
  sim.advance(.05,drive);
  const mix=sim.sample(drive.V);
  assert(mix.some(p=>p.ray===null)&&mix.some(p=>p.ray!==null));
  sim.advance(.2,drive);assert.deepEqual(sim.sample(drive.V),wireTransport().sample(drive.V));
  assert.equal(sliceTracers(sim.sample(drive.V),6).length,48);
});
test('Charging flow is divergence free and delivers the correct angular charge',()=>{
  const {lineModel:line}=model(),a=.6e-3,delta=1e-9;
  const flow=line.chargingFlow;
  for(let i=0;i<96;i++){
    const t=Math.PI*i/48,u=Math.cos(t),v=Math.sin(t);
    const p=flow(a*u,a*v);
    const relative=line.sample(1,a*u,a*v).sigma*2*Math.PI*a/line.capacitancePerM;
    close(p.down*u+p.z*v,relative);
    const d=.82*a*u,z=.82*a*v;
    const div=(flow(d+delta,z).down-flow(d-delta,z).down+flow(d,z+delta).z-flow(d,z-delta).z)/(2*delta);
    close(div-2/a,0,1e-5);
  }
});
test('Enlarged copper and compressed air map to the same probe radii at every breakpoint',()=>{
  const {sectionSize,wire}=model();
  for(const [w,h] of [[320,176],[375,329],[600,415],[980,510],[1110,780]]){
    const {cy,scale,extent,radiusAt,screenAt}=sectionSize(w,h);
    assert.ok(cy-extent>=10&&cy+extent+35<h&&w/2-extent>=10);
    assert.ok(.6*scale>=.68*extent);
    close(screenAt(wire.height),extent);
    for(let i=0;i<=180;i++)close(radiusAt(screenAt(i/100)),i/100);
  }
});
test('The compact controls match the walkthrough and omit the two count readouts',()=>{
  const html=read(folder+'controls.html'),guide=read('docs/visualizing-voltage.md');
  for(const label of ['Random thermal motion','Source voltage','Cross section']){
    assert.ok(html.includes(label)&&guide.includes(label));
  }
  assert.doesNotMatch(html+read(folder+'scene.js'),/Wire charge|Electrons removed|Electrons added|Electron balance/);
  assert.match(guide,/\+3\.00 V/);
});
