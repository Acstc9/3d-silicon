'use strict';
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const {guardSimulation,guardGeometry:g,guardWalk,guardJourney,guardPosition,guardBands}=
  vm.compileFunction([read('engine/silicon.js'),read('models/guard-ring/motion.js'),
    'return {guardSimulation,guardGeometry,guardWalk,guardJourney,guardPosition,guardBands}'].join('\n;\n'))();
const near=(a,b,eps=1e-8)=>assert(Math.abs(a-b)<=eps,`${a} vs ${b}`);
const sim=guardSimulation(),{sections,sample,network}=sim;
for(const s of sections){
  const f=s.flux;
  near(f.mos,f.source+f.drain);
  near(f.well+f.mos+f.bulk,1);
  near(f.ring+f.remote,f.bulk);
  assert.equal(f.well>0,s.mode>=2);
  assert.equal(f.ring>0,s.mode===1||s.mode===2);
  assert(Math.max(...s.excess)*s.density*.6/g.acceptors<.07);
  near(s.sample(0),0);
  if(s.mode===3){
    near(s.sample(.6),0);near(f.mos,0);near(f.ring,0);near(f.remote,f.bulk);
  }else assert(s.sample(.6)<s.sample(.5)&&s.sample(.5)<0);
  const {adj,loss,excess,kappa,tap}=s;
  for(const i of s.nodes){
    assert(excess[i]>=0&&loss[i]>=0);
    let e=kappa*excess[i],h=tap[i]?loss[i]:0;
    for(let k=i*4;k<i*4+4;k++){
      const j=adj[k];
      e+=excess[i]-(j<0?0:excess[j]);
      if(j>=0)h+=loss[i]-loss[j];
    }
    near(e,s.injection.includes(i)?1/s.injection.length:0,1e-10);
    near(h,kappa*excess[i],1e-10);
  }
  const n=12000,counts={source:0,drain:0,well:0,bulk:0};
  for(let id=1;id<=n;id++)counts[guardWalk(s,id,false).fate]++;
  for(const [name,total] of Object.entries(counts))near(total/n,f[name],.018);
  // A path may enter an absorbing region only after its first passage.
  for(let id=1;id<=250;id++){
    const j=guardJourney(s,id,network);
    for(let k=1;k<j.pts.length;k++){
      const a=j.pts[k-1],b=j.pts[k];
      assert(a.t<b.t);
      if(!j.hole&&b.t>j.hit)break;
      if(s.mode>=2)for(let q=0;q<=12;q++){
        const p=guardPosition(j,a.t+(b.t-a.t)*q/12);
        assert(!s.wellAt(p.x,-p.y));
      }
    }
    assert.equal(!!j.hole,j.fate==='bulk');
    if(!j.hole)continue;
    const {hops,region,point}=j.hole;
    const [a,b]=[...guardBands(g.p),g.remote][region];
    if(!s.mode||s.mode===3)assert.equal(region,2);
    assert(hops[0].b.x>a&&hops[0].b.x<b);
    for(const [k,h] of hops.entries()){
      if(h.next){
        assert(h.b.nb.includes(h.next));
        assert(h.next.to===hops[k+1].b&&h.next.side===hops[k+1].side);
      }else assert.equal(k,hops.length-1);
    }
    assert.equal(hops.at(-1).b.slots[hops.at(-1).side],point);
    const end=guardPosition(j,j.duration);
    for(const dim of ['x','y','z'])near(end[dim],point[dim]);
  }
}
assert.deepEqual(sections.map(s=>s.sample(.5).toFixed(2)),['-3.47','-0.57','-0.27','0.00']);
assert.deepEqual(sections.map(s=>(100*s.flux.mos).toFixed(1)),['37.6','37.6','1.5','0.0']);
assert.deepEqual(sample.map(j=>j.fate),['source','source','well','well']);
assert.deepEqual(sample[0].pts,sample[1].pts);
const prefix=sample[2].pts.filter(p=>p.t<sample[2].hit);
assert.deepEqual(sample[0].pts.slice(0,prefix.length),prefix);
sim.setLesson('collection');
for(const s of sections){
  sim.setMode(s.mode);
  assert.equal(sim.time,0);
  const view=sim.frame();
  assert.equal(view.electrons.length,1);
  assert(view.electrons[0].tracked);
  assert.deepEqual(view.electrons[0].p,sample[0].pts[0]);
  sim.advance(sample[s.mode].duration/.48+.3);
  assert.equal(sim.frame().electrons.length,0);
  assert(sim.frame().stage.includes(s.mode>=2?'N-well':'source'));
}
// Match the same walk up to the last neutral site under the buried collector.
const {below,capture}=sim;
assert.deepEqual(below.map(j=>j.fate),['source','source','source','well']);
assert(below[3].deep);
const shared=below[3].pts.filter(p=>p.t<=below[3].hit);
assert(shared.at(-1).y< -g.deep[2]);
for(const j of below.slice(0,3))assert.deepEqual(j.pts.slice(0,shared.length),shared);
sim.setLesson('below');
const replaySpan=sim.span;
for(const s of sections){
  sim.setMode(s.mode);
  sim.seek(sim.meeting);
  near(sim.span,replaySpan);
  assert.equal(sim.frame().stage,'Below the NMOS');
  assert.deepEqual(sim.frame().electrons[0].p,guardPosition(below[3],below[3].hit));
  sim.seek(sim.span-.1);
  assert(sim.frame().stage.includes(s.mode===3?'deep N-well':'source'));
}
sim.setBodyBias(-.30);
near(sim.bodyVoltage,-.30);near(sim.section.sample(sim.drive),0);
sim.setMode(2);near(sim.bodyBias,0);near(sim.bodyVoltage,sections[2].sample(.5)/1000);
sim.setMode(3);near(sim.bodyBias,-.30);
sim.setBodyBias(0);near(sim.bodyVoltage,0);
assert.throws(()=>sim.setBodyBias(1.8));
for(const s of sections){
  // The map probes and original fixed probe use the same neutral-region mesh.
  for(const i of s.nodes){
    near(s.sampleAt(s.xOf(i),s.hOf(i),.5),s.potential(i,.5));
    let balance=s.kappa*s.excess[i];
    for(let face=0;face<4;face++)balance+=s.holeFace(i,face);
    near(balance,0,1e-10);
  }
  for(const x of [-6.6,2.2,8.4])for(let n=9;n<=55;n++){
    const h=n/10;
    if(s.mode===3&&x===g.cx&&h>=2.2&&h<=3.8){
      assert.equal(s.sampleAt(x,h,.6),null);continue;
    }
    near(s.sampleAt(x,h,0),0);
    if(s.mode===3&&x===g.cx&&h<2.2){near(s.sampleAt(x,h,.6),0);continue;}
    assert(s.sampleAt(x,h,.6)<0&&s.sampleAt(x,h,.6)>-9);
  }
  if(s.mode>=2)assert.equal(s.sampleAt(-2.2,1,.5),null);
  assert(s.lines.length>=3);
  for(const line of s.lines){
    const start=line[0];
    assert(s.tap[s.index(start.x,start.h)]>0);
    assert(start.vh>0);
    for(const p of line){
      assert(!s.wellAt(p.x,p.h));
      const v=s.holeFlow(p.x,p.h);
      assert(p.vx*v.x+p.vh*v.h>0);
      near(p.vx**2+p.vh**2,1);
    }
  }
  const j=capture[s.mode],hole=j.hole;
  assert.equal(hole.point,capture[0].hole.point);
  const nearby=s.mode===1||s.mode===2;
  assert.equal(hole.region,nearby?0:2);
  assert(nearby?hole.hops.length<20:hole.hops.some(k=>Math.abs(k.b.x-g.cx)<.2&&k.b.y< -4));
  sim.setMode(s.mode);
  for(const lesson of ['supply','recombination']){
    sim.setLesson(lesson);
    const first=sim.frame();
    if(lesson==='supply'){
      assert.equal(first.holes.length,1);
      assert(first.holes[0].tracked);
      near(first.holes[0].entry.x,nearby?-.4:8.4);
      near(first.holes[0].entry.y,-.1);
    }
    const freeze=sim.meeting;
    sim.seek(freeze-.31);
    const approach=sim.frame();
    assert.equal(approach.waves.length,0);
    assert.equal(approach.electrons[0].size,1);
    assert.notDeepEqual(approach.electrons[0].p,hole.point);
    sim.seek(freeze);
    const contact=sim.frame();
    assert.equal(contact.holes.length,1);
    assert.equal(contact.electrons.length,1);
    assert.equal(contact.waves.length,0);
    const [h]=contact.holes,[e]=contact.electrons;
    assert.equal(e.p,h.b.slots[h.side]);
    assert.equal(e.size,1);
    assert(h.radius>1);
    sim.advance(0);assert.deepEqual(sim.frame(),contact);
    sim.advance(.13);
    const after=sim.frame();
    assert.equal(after.holes.length+after.electrons.length,0);
    assert.equal(after.waves.length,1);
    assert.equal(after.waves[0].origin,e.p);
    assert.equal(after.fills[0].b,h.b);
    assert.equal(after.fills[0].side,h.side);
    sim.seek(0);assert.deepEqual(sim.frame(),first);
    near(sim.section.sample(.5),s.sampleAt(...g.probe,.5));
  }
}
const isolated=sections[3];
assert.deepEqual([1.3,3.3,4.5].map(h=>isolated.sampleAt(g.cx,h,.5)?.toFixed(2)??null),['0.00',null,'-3.01']);
assert.equal(isolated.sampleAt(-6.6,1.3,.5).toFixed(2),'-5.92');
const plain=sections[0];
assert.deepEqual([.9,1.3,4.5].map(y=>plain.sampleAt(8.4,y,.5).toFixed(2)),['-0.41','-0.87','-2.01']);
assert.deepEqual([-6.6,2.2,8.4].map(x=>plain.sampleAt(x,1.3,.5).toFixed(2)),['-6.66','-3.47','-0.87']);
assert(plain.holeFlow(8.4,.91).h>0);
assert(plain.holeFlow(2.2,1.3).x<0);
sim.setLesson('voltage');
sim.setDrive(0);sim.advance(2);near(sim.time,0);
assert.equal(sim.lesson,'voltage');
sim.setLesson('recombination');
assert(!sim.focus);
assert.deepEqual(sim.frame(),{holes:[],electrons:[],waves:[],fills:[],stage:''});

