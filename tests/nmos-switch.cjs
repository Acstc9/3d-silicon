'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const read=name=>fs.readFileSync(path.join(__dirname,'../models/nmos-switch',name),'utf8');
const {mosTransport,switchingDevice,mosLayout,addBodyTerminal,bodyTap,mosSection,siliconPoisson,surfaceScale,playbackTime,electronForce,probeVector,probeLabelPosition}=vm.compileFunction([
  read('../../engine/viewer.js'),read('../../engine/thermal.js'),
  ...JSON.parse(read('modules.json')).map(id=>read('../../engine/'+id+'.js')),
  read('motion.js'),'return ({mosTransport,switchingDevice,mosLayout,addBodyTerminal,bodyTap,mosSection,siliconPoisson,surfaceScale,playbackTime,electronForce,probeVector,probeLabelPosition})'
].join('\n;\n'))();
function plan(device){
  const result=[];
  const {scale,spec}=device;
  spec.build({box(){},mark(){},pad(){},profile(){},materials:{},
    footprint(id,...coords){result.push([id,...coords.slice(0,4).map(x=>+(x/scale).toFixed(6))]);}
  },0);
  return result;
}
const layout=plan(switchingDevice);
assert.equal(layout.length,19);
assert.equal(layout.filter(row=>row[0]==='via').length,14);
assert.deepEqual(layout,plan(mosLayout()));
const extra=[];
addBodyTerminal(switchingDevice,{box(){},pad(){},materials:{},mark(){},
  footprint(id,...xy){extra.push([id,...xy.slice(0,4)]);}
},0);
assert.equal(extra.length,8);
const [active,...other]=extra,rail=other.pop();
assert.equal(active[0],'sd');assert.equal(rail[0],'metal');
assert(active[1]>bodyTap.left&&active[2]<-switchingDevice.X(switchingDevice.layout.diff[2]));
for(const cut of other){
  assert.equal(cut[0],'via');
  for(const shape of [rail,active])assert(cut[1]>=shape[1]&&cut[2]<=shape[2]&&cut[3]>=shape[3]&&cut[4]<=shape[4]);
}
console.log('Verified the 19 original rectangles and 14 contacts, plus the separate body tap with 6 contacts.');
const m=mosTransport(),dt=1/120;
const initialHoles=m.holes.length;
// Compare occupancy per half-width to the previous central section.
const surface=()=>m.holes.filter(h=>h.b.y>-.85&&h.b.inside).length/2;
const snapshot=()=>JSON.stringify([m.time,m.vgs,m.drain,m.bulk,m.electrons,m.tally,m.holes.map(h=>[
  m.bonds.indexOf(h.b),h.b.missing,m.bonds.indexOf(h.next?.to),h.f])]);
