'use strict';
// Symmetric abrupt junction. Coordinates and playback seconds are display units.
// V = Vp - Vn. At 300 K the zero-bias barrier is 24 kT, about 0.62 eV.
const pnPhysics=(()=>{
  const width=11.4,height=4.38,depth=3.84,radius=.064,edge0=1.12,contactTime=.35;
  // Leave optical clearance at the beveled boundaries.
  const bounds=[width,height,depth].map(d=>d/2-.16);
  const vt=8.617333262145e-5*300,builtIn=24*vt,limit=.60;
  const clip=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
  // Ideal steady current in units of Is. The display compresses both signs
  // with the same continuous map. Split it between the rate of sampled
  // transfers and the visual weight of one packet. Only an actual exchange
  // at the two contacts can contribute to motion in the metal.
  const fullScale=Math.asinh(Math.expm1(limit/vt));
  const relativeCurrent=v=>Math.expm1(v/vt);
  let bias,barrier,edge,supply,rate,packet;
  function setBias(volts){
    if(!Number.isFinite(volts))throw new TypeError('Expected a finite voltage');
    bias=clip(volts,-limit,limit);
    barrier=24-bias/vt;
    edge=edge0*Math.sqrt(barrier/24);
    const current=relativeCurrent(bias);
    const scaled=Math.asinh(Math.abs(current))/fullScale;
    rate=1.65*scaled**.59;
    packet=Math.sign(current)*1.27*scaled**.41;
    supply=bias>0?scaled:0;
  }
  setBias(0);
  // Electron energy in kT, measured from the N plateau. The electrostatic
  // potential rises to the right. Both profiles share the same moving edges.
  function potential(x){
    const s=clip(x/edge,-1,1);
    return barrier*(s>=0 ? .5*(1-s)**2 : 1-.5*(1+s)**2);
  }
  function field(x){return -(barrier/edge)*Math.max(0,1-Math.abs(x)/edge);}
  // Majority concentration relative to the corresponding neutral region.
  // The P side is the mirror image of the N side. The optical profile uses
  // the mean over a thermal ensemble, never the sparse instantaneous dots.
  const majority=x=>Math.exp(-potential(Math.abs(x)));
  function depletionProfile(out,half=edge,step=barrier){
    for(let i=0;i<out.length;i++){
      const x=.5*width*i/(out.length-1);
      const u=half>0?Math.max(0,1-x/half):0;
      out[i]=Math.round(255*(1-Math.exp(-.5*step*u*u)));
    }
  }
  function electrons(count=46){
    return thermalEnsemble({count,bounds,seed:271828,sigma:.73,correlation:.22,
      energy:potential,force:x=>-field(x),
      // Majority supply from the ohmic ends in the neutral material only.
      // The junction field always points toward P, even under forward bias.
      flow:x=>supply ? -.27*supply*clip((x-edge)/.4,0,1) : 0});
  }
  function lattice(){
    const {atoms,bonds,grid}=diamondLattice();
    // Six representative sites per side, staggered in depth. A half-turn
    // about y maps each tetrahedral site to a site in the opposite half.
    const sites=[[1,3,-1],[2,-2,0],[4,2,2],[5,-1,-1],[8,2,-2],[8,-2,2]];
    for(const side of [-1,1])for(const [i,j,k] of sites){
      const atom=grid.get([i*side,j,k*side].join(','));
      if(!atom||atom.links.length!==4)throw Error('Expected an interior dopant site');
      atom.dopant=side<0?'B':'P';
    }
    return {atoms,bonds};
  }
  // A reversible teaching sequence on the same lattice. Its clock orders
  // events for inspection. It does not represent a fabrication time scale.
  function formation({atoms,bonds}){
    const duration=14,stages=[
      [0,'Intrinsic silicon','Undoped lattice'],[1.6,'Doping','Dopants ionize'],
      [5,'Diffusion','Carriers spread'],[8.2,'Built-in field','Field N → P'],
      [12.3,'Equilibrium','Zero net current']
    ];
    const ramp=(t,a,b)=>{
      const f=clip((t-a)/(b-a),0,1);return f*f*(3-2*f);
    };
    const blend=(a,b,f)=>({x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f,z:a.z+(b.z-a.z)*f});
    const lookup=new Map(bonds.map(b=>[[b.x,b.y,b.z].map(k=>Math.round(k/.27)).join(),b]));
    // Bond centers in eighths of a cell, anchored to the selected B sites.
    // The last two tracks meet a minority carrier on opposite sides of x=0.
    // The other vacancies keep hopping between adjacent bonds at equilibrium.
    const tracks=[
      {i:8,j:-2,start:2.68,path:[[-15,-4,-3],[-13,-4,-1],[-15,-2,-1]],period:1.49},
      {i:8,j: 2,start:2.03,path:[[-17,2,5],[-15,4,5],[-15,2,3],[-17,4,3]],period:1.72},
      {i:5,j:-1,start:2.32,path:[[-9,-4,3],[-11,-4,1],[-11,-2,3],[-9,-2,1]],period:1.26},
      {i:4,j: 2,start:3.15,path:[[-9,2,-3],[-7,4,-3],[-5,4,-1],[-7,4,-3]],period:1.88},
      {i:2,j:-2,start:3.49,path:[[-3,-4,1],[-5,-4,-1],[-3,-4,1]],hops:[4.76,5.77],meet:8.12},
      {i:1,j: 3,start:2.89,path:[[-3,6,3],[-1,4,3],[1,2,3],[3,2,1],[3,4,-1]],hops:[7.62,8.57,9.42,10.25],meet:11.74}
    ];
    for(const tr of tracks){
      const site=i=>atoms.find(a=>a.i===i&&a.j===tr.j&&a.dopant);
      tr.donor=site(tr.i);tr.acceptor=site(-tr.i);
      tr.path=tr.path.map(coords=>lookup.get(coords.join()));
      if(!tr.acceptor.links.includes(tr.path[0]))throw Error('Vacancy must start at the acceptor');
    }
    function vacancy(tr,t){
      // Arrival slot is the end of the new bond next to the shared atom.
      const {path,hops,period,start}=tr;
      const first=start+1.34;
      const step=hops?hops.filter(x=>t>x+.55).length:
        Math.max(0,Math.floor((t-first-.55)/period)+1);
      const b=path[step%path.length],last=path[(step+path.length-1)%path.length];
      const side=step?last.nb.find(k=>k.to===b).side:Number(b.b===tr.acceptor);
      const when=hops?hops[step]:first+step*period;
      const next=t>=when?b.nb.find(k=>k.to===path[(step+1)%path.length]):null;
      return {b,side,next,f:next?clip((t-when)/.55,0,1):0,age:1};
    }
    function sample(t){
      t=Math.max(0,t);
      const stage=stages.filter(([start])=>t>=start).length-1;
      const growth=.52*ramp(t,5.6,8.34)+.48*ramp(t,8.43,12.3);
      const ionization=new Map(),missing=new Map(),pairs=[],waves=[];
      for(const [k,tr] of tracks.entries()){
        const {donor:d,acceptor:a,start,meet}=tr;
        const release=ramp(t,start,start+.84);
        ionization.set(a,release);ionization.set(d,release);
        if(!release)continue;
        const h=vacancy(tr,t),target=h.b.slots[h.side];
        if(t>=meet){
          if(t-meet<1.05)waves.push({origin:target,b:h.b,t:t-meet,heat:true});
          continue;
        }
        missing.set(h.b,h.side);
        if(h.next)missing.set(h.next.to,h.next.side);
        // Deterministic thermal excursions make a backward scrub exact.
        const noise=j=>.25*Math.sin((1.47+.21*k)*t+1.92*j+3*k)+
          .145*Math.cos(t*(3.39+.17*j)+1.23*k+j)+.064*Math.sin(7.15*t+2.7*j+k);
        const center=k===5 ? .94 : d.x;
        let p={x:center+noise(0),y:d.y+noise(1),z:d.z+noise(2)};
        if(k===4){
          const f=ramp(t,5.2,7.91);
          p.x=1.08-1.89*f+noise(0)*.57;
          p.z+=.51*Math.sin(f*Math.PI);
        }
        if(!meet){
          // Once released, a conduction electron is not tied to its donor.
          // Spread samples through N with distinct lateral phases and depths.
          const f=ramp(t,start+.35,start+2.92);
          const spread={
            x:3.32+1.60*Math.sin(t*(.49+.053*k)+k*1.78)+noise(0),
            y:1.38*Math.cos(t*(.60+.043*k)+k*2.03)+noise(1),
            z:1.20*Math.sin(t*(.78+.019*k)+k*2.26)+noise(2)
          };
          // The leftmost excursion grazes the weak-field fringe then turns.
          if(k===3)spread.x-=growth*.40*Math.pow(.5+.5*Math.sin(t*1.81),4);
          p=blend(p,spread,f);
        }
        p=blend(d,p,release);
        const capture=meet?ramp(t,meet-.78,meet):0;
        p=blend(p,target,capture);
        const tracked=k===4&&t>5&&t<meet?'electron':k===5&&t>7.62&&t<meet?'hole':null;
        pairs.push({p,h,a,release,capture,tracked});
      }
      return {stage,title:stages[stage][1],description:stages[stage][2],doping:ramp(t,1.6,4.36),
        growth,half:edge0*growth,drop:builtIn*growth*growth,ionization,missing,pairs,waves};
    }
    return {sample,duration,stages};
  }
  function dist2(a,b){return (a.x-b.x)**2+(a.y-b.y)**2+(a.z-b.z)**2;}
  // One signed packet per paired terminal exchange. Spread its displacement
  // over a short interval so a single pair is visible in both leads. The
  // pulse has unit area, zero velocity at both ends and no long-term tail.
  function leads(){
    const pulses=[];
    let travel=0,target=0;
    function transfer(amount){
      if(!amount)return;
      target+=amount;
      pulses.push({amount,t:0,applied:0,duration:amount>0?1.37:1.13});
    }
    function advance(dt){
      for(let i=pulses.length-1;i>=0;i--){
        const p=pulses[i];
        // Only the tail of a visual interpolation is retired at polarity
        // reversal. Preserve all positions and the actual event counters.
        if(p.amount*bias<=0){
          target-=p.amount*(1-p.applied);pulses.splice(i,1);continue;
        }
        p.t=Math.min(1,p.t+dt/p.duration);
        const progress=p.t*p.t*(3-2*p.t);
        travel+=p.amount*(progress-p.applied);p.applied=progress;
        if(p.t===1)pulses.splice(i,1);
      }
    }
    return {transfer,advance,get travel(){return travel;},get target(){return target;}};
  }
  function population(){
    const {atoms,bonds}=lattice(),dt=1/120,n=26;
    // A small reserve permits contact injection before the earlier packet
    // recombines. A used slot returns only when a pair has actually vanished.
    const capacity=5,reserve=[],wire=leads();
    const e=electrons(n+2+capacity),holes=[],free=[],waves=[],captures=[];
    const stats={hops:0,recombined:0,generated:0,collected:0,refilled:0};
    let seed=1234567,time=0;
    const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)+.5)/4294967296;
    const clock=()=>-Math.log(random());
    const lateral=k=>(random()*2-1)*bounds[k];
    const pick=list=>list[Math.floor(random()*list.length)];
    const pos=i=>({x:e.display[3*i],y:e.display[3*i+1],z:e.display[3*i+2]});
    const choose=fn=>pick(bonds.filter(b=>b.missing<0&&fn(b)));
    function occupy(h,b,side){
      b.missing=side;h.b=b;h.next=null;h.wait=clock()+.065;h.age=0;
    }
    for(let i=0;i<e.count;i++){
      const h={b:null,next:null,lock:false,age:0,flight:0,swept:false};
      const c={i,lock:false,age:1,flight:0,returning:false};
      if(i<n){
        const b=choose(b=>b.x<0&&random()<majority(b.x));
        occupy(h,b,random()<.5?0:1);h.age=1;
      }
      if(i>=n)h.lock=c.lock=true;
      if(i>=n+2)reserve.push({c,h});
      holes.push(h);free.push(c);
    }
    // A neutral-region generation and a swept junction pair can overlap
    // during a bias change. Each has its own reserved electron and vacancy.
    const sources=[false,true].map((sweep,k)=>({
      sweep,pair:null,spare:{c:free[n+k],h:holes[n+k]},next:1.35
    }));
    // A choice changes the next example, never a particle already in flight.
    // Select paths for visibility. Their order is not a leakage-current ratio.
    let focus='auto',example=0,attempts=0,notice='',noticeUntil=0;
    function selectOrigin(value){
      if(!['auto','p','n','junction'].includes(value))throw Error('Unknown origin');
      focus=value;example=attempts=0;
    }
    function report(text){notice=text;noticeUntil=time+1.05;}
    function event(){
      if(bias>=0)return 'Thermal motion';
      const p=sources[1].pair;
      if(!p)return time<noticeUntil?notice:'Thermal motion';
      const {route,c,h}=p;
      if(p.t<p.release)return route==='p'?'Thermal pair in P':route==='n'?'Thermal pair in N':'Depletion pair';
      if(route==='p'&&e.display[3*c.i]<-edge)return 'e⁻ diffusion';
      if(route==='n'&&h.b.x>edge)return 'h⁺ diffusion';
      return route==='p'?'e⁻ drift to N':route==='n'?'h⁺ drift to P':'Field drift';
    }
    let nextForward=.16,transferClock=0,reverseClock=0,wasReverse=false,collecting=null;
    // Illustrate selected successful forward crossings. Give an already
    // visible majority carrier its high-energy flight near the barrier.
    // Scattering and ordinary bond hops continue for all other carriers.
    function launch(){
      const candidates=free.filter(c=>!c.lock&&c.age>.5&&c.flight<=time&&e.display[3*c.i]>0);
      const vacancies=holes.filter(h=>!h.lock&&!h.next&&h.age>.5&&h.flight<=time&&h.b.x<0);
      const h=vacancies.sort((a,b)=>b.b.x-a.b.x)[0];
      const c=candidates.sort((a,b)=>e.display[3*a.i]-e.display[3*b.i])[0];
      if(h&&(!c||random()<.42)){
        h.flight=time+2.6;h.wait=Math.min(h.wait,.62);
      }else if(c)c.flight=time+1.9;
    }
    function flights(){
      for(const c of free)if(c.flight>time){
        const k=3*c.i,x=e.pos[k];
        const forward=!c.lock&&bias>0;
        if((!forward&&!c.returning)||bias<0||x< -edge-.11){c.flight=0;continue;}
        // Condition the longitudinal flight on enough kinetic energy to
        // crest the barrier, slowing on the way up. Leave y/z stochastic.
        const speed=.73*Math.sqrt(2*(barrier-potential(x)+1.45));
        e.vel[k]=Math.min(e.vel[k],-speed);
      }
    }
    function inject(){
      if(bias<=0){transferClock=0;nextForward=.16;return;}
      transferClock+=rate*dt;
      if(transferClock<nextForward)return;
      transferClock=0;nextForward=.83+.34*random();
      if(reserve.length){
        const {c,h}=reserve[reserve.length-1];
        if(injectAtContacts(c,h)){
          reserve.pop();
          wire.transfer(packet);
        }
      }
      if(reserve.length<capacity)launch();
    }
    function pulse(b,origin,heat){
      waves.push({b,origin,t:0,heat});
    }
    function hop(h,walk=null){
      if(h.lock||!h.b)return;
      h.age+=dt;
      // Finish removing the bond electron at the P contact before the
      // vacancy can hop away. Generated pairs have their own release time.
      if(h.age<contactTime)return;
      if(h.next){
        h.f+=dt/h.duration;
        if(h.f>=1){
          h.b.missing=-1;h.b=h.next.to;h.next=null;
          h.wait=clock()+.10;stats.hops++;
        }
        return;
      }
      // A continuous-time vacancy walk. A neighboring electron moves in
      // the opposite direction. At most one hop may reserve a bond at a time.
      const b=h.b;
      if(bias<=0||b.x>edge)h.flight=0;
      // A selected minority hole still moves one occupied bond at a time.
      // If another vacancy took its next site, sample a new walk.
      if(walk&&b.x>edge){
        if(!walk.length||walk[0].to.missing!==-1)walk.splice(0,walk.length,...holeWalk(b));
        if(walk.length){
          h.wait=Math.min(h.wait,.27)-dt*2.8;
          if(h.wait<=0){
            h.next=walk.shift();h.next.to.missing=h.next.side;h.f=0;
            h.duration=.31+.10*random();
          }
          return;
        }
      }
      const climbing=h.flight>time;
      const U=potential(-b.x);
      let total=0;
      for(const link of b.nb){
        const t=link.to;
        if(t.missing!==-1){link.rate=0;continue;}
        const dx=t.x-b.x;
        const drive=U-potential(-t.x)+1.42*supply*dx;
        link.rate=.275*(drive>0?1+Math.min(10,drive):Math.exp(drive));
        if(climbing)link.rate=dx>0 ? 7 : dx===0 ? .24 : 0;
        if(h.swept&&bias<0&&Math.abs(b.x)<=edge){
          if(dx<0&&drive>0)link.rate=Math.max(link.rate,4.2);
          // At a cropped surface the next available route toward P may
          // start with a lateral hop. Favor paths with an open exit.
          if(dx===0&&t.nb.some(k=>k.to.x<t.x&&k.to.missing<0))link.rate=1.8;
        }
        total+=link.rate;
      }
      h.wait-=dt*total;
      if(h.wait>0||!total)return;
      let roll=total*random();
      for(const link of b.nb){
        roll-=link.rate;
        if(roll>=0)continue;
        h.next=link;link.to.missing=link.side;h.f=0;
        h.duration=climbing ? .16+.08*random() : (.37+.20*random())/Math.sqrt(Math.max(1,link.rate*2.3));
        break;
      }
    }
    function capture(c,h,source=null){
      c.lock=h.lock=true;
      const from=pos(c.i),target=h.b.slots[h.b.missing];
      const job={c,h,from,target,b:h.b,t:0,duration:.51+.19*Math.sqrt(dist2(from,target)),source};
      captures.push(job);
    }
    function injectAtContacts(c,h){
      const b=choose(b=>b.x< -4.94)||choose(b=>b.x< -4)||choose(b=>b.x< -3);
      if(!b)return false;
      e.enter(c.i,bounds[0],lateral(1),lateral(2),-.52-random(),random()-.5,random()-.5);
      c.flight=h.flight=0;
      c.age=0;occupy(h,b,random()<.5?0:1);c.lock=h.lock=false;
      stats.refilled++;return true;
    }
    function exchange(){
      for(const c of free){
        if(c.lock||c.age<.36)continue;
        const p=pos(c.i);
        if(Math.abs(p.x)<edge+.02)continue;
        let hit=null,best=1.18**2;
        for(const h of holes){
          if(h.lock||h.next||h.age<.45||p.x*h.b.x<=0||Math.abs(h.b.x)<edge)continue;
          const d=dist2(p,h.b.slots[h.b.missing]);
          if(d<best){best=d;hit=h;}
        }
        if(hit)capture(c,hit);
      }
      for(let k=captures.length-1;k>=0;k--){
        const job=captures[k],{h,c,b,duration}=job;
        job.t+=dt;
        if(job.t<duration)continue;
        if(h.b){
          b.missing=-1;h.b=null;
          pulse(b,job.target,true);stats.recombined++;
        }
        if(job.t<duration+.22)continue;
        if(job.source){
          job.source.spare={c,h};
          job.source.next=time+(job.source.sweep ? .22 : 1.35+1.5*random());
        }
        else reserve.push({c,h});
        captures.splice(k,1);
      }
    }
    // Sample a thermal random walk conditional on its *outcome*. There is
    // no field pulling an electron through neutral P material. At the first
    // encounter with the junction, hand it to the regular field integrator.
    // Only the longitudinal coordinate is selected. Scattering in y,z stays live.
    function electronWalk(x,returns){
      for(let trial=0;trial<256;trial++){
        const path=[x];
        let here=x;
        for(let k=1;k<=15;k++){
          here+=(random()<.5?-1:1)*(.15+.09*random());
          path.push(here);
          if(here>=-edge){
            if(!returns&&k>=7&&path.some(y=>y<x-.03))return path;
            break;
          }
          if(returns&&k===10&&Math.abs(here-x)<.23)return path;
        }
      }
      // Rare fallback when a short first passage was not sampled.
      return null;
    }
    function holeWalk(b){
      for(let trial=0;trial<80;trial++){
        const path=[];
        let here=b;
        while(path.length<6){
          const next=pick(here.nb.filter(k=>k.to.missing===-1||k.to===b));
          if(!next)break;
          path.push(next);here=next.to;
          if(here.x<=edge){
            if(path.length>=3)return path;
            break;
          }
        }
      }
      return [];
    }
    function diffuse(pair){
      const {c,walk}=pair,k=3*c.i;
      if(e.pos[k]>=-edge||bias>=0){pair.walk=null;return;}
      const u=(pair.t-pair.release+dt)/.156,idx=Math.floor(u);
      if(idx+1>=walk.length){pair.walk=null;return;}
      const x=walk[idx]+(u-idx)*(walk[idx+1]-walk[idx]);
      e.vel[k]=clip((x-e.pos[k])/dt,-1.85,1.85);
    }
    function startPair(source){
      const {sweep,spare}=source;
      const route=!sweep?'thermal':focus==='auto'?['p','junction','n','p'][example%4]:focus;
      const sign=sweep?(route==='p'?-1:1):(stats.generated%2?1:-1);
      const eligible=b=>route==='junction'?Math.abs(b.x)<edge*.48:
        sweep?b.x*sign>edge+.56&&b.x*sign<edge+1.28:b.x*sign>edge+1.1&&b.x*sign<4.4;
      const closeUp=stats.generated===0&&!sweep;
      const b=(closeUp&&choose(b=>b.z>.62&&Math.abs(b.y)<.87&&eligible(b)))||
        choose(b=>b.z>.18&&Math.abs(b.y)<1.45&&eligible(b));
      if(!b)return;
      const {h,c}=spare;source.spare=null;
      c.flight=h.flight=0;c.returning=false;h.swept=sweep;
      occupy(h,b,random()<.5?0:1);
      const origin=b.slots[b.missing];
      pulse(b,origin,false);
      const dx=route==='junction' ? .18 : .05;
      const returns=route==='p'&&attempts++%2===1;
      const walk=route==='p'?electronWalk(origin.x+dx,returns):route==='n'?holeWalk(b):null;
      source.pair={c,h,origin,t:0,b,sweep,release:sweep ? .88 : 1.02,dx,route,walk,returns};
      if(sweep){reverseClock=0;example++;}
      stats.generated++;
    }
    function followPair(source){
      const pair=source.pair;
      const {c,h,origin,release,sweep}=pair;
      const then=pair.t;pair.t+=dt;
      if(pair.t<release)return;
      if(then<release){
        e.enter(c.i,origin.x+pair.dx,origin.y+.22,origin.z+.09,
          pair.route==='junction' ? .60:random()-.5,.25,random()-.5);
        h.age=.5;
      }
      const sweeping=sweep&&bias<0;
      if(pair.route==='p'&&pair.walk)diffuse(pair);
      if(!sweeping)pair.walk=null;
      // One example ends locally. A recombination in P moves no charge
      // through the contacts and contributes no packet to the leads.
      const local=sweeping&&pair.returns&&e.display[3*c.i]< -edge;
      if(!local||h.next){
        h.lock=false;
        if(sweeping&&h.b.x> -edge)h.wait=Math.min(h.wait,.32);
        hop(h,pair.route==='n'?pair.walk:null);h.lock=true;
      }else if(pair.t>pair.release+1.55){
        const from=pos(c.i);
        const partner=holes.filter(v=>v===h||(!v.lock&&!v.next&&v.age>.45&&v.b.x< -edge))
          .sort((a,b)=>dist2(from,a.b)-dist2(from,b.b))[0];
        if(dist2(from,partner.b)<2.3){
          h.swept=false;h.lock=false;capture(c,partner,source);source.pair=null;
          report('Recombination');return;
        }
      }
      if(h.next)return;
      const p=pos(c.i);
      // A vacancy lives on a discrete bond center. A near-neutral edge
      // site counts as part of its reservoir even between two lattice planes.
      if(bias<0&&p.x>edge&&h.b.x<0&&majority(h.b.x)>.67&&!collecting){
        // Both carriers have joined their majority reservoirs. One
        // electron is extracted at N while another fills a vacancy at P.
        const out=free.filter(f=>!f.lock&&f.age>.4&&e.display[3*f.i]>edge)
          .sort((a,b)=>e.display[3*b.i]-e.display[3*a.i])[0];
        const left=holes.filter(v=>!v.lock&&!v.next&&v.age>.4&&v.b.x< -edge)
          .sort((a,b)=>a.b.x-b.b.x)[0];
        if(!out||!left)return;
        out.lock=left.lock=true;
        collecting={source,c:out,h:left,from:pos(out.i),t:0,route:pair.route};
        report('Collection');
        wire.transfer(packet);
        h.swept=c.returning=false;c.lock=h.lock=false;c.age=1;
        source.pair=null;return;
      }
      if(!sweeping&&pair.t>2.22&&dist2(p,h.b.slots[h.b.missing])<1.7){
        h.swept=c.returning=false;capture(c,h,source);source.pair=null;return;
      }
      if(pair.t<(sweeping?8.4:5.8))return;
      // A local partner may recombine instead of the original electron
      // or hole. This keeps each carrier visible until its actual capture.
      const nearby=holes.find(v=>!v.lock&&!v.next&&v.age>.45&&dist2(p,v.b)<1.5);
      const nearE=free.find(f=>!f.lock&&f.age>.45&&dist2(pos(f.i),h.b)<1.5);
      if(nearby){h.lock=false;capture(c,nearby,source);}
      else if(nearE){c.lock=false;c.age=1;capture(nearE,h,source);}
      else if(dist2(p,h.b)<3.8)capture(c,h,source);
      else{
        // If the bias was removed after separation, sample the thermal
        // return path. Do not book an extraction that never took place.
        if(bias>=0&&pair.t>7.5&&c.flight<=time&&p.x>0&&h.b.x<0){
          c.returning=true;c.flight=time+1.8;
        }
        return;
      }
      if(sweeping)report('Recombination');
      h.swept=c.returning=false;source.pair=null;
    }
    function generation(){
      const reverse=bias<0,source=sources[reverse?1:0];
      if(reverse&&!wasReverse){
        reverseClock=.92;
        source.next=Math.min(source.next,time+.38);
      }
      wasReverse=reverse;
      if(reverse)reverseClock=Math.min(1,reverseClock+rate*dt);
      if(source.spare&&time>=source.next&&(!reverse||reverseClock>=1))startPair(source);
      for(const s of sources)if(s.pair)followPair(s);
    }
    function step(){
      time+=dt;
      for(let k=waves.length-1;k>=0;k--){
        waves[k].t+=dt;if(waves[k].t>1.05)waves.splice(k,1);
      }
      for(const c of free)if(!c.lock)c.age+=dt;
      for(const h of holes)hop(h);
      if(collecting){
        collecting.t+=dt;
        if(collecting.t>=contactTime){
          const {source,c,h}=collecting;
          h.b.missing=-1;h.b=null;
          source.spare={c,h};source.next=time+.42+.60*random();
          collecting=null;stats.collected++;
        }
      }
      exchange();generation();inject();flights();wire.advance(dt);
    }
    const clockwork=thermalClock(dt,step,e.advance);
    return {atoms,bonds,e,holes,free,captures,waves,stats,advance:clockwork.advance,
      get wireTravel(){return wire.travel;},get wireTarget(){return wire.target;},
      sources,event,selectOrigin,get collecting(){return collecting;},get time(){return time+clockwork.remainder;}};
  }
  return {width,height,depth,radius,bounds,contactTime,potential,field,majority,depletionProfile,electrons,lattice,
    population,formation,setBias,limit,builtIn,relativeCurrent,get packet(){return packet;},
    get bias(){return bias;},get drop(){return builtIn-bias;},get edge(){return edge;}};
})();
