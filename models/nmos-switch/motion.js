'use strict';
// Use the same µm coordinates for the gate, active edges, contacts and plan.
// The cutaway expands the shallow regions and shortens the upper conductors.
const switchingDevice=nmos2v({scale:4,halfWidth:1.43,display:{
  body:.94,junction:.294,field:.39,extension:.093,gateOxDrawn:.039,poly:.127,m1Bottom:.448,m1:.247
}});

// Extra P+ body contact for the four-terminal illustration, outside the
// measured transistor. The original active, poly and contacts stay intact.
const bodyTap={x:-6.345,half:.90,left:-7.92};
function addBodyTerminal(device,api,front){
  const {layout,scale,stack,Z,metalTop}=device;
  const {box,pad,footprint,mark,materials:m}=api;
  const {x,half,left}=bodyTap,a=Z(0),cut=layout.cut*scale/2;
  const rail=(layout.metal.S[2]-layout.metal.S[0])*scale/2;
  const za=Z(layout.metal.S[3]),zb=Z(layout.metal.S[1]);
  const bottom=stack.m1Bottom*scale,trim=.012*scale;
  box('sti',m.oxide,left,x-half,-stack.field*scale,0,-a,a);
  box('sd',m.tap,x-half,x+half,-stack.junction*scale,0,-a,a);
  footprint('sd',x-half,x+half,-a,a,.0001);
  for(const y of layout.sdY){
    const z=Z(y);
    footprint('via',x-cut,x+cut,z-cut,z+cut,bottom);
    pad('via',m.plug,x-cut,x+cut,0,bottom,z-cut,z+cut,.017);
  }
  footprint('metal',x-rail,x+rail,za,zb,metalTop);
  pad('metal',m.liner,x-rail,x+rail,bottom,bottom+trim,za,zb,.006);
  pad('metal',m.metal,x-rail,x+rail,bottom+trim,metalTop,za,zb,.025);
  mark('metal','B','#fff',x,metalTop+.009,(za+Math.min(front,zb))/2,.42,.44);
  mark('metal','B','#fff',x,(metalTop+bottom)/2,front+.006,.455,.46,'end');
  mark('metal','B','#fff',x,metalTop+.012,0,.74,.78,'plan');
  mark('sd','P⁺','#fff',x,-.87,front+.012,.50,.29,'front');
}

// Time in motion.js is measured in demonstration seconds. Dragging the
// voltage controls is always immediate, independent of playback speed.
const playbackTime=seconds=>seconds*.25;
// Expand the first few nm without displacing the junction, STI or substrate
// boundaries. Model coordinates and all physics retain micrometre units.
const surfaceScale=(()=>{
  const limit=.093,tau=.0026,fraction=.64;
  function show(h){
    if(h<=0||h>=limit)return h;
    return (1-fraction)*h+fraction*limit*Math.expm1(-h/tau)/Math.expm1(-limit/tau);
  }
  function depth(y){
    if(y<=0||y>=limit)return y;
    let lo=0,hi=limit;
    for(let i=0;i<25;i++){
      const h=.5*(lo+hi);
      if(show(h)<y)lo=h;else hi=h;
    }
    return (lo+hi)/2;
  }
  // The first 200 increments resolve the first 10 nm. After that use 1 nm steps.
  const fromSlider=v=>v<=200?v/20000:(.01+(v-200)/1000);
  const toSlider=h=>h<=.01?h*20000:200+1000*(h-.01);
  return {show,depth,toSlider,fromSlider};
})();

