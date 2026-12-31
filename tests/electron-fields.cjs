const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const read=p=>fs.readFileSync(__dirname+'/'+p,'utf8');
const src=['point-fields','field-window','field-volume','field-lines','xyz-probe'].map(m=>read('../engine/'+m+'.js')).join('\n');
const {fieldSnapshot,sampleFields,sampleElectric,fogLevel,slicePlan,probeCoord,formatProbe,bLevel}=vm.compileFunction(
  src+'\n'+read('../models/electron-fields/motion.js')+'\nconst coords=xyzCoordinates();return {fieldSnapshot,sampleFields,sampleElectric,fogLevel:electricFogScale(fieldCutoff),slicePlan,probeCoord:v=>coords.snap(0,v),formatProbe,bLevel:electricFogScale(bCutoff)}')();
const a=fieldSnapshot('rest',1,0),data=new Uint8Array(256*128),bData=new Uint8Array(data.length);
assert.ok(!sampleElectric(a,0,0,0));
for(const r of [1,2,4,8]){
  const p=sampleElectric(a,0,0,r);
  assert.ok(Math.abs(p.m*r*r-.001439964548)<1e-10&&p.z<0);
  assert.equal(fogLevel(p.m)>0,r<3.8);
}
for(const kind of ['rest','steady','ramp'])for(const n of [1,3,5]){
  for(const t of [0,2,4,7.5,10,17,24]){
    const s=fieldSnapshot(kind,n,t),b=s.sample(s.x,1).bphi;
    if(kind==='rest'||kind==='ramp'&&t<3)assert.ok(Math.abs(b)<1e-24);
    if(kind==='steady'||kind==='ramp'&&t>5)assert.ok(b>0);
    const {span,center:[center],fill}=slicePlan(kind,n,t);
    fill(data,fogLevel,bData,bLevel);
    for(let j=0;j<128;j+=9)for(let i=0;i<256;i+=7){
      const {E:u,B}=sampleFields(s,center+(i-127.5)*span/128,0,(j+.5)*span/128);
      assert.ok(Math.abs(bData[j*256+i]-255*bLevel(B.m))<.501);
      assert.ok(Math.abs(data[j*256+i]-255*fogLevel(u.m))<.501);
    }
  }
}
console.log('Field vectors, fixed cutoff, delays, superposition and sampled volume agree.');

assert.deepEqual([-9,-5.136,-.002,0,.97,5.916,11].map(probeCoord),[-6,-5.14,0,0,.97,5.92,6]);
for(const pos of [[2,0,0],[0,2,0],[0,0,2],[-2,0,0],[0,-2,0],[0,0,-2],[1.2,0,-1.6]]){
  const v=sampleElectric(a,...pos);
  assert.equal(formatProbe(v.m*1e3),'0.36');
  for(const [i,k] of ['x','y','z'].entries())assert.ok(Math.abs(v[k]/v.m+pos[i]/2)<1e-12);
}
for(const kind of ['rest','steady','ramp'])for(const n of [1,3,5]){
  const shot=fieldSnapshot(kind,n,8);
  for(let k=0;k<3;k++)for(let step=-600;step<=600;step++){
    const probe=[0,0,0];probe[k]=probeCoord(step/100);
    const E=sampleElectric(shot,...probe);
    assert.ok(E?Number.isFinite(E.m):shot.positions.some(x=>Math.abs(x-probe[0])<1e-9));
  }
}
console.log('Probe scale, all three sweeps, signed components and same-radius readings verified.');

for(const t of [0,.1,5,8.5,12,19.5,24]){
  const s=fieldSnapshot('steady',1,t);
  const ahead=sampleFields(s,s.x+2,0,0),above=sampleFields(s,s.x,2,0);
  assert.equal(ahead.B.m,0);assert.equal(formatProbe(ahead.E.m*1e3),'0.26');
  assert.equal(formatProbe(above.E.m*1e3),'0.42');assert.equal(formatProbe(above.B.m*1e12),'0.73');
  assert.ok(above.B.z>0&&above.E.y<0);
  assert.equal(sampleFields(s,s.x,0,0),null);
  for(const [y,z] of [[.2,.4],[-1.25,1],[-.6,-.8],[1.2,-1.6]]){
    const {E,B}=sampleFields(s,s.x+.71,y,z);
    assert.ok(Math.abs(E.y*B.y+E.z*B.z)<E.m*B.m*1e-13);
    assert.ok(Math.abs(B.y-.52/299792458*E.z)<1e-24);
    assert.ok(Math.abs(B.z+.52/299792458*E.y)<1e-24);
  }
}
console.log('Uniform motion preserves E and B at fixed offsets. Magnetic direction and axial zeros verified.');

const {electricPaths,magneticPaths,probeCircle}=vm.compileFunction(
  src+'\n'+read('../models/electron-fields/motion.js')+'\nreturn {electricPaths,magneticPaths,probeCircle}')();
