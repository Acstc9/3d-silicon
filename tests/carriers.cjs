// Exercise the actual per-frame mesh transforms for both carrier renderers.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=file=>fs.readFileSync(path.join(__dirname,'../engine',file),'utf8');
const {THREE:T,carrierRenderer,diamondLattice}=vm.runInNewContext([
  read('vendor/three-r160/three.min.js'),read('silicon.js'),read('carriers.js'),
  '({THREE,carrierRenderer,diamondLattice})'
].join('\n;\n'),{Math});
const xyz=(mesh,i=0)=>new T.Vector3().fromArray(mesh.instanceMatrix.array,16*i+12);
for(const separateBonds of [true,false]){
  const groups={};
  function add(key,mesh){
    (groups[key]??=new T.Group()).add(mesh);return mesh;
  }
  const api={T,add,paint:()=>new T.MeshStandardMaterial()};
  const {atoms,bonds}=diamondLattice({ix:[-2,2],iy:[-2,2],iz:[-2,2]});
  const b=bonds.find(b=>b.nb.length>1),next=b.nb[0];
  const side=Number(b.a===next.via);
  const h={b,next,side,f:0};
  b.missing=side;next.to.missing=next.side;
  const r=carrierRenderer(api,{atoms,bonds,holes:[h]},{extent:[3,3,3],radius:.063,capacity:8,separateBonds});
  const eye=new T.PerspectiveCamera();
  const ring=groups.holes.children.find(m=>m.renderOrder===5);
  const tracker=groups.holes.children.find(m=>m.renderOrder>5);
  const electron=(separateBonds?groups.transfer:groups.valence).children[0];
  const centers=[],blue=[];
  for(let i=0;i<=120;i++){
    h.f=i/120;
    r.begin(eye,{zoom:1},null);r.showHole(h,true);r.end();
    assert.equal(ring.count,1,'Every frame of a hop shows exactly one hole.');
    assert.equal(ring.geometry.attributes.energy.getX(0),1,'Hopping must not fade the hole.');
    centers.push(xyz(ring));blue.push(xyz(electron,electron.count-1));
    assert(centers[i].distanceTo(xyz(tracker))<1e-6);
    if(i)assert(centers[i].distanceTo(centers[i-1])<.02);
  }
  assert(centers[0].distanceTo(b.points[side])<1e-6);
  assert(centers[120].distanceTo(next.to.points[next.side])<1e-6);
  for(let i=0;i<=120;i++)assert(centers[i].distanceTo(blue[120-i])<1e-6);
}
console.log('Verified a single full-strength hole exchanging bond sites with one valence electron in both scenes.');
