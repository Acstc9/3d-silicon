'use strict';
// Representative transport through the body of the same MOS device. Both
// channel and deeper flow are already part of the terminal flux. No extra
// collector current or assumed beta is added here.
function mosBodyPath(mos,diodes,d){
  const s=mos.section,p=!!s.hole,{scale,stack}=d;
  let flight=null,wait=0,count=0;
  function launch(){
    const {byDepth,total}=s.stats.flux;
    const side=total>0?-1:1;
    const source=diodes.branches[side<0?0:1],sink=diodes.branches[side<0?1:0];
    if(!total||source.volts<=0||sink.volts>=0)return;
    // Sample the current below the diffusion extension at the central face.
    // A small current still gets a visible tracer on the slow teaching clock.
    const weights=byDepth.map((f,i)=>s.depth[i]>stack.extension?Math.max(0,f/total):0);
    const share=weights.reduce((sum,w)=>sum+w,0);
    if(!share)return;
    let mark=share*((.41+count*.61803398875)%1),i=0;
    while(i+1<weights.length&&mark>=weights[i])mark-=weights[i++];
    const x=mos.contact*side,z=-.68-(count%3)*.72;
    const y=-Math.min(stack.body-.105,Math.max(stack.extension+.105,s.depth[i]))*scale;
    const points=[[x,-.21,z],[x,-.87,z],[x*.78,y,z],[x*.42,y,z],[0,y,z],
      [-x*.42,y,z],[-x*.78,y,z],[-x,-.87,z],[-x,-.21,z]];
    const q={source,points,time:0,share,duration:2.15};
    if(p){
      // Reserve a continuous chain including both p+ regions. Adjacent
      // valence electrons fill each vacancy as the hole moves to the drain.
      const graph=bondRoutes(mos.bonds);
      for(const b of mos.bonds)if(b.lane||b.diode||!mos.freeForDiode(b))graph.used.add(b);
      let route;
      try{route=graph.path(points);}catch{return;}
      if(!route[0].implant||!route.at(-1).implant||!route.some(b=>!b.implant))return;
      for(const b of route)b.diode=true;
      Object.assign(q,{graph,route,duration:.097*(route.length-1)});
    }
    flight=q;
  }
  function clear(){
    if(flight?.graph){
      flight.graph.clear();
      for(const b of flight.route)b.diode=false;
    }
    flight=null;
  }
  function advance(dt){
    if(!(dt>0))return;
    if(!flight){
      if((wait-=dt)>0)return;
      launch();
      if(!flight){wait=.12;return;}
    }
    const q=flight;
    if(q.time===q.duration){
      clear();count++;
      wait=.18+.37*Math.max(0,-Math.log10(q.share));
      return;
    }
    q.time=Math.min(q.duration,q.time+dt);
    const fraction=q.time/q.duration;
    if(p){
      q.graph.clear();q.h=q.graph.vacancy(q.route,fraction);
    }else q.e=chargeCurve(q.points,fraction,count);
  }
  function present(gfx){
    const q=flight;
    if(!q)return;
    const follow=diodes.selected===q.source;
    if(q.h)gfx.showHole(q.h,follow);
    if(q.e){gfx.mobile(q.e);if(follow)gfx.track(q.e);}
  }
  function reset(){clear();wait=count=0;}
  return {advance,reset,present,get flight(){return flight;},get count(){return count;}};
}