const initial=snapshot();
const ions=m.atoms.filter(a=>a.dopant);
assert.equal(ions.length,48);
assert.equal(m.ports.length,6);
for(const s of [-1,1])assert(m.electrons.some(e=>e.z*s>3)&&m.holes.some(h=>h.b.z*s>3));
const inTap=p=>Math.abs(p.x-bodyTap.x)<bodyTap.half&&p.y> -m.depth;
assert.equal(ions.filter(a=>inTap(a)&&a.dopant==='B').length,8);
assert(m.holes.some(h=>inTap(h.b)));
for(const a of ions){
  assert.equal(a.links.length,4);
  assert.equal(m.nType(a),a.dopant==='P');
}
assert(m.atoms.every(m.inSi));
let maxCount=0;
function audit(){
  const seen=new Set();
  for(const h of m.holes){
    assert(h.b.pType&&h.b.missing>=0&&!seen.has(h.b));
    seen.add(h.b);
    if(!h.next)continue;
    assert(h.b.nb.includes(h.next)&&h.next.to.pType);
    assert(!seen.has(h.next.to)&&h.next.to.missing===h.next.side);
    assert(h.f>=0&&h.f<1);
    seen.add(h.next.to);
  }
  assert.equal(m.bonds.filter(b=>b.missing!==-1).length,seen.size);
  assert.equal(m.electrons.length,2*m.carriersPerSide+m.tally.supply-m.tally.extracted+m.tally.generated-m.tally.recombined);
  assert.equal(m.holes.length,initialHoles+m.tally.generated-m.tally.recombined-m.tally.tap);
  maxCount=Math.max(maxCount,m.electrons.length);
  for(const e of m.electrons){
    assert(e.y<=0&&Math.abs(e.z)<switchingDevice.Z(0)&&Math.abs(e.x)<=m.outer);
    if(e.mode==='enter'||e.mode==='pool')assert(!e.pairHighlight);
    if(e.mode==='bulk'){
      assert(!m.nType(e)&&m.inSi(e)&&Math.abs(e.x)<m.gate);
      continue;
    }
    assert(m.nType(e)||(e.mode==='sheet'&&e.y>=-.32&&Math.abs(e.x)<m.gate));
    if(e.mode==='out'||e.mode==='in')assert(Math.abs(e.x)>=m.mouth-.05);
    if(e.y>-.01){
      assert(Math.abs(Math.abs(e.x)-m.contact)<.44);
      assert(m.ports.some(z=>Math.abs(e.z-z)<.44));
    }
  }
}
function run(seconds){
  for(let i=0;i<Math.round(seconds/dt);i++){
    const before=new Map(m.electrons.map(e=>[e,[e.x,e.y,e.z]]));
    m.advance(dt);
    audit();
    for(const e of m.electrons){
      const last=before.get(e);
      if(!last){if(e.mode==='bulk'){assert(m.eventLabel);continue;}assert(e.mode==='in'&&Math.abs(e.y)<.01);continue;}
      const delta=Math.hypot(e.x-last[0],e.y-last[1],e.z-last[2]);
      assert(delta<.11,'discontinuous carrier displacement: '+delta);
      before.delete(e);
    }
    for(const [e,xyz] of before){
      if(e.mode==='bulk')assert(m.eventLabel==='Recombination');
      else assert(e.mode==='out'&&Math.abs(xyz[1])<.01);
    }
  }
}
audit();
const states=new Set();
for(let i=0;i<m.period*120;i++){run(dt);states.add(m.status());}
assert.equal(m.sheet,0);assert(surface()>=5);
for(const s of ['Weak inversion','Strong inversion'])assert(states.has(s));
// With the solved, non-linear quasi-Fermi profile zero gate bias at the
// default drain bias is very near n=p. Check the depleted case separately.
const checkOff=mosSection(switchingDevice,m);
checkOff.solve(0,.20,0);assert.equal(checkOff.surface(0),'Depletion');
assert(m.tally.through>10&&m.tally.returnS>0&&m.tally.returnD>0);
const auto=snapshot();
m.reset();assert.equal(snapshot(),initial);
for(let i=0;i<m.period*30;i++)m.advance(1/30);
assert.equal(snapshot(),auto);
console.log('Reproduced an automatic cycle at 30 and 120 fps. Confirmed S → D transport and turn-off at both ends.');
m.reset();m.setManual(0);run(2);
assert(surface()>=5&&!m.sheet&&!m.tally.through);
const initialSurface=surface(),initialP=m.section.sample(0,0).p;
m.setManual(.31);run(2);
// At this bias the full-width sampler resolves one weak-inversion electron.
assert(m.band>0&&m.target===1&&surface()<initialSurface);
assert(m.section.sample(0,0).p<initialP/100);
m.setManual(1.8);run(4);
// The display sample has changed. Average over many thermal exchanges
// rather than setting a bound on a single stochastic frame.
let surfaceMean=0;
for(let i=0;i<24;i++){run(1/12);surfaceMean+=surface()/24;}
assert(m.sheet>10&&surfaceMean<3&&m.tally.through>0);
const frozen=snapshot();m.advance(0);assert.equal(snapshot(),frozen);
m.setManual(0);
const inactive=m.section.carriers(0,0);
assert(inactive.n<m.section.na&&m.status()===(inactive.p>inactive.n?'Depletion':'Weak inversion'));run(4);
assert(!m.sheet&&surface()>=4);
const old=m.tally.through;run(2);assert.equal(old,m.tally.through);
for(let i=0;i<240;i++){
  m.setManual(.9+.9*Math.sin(i*1.13));run(.1);
  const v=m.vgs;m.setCycle(true);m.advance(dt);
  assert(Math.abs(v-m.vgs)<.016);
}
assert(maxCount<m.capacity);
m.reset();assert.equal(snapshot(),initial);
console.log('Verified gate scrubbing, pause, reset, vacancy occupancy, charge accounting, oxide and contact boundaries.');

