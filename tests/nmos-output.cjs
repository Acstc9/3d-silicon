'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const read=f=>fs.readFileSync(path.resolve(__dirname,'../models/nmos-switch',f),'utf8');
const {mosTransport,switchingDevice,nmosCurrent,inversionProfile,probeVector}=vm.compileFunction([
  read('../../engine/thermal.js'),...JSON.parse(read('modules.json')).map(id=>read('../../engine/'+id+'.js')),
  read('motion.js'),'return {mosTransport,switchingDevice,nmosCurrent,inversionProfile,probeVector}'
].join('\n;\n'))();
const table=JSON.parse(read('device.json'));
assert.deepEqual([table.firstGateCV,table.lastGateCV,table.lastDrainCV,table.bodyV],[55,100,80,0]);
assert.equal(table.microamps.length,46);
for(const [g,row] of table.microamps.entries()){
  assert.equal(row.length,81);assert.equal(row[0],0);
  for(let i=1;i<row.length;i++){
    assert(Number.isFinite(row[i])&&row[i]>row[i-1]);
    if(g)assert(row[i]>table.microamps[g-1][i]);
  }
}
assert.equal(switchingDevice.W,3);
const m=mosTransport(switchingDevice,{automaticPairs:true}),s=m.section;
m.setManual(1.27);m.setBias(-.14,-.52);
m.setOutput(true);
assert.deepEqual([m.output,m.cycle,m.vgs,m.drain,m.bulk],[true,true,.6,0,0]);
assert(m.sheet>10);
const amp=()=>nmosCurrent(s,switchingDevice.W);
assert.equal(amp(),0);
assert.equal(inversionProfile(s).gaps.length,0);
m.advance(.8);
assert(m.drain>.08&&m.drain<.12);
assert.equal(m.vgs,.6);
m.setManual(.6);
function sample(d){
  m.setBias(d,.15);
  assert.equal(m.bulk,0);assert.equal(m.drain,d);
  const i=amp()*1e6,idx=Math.round(100*m.vgs)-table.firstGateCV;
  const ref=table.microamps[idx][Math.round(d*100)];
  assert(Math.abs(i-ref)<Math.max(1e-12,ref*.00005));
  assert.equal(nmosCurrent(s,6),2*amp());
  const {residual,flux}=s.stats;
  assert(residual<3e-7);
  if(d)for(const [j,f] of flux.profile.entries()){
    if(Math.abs(s.grid[j])<.73)assert(Math.abs(f/flux.total-1)<1e-6);
  }
  const {gaps,depths}=inversionProfile(s);
  for(const {left,right} of gaps){
    assert(left>0&&right<=s.edge&&left<right);
    assert(s.sample((left+right)/2,0).n<s.na);
    assert(Math.abs(s.sample(left,0).n/s.na-1)<.002);
  }
  const local=s.sample(.45,0);
  return {i,gaps,n:local.n,velocity:probeVector(local,'net').horizontal.label,
    center:s.sample(0,0).v,depth:depths[72],condition:s.surface(.45)};
}
const low=sample(.10),knee=sample(.15),high=sample(.20),end=sample(.80);
assert.equal(low.gaps.length,0);
assert.equal(knee.condition,'Strong inversion');
assert.equal(high.condition,'Weak inversion');
assert.equal(knee.velocity,'3.464 km/s');assert.equal(high.velocity,'7.795 km/s');
assert(high.n<knee.n/2);
assert(high.gaps[0].left<.45&&high.gaps[0].right>.45);
assert(end.gaps[0].left<high.gaps[0].left);
assert(end.depth>0&&end.depth<low.depth);
assert(Math.abs(end.center-high.center)<.003);
assert(high.i>.2149&&high.i<.2151&&end.i>.2348&&end.i<.235);
assert(high.i>low.i&&end.i<high.i*1.10);
const before=m.tally.through;
m.advance(2.5);
assert.equal(m.drain,.8);assert(m.tally.through>before);
m.setCycle(true);m.advance(1.4);
assert(m.drain<.8&&m.drain>.60);
m.setManual(2);assert.equal(m.vgs,1);sample(.8);sample(.01);
m.setManual(0);assert.equal(m.vgs,.55);sample(.8);sample(0);
m.reset();assert.deepEqual([m.cycle,m.vgs,m.drain,m.bulk],[true,.6,0,0]);
m.setOutput(false);
assert.deepEqual([m.output,m.cycle,m.vgs,m.drain,m.bulk],[false,false,1.27,-.14,-.52]);
console.log('Checked drain sweep, current conservation, profile, carrier transport and switching controls.');
