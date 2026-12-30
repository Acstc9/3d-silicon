'use strict';

// Charge conjugation: psi* = -psi, n* = p, p* = n, Vn* = -Vp.
// All starred voltages use the source as reference. Reversing both charge
// density and voltage preserves Poisson's equation and the discrete flux.
// The probe receives physical fields, gradients and concentrations.
function pmosSection(device,geometry){
  const sourceV=1.80;
  const core=mosSection(device,geometry,{mobility:150,saturation:8e4});
  function solve(vsg,vsd,vbs){return core.solve(vsg,vsd,-vbs);}
  function sample(x,h){
    const r=core.sample(x,h);
    return {hole:true,psi:-r.psi,v:sourceV-r.v,u:-r.v,
      vp:-r.vn,n:r.p,p:r.n,ex:-r.ex,ey:-r.ey,gx:-r.gx,gy:-r.gy,mobility:r.mobility};
  }
  return {
    hole:true,sourceV,sample,solve,nd:core.na,na:core.nd,vt:core.vt,
    half:core.half,gate:core.gate,contact:core.contact,depth:core.depth,grid:core.grid,
    columns:core.columns,edge:core.edge,mobility:core.mobility,saturation:core.saturation,
    width:core.width,tint:core.tint,restart:core.restart,threshold:vbs=>core.threshold(-vbs),
    surface:x=>core.surface(x).replace('N⁺','P⁺'),
    get stats(){return core.stats;},get version(){return core.version;}
  };
}