// No drain bias: charging still occurs from both ends, but a fixed gate
// supplies no sustained longitudinal drift. Keep stochastic motion active.
m.reset();m.setBias(0,0);m.setManual(0);

assert(Math.abs(m.fringeWidth(-1)-m.fringeWidth(1))<.0002);
m.setManual(1.4);
const beforeCharging=m.electrons.slice();
run(2.5);

assert(m.tally.fromS>5&&m.tally.fromD>5&&m.sheet>10);
// Equilibrium has zero net flux, but gradients need not vanish near N+.
assert(Math.abs(m.driftSpeed(0))<.002);
assert(Math.abs(m.driftSpeed(-2)+m.driftSpeed(2))<.005);
const start=beforeCharging.find(e=>m.electrons.includes(e));
const xyz=[start.x,start.y,start.z];
run(.25);assert.notDeepEqual([start.x,start.y,start.z],xyz);
console.log('Verified two-sided channel charging at VDS = 0 with thermal motion and zero net flow.');
const sameParticles=JSON.stringify(m.electrons);
m.setBias(.1,0);
assert.equal(JSON.stringify(m.electrons),sameParticles);
assert(m.driftSpeed(0)>0&&m.fringeWidth(1)>m.fringeWidth(-1));
run(8);
assert(m.tally.through>m.tally.reverse+10);
const beforeBias=[m.threshold,m.band,m.target,m.fringeWidth(-1),m.fringeWidth(1)];
m.setBias(.1,-.6);
assert(m.threshold>beforeBias[0]&&m.band>beforeBias[1]&&m.target<beforeBias[2]);
assert(m.fringeWidth(-1)>beforeBias[3]&&m.fringeWidth(1)>beforeBias[4]);
run(3);
m.setManual(.60);m.setBias(0,0);const zeroBulk=m.target;m.setBias(0,-.6);assert(m.target<zeroBulk);
assert.throws(()=>m.setBias(NaN,.1));
m.setBias(-1,1);assert.equal(m.drain,-.2);assert.equal(m.bulk,.15);
m.setBias(2,-1);assert.equal(m.drain,1.80);assert.equal(m.bulk,-.60);
console.log('Verified sustained electron transport to D and the body effect.');
for(let i=0;i<105;i++){
  m.setManual(.9+.9*Math.cos(i*2.33));m.setBias(.1+.1*Math.sin(i),-.30+.30*Math.sin(2*i));
  run(.17);
}
assert(maxCount<m.capacity);
m.reset();assert.equal(snapshot(),initial);
console.log('Verified carrier continuity during rapid changes of all three voltages.');

// A focused thermal event accounts for both charges. Verify the
// recombination and collection cases, including changes of bias partway through.
m.reset();m.setBias(0,0);
assert(m.generatePair()&&!m.generatePair()&&!m.cycle);
run(5);
assert.equal(m.tally.generated,1);assert.equal(m.tally.recombined,1);
assert(!m.eventLabel&&!m.tally.surface&&!m.tally.tap);
m.setManual(1.2);run(3);
assert(m.generatePair());run(1.2);
const minority=m.electrons.find(e=>e.mode==='bulk');
assert(minority&&minority.y<-.5&&minority.pairHighlight);
const freeze=snapshot();m.advance(0);assert.equal(snapshot(),freeze);
run(1.3);assert(minority.y>-.33&&m.tally.surface===1);
run(7);assert(m.tally.tap===1&&!m.eventLabel);
for(let i=0;i<8;i++){
  m.setManual(i%2?0:1.2);m.setBias(.025*i,-.08*i);
  assert(m.generatePair());run(1.25);
  m.setManual(i%2?1.1:0);m.setBias(i%2 ? .2 : 0,0);run(9);
  assert(!m.eventLabel&&m.tally.generated===m.tally.recombined+m.tally.tap);
}
assert(m.generatePair());run(1.5);m.reset();assert.equal(snapshot(),initial);assert(!m.eventLabel&&!m.waves.length);
console.log('Verified single-pair generation, local recombination, surface collection and the P+ return path.');

