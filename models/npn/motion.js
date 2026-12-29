'use strict';
// One measured DC solution per terminal bias. Signed values are essential at
// small VCE, even with a positive VBE. Both currents use the same axes.
function npnDC(table){
  const {ic,ib,vce}=table;
  const vbe=Array.from({length:161},(_,i)=>i/200);
  const clamp=(x,lo,hi)=>Math.min(hi,Math.max(x,lo));
  function stencil(axis,x){
    x=clamp(x,axis[0],axis.at(-1));
    let lo=0,hi=axis.length-1;
    while(hi-lo>1){
      const m=(lo+hi)>>1;
      if(axis[m]>x)hi=m;else lo=m;
    }
    if(x===axis[lo])return [lo,[1],0];
    if(x===axis[hi])return [hi,[1],0];
    const count=axis===vce&&x<=.18?8:6;
    const start=clamp(lo-count/2+1,0,axis.length-count);
    const weights=[];
    for(let i=start;i<start+count;i++){
      let w=1;
      for(let j=start;j<start+count;j++)if(i!==j)w*=(x-axis[j])/(axis[i]-axis[j]);
      weights.push(w);
    }
    return [start,weights,lo-start];
  }
  function interpolate([start,w,j],val){
    if(w.length===1)return val(start);
    const y=w.map((_,i)=>val(i+start)),a=y[j],b=y[j+1];
    // Log interpolation for steep exponential branches. Interpolate signed
    // current near a zero, then bound between the adjacent samples.
    const sign=Math.sign(a);
    const log=w.length===6 && sign!==0 && y.every(v=>v*sign>0);
    let result=0;
    for(let i=0;i<w.length;i++)result+=w[i]*(log?Math.log(sign*y[i]):y[i]);
    return clamp(log?sign*Math.exp(result):result,Math.min(a,b),Math.max(a,b));
  }
  return function measure(be,ce){
    const u=stencil(vbe,be),v=stencil(vce,ce);
    const read=field=>interpolate(v,r=>interpolate(u,c=>field[r*161+c]));
    const c=read(ic),b=read(ib);
    return {be,ce,bc:+(be-ce).toFixed(6),ic:c,ib:b,ie:c+b};
  };
}

// Mask dimensions in micrometers, centered on the emitter. Below the
// surface these are display coordinates. The layout has no depth profile.
const npnSecondsPerUnit=16;
const npnSection={emitter:.92,base:3.14,deep:6.26,side:4.62,floor:7.64,sti:.35};
const npnClip=(n,lo=0,hi=1)=>Math.max(lo,Math.min(hi,n));
function npnRegion(x,depth,z=0){
  const r=Math.max(Math.abs(x),Math.abs(z)),s=npnSection;
  if(depth<0||depth>s.floor||r>10)return 'outside';
  if(depth<s.emitter){
    if(r<=2.5)return 'emitter';
    if(r>=3.5&&r<=4.5)return 'baseTap';
    if(r>=6.5&&r<=8.5)return 'collectorTap';
    if(depth<s.sti)return 'sti';
  }
  if(r<5.5&&depth<s.base)return 'base';
  if((r<=7.5&&depth<s.deep)||(r>=5.5&&depth<s.side))return 'collector';
  return 'substrate';
}
function npnBias(point,ref){
  // Relative widths of two abrupt junctions. Forward injection limits the
  // range where the depletion approximation is useful.
  const width=(junction,v0,scale)=>scale*Math.sqrt(Math.max(.06,1-junction/v0));
  const beWidth=width(point.be,.91,.80),bcWidth=width(point.bc,.84,.92);
  // Resolve the terminal currents into an illustrative two-way exchange.
  // Spectre constrains the net current, not the microscopic split of IB.
  const ib=Math.max(0,point.ib),beLoss=Math.min(ib,Math.max(0,ref.ib));
  const bcLoss=ib-beLoss;
  const net=point.ic+bcLoss;
  const common=Math.max(0,ref.ic)*Math.exp(-point.ce/.02569258);
  const forward=common+Math.max(0,net),reverse=common+Math.max(0,-net);
  const scale=i=>i<1e-12?0:npnClip(Math.log1p(i/1e-9)/Math.log1p(160e-6/1e-9));
  return {...point,beWidth,bcWidth,forward,reverse,beLoss,bcLoss,
    plus:scale(forward),minus:scale(reverse),replenish:scale(beLoss),back:scale(bcLoss)};
}

