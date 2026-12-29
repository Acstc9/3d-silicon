// Run without a WebGL context. Check the same physics code as the export.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,'../models/pn-junction',f),'utf8');
const sandbox=vm.createContext({Math});
const model=vm.runInContext([read('../../engine/thermal.js'),read('../../engine/silicon.js'),read('motion.js'),'pnPhysics'].join('\n'),sandbox);
const {electrons,potential,field,edge,bounds}=model;
const close=(a,b,tol=1e-8)=>assert(Math.abs(a-b)<tol,a+' vs '+b);
close(field(-edge),0);close(field(edge),0);close(field(2*edge),0);
assert(field(0)<0);
for(let i=-200;i<=200;i++){
  const x=i*edge/100;
  close(potential(x)+potential(-x),24);
  close(field(x),field(-x));
  const dx=1e-6;
  close((potential(x+dx)-potential(x-dx))/(2*dx),field(x),2e-5);
}
{
  const cloud=electrons(),control=electrons();
  const initial=cloud.pos.slice();
  for(let i=0;i<120;i++)cloud.advance(1/60);
  for(let i=0;i<60;i++)control.advance(1/30);
  assert.deepEqual(cloud.pos,control.pos);
  assert.deepEqual(cloud.vel,control.vel);
  const paused=cloud.display.slice();cloud.advance(0);
  assert.deepEqual(cloud.display,paused);
  for(let i=0;i<cloud.pos.length;i+=3)assert(Math.abs(initial[i]-cloud.pos[i])>1e-7);
  const before=cloud.display.slice();cloud.advance(1/240);
  assert.notDeepEqual(cloud.display,before,'Quarter speed should interpolate');
  let n=0,fringe=0,central=0,meanV=0,peakStep=0,turns=0;
  const xPrev=cloud.pos.slice(),vPrev=cloud.vel.slice();
  for(let step=0;step<120*120;step++){
    cloud.advance(1/120);
    for(let k=0;k<cloud.pos.length;k++){
      assert(Math.abs(cloud.pos[k])<=bounds[k%3]);
      peakStep=Math.max(peakStep,Math.abs(cloud.pos[k]-xPrev[k]));
      xPrev[k]=cloud.pos[k];
      if(k%3)continue;
      const x=cloud.pos[k],v=cloud.vel[k];
      if(x<edge){fringe++;if(x<edge/2)central++;if(vPrev[k]<=0&&v>0)turns++;}
      vPrev[k]=v;meanV+=v;n++;
    }
  }
  assert(fringe/n>.015&&fringe/n<.11);
  assert(central/n<.004);
  assert(turns>5);
  assert(Math.abs(meanV/n)<.025);
  assert(peakStep<.05);
  console.log('Electrons','· mean vx', (meanV/n).toFixed(4),'· depletion fraction', (fringe/n).toFixed(3),'· central fraction',(central/n).toFixed(4));
}
console.log('Verified field, equilibrium statistics, particle continuity and timing.');

// The potential step, integral of the field and visible width must agree at
// every slider position. Dragging the control alone must not move any carrier.
const pop=model.population();
const initialPairs=pop.holes.filter(h=>h.b).length;
const profile=new Uint8Array(1024);
const frozenE=pop.e.display.slice(),frozenH=pop.holes.map(h=>h.b);
const vt=model.builtIn/24;
let previousWidth=Infinity;
for(let i=-60;i<=60;i++){
  const v=i/100;model.setBias(v);
  const w=model.edge,du=model.drop/vt;
  assert(w>0&&w<previousWidth);previousWidth=w;
  close(w*w,edge*edge*(1-v/model.builtIn));
  close(model.drop,model.builtIn-v);
  close(model.majority(0),Math.exp(-du/2));
  close(model.majority(w),1);close(model.majority(-w),1);
  close(model.majority(w/2),Math.exp(-du/8));
  assert.equal(Math.sign(model.packet),Math.sign(v));
  model.depletionProfile(profile);
  for(let k=0;k<profile.length;k++){
    const x=model.width*k/2/(profile.length-1);
    if(k)assert(profile[k]<=profile[k-1]&&profile[k-1]-profile[k]<=10);
    close(profile[k]/255,1-model.majority(-x),.5/255+1e-10);
  }
  close(potential(-w),du);close(potential(w),0);
  close(-field(0)*w,du);close(field(w),0);close(field(-w),0);
  for(const k of [-.93,-.3,.3,.93]){
    const x=w*k;
    close((potential(x+1e-6)-potential(x-1e-6))/2e-6,field(x),1e-5);
    assert(field(x)<0);close(field(x),field(-x));
  }
  const travel=pop.wireTravel;
  pop.advance(0);
  close(pop.wireTravel,travel);
}
assert.deepEqual(pop.e.display,frozenE);pop.holes.forEach((h,i)=>assert.equal(h.b,frozenH[i]));
close(model.relativeCurrent(0),0);
close(model.relativeCurrent(-.60),-1);
assert(model.relativeCurrent(.60)>1e10);
for(const v of [.01,.10,.30,.45,.60]){
  close(-model.relativeCurrent(v)/model.relativeCurrent(-v)/Math.exp(v/vt),1);
}
console.log('Verified the nonlinear concentration texture and signed ideal current over all 121 bias settings.');
model.setBias(7);close(model.bias,model.limit);
model.setBias(-7);close(model.bias,-model.limit);
assert.throws(()=>model.setBias(NaN));
model.setBias(0);