// A charge-neutral slab with fixed face voltages has a linear exact solution.
// This checks physical dimensions, Neumann sides and the sign of world Y.
const slab=siliconPoisson({half:.08,columns:11,depth:[0,.002,.01,.03,.05,.08,.10],
  ni:0,dopant:()=>0,top:()=>({contact:true,offset:.1})});
slab.solve(0,0,-.3,()=>0);
for(const x of [-.08,-.042,0,.056,.08])for(const d of [0,.003,.015,.05,.087,.10]){
  const {psi,ex,ey}=slab.sample(x,d);
  assert(Math.abs(psi-(.1-4*d))<.00002);
  assert(Math.abs(ex)<.001&&Math.abs(ey+4)<.001);
}
const section=mosSection(switchingDevice,m),at=section.sample;
const {dx,depth,contact,phiP,phiN}=section;
const close=(a,b,tol)=>assert(Math.abs(a-b)<tol,a+' vs '+b+' (max error '+tol+')');
section.solve(0,0,0);
close(at(-contact,0).u,0,1e-7);
close(at(0,depth.at(-1)).u,phiN+phiP,1e-7);
const barrier=at(0,0).u;
const width0=section.width(0);
const tint=new Uint8Array(4*section.columns*95);
const center=(section.columns-1)/2;
const deficit=(col,row)=>tint[4*(row*section.columns+col)]/255;
section.tint(tint,95);
assert(deficit(center,0)>.9&&deficit(center,65)<.01);
const weak=deficit(center,15);
assert(barrier>.25);
assert(at(-.54,.08).ex>0&&at(.54,.08).ex<0);
assert(at(-contact,.34).ey<0&&at(contact,.34).ey<0);
for(const gate of [0,.25,.5,.8,1.2,1.8]){
  section.solve(gate,0,0);
  for(const h of [0,.018,.157,.21,.53,.77]){
    close(at(0,h).ex,0,.001);
    for(const x of [.14,.55,.6,.78]){
      const a=at(x,h),b=at(-x,h);
      close(a.psi,b.psi,.0001);
      close(a.ex,-b.ex,.002);
      close(a.ey,b.ey,.002);
    }
  }
}
section.solve(1.2,0,0);
const on=at(0,0);
section.tint(tint,95);
assert(section.width(0)>width0&&deficit(center,15)>weak);
for(const j of [0,5,15,20,35,78]){
  close(deficit(center,j),1-Math.exp(-section.holeCost(0,.01*j)),.002);
}
assert(on.u<barrier-.35&&on.ey< -5);
close(on.ex,0,.001);
assert(at(0,.08).u>on.u&&at(0,.25).u>at(0,.08).u);
assert.equal(section.solve(1.2,0,0),null);
section.solve(1.2,.2,0);
close(at(contact,0).u,-.2,1e-7);
assert(at(0,0).ex<-.05&&at(.2,0).u<at(-.2,0).u);
const beforeBody=at(0,.21);
section.solve(1.2,.2,-.6);
assert(at(0,.21).u>beforeBody.u&&at(0,.21).ey<beforeBody.ey);
// ΔU in eV = −Δψ. X increases to the right, depth is opposite world Y.
for(const h of [0,.0007,.006,.041,.123,.200,.3,.711]){
  for(let i=-680;i<680;i+=3){
    const x=i/1000+.00031,a=at(x,h),eps=1e-7;
    close((at(x+eps,h).u-at(x-eps,h).u)/(2*eps),a.ex,.00001);
    if(h>0)close((at(x,h-eps).u-at(x,h+eps).u)/(2*eps),a.ey,.0005);
  }
}
section.solve(1.8,.2,0);
assert(at(-.584,0).ex>0&&at(-.548,0).ex<0&&at(-.548,.085).ex>0);
for(const x of [-.599,-.59,-.584,-.579,.577,.59,.598]){
  // The two patches at a grid knot share slope but not curvature.
  const diff=d=>(at(x+d,0).u-at(x-d,0).u)/(2*d);
  close(2*diff(5e-8)-diff(1e-7),at(x,0).ex,1e-6);
}
const v=at(0,0).v;
close(v-at(0,0).psi,-phiN,1e-8);
// Keep the screening check independent of the displayed curve.
const unbiasedGate=mosSection(switchingDevice,m);
unbiasedGate.solve(0,.2,0);
assert(v-unbiasedGate.sample(0,0).v>.6);
assert(Math.abs(at(0,.4).v-unbiasedGate.sample(0,.4).v)<.00002);
assert(at(0,0).v===v);
assert.equal(section.surface(0),'Strong inversion');
section.solve(.5,.2,0);
assert.equal(section.surface(-.45),'Strong inversion');
assert.equal(section.surface(.45),'Weak inversion');
assert.equal(section.surface(-.78),'N⁺ source');
assert.equal(section.surface(.78),'N⁺ drain');
section.solve(0,.2,0);
assert.equal(section.surface(0),'Depletion');
const maxY=surfaceScale.toSlider(section.depth.at(-1));
close(maxY,1130,1e-8);
for(let j=0;j<=maxY;j++){
  const h=surfaceScale.fromSlider(j);
  close(surfaceScale.depth(surfaceScale.show(h)),h,2e-9);
  close(surfaceScale.toSlider(h),j,1e-7);
}
for(const rate of [.25,.5,.75,1,1.5,2])close(playbackTime(4,rate),rate,1e-9);
console.log('Verified local surface classification, off-grid force and profile at both gate edges, depth transformation, screening baseline and speed.');
// One net electric force, in pN. Verify its direction against the
// potential in physical coordinates, with depth increasing downwards.
const qPN=.1602176634;
close(electronForce({ex:3,ey:-4}).magnitude,5*qPN,1e-12);
assert.equal(electronForce({ex:0,ey:0}).magnitude,0);
section.solve(1.2,.2,-.2);
for(const x of [-1.02,-.9,-.61,-.39,0,.14,.41,.59,.89,1.06]){
  for(const h of [.00002,.0015,.02,.095,.135,.33,.64,.92]){
    const local=at(x,h),eps=1e-7;
    const force=probeVector(local,'force'),field=probeVector(local,'field');
    const {x:fx,y:fy}=force;
    close(field.x,local.ex,1e-12);close(field.y,local.ey,1e-12);
    close(fx,-qPN*field.x,1e-12);close(fy,-qPN*field.y,1e-12);
    close(force.magnitude,qPN*field.magnitude,1e-12);
    assert.equal(force.length,field.length);
    assert.equal(force.visible,field.visible);
    assert(force.label.endsWith(' pN')&&field.label.endsWith(' V/µm'));
    const slope=d=>(at(x+d,h).v-at(x-d,h).v)/(2*d);
    close(fx,qPN*(2*slope(eps/2)-slope(eps)),1e-5);
    const vertical=d=>(at(x,h-d).v-at(x,h+d).v)/(2*d);
    close(fy,qPN*(2*vertical(eps/2)-vertical(eps)),1e-5);
  }
}
for(const mode of ['force','field']){
  assert.equal(probeVector({ex:0,ey:0},mode).visible,false);
  assert.equal(probeVector({ex:0,ey:1},mode).visible,true);
}
// An almost vertical arrow can still have an observable lateral component.
section.solve(1.8,.1,0);
const atProbe=(x,mode='force')=>probeVector(at(x,0),mode);
const mid=atProbe(0),midField=atProbe(0,'field');
assert.equal(mid.horizontal.direction,'→');
assert.equal(mid.vertical.direction,'↑');
assert.equal(midField.horizontal.direction,'←');
assert.equal(midField.vertical.direction,'↓');
close(parseFloat(mid.horizontal.label),Math.abs(at(0,0).ex)*qPN,.000051);
close(parseFloat(midField.horizontal.label),Math.abs(at(0,0).ex),.000051);
assert.equal(atProbe(.58).horizontal.direction,'→');
const peak=section.grid.filter(x=>x>.55&&x<.62).reduce((best,x)=>at(x,0).v>at(best,0).v?x:best);
assert(peak>.58&&peak<.60);
assert.equal(atProbe(peak).horizontal.direction,'');
assert.equal(atProbe(.60).vertical.direction,'↑');
assert.equal(atProbe(.61).horizontal.direction,'←');
assert.equal(atProbe(.61,'field').horizontal.direction,'→');
assert(at(peak,0).v>at(.58,0).v&&at(peak,0).v>at(.61,0).v);
for(const mode of ['force','field']){
  // With continuity, the contact can carry a small normal current. The
  // remote body has a flat potential and no spurious vector.
  const neutral=probeVector(at(0,depth.at(-1)),mode);
  assert(!neutral.visible&&!neutral.horizontal.direction&&!neutral.vertical.direction);
  assert(atProbe(contact,'force').y>0);
}
for(const width of [194,208])for(const area of [{left:248,top:6,right:1274,bottom:714},{left:6,top:385,right:384,bottom:838}]){
  const {left,right,top,bottom}=area;
  for(const x of [left,(left+right)/2,right])for(const y of [top,(top+bottom)/2,bottom]){
    const pos=probeLabelPosition(x,y,50,area,width,61);
    assert(pos.x>=left&&pos.x+width<=right);
    assert(pos.y>=top&&pos.y+61<=bottom);
    assert(pos.y+61<y-50||pos.y>y+50);
  }
  assert.equal(probeLabelPosition(left-1,top,50,area,width,61),null);
}
console.log('Checked component directions at the peak and both flanks, switch units and probe label placement.');
console.log('Verified field and force direction, magnitude, arrow length and near-zero behavior across the active cut.');
let worst=0;
for(let j=0;j<72;j++){
  const g=j%4===0?0:j%4===1?1.8:.9+.9*Math.cos(2.19*j);
  const drain=j%2?.2:0,body=j%3?0:-.6;
  const result=section.solve(g,drain,body);
  if(result)worst=Math.max(worst,result.iterations);
  for(const h of [0,.025,.12,.4,.8])for(let i=-35;i<=35;i++){
    const {psi,u,ex,ey}=at(i*dx,h);
    assert(Number.isFinite(psi+ex+ey+u)&&u>=-.31&&u<1.47);
  }
}
console.log('Verified the 2D solution, energy slopes, junction fields, bias extremes, symmetry and body response. Max sweeps',worst);
const background=mosTransport(switchingDevice,{automaticPairs:true});
background.advance(4.35);
assert(background.cycle&&background.tally.generated===1&&!background.pairFocused);
function assertUnmarked(mos){
  assert(!mos.electrons.some(e=>e.pairHighlight));
  assert(!mos.holes.some(h=>h.special&&h.event.focus));
}
function assertTrackedPair(mos){
  assert.equal(mos.electrons.filter(e=>e.pairHighlight).length,1);
  assert.equal(mos.holes.filter(h=>h.special&&h.event.focus).length,1);
}
assertUnmarked(background);
assert(background.generatePair()&&!background.cycle&&background.pairFocused);
assertTrackedPair(background);
background.advance(9);
assert(!background.pairFocused&&background.tally.tap>=1);
background.reset();
for(let i=0;i<800;i++){
  background.advance(.1);
  assertUnmarked(background);
  const t=background.tally;
  assert(background.electrons.length===2*background.carriersPerSide+t.supply-t.extracted+t.generated-t.recombined);
  assert(background.holes.length===initialHoles+t.generated-t.recombined-t.tap);
}
assert(background.cycle&&background.tally.generated>5&&background.tally.tap>0&&background.tally.recombined>0);
console.log('Verified manual-only tracking, background generation, recombination and P+ charge transfer over several cycles.');
// A manual generation site should respect the active region and both
// source and drain junctions. Every accepted pair has a second charge.
const picked=mosTransport();
for(const [x,y,target] of [[-3.5,-1.55,'source'],[3.5,-1.55,'drain'],[0,-3,'recombined'],[0,-.8,'surface']]){
  picked.reset();picked.setManual(1.2);
  assert(!picked.generatePair(true,{x:3.5,y:-.5}));
  assert(!picked.generatePair(true,{x:5,y:-.5}));
  assert(!picked.generatePair(true,{x:0,y:.02}));
  assert(picked.generatePair(true,{x,y}));
  picked.advance(1);assertTrackedPair(picked);
  picked.advance(9);
  assert.equal(picked.tally.generated,1);
  assert.equal(picked.tally[target],1);
  assert.equal(picked.tally.tap,target==='recombined'?0:1);
  assert(!picked.pairFocused);
}
picked.reset();
const observed=picked.electrons[0],beforeStep=observed.x;
picked.advance(dt*1.5);
assert(Math.abs(picked.viewPoint(observed).x-.5*(beforeStep+observed.x))<1e-9);
console.log('Verified four generation sites, return charge and slow-motion interpolation.');