for(const kind of ['rest','steady','ramp'])for(const n of [1,3,5]){
  for(const time of [0,.5,2,4,8,12,17.5,24]){
    const frame=fieldSnapshot(kind,n,time);
    let loops=0,points=0,lines=0,arrows=0;
    magneticPaths(frame,kind,time,{ring(c,a){
      loops++;
      const field=frame.sample(c.x,c.r).bphi;
      assert.ok(a>0&&a<1&&Math.sign(field)===c.sign&&Math.abs(field)===c.m);
    }});
    if(kind==='rest'||kind==='ramp'&&time===0)assert.equal(loops,0);
    if(kind==='steady')assert.equal(loops,23);
    assert.ok(loops<=29);
    electricPaths(frame,{start(){lines++;},point(x,y,z,dx,dy,dz,a){
      points++;
      if(points%23!==0)return;
      const {E}=sampleFields(frame,x,y,z);
      assert.ok(Math.abs((dx*E.x+dy*E.y+dz*E.z)/E.m-1)<1e-10);
      assert.ok(a>=0&&a<=1);
    },tip(){arrows++;}});
    if(kind==='steady'||kind==='rest')assert.equal(lines,({1:28,3:42,5:50})[n]);
    assert.ok(lines>0&&lines<=50&&points<=34000&&arrows>0&&arrows<=96);
    assert.equal(probeCircle(frame,[2,0,0],true),null);
    for(const following of [false,true])for(const p of [[0,2,0],[-.3,1.22,-.64],[.3,6,5.3]]){
      const loop=probeCircle(frame,p,following);
      const [x,y,z]=p,worldX=x+(following?frame.x:0);
      const {B}=sampleFields(frame,worldX,y,z);
      if(!B.m){assert.equal(loop,null);continue;}
      assert.equal(loop.x,worldX);assert.equal(loop.m,B.m);
      assert.ok(Math.abs(B.z/B.m-loop.sign*Math.cos(loop.phase))<1e-12);
      assert.ok(Math.abs(B.y/B.m+loop.sign*Math.sin(loop.phase))<1e-12);
    }
  }
}
console.log('All field line angles, ambient rings, probe circles and tracking origins verified.');

const {labWindow,labProbeHome,labProbeRange,travelledPath,fixedSamples,xyzCoordinates}=vm.compileFunction(
  src+'\n'+read('../models/electron-fields/motion.js')+'\nreturn {labWindow,labProbeHome,labProbeRange,travelledPath,fixedSamples,xyzCoordinates}')();
const {points,bPoints}=fixedSamples();
for(const point of [...points,...bPoints])assert.ok(labWindow.contains(...point,.25));
assert.equal(new Set([...points,...bPoints].map(p=>p.join('/'))).size,points.length+bPoints.length);
const pin=xyzCoordinates({home:labProbeHome,range:labProbeRange});
assert.deepEqual(pin.position,[0,2,0]);
assert.deepEqual([0,1,2].map(k=>pin.snap(k,8)),[6.16,4.4,4.4]);
for(const mode of ['steady','ramp','rest'])for(const n of [1,3,5]){
  const atStart=fieldSnapshot(mode,n,0).positions;
  for(let tick=0;tick<=240;tick++){
    const frame=fieldSnapshot(mode,n,tick*.1);
    const path=travelledPath(mode,frame);
    assert.ok(frame.positions.every(x=>labWindow.contains(x,0,0,.244)));
    if(!tick||mode==='rest'){assert.equal(path.length,0);continue;}
    assert.equal(path[0][0],frame.positions[0]);
    assert.ok(Math.abs(path.at(-1)[1]-atStart.at(-1))<1e-10);
    for(const [i,[a,b]] of path.entries()){
      assert.ok(a<b&&labWindow.contains(a,0,0)&&labWindow.contains(b,0,0));
      if(i)assert.ok(path[i-1][1]<a);
    }
  }
}
const atProbe=(mode,t,p=labProbeHome)=>sampleFields(fieldSnapshot(mode,1,t),...p);
const reading=(mode,t,p)=>{
  const {E,B}=atProbe(mode,t,p);
  return [formatProbe(E.m*1000),formatProbe(B.m*1e12)];
};
assert.deepEqual(reading('rest',0),['0.36','0.00']);
assert.deepEqual(reading('steady',12),['0.42','0.73']);
assert.deepEqual(reading('ramp',7.7),['0.27','0.00']);
assert.deepEqual(reading('ramp',8.0),['0.28','0.28']);
assert.deepEqual(reading('ramp',9.0),['0.51','1.36']);
assert.deepEqual(reading('ramp',5,[1.18,1,0]),['1.79','3.85']);
assert.deepEqual(reading('ramp',5,[1.18,2,0]),['0.36','0.00']);
for(const point of [labProbeHome,[1.18,1,0],[1.18,2,0],[4,-2,1],[-3.5,1.4,-1.2]]){
  const [x,y,z]=point,arrival=Math.hypot(x-1.18,y,z)/.299792458;
  const before=atProbe('ramp',arrival-.001,point),after=atProbe('ramp',arrival+.001,point);
  assert.equal(before.B.m,0);assert.ok(after.B.m>0);
  assert.ok(Math.abs(before.E.m-atProbe('ramp',0,point).E.m)<1e-14);
}
console.log('Fixed lab coordinates, full paths, delayed onset and guide readouts passed.');