// Continuous trajectories connecting physical emitter and collector contacts.
// Use piecewise cubic interpolation so the change of direction is continuous.
function npnRoute(reverse,rnd,side,central=false){
  // Contacts on both side rails and on the positive-Z crossbar. The
  // negative-Z edge has active silicon but no crossbar or contact row.
  const crossbar=rnd()<.35&&!central;
  if(crossbar)side=1;
  const start=side*(.25+.5*Math.floor(rnd()*4)),z=central?-1.75+.5*Math.floor(rnd()*3):-2.25+.5*Math.floor(rnd()*10);
  const dest=central?-2.25+.5*Math.floor(rnd()*4):crossbar?-6.25+.5*Math.floor(rnd()*26):-7.25+.5*Math.floor(rnd()*30);
  const a=side*(.68+1.48*rnd()),b=side*(.3+1.92*rnd());
  const depth=-4.18-rnd()*1.14;
  const path=[
    [0,start,0,z],[.085,start,-.55,z],[.14,start,-1.08,z],
    [.24,a,-1.68,z],[.35,b,-2.35,z],[.42,b,-2.91,z],
    [.49,b+.17*side,-3.81,z],[.59,3.62*side,depth,z],
    [.70,6.37*side,-4.03,z+.52*(dest-z)],[.81,7.40*side,-2.86,dest],
    [.955,7.5*side,-.55,dest],[1,7.5*side,0,dest]
  ];
  if(reverse){path.reverse();for(const slot of path)slot[0]=1-slot[0];}
  const phase=rnd()*10,phase2=rnd()*10;
  return function position(t){
    t=npnClip(t);
    let i=0;
    while(i<path.length-2&&t>path[i+1][0])i++;
    const left=path[Math.max(0,i-1)],u=path[i],v=path[i+1],right=path[Math.min(path.length-1,i+2)];
    const h=v[0]-u[0],s=(t-u[0])/h,q=s*s*(3-2*s);
    function axis(j){
      const m=h*(v[j]-left[j])/(v[0]-left[0]),n=h*(right[j]-u[j])/(right[0]-u[0]);
      return (1-q)*u[j]+q*v[j]+s*(1-s)*(m*(1-s)-s*n);
    }
    const f=reverse?1-t:t;
    const base=npnClip((f-.12)*16)*npnClip((.43-f)*16);
    const motion=npnClip(Math.min(t,1-t)*12);
    const jiggle=p=>.63*Math.sin(58*t+p)+.37*Math.sin(112*t+1.3*p);
    const x=axis(1)+motion*(.16+.16*base)*jiggle(phase);
    const y=axis(2)+motion*(.08+.20*base)*jiggle(phase2);
    const w=axis(3)+motion*.11*jiggle(phase2+1);
    return crossbar?{x:w,y,z:x}:{x,y,z:w};
  };
}

