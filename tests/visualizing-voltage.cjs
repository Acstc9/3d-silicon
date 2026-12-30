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
    '\nreturn {wireTransport,projectedElectron,rampVoltage,voltageSample,cableCharge,lineModel,wire,copper,drive,sectionSize,pointerVector,wireDimensions,tauCu};',['createViewer']);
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
test('Only the source exchanges electrons, with motion stopping at either steady bias',()=>{
  const {wireTransport,projectedElectron:show,drive,rampVoltage}=model();
  const cloud=wireTransport(),base=structuredClone(cloud.points);
  const visible=v=>cloud.points.filter(p=>show(p,v).x>=-6).length;
  assert.ok(visible(5)<visible(0)&&visible(0)<visible(-5));
  for(const p of base){
    const a=show(p,-5),b=show(p,5);
    assert.ok(a.x<=6&&b.x<=p.x&&a.x>=p.x);
    assert.ok(Math.hypot(a.y,a.z)<=.60000001);
    assert.ok(Math.hypot(b.y,b.z)<=.60000001);
  }
  close(show({x:6,y:0,z:0},5).x,6);
  assert.ok(show({x:0,y:-.59,z:0},5).y>-.59);
  assert.ok(show({x:0,y:.59,z:0},5).y<.59);
  for(const target of [5,-5,0]){
    drive.target=target;
    for(let i=0;i<185;i++){
      const old=drive.V;cloud.advance(.01,drive);
      assert.ok(Math.abs(target-drive.V)<=Math.abs(target-old));
    }
    assert.equal(drive.V,target);
    assert.equal(rampVoltage(target,0,0),target);
    assert.deepEqual(cloud.points,base);
  }
});
test('A paused sample is stable and random flights stay inside the three-dimensional wire',()=>{
  const {wireTransport,drive,copper,tauCu}=model();
  close(tauCu*1e15,24.3,.1);close(copper.vF*tauCu*1e9,38.2,.4);
  const cloud=wireTransport(),initial=structuredClone(cloud.points);
  drive.random=true;cloud.advance(0,drive);
  assert.deepEqual(cloud.points,initial);
  for(let i=0;i<80;i++){
    cloud.advance(.04,drive);
    for(const p of cloud.points){
      assert.ok(p.x>=-7.75&&p.x<=6);
      assert.ok(Math.hypot(p.y,p.z)<=.60000001);
    }
  }
  for(const axis of ['x','y','z'])assert.ok(cloud.points.some((p,i)=>Math.abs(p[axis]-initial[i][axis])>.25));
  drive.random=false;
  const held=structuredClone(cloud.points);
  cloud.advance(.5,drive);assert.deepEqual(cloud.points,held);
  assert.deepEqual(wireTransport().points,initial);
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
test('Cross-section probe fits the full angular range on phone, tablet and desktop',()=>{
  const {sectionSize,wire}=model();
  for(const [w,h] of [[320,176],[375,329],[600,415],[980,510],[1110,780]]){
    const {cy,scale}=sectionSize(w,h),extent=scale*wire.height;
    assert.ok(cy-extent>=10&&cy+extent+35<h&&w/2-extent>=10);
  }
});
