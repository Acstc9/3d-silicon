'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=file=>fs.readFileSync(path.join(__dirname,'../models/pmos-switch',file),'utf8');
const {pmosTransport,probeVector,bondExchange}=vm.compileFunction([
  read('../../engine/thermal.js'),...JSON.parse(read('modules.json')).map(id=>read('../../engine/'+id+'.js')),
  read('motion.js'),'return {pmosTransport,probeVector,bondExchange}'
].join('\n;\n'))();
function near(a,b,tol=1e-8){assert(Math.abs(a-b)<tol, a+' vs '+b);}
const m=pmosTransport(),s=m.section;
const initial={e:m.electrons.length,h:m.holes.length};
const vacancies=()=>m.holes.filter(h=>h.mode==='channel');
const snapshot=()=>JSON.stringify([m.vsg,m.vsd,m.vbs,m.time,m.electrons,m.tally,m.holes.map(h=>[
  m.bonds.indexOf(h.b),h.b.missing,m.bonds.indexOf(h.next?.to),h.f])]);
const start=snapshot();
const donors=m.atoms.filter(a=>a.dopant==='P'),acceptors=m.atoms.filter(a=>a.dopant==='B');
assert.equal(donors.filter(m.inTap).length,8);
assert.equal(acceptors.length,16);
for(const s of [-1,1])assert(m.electrons.some(e=>e.z*s>3)&&m.lanes.some(l=>l[0].z*s>3));
assert(acceptors.every(m.inDiffusion)&&donors.every(a=>!m.inDiffusion(a)));
assert(m.atoms.every(m.inSi));
for(const a of [...donors,...acceptors])assert.equal(a.links.length,4);
for(const lane of m.lanes){
  assert(m.inDiffusion(lane[0])&&m.inDiffusion(lane.at(-1)));
  for(let i=1;i<lane.length;i++)assert(lane[i-1].nb.some(k=>k.to===lane[i]));
}
assert.equal(s.surface(-s.contact),'P⁺ source');assert.equal(s.surface(s.contact),'P⁺ drain');
assert(s.threshold(.60)>s.threshold(0));
near(s.threshold(0),.49);
assert.equal(s.columns,107);assert.equal(s.depth.length,56);
let fluxSpread=0;
for(const vg of [0,.52,.66,1,1.8])for(const vd of [0,.01,.10,.20])for(const vb of [0,.60]){
  m.setManual(vg);m.setBias(vd,vb);
  const {G,D,B,S}=m.terminals;
  near(S,1.8);near(S-G,vg);near(S-D,vd);near(B-S,vb);
  const src=s.sample(-s.contact,0),drn=s.sample(s.contact,0);
  near(src.v,S);near(drn.v,D);near(src.u,0);near(drn.u,-vd);
  near(src.p/s.na,1,1e-7);near(drn.p/s.na,1,1e-7);near(src.vp,0);near(drn.vp,-vd);
  const {flux,residual}=s.stats;
  assert(residual<3e-7);
  if(!vd)assert.equal(flux.total,0);else assert(flux.total>0);
  for(let k=0;k<flux.profile.length;k++){
    if(s.grid[k]<-.76||s.grid[k+1]>.76)continue;
    if(!vd)assert.equal(flux.profile[k],0);
    else fluxSpread=Math.max(fluxSpread,Math.abs(flux.profile[k]/flux.total-1));
  }
  for(const x of [-.813,-.603,-.441,.013,.592,.61,.903])for(const h of [0,.00173,.0261,.163,.39]){
    const r=s.sample(x,h),a=probeVector(r,'drift'),b=probeVector(r,'diffusion'),c=probeVector(r,'net');
    const field=probeVector(r,'field'),force=probeVector(r,'force');
    assert(r.n>0&&r.p>0&&r.mobility>0&&r.mobility<=s.mobility);
    near(r.u,r.v-S);
    near(r.p/1e10,Math.exp((r.vp-r.psi)/s.vt),1e-5);
    near(r.n/1e10,Math.exp((r.psi-vb)/s.vt),1e-5);
    for(const axis of ['x','y']){
      near(force[axis],.1602176634*field[axis]);
      near(a[axis],100*r.mobility*field[axis]);near(a[axis]+b[axis],c[axis]);
    }
    if(!vd)near(c.magnitude,0,1e-12);
    if(!h&&Math.abs(x)<.75)near(c.y,0,1e-9);
    if(vd!==.1)continue;
    // Differentiate the physical, signed PMOS potential and density.
    const derivative=(axis,fn)=>{
      const d=1e-7,at=t=>fn(s.sample(x+(axis==='x'?t:0),h-(axis==='y'?t:0)));
      const grad=t=>(at(t)-at(-t))/(2*t);
      return 2*grad(.5*d)-grad(d);
    };
    for(const axis of h?['x','y']:['x']){
      near(field[axis],-derivative(axis,u=>u.v),2e-6);
      near(b[axis],-100*r.mobility*s.vt*derivative(axis,u=>Math.log(u.p)),.008);
    }
  }
}
assert(fluxSpread<1e-8);
m.setManual(1.8);m.setBias(.1,0);
const point=s.sample(.61,0);
assert(s.sample(.59,0).p>point.p&&point.p>s.na);
near(probeVector(point,'drift').x,-4210,1);
near(probeVector(point,'diffusion').x,4345,1);
near(probeVector(point,'net').x,135,1);
console.log('Verified 40 bias combinations, hole polarity, local derivatives, drain edge and integrated flux.',fluxSpread);
function audit(device){
  const used=new Set();
  for(const h of device.holes){
    assert(!used.has(h.b)&&h.b.missing>=0);used.add(h.b);
    const shown=device.viewHole(h);
    assert.equal(shown.side??shown.b.missing,h.b.missing,'The rendered slot must be the vacancy');
    assert(shown.b.slots[shown.side??shown.b.missing]);
    if(!h.next)continue;
    const {to,via,side}=h.next;
    assert(h.b.nb.includes(h.next)&&!used.has(to)&&to.missing===side&&h.f>=0&&h.f<1);
    used.add(to);
    const p=h.b.slots[h.b.missing],q=to.slots[side];
    const a=bondExchange(p,q,via,h.f),b=bondExchange(p,q,via,1-h.f);
    for(const axis of ['x','y','z'])near(a.electron[axis],b.vacancy[axis]);
    assert(device.inSi(a.vacancy)&&device.inSi(a.electron));
  }
  assert.equal(used.size,device.bonds.filter(b=>b.missing!==-1).length);
  const t=device.tally;
  assert.equal(device.holes.length,initial.h+t.fromS+t.fromD+t.generated-t.toS-t.toD-t.recombined);
  assert.equal(device.electrons.length,initial.e+t.generated-t.tap-t.recombined);
  for(const e of device.electrons)assert(device.inSi(e)&&!device.inDiffusion(e));
  assert(Math.max(device.holes.length,device.electrons.length)<device.capacity);
}
function run(device,seconds){
  for(let k=0;k<seconds*20;k++){device.advance(.05);audit(device);}
}
m.reset();assert.equal(snapshot(),start);
m.setBias(0,0);m.setManual(1.8);
run(m,5);assert(m.tally.fromS>0&&m.tally.fromD>0&&vacancies().length>10);
assert.equal(m.direction,0);assert.equal(m.tally.through,0);assert.equal(m.tally.reverse,0);
const held=snapshot();m.advance(0);assert.equal(snapshot(),held);
m.setManual(0);run(m,3);
assert.equal(vacancies().length,0);assert(m.tally.toS>0&&m.tally.toD>0);
m.reset();m.setManual(1.80);run(m,10);assert(m.tally.through>m.tally.reverse);
m.setManual(0);run(m,3);assert.equal(vacancies().length,0);
for(const gate of [0,1.8]){
  m.reset();m.setManual(gate);assert(m.generatePair());assert(!m.generatePair());assert(!m.cycle);
  run(m,7);assert.equal(m.tally.generated,1);assert.equal(m.tally.tap,1);
  assert.equal(gate?m.tally.surface:m.tally.implant,1);assert.equal(m.eventLabel,'');
}
// A manual observation always starts at generation. Any ongoing natural
// event must keep its own electron, vacancy and reservations until completion.
for(const gate of [0,1.8]){
  m.reset();m.setManual(gate);assert(m.generatePair(false));
  run(m,1.65);
  assert.equal(m.tally.generated,1);assert.equal(m.tally.tap,0);
  assert(m.generatePair());assert.equal(m.eventLabel,'Pair generated');
  assert(!m.generatePair());assert(m.waves.some(w=>w.t===0&&!w.heat));
  run(m,7);
  assert.equal(m.tally.generated,2);assert.equal(m.tally.tap,2);
  assert.equal(gate?m.tally.surface:m.tally.implant,2);assert.equal(m.eventLabel,'');
}
const automatic=pmosTransport(undefined,{automaticPairs:true});
run(automatic,24);
assert(automatic.tally.surface&&automatic.tally.implant&&automatic.tally.recombined);
assert.equal(automatic.holes.filter(h=>h.mode==='channel').length,0);
console.log('Two full cycles, occupancy, zero-bias filling, turn-off, extraction, tracking and pair accounting passed.');