function mosTransport(device=switchingDevice,{automaticPairs=false}={}){
  const {X,Z,L,layout,scale,dieX,base,stack,dieZ}=device;
  const gate=X(L),outer=X(layout.diff[2]),depth=stack.junction*scale;
  const extent=Z(0),contact=X(layout.sdX[1]),mouth=gate+.155*scale;
  const ports=layout.sdY.map(Z).filter(z=>z<0);
  const dt=1/120,radius=.063,limit=1.8;
  let drain=.10,bulk=0,threshold=.49;
  const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
  const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
  let seed=58312;
  const uniform=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)+.5)/4294967296;
  const pick=list=>list[Math.floor(uniform()*list.length)];
  const between=(a,b)=>a+(b-a)*uniform();
  const noise=()=>uniform()+uniform()+uniform()-1.5;
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
  // Symmetric extension into the gate edge. The drain junction has a
  // slightly wider P-side depletion fringe due to reverse bias.
  const junction=x=>stack.extension*scale+(depth-stack.extension*scale)*smooth((Math.abs(x)-gate+.016*scale)/(.171*scale));
  function junctionGap(x,y){
    const u=Math.abs(x),d=-y;
    const dx=Math.max(0,gate-.016*scale-u,u-outer);
    return Math.min(Math.hypot(dx,Math.max(d-stack.extension*scale,0)),
      Math.hypot(Math.max(0,mouth-u,u-outer),Math.max(d-depth,0)),
      Math.hypot(dx,Math.max(d-junction(x),0)));
  }
  const section=mosSection(device,{outer,gate,junction,contact});
  const fringeWidth=x=>scale*section.width((x<0?-1:1)*section.contact)-depth;
  const fringe=gap=>1-smooth((gap-.22)/.40);
  let voltage=0,cycle=true,elapsed=0,time=0,band=0,target=0;
  let filling=0,lastEnd=1;
  // The displayed skin of silicon is stretched near the interface. Integrate
  // n once in physical depth for transport, and once in displayed depth for
  // sampling. Equal displayed volumes then have comparable bead counts.
  const stride=20,levels=Float64Array.from({length:stride+1},(_,i)=>.072*i/stride);
  const heights=levels.map(surfaceScale.depth),cols=50;
  const sheetCDF=new Float64Array((cols+1)*(stride+1)),mass=new Float64Array(cols+1);
  let average=0,flow=0;
  function updateSheet(){
    let display=0,physical=0,weighted=0,span=0;
    for(let i=0;i<=cols;i++){
      const x=section.gate*(2*i/cols-1),k=i*(stride+1);
      const first=section.sample(x,0);
      let last=first.n/section.nd,prior=first.mobility*last,area=0,weight=0;
      for(let j=1;j<=stride;j++){
        const sample=section.sample(x,heights[j]),n=sample.n/section.nd,a=.5*(n+last);
        weight+=.5*(sample.mobility*n+prior)*(heights[j]-heights[j-1]);prior=sample.mobility*n;
        sheetCDF[k+j]=sheetCDF[k+j-1]+a*(levels[j]-levels[j-1]);
        area+=a*(heights[j]-heights[j-1]);last=n;
      }
      mass[i]=sheetCDF[k+stride];
      display+=(i&&i<cols?1:.5)*mass[i];
      // Omit the degenerate contact-extension shoulder from the transit time.
      if(Math.abs(x)<section.edge-section.dx){physical+=area;weighted+=weight;span++;}
    }
    average=display/cols;
    // Same integrated steady flux at each cut. The mobility here only
    // stretches the playback clock. Velocity labels use SI units instead.
    flow=mobility*section.stats.flux.total*span/physical;
    sigma=Math.sqrt(mobility*weighted/(section.mobility*physical)*section.vt/relax);
    kick=sigma*Math.sqrt(1-decay*decay);
    return Math.floor(270*2*section.gate*average);
  }
  function setGate(v){
    if(!Number.isFinite(v))throw Error('Gate voltage must be finite');
    voltage=clamp(v,0,limit);
    if(!section.solve(Math.round(voltage*100)/100,drain,bulk))return;
    band=scale*section.width(0);
    const count=updateSheet();
    filling=clamp(filling+count-target,0,count);
    target=count;
  }
  function setBias(vds,vbs){
    if(!Number.isFinite(vds)||!Number.isFinite(vbs))throw Error('Bias must be finite');
    drain=clamp(vds,0,.20);bulk=clamp(vbs,-.60,0);
    threshold=section.threshold(bulk);
    setGate(voltage);
  }
  const mobility=16,relax=.115,decay=Math.exp(-dt/relax);
  let sigma,kick;
  const normal=()=>Math.sqrt(-2*Math.log(uniform()))*Math.cos(Math.PI*2*uniform());
  function driftSpeed(x,h=0){const s=section.sample(x/scale,h);return -scale*mobility*s.ex*s.mobility/section.mobility;}
  function sheetHeight(e){
    const col=clamp(.5*cols*(1+e.x/gate),0,cols),i=Math.min(cols-1,Math.floor(col)),a=col-i;
    const k=i*(stride+1),l=k+stride+1;
    const amount=mass[i]+a*(mass[i+1]-mass[i]);
    const mark=amount*e.fraction;
    let j=1,lo=0,hi;
    for(;j<=stride;j++){
      hi=sheetCDF[k+j]+a*(sheetCDF[l+j]-sheetCDF[k+j]);
      if(hi>=mark||j===stride)break;
      lo=hi;
    }
    const d=levels[j-1]+(levels[j]-levels[j-1])*clamp((mark-lo)/Math.max(hi-lo,1e-40));
    e.depth=surfaceScale.depth(d);
    e.stretch=average/Math.max(1e-25,amount);
    return radius+.009+scale*d*.83;
  }
  // A contact crossing samples |v| times the thermal velocity distribution.
  // Both directions come from this one distribution, shifted by computed flow.
  function crossingSpeed(){
    let v;
    do{v=flow+sigma*normal();}while(uniform()*(Math.abs(flow)+5*sigma)>Math.abs(v));
    return v;
  }
  setGate(0);
  function setManual(v){cycle=false;setGate(v);}
  const period=15.4;
  function setCycle(on){
    if(on&&!cycle){
      // Resume at the same gate voltage on the rising ramp.
      let a=1.3,b=7.4;
      for(let k=0;k<28;k++){const t=(a+b)/2;if(drive(t)<voltage)a=t;else b=t;}
      elapsed=(a+b)/2;
    }
    cycle=on;
  }
  function drive(t){
    if(t<1.3)return 0;
    if(t<4.0)return .62*smooth((t-1.3)/2.7);
    if(t<7.4)return .62+1.18*smooth((t-4)/3.4);
    if(t<10.4)return limit;
    if(t<12.2)return limit*(1-smooth((t-10.4)/1.8));
    return 0;
  }
  const pitch=.423;
  const inSi=p=>p.y>base+.08&&p.y<0&&p.x>bodyTap.left+.08&&p.x<dieX-.08&&p.z>-dieZ+.08&&p.z<0&&
    (((Math.abs(p.x)<outer||Math.abs(p.x-bodyTap.x)<bodyTap.half)&&p.z> -extent)||p.y< -stack.field*scale-.045);
  const nType=p=>Math.abs(p.x)>=gate-.016*scale&&Math.abs(p.x)<=outer&&p.z>=-extent&&p.y>=-junction(p.x);
  const graph=diamondLattice({pitch,ix:[-18,13],iy:[-8,0],iz:[-22,0],offset:[0,-.176,-.19],inside:inSi});
  const {atoms,bonds}=graph;
  // Use nearest fully coordinated sites, never a free-floating impurity.
  function dopant(symbol,x,y,z){
    const sites=atoms.filter(a=>!a.dopant&&a.links.length===4&&nType(a)===(symbol==='P'));
    const site=sites.sort((a,b)=>distance(a,{x,y,z})-distance(b,{x,y,z}))[0];
    if(!site)throw Error('Missing interior site');
    site.dopant=symbol;
  }
  for(const side of [-1,1]){
    for(const [x,y,z] of [[3.75,-.58,-.6],[3,-.63,-2.2],[3.7,-.55,-3.65],[3.02,-.61,-5.1]])
      dopant('P',side*x,y,z);
    for(const [x,y,z] of [[.77,-.72,-1.4],[1.62,-1.08,-3.6],[3.58,-2.35,-1.4],[1.33,-2.65,-2.8],[4.33,-2.57,-4.5],[2.62,-2.7,-6.85]])
      dopant('B',side*x,y,z);
  }
  for(const z of [-.64,-2.25,-3.84,-5.05])dopant('B',bodyTap.x,-.60,z);
  // Holes transfer by neighbor-to-neighbor valence hops, on the exact same
  // bond graph as in the PN specimen. Only the energy landscape changes.
  const holes=[];
  for(const b of bonds){
    b.gap=junctionGap(b.x,b.y);b.near=fringe(b.gap);
    b.inside=b.z> -extent&&Math.abs(b.x)<gate;
    b.pType=!nType(b)&&fringe(b.gap)<.96&&b.z> -extent-.9;
  }
  const available=bonds.filter(b=>b.pType);
  function vacancy(b,surface){
    b.missing=uniform()<.5?0:1;
    holes.push({b,home:b,surface,next:null,wait:uniform()*.45});
  }
  for(let i=0;i<11;i++){
    const x=-1.74+3.48*(i%6)/5,z=i<6?between(-1.9,-.4):between(-4.9,-2.6);
    const candidates=available.filter(b=>b.missing===-1&&b.inside&&b.y>-.88&&b.near<.12);
    const score=b=>Math.abs(b.x-x)+.33*Math.abs(b.z-z);
    vacancy(candidates.sort((a,b)=>score(a)-score(b))[0],true);
  }
  for(let i=0;i<26;i++)vacancy(pick(available.filter(b=>b.missing===-1&&b.y< -1.55&&b.near<.12)),false);
  // A few majority holes make the ohmic P+ connection recognizable.
  for(const z of [-.6,-2.1,-3.6,-4.95]){
    const nearest=available.filter(b=>b.missing===-1&&Math.abs(b.x-bodyTap.x)<.8&&b.y> -1.2);
    vacancy(nearest.sort((a,b)=>Math.abs(a.z-z)-Math.abs(b.z-z))[0],false);
  }
  function cost(h,b){
    // Boltzmann weight for occupied hole sites in the active cut. A mild
    // spatial preference keeps a few representative vacancies in view.
    if(b.version!==section.version){
      b.version=section.version;
      b.cost=Math.abs(b.x)<=outer&&b.z>=-extent?
        section.holeCost(b.x/scale,surfaceScale.depth(-b.y/scale)):7*b.near;
    }
    const surface=h.surface ? .86*Math.abs(b.x-h.home.x)+1.85*Math.abs(-b.y-.48):0;
    // Keep the upper end of the representative bond clear of the front.
    const tip=b.inside?Math.max(0,band+b.y+pitch*.5):0;
    return b.cost+surface+10*tip;
  }
  // A selected thermal event may coexist with one naturally occurring
  // pair. Reserve disjoint paths for the vacancies back to the P+ tap.
  const waves=[],reserved=new Set(),events=[];
  let pair=null,nextThermal=3.2,thermalIndex=0;
  function pairSite(x,y){
    if(!Number.isFinite(x+y)||Math.abs(x)>outer||y>=0||y<=base||nType({x,y,z:0}))return false;
    return true;
  }
  function generatePair(focus=true,where=null){
    if(focus&&pair)return false;
    if(focus&&!where&&events.length){
      pair=events[0];pair.focus=true;
      if(pair.e&&!pair.collected)pair.e.pairHighlight=true;
      cycle=false;
      return true;
    }
    if(where&&!pairSite(where.x,where.y))return false;
    const free=b=>b.pType&&b.missing===-1&&!reserved.has(b);
    const queue=available.filter(b=>Math.abs(b.x-bodyTap.x)<.48&&ports.some(z=>Math.abs(z-b.z)<.48)&&b.y>-.9&&free(b));
    const route=new Map(queue.map(b=>[b,null]));
    for(const b of queue)for(const k of b.nb){
      const c=k.to;
      if(route.has(c)||!free(c))continue;
      // Prefer neutral silicon on the return path to the bulk contact.
      if(c.gap<.58&&b.gap<c.gap)continue;
      route.set(c,c.nb.find(t=>t.to===b));queue.push(c);
    }
    // Sample the neutral bulk as well as the near-surface region. The
    // sequence is independent of the bias and does not force the outcome.
    const sitesX=[-.37,1.28,.48,-1.44],index=focus?0:thermalIndex++%sitesX.length;
    const startPoint=where?{x:where.x,y:where.y,z:-.48}:
      {x:sitesX[index],y:index%2?-2.91:-Math.max(.8,band+.08),z:-.62};
    const sites=queue.filter(b=>Math.abs(b.x)<outer&&b.z<-.3&&b.z> -3&&b.y<-.17&&b.y>base+.12);
    const score=b=>Math.hypot(b.x-startPoint.x,b.y-startPoint.y,.32*(b.z-startPoint.z));
    const b=sites.sort((a,b)=>score(a)-score(b))[0];
    if(!b)return false;
    const path=[];
    reserved.add(b);
    for(let k=route.get(b);k;k=route.get(k.to)){path.push(k);reserved.add(k.to);}
    const origin=b.slots[0];
    const p={t:0,b,origin,path,focus,label:'Pair generated',progress:0};
    events.push(p);
    waves.push({origin,b,t:0,heat:false});
    if(focus){cycle=false;pair=p;}
    nextThermal=time+4.7+.70*uniform();
    return true;
  }
  function finishEvent(p){
    if(p===pair)pair=null;
    events.splice(events.indexOf(p),1);
  }
  function pairStep(){
    for(let i=waves.length-1;i>=0;i--){
      const w=waves[i];w.t+=dt;
      if(w.t>(w.heat?1.05:.86))waves.splice(i,1);
    }
    for(let i=events.length-1;i>=0;i--)follow(events[i]);
  }
  function follow(p){
    const {b,origin}=p;
    p.t+=dt;
    if(p.recombined){if(p.t>p.recombined+1.05)finishEvent(p);return;}
    if(p.t<.86)return;
    if(!p.e){
      b.missing=0;
      p.h={b,special:true,event:p,next:null,wait:0};
      p.e={...origin,mode:'bulk',age:0,side:0,vx:0,vy:0,vz:0,pairHighlight:p.focus};
      holes.push(p.h);electrons.push(p.e);tally.generated++;
    }
    if(p.collected)return;
    const e=p.e,t=p.t-.86;
    const h=surfaceScale.depth(-e.y/scale);
    const local=section.sample(e.x/scale,h);
    const mag=Math.hypot(local.ex,local.ey);
    // Show representative fates, not a prediction of generation rates.
    // Near N+ the junction competes with the inversion layer for electrons.
    const side=e.x<0?-1:1;
    const end=Math.abs(e.x)>gate-.60&&junctionGap(e.x,e.y)<1.23;
    if(!p.separated&&!p.returning&&t>.26){
      if(end){
        p.dest=side;
        p.separated=true;
      }else if(Math.abs(e.x)<gate&&local.ey<0&&
          (mag>.08||(target>0&&-e.y<band+.64))){
        p.dest=0;
        p.separated=true;
      }else if(t>1.05)p.returning=true;
      if(p.separated||p.returning){p.start={...e};p.begin=t;}
    }
    if(p.returning){
      p.label='Recombination';
      const f=smooth((t-p.begin)/.60);
      for(const axis of ['x','y','z'])e[axis]=p.start[axis]+(origin[axis]-p.start[axis])*f;
      if(f===1){
        electrons.splice(electrons.indexOf(e),1);holes.splice(holes.indexOf(p.h),1);
        b.missing=-1;tally.recombined++;p.recombined=p.t;reserved.delete(b);
        for(const k of p.path)reserved.delete(k.to);
        waves.push({origin,b,t:0,heat:true});
      }
      return;
    }
    if(!p.separated){
      p.label='Thermal motion';
      const w=1-Math.exp(-7*t),a=Math.min(.084,-origin.y*.31,Math.max(0,(outer-Math.abs(origin.x))*.4));
      e.x=origin.x+a*w*Math.sin(8*t);e.y=origin.y+a*w*Math.sin(11*t);
      e.z=origin.z+.064*w*Math.sin(6*t);return;
    }
    const dest=p.dest;
    const label=dest?(dest<0?'Source':'Drain'):'Surface';
    p.label='Electron → '+label.toLowerCase();
    // Follow the local field with thermal jitter, conditioning this path on
    // the demonstrated collection endpoint. No path crosses the oxide.
    const tx=dest?dest*contact:clamp(p.start.x,-gate+.65,gate-.65);
    const ty=dest?-.48:-.134;
    const duration=.57+Math.hypot(p.start.x-tx,p.start.y-ty)*.48;
    const f=smooth((t-p.begin)/duration),w=1-f;
    const gain=dt*3/(mag+.45);
    p.dx=clamp((p.dx||0)*.96-local.ex*gain,-.21,.21);
    p.dy=clamp((p.dy||0)*.96-local.ey*gain,-.21,.21);
    e.x=clamp(p.start.x*w+tx*f+w*(p.dx+.044*Math.sin(9*t)),-outer+.05,outer-.05);
    e.y=clamp(p.start.y*w+ty*f+w*(p.dy+.035*Math.sin(7*t)),base+.09,-.075);
    e.z=origin.z+.05*Math.sin(5*t);
    if((dest&&nType(e))||f===1){
      p.collected=true;p.label=label+' · hole → body';
      if(dest){
        if(dest<0)tally.source++;else tally.drain++;
        capture(e,dest);
      }else{
        tally.surface++;
        Object.assign(e,{mode:'sheet',age:0,exit:0,crossed:true,fraction:.42,speed:0});
      }
    }
  }
  function hop(h){
    if(h.next){
      h.f+=dt/h.duration;
      if(h.f>=1){
        if(h.special)reserved.delete(h.b);
        h.b.missing=-1;h.b=h.next.to;h.next=null;
        h.wait=h.special ? .032 : between(.07,.43);
      }
      return;
    }
    if(h.special){
      const pair=h.event;
      if(!pair.separated||(h.wait-=dt)>0)return;
      if(!pair.path.length){
        if(!pair.collected)return;
        // A valence electron from the P+ contact fills the final vacancy.
        h.b.missing=-1;holes.splice(holes.indexOf(h),1);reserved.delete(h.b);
        tally.tap++;finishEvent(pair);return;
      }
      h.next=pair.path.shift();h.next.to.missing=h.next.side;h.f=0;
      h.duration=between(.19,.27);return;
    }
    const start=cost(h,h.b);
    const hurry=(h.b.inside&&band+h.b.y>.0)||(h.surface&&-h.b.y>band+.82);
    h.wait-=dt*(hurry?6:1);
    if(h.wait>0)return;
    const choices=h.b.nb.filter(k=>k.to.pType&&k.to.missing===-1&&!reserved.has(k.to));
    let total=0;
    for(const k of choices){
      k.weight=Math.exp(clamp(start-cost(h,k.to),-9,3));total+=k.weight;
    }
    let roll=uniform()*Math.max(1,total);
    for(const k of choices){
      if((roll-=k.weight)>0)continue;
      h.next=k;k.to.missing=k.side;h.f=0;
      h.duration=hurry?between(.135,.225):between(.29,.5);return;
    }
    h.wait=.12;
  }
  const electrons=[],carriersPerSide=24;
  const tally={source:0,drain:0,supply:0,extracted:0,through:0,reverse:0,fromS:0,fromD:0,returnS:0,returnD:0,
    generated:0,recombined:0,surface:0,tap:0};
  // Contact exchange supplies the main population. Separately count the
  // representative thermal pair. Neither route crosses the gate oxide.
  function supply(side,initial=false){
    const e={side,mode:initial?'pool':'in',age:0,vx:0,vy:0,vz:0,
      x:side*(initial?between(mouth+.05,outer-.1):contact+between(-.32,.32)),
      y:initial?between(-depth+.1,-.1):0,
      z:initial?between(-extent+.12,-.12):pick(ports)+between(-.3,.3)};
    if(!initial)tally.supply++;
    electrons.push(e);
  }
  for(let k=0;k<carriersPerSide;k++){supply(-1,true);supply(1,true);}
  const nearSurface=e=>e.mode==='enter'||e.mode==='sheet';
  function capture(e,side){
    // A carrier that has joined a diffusion can mix there; account for
    // the matching transfer at the closest available metal contact.
    const port=c=>ports.reduce((a,b)=>Math.abs(a-c.z)<Math.abs(b-c.z)?a:b);
    const score=c=>Math.abs(c.x-side*contact)+Math.abs(c.y)+Math.abs(c.z-port(c));
    const pool=electrons.filter(c=>c.side===side&&c.mode==='pool');
    e.mode=Math.abs(e.x)<mouth?'settle':'pool';e.side=side;e.age=0;e.pairHighlight=false;
    const c=pool.sort((a,b)=>score(a)-score(b))[0]||e;
    c.mode='out';c.age=0;c.endZ=port(c);
    c.from={x:c.x,y:c.y,z:c.z};
    c.duration=.22+score(c)*.21;
  }
  function launch(side,speed){
    const candidates=electrons.filter(c=>c.mode==='pool'&&c.side===side);
    // Representative paths nearer the exposed section remain visible
    // through the glass as the camera rotates away from the front.
    const foreground=candidates.filter(c=>c.z> -extent*.56);
    if(!candidates.length)return false;
    const e=pick(foreground.length&&uniform()<.57?foreground:candidates);
    e.mode='enter';e.age=0;e.exit=0;e.from={x:e.x,y:e.y};
    e.fraction=between(.02,.98);
    e.level=sheetHeight(e);
    e.speed=speed;
    e.duration=.35+Math.abs(e.y+.10)*.28;
    // Diffusive charge spreading from the two ends during turn-on.
    e.crossed=false;
    supply(side);
    return true;
  }
  const clipZ=e=>{
    if(e.z< -extent+.09||e.z>-.09){e.vz*=-1;e.z=clamp(e.z,-extent+.09,-.09);}
  };
  function scatter(e){
    e.vx=.948*e.vx+.30*noise();e.vy=.943*e.vy+.31*noise();e.vz=.955*e.vz+.34*noise();
  }
  function drift(e){
    if(e.mode==='bulk')return;
    e.age+=dt;
    scatter(e);
    const side=e.side;
    if(e.mode==='out'){
      const f=smooth(e.age/e.duration);
      e.x=e.from.x+(side*contact-e.from.x)*f;
      e.z=e.from.z+(e.endZ-e.from.z)*f;
      e.y=e.from.y*(1-f);
      return;
    }
    e.z+=e.vz*dt;clipZ(e);
    if(e.mode==='in'){
      e.y=-.25*smooth(e.age/.26);
      if(e.age>=.26){e.mode='pool';e.age=0;}
      return;
    }
    if(e.mode==='settle'){
      e.x=side*Math.min(mouth,Math.abs(e.x)+dt*2.55);
      if(Math.abs(e.x)>=mouth)e.mode='pool';
      return;
    }
    if(e.mode==='pool'){
      e.x+=dt*e.vx;e.y+=dt*e.vy;
      if(e.x*side<mouth||e.x*side>outer-.09){e.x=side*clamp(side*e.x,mouth,outer-.09);e.vx*=-1;}
      if(e.y< -depth+.09||e.y>-.081){e.y=clamp(e.y,-depth+.09,-.081);e.vy*=-1;}
      return;
    }
    if(e.mode==='enter'){
      if(e.exit){capture(e,side);return;}
      const f=smooth(e.age/e.duration);
      e.y=e.from.y+(-e.level-e.from.y)*f;
      // Approach through N+ before entering the surface layer.
      e.x=e.from.x+(side*(gate+.095)-e.from.x)*f*f;
      if(f===1){e.mode='sheet';e.age=0;}
      return;
    }
    // A tracer represents a quantile of the vertical distribution. Advance
    // along the sheet in cumulative charge coordinates. The mean velocity
    // already contains diffusion, so do not add the electric drift again.
    e.fraction+=dt*.39*e.vy;
    if(e.fraction<.015||e.fraction>.985){e.fraction=clamp(e.fraction,.015,.985);e.vy*=-1;}
    const level=sheetHeight(e);
    e.y+=(-level-e.y)*(1-Math.exp(-dt/.066));
    const terminal=e.exit?e.exit*1.02:flow;
    e.speed=decay*e.speed+(1-decay)*terminal+kick*normal()*(e.exit?.2:1);
    // Limit only the display step in the very steep junction cells.
    e.x+=dt*scale*clamp(e.speed*(e.exit?1:e.stretch),-2.9,2.9);
    if(!e.crossed&&Math.abs(e.x)<gate){
      e.crossed=true;
      if(e.side<0)tally.fromS++;else tally.fromD++;
    }
    if(Math.abs(e.x)>=gate+.104){
      const dest=Math.sign(e.x);
      if(e.exit){if(dest<0)tally.returnS++;else tally.returnD++;}
      else if(dest>0&&e.side<0)tally.through++;
      else if(dest<0&&e.side>0)tally.reverse++;
      capture(e,dest);
    }
  }
  let next=0,occupied=0,sheet=0,clearing=0;
  // Interpolate only the rendered positions between fixed transport steps.
  // This keeps slow motion smooth without changing any simulated motion.
  const history=new WeakMap();
  function viewPoint(e){
    const prev=history.get(e);
    if(!prev)return e;
    const a=timer.remainder/dt;
    return {x:prev.x+a*(e.x-prev.x),y:prev.y+a*(e.y-prev.y),z:prev.z+a*(e.z-prev.z)};
  }
  function viewHole(h){
    return h.next?{...h,f:Math.max(0,h.f-(dt-timer.remainder)/h.duration)}:h;
  }
  function step(){
    for(const e of electrons){
      let prev=history.get(e);
      if(!prev)history.set(e,prev={});
      prev.x=e.x;prev.y=e.y;prev.z=e.z;
    }
    time+=dt;
    if(cycle){elapsed=(elapsed+dt)%period;setGate(drive(elapsed));}
    if(automaticPairs&&!events.length&&time>=nextThermal)generatePair(false);
    pairStep();
    for(const h of holes)hop(h);
    const available=electrons.filter(e=>nearSurface(e)&&!e.exit);
    const needed=target-available.length;
    // A decreasing sheet charge returns continuously to nearby contacts.
    if(needed<0){
      const shift=clamp(flow*relax*scale,-gate,gate);
      const order=e=>e.mode==='enter'?mouth+.2:Math.abs(e.x+shift);
      available.sort((a,b)=>order(b)-order(a));
      for(let i=0;i< -needed;i++){
        const e=available[i];
        e.exit=e.mode==='enter'?e.side:(e.x< -shift?-1:1);
      }
    }else if(needed&&time>=next){
      const charging=filling>0,speed=crossingSpeed();
      const side=charging||drain===0?-lastEnd:-Math.sign(speed);
      if(launch(side,-side*Math.abs(speed))){
        lastEnd=side;
        if(charging)filling--;
        next=time+between(.006,.014);
      }
    }
    for(let i=electrons.length-1;i>=0;i--){
      const e=electrons[i];drift(e);
      if(e.mode==='out'&&e.age>=e.duration){electrons.splice(i,1);tally.extracted++;}
    }
    occupied=sheet=clearing=0;
    for(const e of electrons)if(nearSurface(e)){
      occupied++;
      if(Math.abs(e.x)<gate)sheet++;
      if(e.exit)clearing++;
    }
  }
  function status(x=0){return section.surface(x);}
  // Restore a genuine initial frame even when reset is pressed while paused.
  const initialH=holes.map(h=>({...h,slot:h.b.missing}));
  const initialE=electrons.map(e=>({...e}));
  const initialSeed=seed;
  let timer=thermalClock(dt,step);
  function reset(){
    time=elapsed=occupied=sheet=clearing=next=0;
    seed=initialSeed;cycle=true;voltage=target=filling=0;lastEnd=1;
    section.restart();setBias(.10,0);
    pair=null;events.length=0;nextThermal=3.2;thermalIndex=0;waves.length=0;reserved.clear();
    timer=thermalClock(dt,step);
    for(const k of Object.keys(tally))tally[k]=0;
    for(const b of bonds)b.missing=-1;
    holes.length=0;
    for(const {slot,...h} of initialH){h.b.missing=slot;holes.push(h);}
    electrons.splice(0,electrons.length,...initialE.map(e=>({...e})));
  }
  return {atoms,bonds,holes,electrons,section,reset,advance:seconds=>timer.advance(seconds),junctionGap,fringeWidth,junction,nType,inSi,
    gate,outer,depth,contact,ports,mouth,radius,limit,period,tally,carriersPerSide,capacity:256,
    setManual,setCycle,setBias,status,driftSpeed,generatePair,pairSite,waves,viewPoint,viewHole,
    get eventLabel(){return pair?.focus?pair.label:'';},
    get pairFocused(){return !!pair?.focus;},
    get drain(){return drain;},get bulk(){return bulk;},get threshold(){return threshold;},
    get time(){return time;},get vgs(){return voltage;},get cycle(){return cycle;},
    get flow(){return flow;},get band(){return band;},get sheet(){return sheet;},get target(){return target;}};
}