// All interior sites have four tetrahedral neighbors. Cropping the block
// clips only exterior bonds, including at corners. The graph crosses x=0.
const lattice=model.lattice();
const reached=new Set([lattice.atoms[0]]);
for(const a of reached){
  assert(a.links.length>=1&&a.links.length<=4);
  const arms=a.links.map(b=>{
    const p=b.a===a?b.b:b.a;
    reached.add(p);
    const d=[p.x-a.x,p.y-a.y,p.z-a.z];
    close(Math.hypot(...d),.54*Math.sqrt(3));
    return d;
  });
  for(let j=1;j<arms.length;j++)for(let k=0;k<j;k++){
    close(arms[j].reduce((s,v,t)=>s+v*arms[k][t],0),-.54*.54);
  }
  if(a.dopant){
    assert.equal(a.dopant,a.x<0?'B':'P');assert.equal(a.links.length,4);
  }
}
assert.equal(reached.size,lattice.atoms.length);
assert(lattice.atoms.some(a=>a.x===0&&a.links.some(b=>b.x<0)&&a.links.some(b=>b.x>0)));
for(const kind of ['B','P']){
  const sites=lattice.atoms.filter(a=>a.dopant===kind);
  assert.equal(sites.length,6);
  for(const upper of [false,true]){
    const row=sites.filter(a=>(a.y>0)===upper);
    assert.deepEqual(Array.from(row,a=>Math.floor(Math.abs(a.x)/(model.width/6))).sort(),[0,1,2]);
    assert(row.some(a=>Math.abs(a.x)<=edge));
  }
  close(sites.reduce((total,a)=>total+a.z,0),0);
}
console.log('Connected diamond lattice,',reached.size,'atoms,',lattice.bonds.length,'bonds.');