function npnTransport(table){
  const measure=npnDC(table);
  let bias,seed=3418892,clockTime=0,serial=0,tag=null,watch='',hold=0;
  function random(){
    seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;
    return ((seed>>>0)+.5)/4294967296;
  }
  function setBias(be,ce){
    bias=npnBias(measure(be,ce),measure(be,1));
    return bias;
  }
  setBias(.750,1);
  const {atoms,bonds}=diamondLattice({pitch:.238,ix:[-41,41],iy:[-31,0],iz:[-41,42],
    offset:[0,-.135,-.135],inside:a=>!['sti','outside'].includes(npnRegion(a.x,-a.y,a.z))});
  const sq=(p,x,y,z)=>(p.x-x)**2+(p.y-y)**2+(p.z-z)**2;
  function nearest(set,x,y,z,allow=()=>true){
    let hit,d=Infinity;
    for(const a of set){
      const q=sq(a,x,y,z);
      if(q<d&&allow(a)){d=q;hit=a;}
    }
    return hit;
  }
  // Take the nearest lattice site to the center of each regular volume
  // element. The ring implants and substrate have different spacings.
  const ions=new Map();
  for(const a of atoms){
    if(a.links.length<4)continue;
    const kind=npnRegion(a.x,-a.y,a.z);
    const pitch=kind==='emitter'||kind.endsWith('Tap')?.91:kind==='substrate'?3.6:2.45;
    const cell=[a.x,a.y,a.z].map(v=>Math.floor(v/pitch));
    const key=kind+cell.join('/');
    const d=sq(a,...cell.map(n=>(n+.5)*pitch));
    if(!ions.has(key)||d<ions.get(key).d)ions.set(key,{a,kind,d});
  }
  for(const {a,kind} of ions.values())a.dopant=['base','baseTap','substrate'].includes(kind)?'B':'P';

  // Plan disjoint chains of neighboring bonds from a P+ terminal to each
  // exchange site. One moving vacancy and one opposite electron per hop.
  const reserved=new Set(),lanes=[];
  function neutral(b,region){
    if(reserved.has(b)||npnRegion(b.x,-b.y,b.z)!==region)return false;
    if(region!=='base')return true;
    // Keep the background majority population outside the widest displayed
    // space-charge bands. Directed carriers can cross both junctions.
    const r=Math.max(Math.abs(b.x),Math.abs(b.z));
    return r<4.96&&b.y>-2.60&&(r>3.18||b.y< -1.68);
  }
  function addLane(kind,sign,endX,endY,z,crossbar=false){
    const axis=b=>crossbar?b.z:b.x,across=b=>crossbar?b.x:b.z;
    const allow=b=>!reserved.has(b)&&sign*axis(b)>.05&&b.y>=-4&&Math.abs(across(b)-z)<.67;
    const point=(x,h)=>nearest(bonds,crossbar?z:sign*x,-h,crossbar?sign*x:z,allow);
    const source=point(4,.2),goal=point(endX,endY);
    const parent=new Map([[source,null]]),queue=[source];
    for(let p=0;p<queue.length&&!parent.has(goal);p++){
      const u=queue[p];
      for(const link of u.nb){
        if(!allow(link.to)||parent.has(link.to))continue;
        parent.set(link.to,u);queue.push(link.to);
      }
    }
    if(!parent.has(goal))throw Error('Missing base connection to '+kind);
    const chain=[];
    for(let b=goal;b;b=parent.get(b)){chain.unshift(b);reserved.add(b);}
    if(kind==='generation')chain.reverse();
    lanes.push({kind,sign,chain,crossbar,z,time:-.4-random()*.5,duration:.96+.2*random(),h:null,phase:'idle'});
  }
  for(const s of [-1,1]){
    addLane('recombination',s,1.35,2.05,-.33);
    addLane('emitter',s,2,.55,-1.32);
    addLane('collector',s,6.14,1.52,-1.28);
  }
  addLane('generation',-1,4.05,3.18,-.8);
  for(const s of [-1,1]){
    addLane('recombination',s,1.35,2.05,1.25);
    addLane('collector',s,6.14,1.52,3.25);
    addLane('emitter',1,2,.55,s*1.75,true);
  }
  const waves=[],thermalHoles=[],packets=[];
  function occupy(b,side=0){
    b.missing=side;
    return {b,side,next:null,f:0};
  }
  function release(h){
    h.b.missing=-1;
    if(h.next)h.next.to.missing=-1;
  }
  function move(h,link){
    h.next=link;
    h.next.to.missing=link.side;
    h.f=0;
  }
  function land(h){
    h.b.missing=-1;h.b=h.next.to;h.side=h.next.side;h.next=null;h.f=0;
  }
  for(const [region,count] of [['base',49],['baseTap',34],['substrate',55]]){
    const pool=bonds.filter(b=>neutral(b,region));
    pool.sort((a,b)=>a.x-b.x);
    for(let i=0;i<count&&pool.length;i++){
      const j=Math.min(pool.length-1,Math.floor((i+.25+.5*random())*pool.length/count)),b=pool[j];
      thermalHoles.push({...occupy(b,i%2),region,wait:.05+.33*random()});
    }
  }
  function moveBath(dt){
    for(const h of thermalHoles){
      if(h.next){
        h.f+=dt/.15;
        if(h.f>=1){land(h);h.wait=.15+random()*.5;}
      }else if((h.wait-=dt)<=0){
        const available=h.b.nb.filter(({to:b})=>b.missing<0&&neutral(b,h.region));
        if(available.length)move(h,available[Math.floor(random()*available.length)]);
        else h.wait=.04;
      }
    }
  }
  // Mobile majority carriers in neutral N material use the same stochastic
  // bath as the other devices. Moving packets below show the directed flux.
  const baths=[];
  function bath(count,x,y,z,w,h,d){
    const gas=thermalEnsemble({count,bounds:[w,h,d],sigma:1.6,correlation:.085,seed:Math.floor(1e8*random()),energy:()=>0,force:()=>0});
    baths.push({gas,x,y,z});
  }
  bath(36,0,-.43,0,2.30,.26,2.30);
  bath(41,0,-5.02,0,6.31,.68,6.31);
  for(const sign of [-1,1]){
    bath(16,sign*7.5,-.45,0,.86,.29,8.35);
    bath(12,0,-.45,sign*7.5,6.45,.29,.86);
    bath(19,sign*7.9,-2.69,0,1.28,1.45,9.33);
    bath(13,0,-2.69,sign*7.9,6.38,1.45,1.28);
  }
  function spawn(reverse,initial=0){
    const side=(serial++&1)?1:-1;
    // Stratify the samples so the middle cut regularly shows a whole path.
    const p={reverse,f:initial,duration:1.81+.46*random(),path:npnRoute(reverse,random,side,serial%4===1)};
    packets.push(p);return p;
  }
  for(let i=0;i<18;i++)spawn(false,(i+random())/18);
  const emitted=[0,0];
  function flow(dt){
    for(let i=0;i<2;i++){
      emitted[i]+=dt*11*(i?bias.minus:bias.plus);
      if(emitted[i]>=1){emitted[i]-=1;spawn(!!i);}
    }
    for(let i=packets.length-1;i>=0;i--){
      const p=packets[i];p.f+=dt/p.duration;
      if(p.f>=1){
        if(tag===p){watch=p.reverse?'Emitter contact':'Collector contact';tag=null;hold=.5;}
        packets.splice(i,1);
      }
    }
  }
  function drive(kind){
    if(kind==='generation')return bias.bc<-.03?.45:0;
    return kind==='collector'?bias.back:bias.replenish;
  }
  function laneStep(l,dt){
    const gen=l.kind==='generation',chain=l.chain,driveNow=drive(l.kind);
    if(l.phase==='idle'){
      l.time+=dt*driveNow;
      if(l.time<0||!driveNow)return;
      l.phase=gen?'create':'transfer';l.time=0;l.index=0;
      if(gen){
        waves.push({t:0,heat:false,origin:chain[0].slots[0],b:chain[0]});
      }else l.h=occupy(chain[0]);
    }
    l.time+=dt;
    if(l.phase==='create'){
      if(l.time<.19)return;
      l.h=occupy(chain[0]);l.phase='transfer';l.time=0;
    }
    if(l.phase==='transfer'){
      const progress=npnClip(l.time/l.duration)*(chain.length-1);
      while(l.index<Math.floor(progress)){
        if(!l.h.next)move(l.h,l.h.b.nb.find(e=>e.to===chain[l.index+1]));
        land(l.h);l.index++;
      }
      if(l.index<chain.length-1){
        if(!l.h.next)move(l.h,l.h.b.nb.find(e=>e.to===chain[l.index+1]));
        l.h.f=progress-l.index;return;
      }
      l.phase='overlap';l.time=0;
    }
    if(l.phase==='overlap'&&l.time>(gen?.02:.128)){
      const h=l.h;
      if(!gen)waves.push({heat:true,t:0,origin:h.b.slots[h.side],b:h.b});
      release(h);l.h=null;l.phase='idle';
      l.time=-(gen?1.15:l.kind==='recombination'?.6:1.08)*(.8+.4*random());
    }
  }
  // In a recombination event the blue carrier reaches the *same* lattice
  // slot as the vacancy, remains there, then both yield to a gold wave.
  function eventElectron(l){
    if(!l.h)return;
    const gen=l.kind==='generation',s=l.sign;
    const goal=l.chain[0].slots[0];
    if(!gen&&l.phase==='overlap')return l.h.b.slots[l.h.side];
    const t=l.phase==='overlap'?1:npnClip(l.time/l.duration);
    if(gen){
      // The generated electron separates into the deep N-well.
      const q=npnClip(t*1.21);
      if(q===1)return;
      const p=npnClip(q*2),k=npnClip((q-.36)/.64);
      return {x:goal.x+(-7.5-goal.x)*p*p*(3-2*p),y:goal.y*(1-k)-1.2*Math.sin(Math.PI*p),z:goal.z+(-.25-goal.z)*q};
    }
    const f=npnClip((t-.34)/.66);
    if(f<=0)return;
    // The side of the last slot is fixed by the shared atom on the last hop.
    const last=l.chain.at(-2).nb.find(e=>e.to===l.chain.at(-1)),end=last.to.slots[last.side];
    const start=l.kind==='collector'?7.5:l.kind==='emitter'?2.25:1.25;
    const jitter=Math.sin(Math.PI*f);
    const u=npnClip(Math.floor(l.z*2)*.5+.25,-2.25,2.25);
    return {x:(l.crossbar?u:s*start)*(1-f)+end.x*f+.11*jitter*Math.sin(18*f),
      y:end.y*f+.11*jitter*Math.cos(23*f),z:(l.crossbar?s*start:u)*(1-f)+end.z*f};
  }
  function canTrack(p,plane){
    return p.path(p.f+clock.remainder/p.duration).z<=plane;
  }
  function track(plane=Infinity){
    // Prefer a path that will remain in the retained material through collection.
    let best=null,rank=Infinity;
    for(const p of packets){
      if(!canTrack(p,plane))continue;
      let score=p.f;
      for(let j=1;j<=40;j++)if(p.path(p.f+(1-p.f)*j/40).z>plane){score++;break;}
      if(score<rank){rank=score;best=p;}
    }
    if(best){tag=best;hold=0;return true;}
    return false;
  }
  function status(){
    if(!tag)return hold>0?watch:'';
    const p=tag.path(tag.f),depth=-p.y,r=Math.max(Math.abs(p.x),Math.abs(p.z));
    const eb=Math.max(depth-npnSection.emitter,r-2.5);
    const bc=Math.max(depth-npnSection.base,r-5.5);
    if(eb<-.18*bias.beWidth)return tag.reverse?'Inside the emitter':'Emitter injection';
    if(eb<.95*bias.beWidth)return 'Emitter–base junction';
    if(bc<-.34*bias.bcWidth)return 'Base diffusion';
    if(bc<.83*bias.bcWidth)return 'Base–collector junction';
    if(depth>npnSection.base&&r<7.5)return 'Deep N-well';
    return tag.reverse?'Collector injection':'N-well to contact';
  }
  const clock=thermalClock(1/240,dt=>{
    clockTime+=dt;hold-=dt;
    for(let i=waves.length-1;i>=0;i--){
      const w=waves[i];w.t+=dt*3.6;
      if(w.t>(w.heat?1.05:.86))waves.splice(i,1);
    }
    flow(dt);moveBath(dt);
    for(const lane of lanes)laneStep(lane,dt);
  },dt=>{for(const {gas} of baths)gas.advance(dt);});
  function draw(gfx,camera,state,active){
    gfx.begin(camera,state,active,waves);
    for(const {gas,x,y,z} of baths){
      const pos=gas.display;
      for(let i=0;i<pos.length;i+=3)gfx.mobile({x:x+pos[i],y:y+pos[i+1],z:z+pos[i+2]});
    }
    for(const p of packets){
      const xyz=p.path(p.f+clock.remainder/p.duration);
      gfx.mobile(xyz);if(tag===p)gfx.track(xyz);
    }
    for(const h of thermalHoles)gfx.showHole(h.next?{...h,f:h.f+clock.remainder/.15}:h);
    for(const l of lanes){
      if(l.h)gfx.showHole(l.h.next?{...l.h,f:l.h.f+clock.remainder*(l.chain.length-1)/l.duration}:l.h);
      const e=eventElectron({...l,time:l.time+clock.remainder});if(e)gfx.mobile(e);
    }
    gfx.end();
  }
  // Stagger the supply paths while retaining a deterministic opening frame.
  lanes[0].time=0;lanes[4].time=-.12;lanes[3].time=-.37;
  clock.advance(.79);
  return {atoms,bonds,holes:thermalHoles,packets,lanes,waves,measure,setBias,track,status,draw,canTrack:plane=>packets.some(p=>canTrack(p,plane)),eventElectron,untrack(){tag=null;hold=0;},
    get bias(){return bias;},get time(){return clockTime;},advance:dt=>clock.advance(dt)};
}
