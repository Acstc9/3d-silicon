'use strict';
// One branch for each 0.48 × W µm² diffusion. Positive current and
// voltage both refer to P → N. Anchor the 300 K forward branch at a
// rounded, isolated +0.30 V DC reading per junction (S = D = G).
function bodyDiodeCurrent(v,pChannel,width=3){
  const vt=1.380649e-23*300/1.602176634e-19;
  const at300mV=pChannel?1.298e-12:1.579e-12;
  // The isolated reverse DC sweep has a linear section near zero
  // and a leakage plateau. This fit is only for the branch readout.
  const factor=v<0?Math.max(-1,v/vt):Math.expm1(v/vt);
  // Relative slope per µm measured at 150 mV, including perimeter current.
  const perWidth=pChannel?.28926:.28954;
  return (1+(width-3)*perWidth)*at300mV*factor/Math.expm1(.30/vt);
}

function bodyDiodeLabel(amps){
  if(!amps)return '0 A';
  const a=Math.abs(amps);
  const [unit,prefix]=a>=1e-12?[1e-12,'p']:a>=1e-15?[1e-15,'f']:[1e-18,'a'];
  return (amps<0?'−':'+')+Number((a/unit).toPrecision(3))+' '+prefix+'A';
}

// The DC branches run in parallel with channel transport. Animate
// representative forward injections, using the device's own silicon
// bonds, contacts and simulation clock. No camera or probe changes.
function mosBodyDiodes(mos,device){
  const p=!!mos.section.hole;
  const {scale,stack,layout,Z}=device;
  const depth=stack.junction*scale,underSTI=-stack.field*scale-.82;
  const ports=layout.sdY.map(Z).filter(v=>v<0).sort((a,b)=>b-a);
  const branches=[-1,1].map(side=>{
    const terminal=side<0?'S':'D';
    return {side,terminal,label:p?terminal+'–B':'B–'+terminal,
      volts:0,amps:0,event:null,wait:0,count:0};
  });
  let selected=null;
  function bias(){
    const v=p?-mos.vbs:mos.bulk;
    for(const branch of branches){
      const drop=v-(branch.side<0?0:p?mos.vsd:mos.drain);
      branch.volts=Math.abs(drop)<1e-12?0:drop;
      branch.amps=bodyDiodeCurrent(branch.volts,p,device.W);
      if(branch.amps<=0){
        branch.wait=0;
        if(selected===branch)selected=null;
      }
    }
  }
  function select(branch){
    selected=branch&&branch.amps>0&&selected!==branch?branch:null;
    if(selected)selected.wait=0;
  }
  // Find an unoccupied path from the P contact to a recombination site.
  // Keep the long lateral leg below isolation. Leave the PMOS channel
  // lanes and any sites already in use by thermal pairs untouched.
  function route(x,z,inImplant){
    const startX=p?x:bodyTap.x;
    const allowed=b=>!b.lane&&!b.diode&&mos.freeForDiode(b)&&
      Math.abs(b.z-z)<1.85&&b.z<0&&
      (b.y<underSTI+.38||Math.abs(b.x-startX)<.74||Math.abs(b.x-x)<.6)&&
      (!mos.inDiffusion(b)||((p||inImplant)&&Math.abs(b.x-x)<.72));
    const cost=b=>Math.abs(b.x-startX)+Math.abs(b.z-z)-b.y;
    const starts=mos.bonds.filter(b=>Math.abs(b.x-startX)<.65&&b.y>-.86&&allowed(b));
    starts.sort((a,b)=>cost(a)-cost(b));
    const queue=starts.slice(0,6),parent=new Map(queue.map(b=>[b,null]));
    const targetY=inImplant?-.74:-depth-.96;
    let end,best=Infinity;
    for(const b of queue){
      if(parent.get(b)&&Math.abs(b.x-x)<.55&&mos.inDiffusion(b)===inImplant&&
         (inImplant?b.y> -depth+.12:b.y< -depth-.48)){
        const score=Math.abs(b.y-targetY)+Math.abs(b.x-x)+.35*Math.abs(b.z-z);
        if(score<best){end=b;best=score;}
      }
      for(const k of b.nb){
        if(parent.has(k.to)||!allowed(k.to))continue;
        parent.set(k.to,{from:b,k});queue.push(k.to);
      }
    }
    if(!end)return null;
    const hops=[];
    for(let entry=parent.get(end);entry;entry=parent.get(entry.from))hops.push(entry.k);
    hops.reverse();
    const start=parent.get(hops[0].to).from;
    return {start,hops,end};
  }
  function start(branch){
    const x=branch.side*mos.contact;
    const inImplant=branch.count%2===1;
    let path,z;
    for(z of ports){
      path=route(x,z,inImplant);
      if(path)break;
    }
    if(!path)return false;
    const {start,hops,end}=path;
    const goal=end.slots[hops.at(-1).side];
    for(const b of [start,...hops.map(k=>k.to)])b.diode=true;
    const eX=p?bodyTap.x:x;
    const points=[{x:eX,y:-.065,z}];
    if(p)points.push({x:eX,y:underSTI,z},{x:goal.x,y:underSTI,z:goal.z});
    points.push(goal);
    let length=0;
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i];
      length+=Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
    }
    const duration=Math.max(1.48,.098*hops.length,.196*length);
    start.missing=0;
    branch.event={...path,goal,points,length,duration,age:0,
      h:{b:start,side:0,next:null,f:0},i:0,e:points[0]};
    return true;
  }
  function transit(q){
    // Hold the last bond vacancy until the electron arrives. On short
    // electron paths show the initial motion inside the N reservoir.
    const f=Math.min(1,q.age/q.duration);
    const u=Math.min(1,f/.91)*q.hops.length;
    const h=q.h;
    while(q.i<Math.floor(u)){
      h.b.missing=-1;
      const k=q.hops[q.i++];h.b=k.to;h.b.missing=h.side=k.side;
    }
    h.next=q.hops[q.i]||null;h.f=u-q.i;
    if(h.next)h.next.to.missing=h.next.side;
    const fly=Math.max(.36*q.duration,.196*q.length);
    let remaining=q.length*(1-(q.duration-q.age)/fly);
    if(remaining<0){
      const a=q.points[0],phase=q.age*12;
      const r=Math.sin(Math.PI*q.age/(q.duration-fly));
      q.e={x:a.x+.19*r*Math.sin(phase),y:a.y-.32*r*(1+.42*Math.cos(phase*1.3)),
        z:a.z+.18*r*Math.sin(phase*.81)};
      return;
    }
    for(let i=1;i<q.points.length;i++){
      const a=q.points[i-1],b=q.points[i],d=Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
      if(remaining<=d||i===q.points.length-1){
        const r=d?Math.min(remaining/d,1):1;
        const jitter=.069*Math.sin(r*Math.PI);
        q.e={x:a.x+r*(b.x-a.x)+jitter*Math.sin(23*q.age),
          y:a.y+r*(b.y-a.y)+jitter*Math.cos(19*q.age),
          z:a.z+r*(b.z-a.z)+jitter*Math.cos(17*q.age)};
        break;
      }
      remaining-=d;
    }
  }
  function release(q){
    q.h.b.missing=-1;
    if(q.h.next)q.h.next.to.missing=-1;
    q.start.diode=false;
    for(const k of q.hops)k.to.diode=false;
  }
  function advance(dt){
    if(!(dt>0))return;
    bias();
    for(const b of branches){
      // Changing the voltage stops new injection. Let carriers that have
      // already entered silicon complete their encounter.
      if(!b.event){
        if(b.amps<=0||(b.wait-=dt)>0)continue;
        if(!start(b)){b.wait=.12;continue;}
      }
      const q=b.event;
      if(q.age<q.duration){
        q.age=Math.min(q.age+dt,q.duration);transit(q);
        continue;
      }
      // The previous frame showed both carriers at the same site.
      release(q);b.event=null;b.count++;
      mos.waves.push({origin:q.goal,b:q.end,t:0,heat:true});
      // Compress many decades of current without using the path length
      // to imply that a nearby contact supplies more current.
      const period=3.12+6/(1+Math.log1p(Math.max(0,b.amps)/1e-16));
      b.wait=Math.max(.18,period-q.duration);
    }
  }
  function reset(){
    for(const b of branches){
      if(b.event)release(b.event);
      b.event=null;b.wait=b.count=0;
    }
    selected=null;
  }
  function present(gfx){
    for(const b of branches)if(b.event){
      const {h,e,age,duration}=b.event;
      gfx.showHole(h,b===selected);
      const point=age===duration?h.b.points[h.side]:e;
      gfx.mobile(point);
      if(b===selected)gfx.track(point);
    }
  }
  bias();
  return {branches,bias,advance,select,reset,present,get selected(){return selected;}};
}