// Audit occupancy on the actual moving graph, frame by frame. During a hop
// two slots are vacant and exactly one valence electron is between them.
const slow=model.population();
const holeState=p=>p.holes.map(h=>[p.bonds.indexOf(h.b),h.b?.missing,p.bonds.indexOf(h.next?.to),h.f]);
const active=new Set();
function audit(){
  active.clear();
  let moving=0,occupied=0;
  for(const h of pop.holes){
    if(!h.b){assert(h.lock);continue;}
    occupied++;
    if(!h.lock&&h.age<model.contactTime){
      assert.equal(h.next,null);
      assert(h.b.x< -3);
    }
    assert(!active.has(h.b)&&h.b.missing>=0);active.add(h.b);
    if(!h.next)continue;
    const {to,side,via}=h.next;
    assert(to!==h.b&&via.links.includes(to)&&via.links.includes(h.b));
    assert(h.f>=0&&h.f<1);assert.equal(to.missing,side);
    assert(!active.has(to));active.add(to);moving++;
  }
  let empty=0;
  for(const b of pop.bonds)if(b.missing!==-1){empty++;assert(active.has(b));}
  assert.equal(empty-moving,occupied);
  for(const job of pop.captures){
    if(job.t<job.duration)assert.equal(job.b.slots[job.b.missing],job.target);
    else assert.equal(job.h.b,null);
  }
  const expected=initialPairs+pop.stats.generated-pop.stats.recombined-pop.stats.collected+pop.stats.refilled;
  assert.equal(occupied,expected);
  const other=pop.free.filter(c=>!c.lock).length+pop.sources.filter(s=>s.pair).length+
    pop.captures.filter(j=>j.t<j.duration).length+Number(Boolean(pop.collecting));
  assert.equal(other,expected,'electrons, vacancies and contact ledger must balance');
  for(const s of pop.sources){
    const states=Number(!!s.spare)+Number(!!s.pair)+Number(pop.collecting?.source===s)
      +pop.captures.filter(j=>j.source===s).length;
    assert.equal(states,1);
  }
}
let netE=false,netH=false,separated=false;
let lastSign=0;
function run(voltage,seconds){
  model.setBias(voltage);
  for(let frame=0;frame<seconds*120;frame++){
    const pair=pop.sources[1].pair;
    const before=pop.wireTravel,target=pop.wireTarget,filled=pop.stats.refilled;
    const collected=pop.stats.collected+Number(!!pop.collecting);
    pop.advance(1/120);
    audit();
    const sign=Math.sign(voltage);
    const injection=pop.stats.refilled-filled;
    const extraction=pop.stats.collected+Number(!!pop.collecting)-collected;
    if(injection)assert(sign===1&&injection===1);
    if(extraction)assert(sign===-1&&extraction===1);
    const oldTarget=lastSign===sign?target:before;
    close(pop.wireTarget,oldTarget+(injection+extraction)*model.packet);
    lastSign=sign;
    const step=pop.wireTravel-before;
    assert(step*sign>=-1e-10&&Math.abs(step)<.06);
    if(!sign||Math.abs(pop.wireTarget-before)<1e-10)close(step,0);
    if(frame%240===0){
      const x=pop.wireTravel,now=pop.time;
      pop.advance(0);close(x,pop.wireTravel);close(now,pop.time);
    }
    if(voltage>0){
      if(pop.free.some(c=>!c.lock&&pop.e.display[c.i*3]<-model.edge))netE=true;
      if(pop.holes.some(h=>!h.lock&&h.b.x>model.edge))netH=true;
    }
    // A separated pair joins the main cloud in the same integration step.
    if(voltage<0&&pair&&pair.sweep&&pair.t>=pair.release){
      const {c,h}=pair;
      if(pop.e.display[3*c.i]>.65*model.edge&&h.b.x<-.65*model.edge)separated=true;
    }
    if(frame%4===3)slow.advance(1/30);
  }
  close(pop.wireTravel,slow.wireTravel);close(pop.wireTarget,slow.wireTarget);
  assert.deepEqual(pop.e.pos,slow.e.pos);
  assert.deepEqual(pop.e.vel,slow.e.vel);
  assert.deepEqual(holeState(pop),holeState(slow));
  assert.deepEqual(pop.stats,slow.stats);
}
run(0,12);close(pop.wireTravel,0);
assert(pop.stats.hops>20&&pop.stats.generated>=2&&pop.stats.recombined>=1);
assert.equal(pop.stats.refilled,0);
run(.45,18);
assert(pop.stats.refilled>5&&pop.stats.recombined>5);
const mid=pop.wireTravel;
run(.60,35);assert(netE&&netH&&pop.stats.refilled>0);
const forward=pop.wireTravel;
assert(forward>0);
run(-.60,25);assert(separated&&pop.stats.collected>0);
const reverse=pop.wireTravel;
const fast=(forward-mid)/35,leak=(forward-reverse)/25;
assert(leak>.01&&fast>10*leak);
console.log('Displayed forward/reverse drift ratio at ±0.60 V:',(fast/leak).toFixed(1));
run(0,6);close(pop.wireTravel,reverse);
console.log('Verified fixed dopant coverage, wire drift, reversal, zero bias and pause.');
for(let i=0;i<100;i++)run(.60*Math.sin(i*.61),.1);
for(let i=0;i<12;i++){
  run(.45,2.1);run(-.6,3.4);run(0,.4);
}
run(-.6,6);run(0,2);
console.log('Verified bias sweep, occupancy, frame timing, transfer, injection, generation, collection and recombination.');

