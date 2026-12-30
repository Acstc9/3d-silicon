'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const {playbackTime,cutPlane,cutForView}=Function(read('engine/viewer.js')+'\nreturn {playbackTime,cutPlane,cutForView}')();
const {meterReading}=Function(read('models/pn-junction/scene.js').split('(()=>{')[0]+'\nreturn {meterReading}')();

test('The meter shows the higher terminal for either bias and no signs at zero',()=>{
  for(let i=-60;i<=60;i++){
    const {volts,left,right}=meterReading(i/100);
    assert.equal(volts,i/100);
    assert.equal(left,Math.sign(i));assert.equal(right,i?-Math.sign(i):0);
  }
  for(const v of [-.004,.004])assert.deepEqual(meterReading(v),{volts:0,left:0,right:0});
});
test('Cutaway measures removed material from the front and survives view changes',()=>{
  assert.deepEqual([0,50,90].map(p=>cutPlane(20,p)),[10,0,-8]);
  for(let p=0;p<=90;p+=.5){
    const fraction=(10+cutPlane(20,p))/20;
    assert(Math.abs(fraction-(1-p/100))<1e-12);
    assert.equal(cutForView(p,50,false),p);
    assert.equal(cutForView(p,50,true),50);
  }
});
test('A frozen volume recovers the identical bonds, carriers, waves and tracker after a cut',()=>{
  const {THREE:T,carrierRenderer,diamondLattice}=vm.runInNewContext([
    read('engine/vendor/three-r160/three.min.js'),read('engine/silicon.js'),read('engine/carriers.js'),
    '({THREE,carrierRenderer,diamondLattice})'
  ].join('\n;\n'),{Math});
  const meshes=[],eye=new T.PerspectiveCamera();
  const api={T,add:(id,m)=>{meshes.push(m);m.userData.layer=id;return m;},paint:()=>new T.MeshStandardMaterial()};
  const graph=diamondLattice({ix:[-4,4],iy:[-4,4],iz:[-4,4]});
  const {atoms,bonds}=graph;
  const r=carrierRenderer(api,{atoms,bonds,holes:[]},{extent:[3,3,3],radius:.07,capacity:8});
  const points=[-1.5,-.4,.4,1.5].map(z=>({x:.1,y:0,z}));
  const waves=points.map(origin=>({origin,t:.2,heat:true}));
  function render(z,count){
    api.plane=z;
    r.begin(eye,{zoom:1},null,waves);
    for(const p of points){r.mobile(p);r.track(p);r.hole(p);}
    r.end();
    for(const m of meshes){
      if(['electrons','holes'].includes(m.userData.layer)&&m.count)assert.equal(m.count,count);
      if(m.renderOrder===5.2)assert.equal(m.count,count);
      for(let i=0;i<m.count;i++){
        const a=m.instanceMatrix.array;
        const reach=m.geometry.type==='CylinderGeometry'?Math.abs(a[i*16+6])/2:0;
        assert(a[i*16+14]+reach<=z+1e-5);
      }
    }
    return meshes.map(m=>Array.from(m.instanceMatrix.array.slice(0,m.count*16)));
  }
  const start=render(0,2);
  render(3,4);render(-1,1);render(.5,3);
  assert.deepEqual(render(0,2),start);
});
test('NPN playback gives the previous quarter-speed transit and operates across all collector rails',()=>{
  const {npnTransport,npnSecondsPerUnit,npnRoute}=Function(['engine/thermal.js','engine/silicon.js','engine/bipolar.js','models/npn/motion.js'].map(read).join('\n')+'\nreturn {npnTransport,npnSecondsPerUnit,npnRoute}')();
  const data=require('../models/npn/device.json'),tr=npnTransport(data);
  for(const rate of [.25,1,2])assert.equal(playbackTime(1,rate,npnSecondsPerUnit),playbackTime(1,rate*.25));
  assert(tr.track(0));assert.equal(tr.status(),'Emitter injection');
  const stages=new Map();
  for(let frame=0;frame<60*38;frame++){
    if(!stages.has(tr.status()))stages.set(tr.status(),frame/60);
    tr.advance(playbackTime(1/60,1,npnSecondsPerUnit));
  }
  const crossed=stages.get('Base diffusion')-stages.get('Emitter–base junction');
  assert(crossed>1&&crossed<3);
  assert(stages.get('Collector contact')>28&&stages.get('Collector contact')<37);
  const ends=new Set();
  let seed=123;
  const rng=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  for(let i=0;i<2000;i++){
    const p=npnRoute(false,rng,i%2?1:-1)(1);
    ends.add([p.x,p.z].join());
  }
  const contacts=data.contacts.filter(([x,z])=>Math.max(Math.abs(x),Math.abs(z))>6).map(String);
  assert.deepEqual(ends,new Set(contacts));
});