// Exercise the actual shared renderer with PMOS vacancies from both
// reservoirs, including those added after the first frame.
const T=vm.runInNewContext(read('../../engine/vendor/three-r160/three.min.js')+';THREE',{Math});
const renderer=vm.compileFunction(read('../../engine/carriers.js')+';return carrierRenderer;')();
m.reset();m.setManual(1.8);
const groups={},camera=new T.PerspectiveCamera();
const particles=renderer({T,paint:()=>new T.MeshStandardMaterial(),add(id,obj){
  (groups[id]??=new T.Group()).add(obj);return obj;
}},m,{extent:[7,4,10],radius:m.radius,capacity:m.capacity,separateBonds:true});
const rings=groups.holes.children.find(o=>o.renderOrder===5);
for(const delta of [0,.28,1.7,2,.09]){
  m.advance(delta);
  particles.begin(camera,{zoom:1},null,m.waves);
  for(const h of m.holes)particles.showHole(m.viewHole(h));
  for(const e of m.electrons)particles.mobile(m.viewPoint(e),1);
  particles.end();
  assert.equal(rings.count,m.holes.length);
  assert(rings.instanceMatrix.array.subarray(0,16*rings.count).every(Number.isFinite));
}
assert(rings.count>initial.h);
console.log('Checked the first and conducting frames in the shared Three.js renderer.');
