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
for(const kind of ['rest','steady','pulse'])for(const n of [1,3,5]){
  for(const t of [0,2,4,7.5,10,17,24]){
    const s=fieldSnapshot(kind,n,t),b=s.sample(s.x,1).bphi;
    if(kind==='rest'||kind==='pulse'&&t<3)assert.ok(Math.abs(b)<1e-24);
    if(kind==='steady')assert.ok(b>0);
    if(kind==='pulse'&&t>22)assert.equal(b,0);
    const {span,center:[center],fill}=slicePlan(kind,n,t);
    fill(data,fogLevel,bData,bLevel);
    for(let j=0;j<128;j+=9)for(let i=0;i<256;i+=7){
      const {E:u,B}=sampleFields(s,...s.world(center+(i-127.5)*span/128,0,(j+.5)*span/128));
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
for(const kind of ['rest','steady','pulse'])for(const n of [1,3,5]){
  const shot=fieldSnapshot(kind,n,8);
  for(let k=0;k<3;k++)for(let step=-600;step<=600;step++){
    const probe=[0,0,0];probe[k]=probeCoord(step/100);
    const E=sampleElectric(shot,...probe);
    assert.ok(E?Number.isFinite(E.m):shot.positions.some(x=>Math.abs(x-shot.axial(...probe)[0])<1e-9));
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
for(const kind of ['rest','steady','pulse'])for(const n of [1,3,5]){
  for(const time of [0,.5,2,4,8,12,17.5,24]){
    const frame=fieldSnapshot(kind,n,time);
    let loops=0,points=0,lines=0,arrows=0;
    magneticPaths(frame,kind,time,{ring(c,a){
      loops++;
      const field=frame.sample(c.x,c.r).bphi;
      assert.ok(a>0&&a<1&&Math.sign(field)===c.sign&&Math.abs(field)===c.m);
    }});
    if(kind==='rest'||kind==='pulse'&&time===0)assert.equal(loops,0);
    if(kind==='steady')assert.equal(loops,23);
    assert.ok(loops<=53);
    electricPaths(frame,{start(){lines++;},point(x,y,z,dx,dy,dz,a){
      points++;
      if(points%23!==0)return;
      const {E}=sampleFields(frame,...frame.world(x,y,z));
      const [a1,a2,a3]=frame.world(dx,dy,dz);
      assert.ok(Math.abs((a1*E.x+a2*E.y+a3*E.z)/E.m-1)<1e-10);
      assert.ok(a>=0&&a<=1);
    },tip(){arrows++;}});
    if(kind==='steady'||kind==='rest')assert.equal(lines,({1:28,3:42,5:50})[n]);
    assert.ok(lines>0&&lines<=50&&points<=34000&&arrows>0&&arrows<=96);
    assert.equal(probeCircle(frame,frame.world(2),true),null);
    for(const following of [false,true])for(const p of [[0,2,0],[-.3,1.22,-.64],[.3,6,5.3]]){
      const loop=probeCircle(frame,p,following);
      const [x,y,z]=frame.axial(...p),worldX=x+(following?frame.x:0);
      const {B}=sampleFields(frame,...frame.world(worldX,y,z));
      const [,by,bz]=frame.axial(B.x,B.y,B.z);
      if(!B.m){assert.equal(loop,null);continue;}
      assert.equal(loop.x,worldX);assert.equal(loop.m,B.m);
      assert.ok(Math.abs(bz/B.m-loop.sign*Math.cos(loop.phase))<1e-12);
      assert.ok(Math.abs(by/B.m+loop.sign*Math.sin(loop.phase))<1e-12);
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
for(const mode of ['steady','pulse','rest'])for(const n of [1,3,5]){
  const atStart=fieldSnapshot(mode,n,0).positions;
  for(let tick=0;tick<=(mode==='pulse'?400:240);tick++){
    const frame=fieldSnapshot(mode,n,tick*.1);
    const path=travelledPath(mode,frame);
    assert.ok(frame.positions.every(x=>labWindow.contains(...frame.world(x),.244)));
    if(!tick||mode==='rest'){assert.equal(path.length,0);continue;}
    if(mode==='pulse'){
      assert.equal(path[0][0],atStart[0]);
      assert.ok(Math.abs(path.at(-1)[1]-atStart.at(-1)-(tick>=50?.5:frame.x))<1e-10);
    }else{
      assert.equal(path[0][0],frame.positions[0]);
      assert.ok(Math.abs(path.at(-1)[1]-atStart.at(-1))<1e-10);
    }
    for(const [i,[a,b]] of path.entries()){
      assert.ok(a<b&&labWindow.contains(...frame.world(a))&&labWindow.contains(...frame.world(b)));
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
assert.deepEqual(reading('pulse',12,[2,0,0]),['1.01','3.17']);
assert.deepEqual(reading('pulse',18,[2,0,0]),['0.36','0.00']);
assert.deepEqual(reading('pulse',18,[4,0,0]),['0.42','1.37']);
const {prescribedMotion,probeHome}=vm.compileFunction(src+'\n'+read('../models/electron-fields/motion.js')+
 '\nreturn {prescribedMotion,probeHome}')();
assert.deepEqual(probeHome('pulse'),[2,0,0]);
for(const t of [-1,0,10,15])assert.deepEqual(prescribedMotion('pulse',t*1e-12),{x:0,v:0,a:0});
for(let k=1;k<100;k++){
  const t=k*1e-13,h=1e-17,p=prescribedMotion('pulse',t);
  const l=prescribedMotion('pulse',t-h),r=prescribedMotion('pulse',t+h);
  assert(Math.abs((r.x-l.x)/(2*h)-p.v)<.05);
  assert(Math.abs((r.v-l.v)/(2*h)-p.a)<2e10);
  assert(Math.abs(p.v)<.58*299792458);
}
for(const point of [[2,0,0],[4,0,0],[0,0,1],[4,-2,1],[-3.5,1.4,-1.2]]){
  const arrival=Math.hypot(...point)/.299792458;
  const before=atProbe('pulse',arrival-.001,point),after=atProbe('pulse',arrival+.001,point);
  assert.equal(before.B.m,0);assert.ok(after.B.m>0);
  assert.ok(Math.abs(before.E.m-atProbe('pulse',0,point).E.m)<1e-14);
  assert.deepEqual(reading('pulse',arrival+10.001,point),reading('rest',0,point));
}
const radiating=(t,x)=>sampleFields(fieldSnapshot('pulse',1,t,'radiation'),x,0,0);
assert.equal(formatProbe(radiating(12,2).B.m*1e12),'3.12');
assert.equal(formatProbe(radiating(18,4).B.m*1e12),'1.41');
assert.deepEqual([radiating(12,4),radiating(18,2)].map(f=>f.B.m),[0,0]);
for(const kind of ['pulse','steady','rest'])for(const n of [1,3,5])for(const t of [0,1,3,7,10,12,18,23,33]){
  const [total,vel,rad]=['total','velocity','radiation'].map(term=>fieldSnapshot(kind,n,t,term));
  for(const p of [[2,1,.3],[-.5,-2,1.2],[0,0,3],rad.world(4)]){
    const [a,b,c]=[total,vel,rad].map(f=>sampleFields(f,...p));
    for(const k of ['E','B']){
      for(const d of ['x','y','z'])assert(Math.abs(a[k][d]-b[k][d]-c[k][d])<(k==='E'?1e-13:1e-21));
      if(kind!=='pulse'||p[0]===0&&p[2]===0)assert.equal(c[k].m,0);
    }
    if(n===1)assert(Math.abs(c.E.m-c.B.m*299792458)<1e-13);
  }
  for(const frame of [rad,vel]){
    let segments=0;
    electricPaths(frame,{start(){},point(x,y,z,dx,dy,dz,alpha){
      segments++;
      if(segments%23!==1)return;
      const {E}=sampleFields(frame,...frame.world(x,y,z)),[i,j,k]=frame.world(dx,dy,dz);
      assert(Math.abs((E.x*i+E.y*j+E.z*k)/E.m-1)<1e-9);
    },tip(){}});
    assert(segments<=34000);
    if(frame===rad&&kind!=='pulse')assert.equal(segments,0);
    if(frame===rad&&kind==='pulse'&&n===1&&t===18)assert(segments>0);
  }
}
console.log('Vertical pulse, round trip, vector superposition, axial null, transverse radiation, travel times and readouts passed.');

// Reproduce the guide using the 0.1 ps time steps and precision of the panel.
const displayAt=(t,x,y,part='total')=>{
  const {E,B}=sampleFields(fieldSnapshot('pulse',1,t,part),x,y,0);
  return [formatProbe(E.m*1e3),formatProbe(B.m*1e12)];
};
assert.deepEqual(reading('steady',19.5),['0.27','0.41']);
assert.deepEqual(reading('steady',22,[-1.56,2,0]),['0.42','0.73']);
assert.equal(prescribedMotion('steady',-1e-12).v,-.52*299792458);
const offset=xyzCoordinates({home:[4,.5,0],range:labProbeRange});
for(const t of [0,5,10,13.4])assert.deepEqual(displayAt(t,4,.5),['0.089','0.00']);
const turn=fieldSnapshot('pulse',1,5);
const tracked=offset.world(turn.world(turn.x));
assert.deepEqual(tracked,[4,1,0]);
assert.deepEqual(reading('pulse',5,tracked),['0.085','0.00']);
assert.deepEqual(displayAt(13.5,4,.5),['0.097','0.13']);
assert.equal(displayAt(11.7,2,.5,'velocity')[0],'0.36');
assert.equal(displayAt(11.7,2,.5,'radiation')[0],'0.96');
assert.equal(displayAt(18.3,4,.5,'velocity')[0],'0.090');
assert.equal(displayAt(18.3,4,.5,'radiation')[0],'0.48');
assert.equal(displayAt(18.3,4,.5)[0],'0.49');

// At the exact turn the speed is zero. Sample the same emission at both radii.
const atTurn=(r,part)=>sampleFields(fieldSnapshot('pulse',1,5+r/.299792458,part),r,.5,0);
const v2=atTurn(2,'velocity'),v4=atTurn(4,'velocity');
const r2=atTurn(2,'radiation'),r4=atTurn(4,'radiation');
assert.ok(v2.E.x<0 && r2.E.y<0 && Math.abs(v2.E.y)+Math.abs(r2.E.x)<1e-13);
assert.ok(Math.abs(v2.E.m/v4.E.m-4)<1e-10);
for(const k of ['E','B'])assert.ok(Math.abs(r2[k].m/r4[k].m-2)<1e-10);
const fluxX=f=>f.E.y*f.B.z-f.E.z*f.B.y;
assert.ok(fluxX(r4)>0 && Math.abs(fluxX(r2)/fluxX(r4)-4)<1e-9);
console.log('Fixed and tracking probes, component directions and equal-emission distance ratios verified.');