function pmosTransport(device=switchingDevice,{automaticPairs=false}={}){
  const {scale,layout,stack,base,X,Z,L,W,dieX,dieZ}=device;
  const gate=X(L),outer=X(layout.diff[2]),contact=X(layout.sdX[1]),extent=Z(0);
  const depth=stack.junction*scale,sti=stack.field*scale,radius=.063,dt=1/120;
  const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
  const smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
  const junction=x=>mosJunction(device,gate,x);
  const section=pmosSection(device,{gate,outer,contact,junction});
  const inDiffusion=p=>Math.abs(p.x)>=gate-.016*scale&&Math.abs(p.x)<=outer&&Math.abs(p.z)<=extent&&p.y>=-junction(p.x);
  const inTap=p=>Math.abs(p.x-bodyTap.x)<bodyTap.half&&Math.abs(p.z)<=extent&&p.y>=-depth;
  const inSi=p=>p.y<0&&p.y>base+.05&&p.x>bodyTap.left+.06&&p.x<dieX-.06&&Math.abs(p.z)<dieZ-.06&&
    (p.y< -sti-.04||(Math.abs(p.z)<extent&&(Math.abs(p.x)<outer||Math.abs(p.x-bodyTap.x)<bodyTap.half)));
  let seed=58312;
  const uniform=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)+.5)/4294967296;
  const between=(lo,hi)=>lo+(hi-lo)*uniform();
  const pick=a=>a[Math.floor(uniform()*a.length)];
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
  const closest=(list,point)=>list.reduce((best,b)=>!best||dist(b,point)<dist(best,point)?b:best,null);

  // Rotate the diamond lattice about its vertical axis. A family of
  // zigzag chains now spans the gate along [10-1]. Each hop uses two
  // physical bonds sharing one silicon site, even at the diffusion edges.
  const pitch=.3625;
  const {atoms,bonds}=diamondLattice({
    pitch,ix:[-38,35],iy:[-10,0],iz:[-35,38],offset:[0,-.068,0],inside:inSi,
    orient(a){
      const {x,z}=a;
      a.x=(x-z)*Math.SQRT1_2;
      a.z=(x+z)*Math.SQRT1_2-.125;
    }
  });
  const laneMap=new Map();
  for(const b of bonds){
    b.implant=inDiffusion(b);
    if(Math.max(b.a.j,b.b.j)!==0||Math.abs(b.x)>contact+.18)continue;
    const key=Math.round(-b.z/(2*Math.SQRT2*pitch));
    if(!laneMap.has(key))laneMap.set(key,[]);
    laneMap.get(key).push(b);
  }
  const lanes=[...laneMap.values()].sort((a,b)=>b[0].z-a[0].z);
  for(const lane of lanes){
    lane.sort((a,b)=>a.x-b.x);
    lane.forEach((b,i)=>{
      b.lane=lane;b.index=i;
      if(i&&!b.nb.some(k=>k.to===lane[i-1]))throw Error('Interrupted surface chain');
    });
  }
  function dope(symbol,x,y,z,kind){
    const a=closest(atoms.filter(a=>a.links.length===4&&!a.dopant&&kind(a)),{x,y,z});
    if(!a)throw Error('Missing tetrahedral site');
    a.dopant=symbol;
  }
  for(const face of [-1,1])for(const side of [-1,1]){
    for(const [x,z] of [[3.55,-.72],[3.15,-2.14],[3.6,-3.65],[3.1,-5.02]])
      dope('B',(x-2.4+gate)*side,-.71,face*z*W/3,inDiffusion);
    for(const [x,y,z] of [[.77,-.74,-1.4],[1.62,-1.08,-3.65],[3.58,-2.35,-1.4],
        [1.33,-2.65,-2.8],[4.33,-2.57,-4.5],[2.62,-2.7,-6.85]])
      dope('P',x*side,y,face*z,a=>!inDiffusion(a)&&!inTap(a));
  }
  for(const z of [-.6,-2.2,-3.8,-5.16,.6,2.2,3.8,5.16])dope('P',bodyTap.x,-.62,z*W/3,inTap);

  const holes=[],electrons=[],waves=[];
  const tally={fromS:0,fromD:0,toS:0,toD:0,through:0,reverse:0,generated:0,recombined:0,
    tap:0,surface:0,implant:0,hops:0};
  function vacancy(b,mode,reservoir=0){
    if(!b||b.missing!==-1)throw Error('Occupied vacancy site');
    b.missing=uniform()<.5?0:1;
    const h={b,mode,reservoir,next:null,f:0,wait:0,entry:0,exit:0};
    holes.push(h);
    return h;
  }
  function removeHole(h){
    h.b.missing=-1;
    holes.splice(holes.indexOf(h),1);
  }
  // Representative P+ holes exchange with adjacent valence electrons
  // independently of the surface chains that connect the terminals.
  const pools=bonds.filter(b=>b.implant&&!b.lane&&Math.abs(b.x)>gate+.55);
  for(const side of [-1,1])for(let i=0;i<24;i++){
    const b=pick(pools.filter(b=>b.missing===-1&&b.x*side>0));
    const h=vacancy(b,'pool',side);h.wait=between(.03,.6);
  }
  const well=(x,y,z,surface=false)=>{
    const origin={x,y,z};
    electrons.push({...origin,origin,surface,mode:'well',vx:0,vy:0,vz:0});
  };
  for(const face of [-1,1])for(let i=0;i<12;i++)well(gate*(-.7+.28*(i%6)),-.065-between(.02,.19),face*W/3*(i<6?between(.37,1.5):between(2,5.5)),true);
  for(let i=0;i<50;i++)well(between(-5.89,4.69),between(base+.42,-2.03),between(.62-dieZ,dieZ-.62));
  for(const z of [-.5,-1.78,-3.19,-4.8,.5,1.78,3.19,4.8])well(bodyTap.x,-.6,z*W/3);
  let time=0,elapsed=0,cycle=true,vsg=0,vsd=.1,vbs=0;
  const period=12;
  function ramp(t){
    if(t<.45)return 0;
    if(t<2.55)return .66*smooth((t-.45)/2.10);
    if(t<5.1)return .66+1.14*smooth((t-2.55)/2.55);
    if(t<8.3)return 1.8;
    return 1.80*(1-smooth((t-8.3)/1.85));
  }
  function setCycle(on){
    if(on&&!cycle){
      let lo=.45,hi=5.1;
      for(let i=0;i<30;i++){const mid=(lo+hi)/2;if(ramp(mid)<vsg)lo=mid;else hi=mid;}
      elapsed=(lo+hi)/2;
    }
    cycle=on;
  }
  // Integrate the mobile hole density in physical depth. Use a bounded
  // population of visible vacancies and compress the mean transport speed.
  // The quantitative probe always uses the unscaled PDE solution.
  let target=0,direction=0;
  function update(){
    if(!section.solve(Math.round(vsg*100)/100,vsd,vbs))return;
    for(const e of electrons)if(e.surface)
      e.edge=scale*surfaceScale.show(section.width(e.origin.x/scale));
    let charge=0;
    const h=section.depth;
    for(let i=-4;i<=4;i++){
      const x=section.gate*i/5;
      let last=section.sample(x,0).p/section.na;
      for(let j=1;j<18;j++){
        const next=section.sample(x,h[j]).p/section.na;
        charge+=.5*(next+last)*(h[j]-h[j-1])/9;
        last=next;
      }
    }
    // Show sparse inversion at low overdrive without altering the computed charge.
    target=Math.round(lanes.length*Math.min(4.8,lanes[0].length*.48)*charge/(.0015+charge));
    direction=vsd?Math.tanh(section.stats.flux.total*section.mobility/(2.2*Math.max(charge,1e-20))):0;
    // Spread successive arrivals over the visible section.
    lanes.forEach((lane,i)=>{lane.goal=Math.floor((target+lanes.length-1-(i*5)%lanes.length)/lanes.length);});
  }
  function setManual(v){
    if(!Number.isFinite(v))throw Error('Expected finite VSG');
    cycle=false;vsg=clamp(v,-.6,1.8);update();
  }
  function setBias(d,b){
    if(!Number.isFinite(d+b))throw Error('Expected finite VSD and VBS');
    vsd=clamp(d,-.20,1.80);vbs=clamp(b,-.15,.60);update();
  }
  update();
  for(const e of electrons)if(e.surface)e.y-=e.edge;
  const previous=new WeakMap();
  function scatter(e){
    if(e.mode!=='well')return;
    const o=e.origin;
    for(const axis of ['x','y','z']){
      const aim=o[axis]-(axis==='y'&&e.surface?e.edge:0);
      const v='v'+axis;
      e[v]=e[v]*.95+between(-.225,.225)+dt*21*(aim-e[axis]);
      const trial=e[axis]+dt*e[v];
      const p={...e,[axis]:trial};
      if(!inSi(p)||inDiffusion(p)||p.y>-.07||
         (e.surface&&p.y>-.68*e.edge&&p.y>e.y)||(!e.surface&&o.y< -sti&&p.y> -sti-.13)||
         (inTap(o)&&!inTap(p))){e[v]*=-.66;continue;}
      e[axis]=trial;
    }
  }

  // A hop owns the vacancy and temporarily reserves the electron's old site.
  // The renderer interpolates both markers through their shared atom.
  // A user can start tracking from birth while an earlier, unmarked pair
  // finishes its journey. Both events reserve their own bond sites.
  const events=new Set();
  let tracked=null,nextPair=2.55,sequence=0;
  function free(b){
    if(b.missing!==-1||b.diode)return false;
    for(const q of events)if(q.reserved.has(b))return false;
    return true;
  }
  function startHop(h,k,duration){
    if(k.to.missing!==-1||!h.b.nb.includes(k))throw Error('Invalid bond exchange');
    h.next=k;h.duration=duration;h.f=0;k.to.missing=k.side;
  }
  function transport(h){
    if(h.next){
      h.f+=dt/h.duration;
      if(h.f<1)return;
      h.b.missing=-1;h.b=h.next.to;h.next=null;
      tally.hops++;
      h.wait=between(.008,.047);
      if(h.entry>0)h.entry--;
      if(h.mode==='pair')collect(h);
      return;
    }
    if((h.wait-=dt)>0)return;
    if(h.mode==='contact'){
      if(h.b.x<0)tally.toS++;else tally.toD++;
      removeHole(h);return;
    }
    if(h.mode==='pair')return;
    if(h.mode==='pool'){
      const options=h.b.nb.filter(k=>k.to.implant&&!k.to.lane&&free(k.to)&&Math.abs(k.to.x)>gate+.55);
      if(options.length)startHop(h,pick(options),between(.23,.46));
      else h.wait=.12;
      return;
    }
    const {lane,index}=h.b;
    let step;
    if(h.exit)step=h.exit;
    else if(h.entry>0)step=-h.reservoir;
    else{
      // Between exchanges the total flux, not the electric field alone,
      // biases the random walk. At zero VSD both directions are equiprobable.
      step=uniform()<.5+.43*direction?1:-1;
      if(vsd===0&&(index<=1||index>=lane.length-2))step=index<=1?1:-1;
    }
    const dest=lane[index+step];
    if(!dest){
      // Charge leaves only at a P+ reservoir. The metal carries electrons.
      if(step>0){tally.toD++;if(h.reservoir<0&&!h.exit)tally.through++;}
      else{tally.toS++;if(h.reservoir>0&&!h.exit)tally.reverse++;}
      removeHole(h);return;
    }
    if(!free(dest)){h.wait=between(.018,.059);return;}
    // Fewer holes cross a given bond at once near the depleted end. Compress
    // the travel time there while still resolving each valence exchange.
    const n=section.sample(h.b.x/scale,0).p;
    const pace=.57+.43*n/(n+section.nd);
    startHop(h,h.b.nb.find(k=>k.to===dest),h.exit?between(.105,.152):between(.126,.204)*pace);
  }
  function balance(lane){
    const row=holes.filter(h=>h.mode==='channel'&&h.b.lane===lane);
    const moving=row.filter(h=>!h.exit);
    if(moving.length>lane.goal){
      // Empty the ends closest to a contact first. In-flight transfers
      // always finish on their reserved sites before changing direction.
      moving.sort((a,b)=>Math.abs(b.b.x)-Math.abs(a.b.x));
      for(const h of moving.slice(0,moving.length-lane.goal)){
        h.exit=Math.sign((h.next?.to||h.b).x);
        h.entry=0;
      }
    }
    if(moving.length>=lane.goal||row.length>moving.length||time<lane.next)return;
    const charging=lane.supplied<lane.goal;
    const side=charging||!vsd?-lane.last:uniform()<.5+.5*direction?-1:1;
    const i=side<0?0:lane.length-1;
    if(!free(lane[i])||!free(lane[i-side]))return;
    const h=vacancy(lane[i],'channel',side);
    h.entry=charging?4+Math.floor(2*uniform()):3;
    lane.last=side;lane.next=time+between(.13,.31);lane.supplied++;
    if(side<0)tally.fromS++;else tally.fromD++;
  }
  function initializeLanes(){
    lanes.forEach((l,i)=>{l.last=i%2?-1:1;l.next=i*.039;l.supplied=0;});
  }
  initializeLanes();

  // A thermal example starts with one bound electron and one neighboring
  // destination. Keep that final bond free until the event resolves.
  // A separated electron leaves through N+ B, below the isolation trench.
  function pathToContact(start){
    // The last valence electron enters from a metal contact in the same
    // diffusion. Reserve only this short route through unoccupied bonds.
    const queue=[{b:start,path:[]}],seen=new Set([start]);
    for(const {b,path} of queue){
      if(b.y>-.79&&Math.abs(Math.abs(b.x)-contact)<.44)return path;
      for(const k of b.nb){
        const c=k.to;
        if(seen.has(c)||!c.implant||c.lane||!free(c))continue;
        seen.add(c);queue.push({b:c,path:[...path,k]});
      }
    }
    return null;
  }
  function generatePair(focus=true){
    if(tracked||(!focus&&events.size))return false;
    const index=focus?0:sequence++%4;
    const deep=index%2===1;
    const surface=!deep&&target>0&&index!==2;
    const tx=surface?-.38:index===2?contact:-contact;
    const wanted=deep?{x:.38,y:-2.73,z:-1.04}:{x:tx,y:surface?-.60:-1.42,z:-1.04};
    const candidates=[];
    for(const b of bonds){
      if(!free(b)||b.lane||b.implant||Math.abs(b.x)>outer||Math.abs(b.z)>extent)continue;
      if(deep){if(b.y< -2.2)candidates.push({b});continue;}
      for(const k of b.nb){
        const ok=surface?k.to.lane&&Math.abs(k.to.x)<gate-Math.min(.24,.28*gate):
          k.to.implant&&!k.to.lane&&Math.abs(k.to.x)>gate+.55;
        if(!ok||!free(k.to))continue;
        const path=surface?[]:pathToContact(k.to);
        if(path)candidates.push({b,k,path});
      }
    }
    candidates.sort((a,b)=>dist(a.b,wanted)-dist(b.b,wanted));
    if(!candidates.length)return false;
    const {b,k,path=[]}=candidates[0];
    const origin=b.slots[0];
    const reserved=new Set([b,...path.map(edge=>edge.to)]);
    if(k)reserved.add(k.to);
    const q={originBond:b,origin,reserved,path,link:k,deep,surface,focus,t:0,label:'Pair generated'};
    events.add(q);
    waves.push({origin,b,t:0,heat:false});
    if(focus){tracked=q;cycle=false;}
    return true;
  }
  function collect(h){
    const event=h.event;
    if(event.surface){
      h.mode='channel';tally.surface++;
      event.label='Hole → channel · e⁻ → well';
    }else{
      if(event.path.length){
        startHop(h,event.path.shift(),.23);return;
      }
      h.mode='contact';h.wait=.15;tally.implant++;
      event.label='Hole → P⁺ · e⁻ → well';
    }
    h.special=false;h.event=null;event.reserved.clear();
    event.collected=true;
  }
  function finishPair(q){
    events.delete(q);
    if(q===tracked)tracked=null;
    if(!events.size)nextPair=time+between(1.1,2.2);
  }
  function thermalStep(){
    for(let i=waves.length-1;i>=0;i--){
      const w=waves[i];w.t+=dt;if(w.t>(w.heat?1.05:.86))waves.splice(i,1);
    }
    if(!events.size){if(automaticPairs&&time>=nextPair)generatePair(false);return;}
    for(const q of events)advancePair(q);
  }
  function advancePair(q){
    const origin=q.origin;
    q.t+=dt;
    if(q.recombined){if(q.t>q.recombined+1.05)finishPair(q);return;}
    if(q.extracted){if(q.collected)finishPair(q);return;}
    const t=q.t-.86;
    if(t<0)return;
    if(!q.e){
      q.h=vacancy(q.originBond,'pair');
      q.originBond.missing=0;
      q.h.special=true;q.h.event=q;
      q.e={x:origin.x,y:origin.y,z:origin.z,mode:'bulk',pairHighlight:q.focus};
      electrons.push(q.e);tally.generated++;
      q.label='Thermal motion';
    }
    const e=q.e;
    if(q.deep){
      const f=clamp(t/1.28),a=.145*Math.sin(Math.PI*f);
      e.x=origin.x+a*Math.sin(t*7);e.y=origin.y+a*Math.cos(t*9);e.z=origin.z+a*.53;
      if(f===1){
        removeHole(q.h);electrons.splice(electrons.indexOf(e),1);tally.recombined++;
        waves.push({origin,b:q.originBond,t:0,heat:true});q.recombined=q.t;q.label='Recombination';
      }
      return;
    }
    if(t>.28&&!q.h.next&&!q.collected){
      q.label=q.surface?'Hole → channel':'Hole → P⁺';
      startHop(q.h,q.link,.34);
    }
    // The illustrated route to the well tap stays in N-type silicon.
    // It is independent of the quantitative channel transport solution.
    const endZ=-1.04;
    const path=[origin,{x:origin.x,y:-2.27,z:origin.z},
      {x:bodyTap.x,y:-2.27,z:endZ},{x:bodyTap.x,y:-.09,z:endZ}];
    let remaining=t*2.95;
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i],length=dist(a,b);
      if(remaining<=length){
        const f=remaining/length,w=.045*Math.sin(Math.PI*f);
        e.x=a.x+(b.x-a.x)*f+w*Math.sin(t*13);
        e.y=a.y+(b.y-a.y)*f+w*Math.sin(t*9);
        e.z=a.z+(b.z-a.z)*f+w*Math.cos(t*12);
        return;
      }
      remaining-=length;
    }
    electrons.splice(electrons.indexOf(e),1);tally.tap++;q.extracted=true;
    if(q.collected)finishPair(q);
  }
  function step(){
    for(const e of electrons)previous.set(e,{x:e.x,y:e.y,z:e.z});
    time+=dt;
    if(cycle){elapsed=(elapsed+dt)%period;vsg=ramp(elapsed);update();}
    thermalStep();
    for(const lane of lanes){
      lane.supplied=Math.min(lane.supplied,lane.goal);
      balance(lane);
    }
    for(const h of [...holes])transport(h);
    for(const e of electrons)scatter(e);
  }
  const initialH=holes.map(h=>({...h,slot:h.b.missing}));
  const initialE=electrons.map(e=>({...e}));
  const initialSeed=seed;
  let timer=thermalClock(dt,step);
  function reset(){
    seed=initialSeed;time=elapsed=sequence=0;cycle=true;nextPair=2.55;events.clear();tracked=null;
    vsg=vbs=0;vsd=.10;waves.length=0;
    for(const k of Object.keys(tally))tally[k]=0;
    for(const b of bonds)b.missing=-1;
    holes.length=0;
    for(const {slot,...h} of initialH){h.b.missing=slot;holes.push(h);}
    electrons.splice(0,electrons.length,...initialE.map(e=>({...e})));
    initializeLanes();timer=thermalClock(dt,step);section.restart();update();
  }
  function viewPoint(e){
    const prev=previous.get(e);if(!prev)return e;
    const a=timer.remainder/dt;
    return {x:prev.x+a*(e.x-prev.x),y:prev.y+a*(e.y-prev.y),z:prev.z+a*(e.z-prev.z)};
  }
  const viewHole=h=>h.next?{...h,f:Math.max(0,h.f-(dt-timer.remainder)/h.duration)}:h;
  return {freeForDiode:free,atoms,bonds,holes,electrons,waves,radius,capacity:384,lanes,gate,outer,contact,section,period,tally,
    inDiffusion,inSi,inTap,junction,reset,setManual,setBias,setCycle,generatePair,viewPoint,viewHole,
    status:(x=0)=>section.surface(x),advance:seconds=>timer.advance(seconds),
    get eventLabel(){return tracked?.label||'';},get cycle(){return cycle;},
    get time(){return time;},get target(){return target;},get direction(){return direction;},
    get vsg(){return vsg;},get vsd(){return vsd;},get vbs(){return vbs;},
    get terminals(){const S=section.sourceV;return {B:S+vbs,S,G:S-vsg,D:S-vsd};}
  };
}