// Quasi-static, low-VDS section. The effective doping, flat-band voltage and
// oxide coupling illustrate this device's threshold and body coefficient.
// They are independent of the exaggerated vertical scale of the drawing.
function mosSection(device,m){
  const {scale,stack,layout}=device,half=m.outer/scale,gate=m.gate/scale;
  const vt=.02585,ni=1e10,na=3e16,nd=1e18,gamma=.42,mobility=300,saturation=1e5;
  const phiP=vt*Math.log(na/ni),phiN=vt*Math.log(nd/ni);
  const coupling=Math.sqrt(2*1.602176634e-19*na/(11.7*8.8541878e-14))*1e-4/gamma;
  const flat=.49-2*phiP-gamma*Math.sqrt(2*phiP);
  const depth=[0,.00025,.0005,.001,.0015,.002,.003,.004,.0055,.007,.009,.012,.016,.023,.034,.048,.065,.085];
  for(let j=1;j<=38;j++)depth.push(.085+(stack.body-.085)*j/38);
  const edge=gate-.016,contact=m.contact/scale;
  const top=x=>Math.abs(Math.abs(x)-contact)<=layout.cut/2?{contact:true,offset:phiN}:
      {oxide:Math.abs(x)<=gate+1e-9?coupling:0};
  // Resolve the change of boundary at ±600 nm and the end of the
  // extension at ±584 nm with cell faces, not whole cells of extra gate.
  const right=[...Array.from({length:20},(_,i)=>(i+1)/40),
    .524,.544,.560,.571,.578,.582,.586,.590,.594,.598,.602,.606,.610,.614,
    .618,.622,.629,.640,.656,.676,.700,.730,.760,.790,.820,.850,.880,.910,
    .940,.970,1,1.04,half];
  const grid=Float64Array.from([...right.slice().reverse().map(x=>-x),0,...right]);
  const setup={half,grid,columns:grid.length,depth,vt,ni,top,mobility,saturation,
    dopant:(x,h)=>Math.abs(x)>=edge&&h<=m.junction(x*scale)/scale?nd:-na};
  const solver=siliconPoisson(setup);
  const transport=electronContinuity({...setup,dx:solver.dx,offset:phiN});
  const coupled=coupledSection(solver,transport,2*edge);
  let lastG,lastD,lastB,version=0,stats;
  function solve(vg,vd,vb){
    if(vg===lastG&&vd===lastD&&vb===lastB)return null;
    stats=coupled.solve(vg-phiP-flat,vd,vb,vb-phiP);
    lastG=vg;lastD=vd;lastB=vb;version++;
    return stats;
  }
  function sample(x,h){
    const s=solver.sample(x,h),fn=coupled.field.sample(x,h);
    s.v=s.psi-phiN;s.u=-s.v;
    s.vn=fn.psi;s.gx=-fn.ex;s.gy=-fn.ey;s.mobility=mobility/mobilityReduction(mobility,saturation,s.ex,s.ey);
    s.n=ni*Math.exp((s.psi-s.vn)/vt);s.p=ni*Math.exp((lastB-s.psi)/vt);
    return s;
  }
  const carriers=sample;
  function surface(x){
    if(Math.abs(x)>=edge)return x<0?'N⁺ source':'N⁺ drain';
    const {p,n}=carriers(x,0);
    if(p>na)return 'Accumulation';
    if(n<p)return 'Depletion';
    return n<na?'Weak inversion':'Strong inversion';
  }
  const threshold=b=>flat+2*phiP+gamma*Math.sqrt(2*phiP-b);
  const deficit=psi=>Math.max(0,(psi+phiP-lastB)/vt);
  const holeCost=(x,h)=>deficit(solver.sample(x,h).psi);
  // Half density provides a length for particle placement only. The tint
  // uses the continuous majority-carrier deficit all the way into the bulk.
  function width(x){
    let a=0,b=stack.body;
    for(let k=0;k<16;k++){
      const h=(a+b)/2;
      if(holeCost(x,h)>Math.LN2)a=h;else b=h;
    }
    return (a+b)/2;
  }
  function tint(pixels,lines,depthAt){
    solver.raster(lines,(i,psi,j,w,k,t)=>{
      pixels[4*i]=Math.round(255*(1-Math.exp(-deficit(psi))));
      const v=(1-t)*coupled.field.atColumn(k,j,w)+t*coupled.field.atColumn(k+1,j,w);
      const n=ni*Math.exp((psi-v)/vt);
      pixels[4*i+1]=Math.round(255*n/(n+2*nd));
      pixels[4*i+3]=255;
    },depthAt);
  }
  function restart(){coupled.reset();lastG=undefined;}
  return {solve,sample,threshold,mobility,saturation,restart,get stats(){return stats;},nd,half,gate,contact,depth,grid,dx:solver.dx,phiP,phiN,
    holeCost,width,tint,carriers,surface,na,vt,edge,columns:solver.columns,get version(){return version;}};
}