// Check the three reverse origins while the terminal exchange ledger is live.
// In particular, a neutral-region recombination cannot move a lead by itself.
model.setBias(0);
for(const choice of ['auto','p','n','junction']){
  const demo=model.population();
  demo.selectOrigin(choice);
  model.setBias(-.45);
  const routes=new Set(),received=new Set(),drift=new Set(),diffusion=new Set();
  let local=false,turn=false;
  for(let frame=0;frame<120*38;frame++){
    const last=demo.sources[1].pair;
    const x0=last?demo.e.display[3*last.c.i]:0;
    const target=demo.wireTarget;
    demo.advance(1/120);
    const pair=demo.sources[1].pair;
    if(pair){
      const {route,origin,c,h}=pair;
      if(choice!=='auto')assert.equal(route,choice);
      routes.add(route);
      if(route==='p')assert(origin.x< -model.edge);
      if(route==='n')assert(origin.x>model.edge);
      if(route==='junction')assert(Math.abs(origin.x)<model.edge);
      if(pair.t>=pair.release){
        const x=demo.e.display[3*c.i];
        if(route==='p'&&x< -model.edge){
          close(model.field(x),0);diffusion.add('p');
          if(x<x0&&last===pair&&!pair.returns)turn=true;
        }
        if(route==='n'&&h.b.x>model.edge){
          close(model.field(h.b.x),0);diffusion.add('n');
        }
        if(Math.abs(x)<model.edge&&route!=='n')drift.add(route);
        if(Math.abs(h.b.x)<model.edge&&route!=='p')drift.add(route);
      }
    }
    if(last&&!pair&&demo.collecting){
      received.add(last.route);
      assert.equal(last.route,demo.collecting.route);
      close(demo.wireTarget-target,model.packet);
      assert(demo.e.display[3*last.c.i]>model.edge&&last.h.b.x<0);
    }else{
      close(demo.wireTarget,target);
      if(last&&!pair&&last.route==='p'&&last.returns){
        const job=demo.captures.find(j=>j.source===demo.sources[1]);
        assert(job&&job.from.x< -model.edge&&job.target.x< -model.edge);local=true;
      }
    }
  }
  for(const route of choice==='auto'?['p','n','junction']:[choice]){
    assert(routes.has(route)&&received.has(route)&&drift.has(route));
    if(route!=='junction')assert(diffusion.has(route));
    if(route==='p')assert(local&&turn);
  }
  model.setBias(0);
}
console.log('Verified minority diffusion on both sides, depletion generation, field collection and local recombination.');

// A seek must reproduce a frame without advancing the hidden bias simulation.
{
  const p=model.population(),film=model.formation(p);
  const initial=film.sample(0),end=film.sample(film.duration);
  close(initial.growth,0);close(initial.drop,0);close(initial.doping,0);
  assert(!initial.pairs.length&&!initial.missing.size);
  assert.equal(film.sample(4.8).pairs.length,6);
  assert.equal(end.pairs.length,4);
  assert.equal(end.ionization.size,12);
  assert(Array.from(end.ionization.values()).every(v=>v===1));
  close(end.half,model.edge);close(end.drop,model.builtIn);
  const a=new Uint8Array(1024),b=new Uint8Array(1024);
  model.depletionProfile(a);
  model.depletionProfile(b,end.half,24*end.growth**2);assert.deepEqual(a,b);
  model.depletionProfile(b,initial.half,0);assert(b.every(v=>v===0));
  model.setBias(-.45);
  const before=p.e.display.slice(),saved=film.sample(6.85);
  const states=new Set(),events=new Set(),positions=new Map();
  let growth=0;
  for(let i=0;i<=120*26;i++){
    const f=film.sample(i/120);
    states.add(f.stage);
    assert(f.growth>=growth&&f.growth<=1);growth=f.growth;
    close(f.drop,model.builtIn*(f.half/edge)**2);
    const occupied=new Set();
    for(const {p:point,a,h,tracked} of f.pairs){
      assert.equal(f.missing.get(h.b),h.side);assert(!occupied.has(h.b));occupied.add(h.b);
      if(h.next){
        assert(h.b.nb.includes(h.next)&&h.f>=0&&h.f<=1);
        assert(!occupied.has(h.next.to));occupied.add(h.next.to);
        assert.equal(f.missing.get(h.next.to),h.next.side);
      }
      const xyz=[point.x,point.y,point.z];
      xyz.forEach((coordinate,k)=>assert(Math.abs(coordinate)<=bounds[k]));
      const prior=positions.get(a);
      if(prior)assert(Math.hypot(...xyz.map((x,k)=>x-prior[k]))<.05);
      positions.set(a,xyz);
      if(tracked==='electron'&&point.x<0)events.add('electron in P');
      if(tracked==='hole'&&h.b.x>0)events.add('hole in N');
    }
    assert.equal(occupied.size,f.missing.size);
    for(const w of f.waves)if(w.heat)events.add(w.origin.x<0?'capture in P':'capture in N');
  }
  assert.equal(states.size,5);assert.equal(events.size,4);
  assert.deepEqual(saved,film.sample(6.85));
  assert.notDeepEqual(end.pairs[0].p,film.sample(film.duration+.4).pairs[0].p);
  close(model.bias,-.45);close(p.time,0);assert.deepEqual(p.e.display,before);
  assert(p.bonds.every(k=>k.missing===-1||p.holes.some(h=>h.b===k)));
  model.setBias(0);
}
console.log('Verified reversible formation, bonded vacancies, two crossings, recombination, equilibrium and independent playback.');