// Every pulse in the stream has a preceding full-size blue sphere
// inside its own vacancy on the same occupied bond.
for(const s of sections){
  sim.reset();sim.setMode(s.mode);sim.setDrive(.6);
  const seen=new Set(),finished=new Set();
  let pulses=0;
  for(let i=0;i<1750;i++){
    sim.advance(.023);
    const frame=sim.frame(true),used=new Set();
    for(const h of frame.holes){
      assert(h.f>=0&&h.f<=1);
      for(const b of h.next?[h.b,h.next.to]:[h.b]){
        assert(!used.has(b),'Two holes used the same bond');used.add(b);
      }
    }
    for(const e of frame.electrons){
      if(e.target&&e.lock===1){
        assert.equal(e.size,1);
        assert(frame.holes.some(k=>k.b.slots[k.side]===e.p));
        seen.add(e.p);finished.delete(e.p);
      }
    }
    for(const w of frame.waves){
      assert(seen.has(w.origin));
      if(!finished.has(w.origin)){finished.add(w.origin);pulses++;}
    }
    if(i%40===0){sim.advance(0);assert.deepEqual(sim.frame(true),frame);}
  }
  assert(pulses>6);
}
sim.reset();
assert(sim.drive===.5&&sim.time===0&&sim.mode===2&&!sim.focus);
console.log('Verified 48,000 walks, deep-well collection, isolated body bias, spatial voltage samples, hole currents, contact and recombination timing.');
