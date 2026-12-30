'use strict';

// Distances in µm. Both the drawing and the finite-volume mesh use this
// center section. The two intervals in a cut through a ring share one net.
const guardGeometry={
  X:9.2,Z:5.6,H:5.6,cx:2.2,dx:.2,depth:.8,probe:[2.2,1.3],
  injector:[-7.4,-5.8],remote:[8,8.8],source:[.4,1.6],drain:[2.8,4],
  p:[2.6,2.4,.8],n:[4.4,4.2,.8],well:[4.4,4.2,2],
  junction:.6,wellDepth:2.4,deep:[4.6,4.4,3.6],sweep:.2,
  // The 2D calculation represents a strip normal to the cut.
  width:3,acceptors:1e16,ni:1e10,D:30,lifetime:20e-9,muP:420,vt:.02585
};
function guardBands(r){
  const {cx}=guardGeometry,[a,,w]=r;
  return [-a,a].map(v=>[cx+v-w/2,cx+v+w/2]);
}
const inBand=(x,[a,b])=>x>=a&&x<=b;

// A symmetric five-point graph with one Dirichlet face for each ideal
// collecting edge. Reflecting faces contribute no flux. The very same
// transition rates drive the sample walks in the animation.
function guardSection(mode){
  const g=guardGeometry,{dx,X,H,depth,injector,remote,source,drain}=g;
  const nx=Math.round(2*X/dx),ny=Math.round((H-depth)/dx),size=nx*ny;
  const wells=guardBands(g.well),pBands=guardBands(g.p);
  const xOf=i=>(i%nx+.5)*dx-X;
  const hOf=i=>depth+(Math.floor(i/nx)+.5)*dx;
  const index=(x,h)=>Math.floor((x+X)/dx+1e-8)+Math.floor((h-depth)/dx+1e-8)*nx;
  // The buried implant overlaps both side wells. Its inner and outer
  // junctions separate two disconnected, independently tied P regions.
  const collectors=mode<2?[]:wells.map(([a,b])=>[a-g.sweep,b+g.sweep,0,g.wellDepth+g.sweep]);
  if(mode===3)collectors.push([g.cx-g.deep[0]-g.sweep,g.cx+g.deep[0]+g.sweep,
    g.wellDepth-g.sweep,g.deep[2]+g.sweep]);
  const wellAt=(x,h)=>collectors.some(([a,b,l,r])=>x>=a&&x<=b&&h>=l&&h<=r);
  function clearPath(x,h,u,d){
    // Clip the segment to each collecting rectangle, even at grazing incidence.
    for(const [a,b,l,r] of collectors){
      let t0=0,t1=1;
      if(Math.abs(h-d)<1e-12){
        if(h<l-1e-9||h>r+1e-9)continue;
      }else{
        const p=(l-h)/(d-h),q=(r-h)/(d-h);
        t0=Math.max(0,Math.min(p,q));t1=Math.min(1,Math.max(p,q));
        if(t0>t1+1e-9)continue;
      }
      const start=x+t0*(u-x),end=x+t1*(u-x);
      if(Math.max(start,end)>=a-1e-9&&Math.min(start,end)<=b+1e-9)return false;
    }
    return true;
  }
  const zone=new Int8Array(size),adj=new Int32Array(size*4),tap=new Int8Array(size);
  const injection=[],nodes=[];
  // A negative value marks an absorbing face, zero is a neutral P cell.
  const NW=-1,S=-2,D=-3;
  for(let i=0;i<size;i++){
    const x=xOf(i);
    if(wellAt(x,hOf(i))){zone[i]=NW;continue;}
    nodes.push(i);
    if(i>=nx)continue;
    if(inBand(x,injector))injection.push(i);
    if(inBand(x,remote))tap[i]=1;
    if(mode&&pBands.some(b=>inBand(x,b)))tap[i]=2;
  }
  for(const i of nodes){
    const x=xOf(i);
    const sides=[i%nx===0?i:i-1,i%nx===nx-1?i:i+1,
      i>=nx?i-nx:inBand(x,source)?S:inBand(x,drain)?D:i,i>=size-nx?i:i+nx];
    for(let k=0;k<4;k++){
      const j=sides[k];
      adj[i*4+k]=j>=0&&zone[j]?NW:j;
    }
  }
  const cm=1e-4,charge=1.602176634e-19,kappa=(dx*cm)**2/(g.D*g.lifetime);
  // One graph solves excess minority diffusion and a second solves
  // majority current continuity. P+ is a hole reservoir. Its high-low
  // junction is approximated as reflecting for minority electrons.
  function solve(rhs,electron){
    const u=new Float64Array(size),r=rhs.slice(),p=r.slice(),ap=u.slice();
    const diag=u.slice(),edges=new Int32Array(adj.length);
    let rr=0;
    for(const i of nodes){
      rr+=r[i]*r[i];
      let d=electron?kappa:tap[i]?1:0;
      for(let k=4*i;k<4*i+4;k++){
        const j=adj[k];
        if(j>=0){edges[k]=j;d++;}
        else if(electron){edges[k]=size;d++;}
        else edges[k]=size;
      }
      diag[i]=d;
    }
    const v=new Float64Array(size+1);
    let n=0,initial=rr;
    while(rr>initial*1e-21&&n++<1200){
      v.set(p);
      let den=0;
      for(const i of nodes){
        const k=4*i;
        const w=diag[i]*p[i]-v[edges[k]]-v[edges[k+1]]-v[edges[k+2]]-v[edges[k+3]];
        ap[i]=w;den+=w*p[i];
      }
      const alpha=rr/den;
      let next=0;
      for(const i of nodes){
        u[i]+=alpha*p[i];r[i]-=alpha*ap[i];next+=r[i]*r[i];
      }
      const beta=next/rr;
      for(const i of nodes)p[i]=r[i]+beta*p[i];
      rr=next;
    }
    if(!Number.isFinite(rr)||rr>initial*1e-18)throw Error('Section solve failed');
    return u;
  }
  const rhs=new Float64Array(size);
  for(const i of injection)rhs[i]=1/injection.length;
  const excess=solve(rhs,true),recombination=excess.map(v=>kappa*v);
  const loss=solve(recombination,false);
  const flux={well:0,mos:0,source:0,drain:0,bulk:0,remote:0,ring:0};
  const names=['','well','source','drain'];
  for(const i of nodes){
    for(let k=4*i;k<4*i+4;k++)if(adj[k]<0)flux[names[-adj[k]]]+=excess[i];
    flux.bulk+=recombination[i];
    if(tap[i])flux[tap[i]===2?'ring':'remote']+=loss[i];
  }
  flux.mos=flux.source+flux.drain;
  // Unit drive is one microampere. D in cm²/s, density in cm⁻³,
  // conductivity in S/cm, out-of-plane width in cm.
  const density=1e-6/(charge*g.D*g.width*cm);
  const mv=1e-3/(charge*g.muP*g.acceptors*g.width*cm);
  function potential(i,current){
    const vP=-mv*current*loss[i];
    return vP-1000*g.vt*Math.log1p(density*current*excess[i]/g.acceptors);
  }
  // IN specifies electron flux. Estimate the N+ contact potential from
  // the electron quasi-Fermi potential just outside the junction. Continue
  // the imposed uniform flux half a cell to the boundary. This extra
  // readout does not change the carrier or body voltage solution.
  function injectorVoltage(current){
    if(!current)return 0;
    const n0=g.ni*g.ni/g.acceptors;
    let sum=0;
    for(const i of injection){
      const excessN=density*current*(excess[i]+.5/injection.length);
      const phiP=-mv*current*loss[i]/1000;
      const psi=phiP-g.vt*Math.log1p(excessN/g.acceptors);
      sum+=psi-g.vt*Math.log1p(excessN/n0);
    }
    return sum/injection.length;
  }
  // Cell values of Δψ are defined only in neutral P-type silicon.
  // Interpolate neighboring samples without averaging through a junction.
  function sampleAt(x,h,current){
    if(x< -X||x>X||h<depth||h>H||wellAt(x,h))return null;
    const u=(x+X)/dx-.5,v=(h-depth)/dx-.5;
    let total=0,w=0;
    for(let col=Math.floor(u);col<=Math.floor(u)+1;col++)
      for(let row=Math.floor(v);row<=Math.floor(v)+1;row++){
        const i=row*nx+col;
        if(col<0||col>=nx||row<0||row>=ny||zone[i])continue;
        const a=(1-Math.abs(col-u))*(1-Math.abs(row-v));
        total+=a*potential(i,current);w+=a;
      }
    return w?total/w:null;
  }
  const sample=current=>sampleAt(...g.probe,current);

  // Conventional hole current, in fractions of the injection per face.
  // The quasi-Fermi potential sets this current. Electrostatic potential
  // on the color scale also includes the local carrier-density correction.
  function holeFace(i,side){
    const j=adj[4*i+side];
    if(side===2&&tap[i])return -loss[i];
    return j<0?0:loss[j]-loss[i];
  }
  function holeFlow(x,h){
    if(x<=-X||x>=X||h<depth||h>=H)return null;
    const i=index(x,h);
    if(zone[i]||i>=size)return null;
    const u=(x-xOf(i))/dx+.5,v=(h-hOf(i))/dx+.5;
    return {x:u*holeFace(i,1)-(1-u)*holeFace(i,0),
            h:v*holeFace(i,3)-(1-v)*holeFace(i,2)};
  }
  function currentLines(){
    const lines=[];
    // Each line starts at a contact carrying inward hole flux. Use the
    // contact face currents as a cumulative distribution of starting x.
    for(const [a,b] of mode?[remote,...pBands]:[remote]){
      const contacts=nodes.filter(i=>tap[i]&&inBand(xOf(i),[a,b]));
      const total=contacts.reduce((s,i)=>s+loss[i],0);
      if(!total)continue;
      const count=Math.max(1,Math.round(7*total/flux.bulk));
      for(let m=0;m<count;m++){
        let remaining=total*(m+.5)/count;
        let x=(a+b)/2,h=depth+.001;
        for(const i of contacts){
          if(remaining<=loss[i]){
            x=xOf(i)+dx*(remaining/loss[i]-.5);break;
          }
          remaining-=loss[i];
        }
        const line=[];
        for(let n=0;n<760;n++){
          const p=holeFlow(x,h);
          if(!p)break;
          const speed=Math.hypot(p.x,p.h);
          if(speed<.00018*flux.bulk)break;
          const vx=p.x/speed,vh=p.h/speed;
          const step=.032;
          const u=x+step*vx,d=h+step*vh;
          if(!clearPath(x,h,u,d))break;
          if(n>6&&Math.hypot(line[n-5].x-x,line[n-5].h-h)<.052)break;
          line.push({x,h,vx,vh,speed});
          x=u;h=d;
        }
        if(line.length>4)lines.push(line);
      }
    }
    return lines;
  }
  return {mode,adj,nodes,zone,tap,nx,ny,injection,excess,loss,flux,kappa,density,mv,
    xOf,hOf,index,wellAt,clearPath,potential,injectorVoltage,sample,sampleAt,holeFace,holeFlow,lines:currentLines()};
}

// Map the majority-current field to occupied bonds. A recombining electron
// consumes one hole. Choose its supplying tap by tracing the discrete hole
// flux backwards, then use adjacent bonds for the illustrated valence hops.
function guardBondNetwork(){
  const g=guardGeometry;
  const {atoms,bonds}=diamondLattice({
    pitch:.395,ix:[-24,24],iy:[-14,0],iz:[-15,15],offset:[.036,-.14,-.18],
    inside:a=>Math.abs(a.x)<g.X-.10&&Math.abs(a.z)<g.Z-.11&&a.y>-g.H+.10&&a.y<-.81
  });
  const length2=(b,p)=>(b.x-p.x)**2+(b.y-p.y)**2+(b.z-p.z)**2;
  const validBond=(b,s,sign)=>[b.a,b.b].every(a=>a.z*sign>0&&a.z*sign<2.95)&&
    s.clearPath(b.a.x,-b.a.y,b.b.x,-b.b.y);
  const byMode=new Map();
  function routes(s,sign){
    const key=sign*(1+s.mode);
    if(byMode.has(key))return byMode.get(key);
    const candidates=bonds.filter(b=>validBond(b,s,sign));
    const valid=new Set(candidates);
    const base=guardBands(g.p).concat([g.remote]);
    const walks=base.map(([l,r],region)=>{
      const list=candidates.filter(b=>b.x>l&&b.x<r&&b.y> -1.28&&
        Math.abs(b.slots[0].z)<(region===2?1.5:2.8));
      const count=new Map(list.map(b=>[b,0]));
      for(const b of list){
        for(const edge of b.nb){
          if(valid.has(edge.to)&&!count.has(edge.to)){
            list.push(edge.to);count.set(edge.to,1+count.get(b));
          }
        }
      }
      if(!count.size||(s.mode!==3&&count.size!==valid.size))throw Error('Isolated covalent chain');
      return count;
    });
    const out={candidates,walks};
    byMode.set(key,out);return out;
  }
  function originTap(s,i,rng){
    for(let n=0;n<s.nodes.length;n++){
      const options=[];
      let total=0;
      for(let k=i*4;k<i*4+4;k++){
        const j=s.adj[k];
        if(j>=0&&s.loss[j]<s.loss[i]){
          total+=s.loss[i]-s.loss[j];options.push({j,total});
        }
      }
      if(s.tap[i])total+=s.loss[i];
      const coin=rng()*total,edge=options.find(a=>coin<a.total);
      if(edge){i=edge.j;continue;}
      if(!s.tap[i])throw Error('Hole source missing');
      return s.tap[i]===1?2:s.xOf(i)<g.cx?0:1;
    }
    throw Error('Cyclic flow');
  }
  function supply(s,i,p,rng){
    const region=originTap(s,i,rng),{candidates,walks}=routes(s,p.z>0?1:-1);
    const d=walks[region];
    let end=null,best=Infinity;
    for(const b of candidates){
      const dist=length2(b,p);
      if(dist<best&&d.has(b)&&b.slots.every(t=>s.clearPath(p.x,-p.y,t.x,-t.y))){
        best=dist;end=b;
      }
    }
    if(!end)throw Error('Missing recombination site');
    const path=[end];
    while(d.get(path.at(-1))>0){
      const b=path.at(-1);
      const next=b.nb.filter(k=>d.get(k.to)===d.get(b)-1);
      path.push(next[Math.floor(rng()*next.length)].to);
    }
    path.reverse();
    let side=0;
    const hops=path.map((b,j)=>{
      const next=b.nb.find(k=>k.to===path[j+1]);
      const current={b,side,next};
      if(next)side=next.side;
      return current;
    });
    const first=path[0].slots[0],tap=region===2?8.4:g.cx+(region?1:-1)*g.p[0];
    return {hops,point:end.slots[side],region,start:{x:tap,y:-.10,z:first.z}};
  }
  const sites=new Map();
  for(const a of atoms){
    if(a.links.length<4)continue;
    const key=[a.x,a.y,a.z].map(v=>Math.floor(v/1.75));
    const d=length2(a,{x:1.75*(key[0]+.5),y:1.75*(key[1]+.5),z:1.75*(key[2]+.5)});
    if(!sites.has(key.join())||d<sites.get(key.join()).d)sites.set(key.join(),{a,d});
  }
  const dopants=Array.from(sites.values(),p=>p.a);
  function inWell(p,mode){
    const x=Math.abs(p.x-g.cx),z=Math.abs(p.z),h=-p.y;
    const [rx,rz,w]=g.well;
    if(mode>=2&&h<=g.wellDepth&&x<rx+w/2&&z<rz+w/2&&
      (x>rx-w/2||z>rz-w/2))return true;
    return mode===3&&h>=g.wellDepth&&h<=g.deep[2]&&x<g.deep[0]&&z<g.deep[1];
  }
  // Leave the injection strip to the junction walks. In the outer silicon
  // reserve disjoint pairs of bonds for local majority-carrier exchange.
  const edge=[],taken=new Set(),rnd=guardRandom(3620);
  const allowed=b=>Math.abs(b.a.z)>3&&Math.abs(b.b.z)>3&&!taken.has(b);
  for(const b of bonds){
    if(!allowed(b)||rnd()>.047)continue;
    const choices=b.nb.filter(k=>allowed(k.to));
    if(!choices.length)continue;
    const next=choices[Math.floor(rnd()*choices.length)];
    taken.add(b);taken.add(next.to);
    edge.push({b,next,phase:rnd()*6.28,speed:1.9+rnd()});
  }
  function background(mode,time,out){
    for(const {b,next,phase,speed} of edge){
      const t=phase+time*speed;
      if(inWell(b,mode)){
        const p={x:b.x+.13*Math.sin(2.3*t),y:b.y+.10*Math.sin(1.7*t),z:b.z+.12*Math.cos(t)};
        if(!inWell(p,mode)||p.y>-.84||Math.abs(p.z)>g.Z-.08)Object.assign(p,{x:b.x,y:b.y,z:b.z});
        out.electrons.push({p,size:1});
      }else if(!inWell(next.to,mode)&&!inWell(next.via,mode)){
        out.holes.push({b,side:0,next,f:(1+Math.sin(t))/2});
      }
    }
  }
  return {atoms,bonds,supply,dopants,inWell,background};
}

function guardRandom(id){
  let x=(Math.imul(id,2654435761)^0x792a41c3)>>>0;
  return ()=>{
    x^=x<<13;x^=x>>>17;x^=x<<5;
    return ((x>>>0)+.5)/4294967296;
  };
}
// This is a first-passage random walk on the same operator used by the
// DC solver. Leaving through an absorbing face and recombining in the
// interior compete at every step. The walk runs in display time.
function guardWalk(s,id,draw=true){
  const rng=guardRandom(id);
  let i=s.injection[Math.floor(rng()*s.injection.length)];
  const path=draw?[i]:null;
  let steps=0;
  while(++steps<100000){
    const k=rng()*(4+s.kappa);
    if(k>=4)return {i,steps,path,fate:'bulk'};
    const j=s.adj[i*4+Math.floor(k)];
    if(j<0)return {i,steps,path,fate:j===-1?'well':j===-2?'source':'drain'};
    i=j;
    if(draw)path.push(j);
  }
  throw Error('Unterminated walk');
}

function guardJourney(s,id,network,checkpoint=Infinity,volume=false){
  const g=guardGeometry,rng=guardRandom(id+33321);
  const {path,fate,steps,i}=guardWalk(s,id);
  const pts=[];
  const push=(t,x,y,z)=>pts.push({t,x,y,z});
  // Inject across the full three-micron contact. Keep a focused replay
  // behind the middle plane so its meeting point remains visible.
  let z=volume?2.8*rng()-1.4:-.28-1.13*rng();
  const at=(k,t,depth)=>{
    const j=path[k];
    push(t,s.xOf(j),-(depth??s.hOf(j)),z);
  };
  at(0,0,.08);at(0,.34);
  const inPath=(a,b)=>s.clearPath(s.xOf(a),s.hOf(a),s.xOf(b),s.hOf(b));
  // Decimate sub-pixel zigzags without drawing shortcuts through a well.
  for(let k=0;k<path.length-1;){
    let j=Math.min(k+20,path.length-1,k<checkpoint?checkpoint:Infinity);
    while(j>k+1&&s.mode>=2&&!inPath(path[k],path[j]))j--;
    z=Math.max(-1.45,Math.min(volume?1.45:-.18,z+(rng()-.5)*.26));
    at(j,.34+j/220);k=j;
  }
  const hit=pts.at(-1).t;
  const end=pts.at(-1),x=end.x;
  let hole=null,deep=false;
  if(fate==='bulk'){
    hole=network.supply(s,i,end,rng);
    const p=hole.point;
    push(hit+.32,p.x,p.y,p.z);
  }else if(fate==='well'){
    const tap=g.cx+(x<g.cx?-1:1)*g.n[0];
    deep=s.mode===3&&-end.y>g.wellDepth+g.sweep;
    if(deep){
      // Enter through the bottom or edge of the DNW and leave through
      // the N+ contact on the nearest side, never through the P-well.
      const y=-(g.deep[2]+g.wellDepth)/2;
      const b=Math.max(g.cx-g.n[0],Math.min(g.cx+g.n[0],x));
      const across=hit+.38+Math.abs(tap-b)*.22;
      push(hit+.31,b,y,z);
      push(across,tap,y,z);
      push(across+.89,tap,-.05,z);
    }else{
      const y=Math.max(-2.16,end.y);
      push(hit+.26,x+.34*(tap-x),end.y+.58*(y-end.y),z);
      push(hit+.59,tap,y,z);
      push(hit+.59+.31*(-y),tap,-.05,z);
    }
  }else{
    const tap=fate==='source'?1:3.4;
    push(hit+.16,x,-.53,z);
    push(hit+.46,tap,-.04,z);
  }
  const duration=pts.at(-1).t;
  return {pts,hole,duration,hit,id,fate,deep,steps};
}
function guardPosition(j,t){
  const pts=j.pts;
  if(t<=0)return pts[0];
  if(t>=j.duration)return pts.at(-1);
  let lo=0,hi=pts.length-1;
  while(hi-lo>1){const m=(lo+hi)>>1;if(pts[m].t<t)lo=m;else hi=m;}
  const a=pts[lo],b=pts[hi],f=(t-a.t)/(b.t-a.t);
  return {x:a.x+f*(b.x-a.x),y:a.y+f*(b.y-a.y),z:a.z+f*(b.z-a.z)};
}


const guardTiming={hop:.136,feed:.26,settle:.37,hold:.135,pulse:.32};
function guardStart(j){
  const {hop,feed,settle}=guardTiming;
  return j.duration-settle-hop*(j.hole.hops.length-1)-feed;
}

// All carriers and both close-ups share one capture clock. Let the intact
// blue sphere sit inside the vacancy before restoring the valence occupancy.
function guardCapture(j,t,frame,track){
  const {hop,feed,settle,hold,pulse}=guardTiming;
  const {hops,point,start,region}=j.hole;
  const last=hops.at(-1),age=t-j.duration;
  const clamp=v=>Math.max(0,Math.min(1,v));
  const smooth=v=>{const k=clamp(v);return k*k*(3-2*k);};
  const startHole=guardStart(j);
  const lock=smooth((t-j.hit)/(j.duration-j.hit));
  if(age<hold){
    if(t>=0){
      const p=age>=0?point:guardPosition(j,t);
      frame.electrons.push({p,size:1,tracked:track,mark:1-lock,
        target:lock>0?last:null,lock});
    }
    if(t>=startHole){
      const u=(t-startHole-feed)/hop;
      if(u<0){
        const target=hops[0].b.slots[hops[0].side],f=smooth((t-startHole)/feed);
        const entry={x:start.x+(target.x-start.x)*f,y:start.y+(target.y-start.y)*f,z:start.z};
        frame.holes.push({...hops[0],entry,next:null,tracked:track,f:0});
      }else{
        const k=Math.min(hops.length-1,Math.floor(u));
        frame.holes.push({...hops[k],f:clamp(u-k),tracked:track,mark:1-lock,
          radius:1+.61*smooth((lock-.18)/.62)});
      }
    }
    if(track){
      if(age>=0)frame.stage='Electron fills the vacancy';
      else if(t>=j.hit-.18)frame.stage='Electron approaches the hole';
      else if(t<startHole+feed+.1)frame.stage=region===2?'Hole from body tap B':'Hole from the P⁺ ring';
      else frame.stage='Hole moves along bonds';
    }
  }else{
    const a=age-hold;
    if(a<pulse){
      frame.fills.push({b:last.b,side:last.side,size:1-smooth(a/pulse)});
      frame.waves.push({t:a*1.05/pulse,heat:true,origin:point,b:last.b});
    }
    if(track)frame.stage=a<pulse?'Energy enters the lattice':'Recombination complete';
  }
}

function guardSimulation(){
  const sections=[0,1,2,3].map(guardSection),network=guardBondNetwork();
  const sample=sections.map(s=>guardJourney(s,94,network));
  // Split at the same step even when the ordinary ring has no absorber
  // below it. All replays agree through the last neutral substrate cell.
  const seed=69799,step=guardWalk(sections[3],seed,false).steps-1;
  const below=sections.map(s=>guardJourney(s,seed,network,step));
  // This shared seed ends at the same vacancy in each cut.
  const capture=sections.map(s=>guardJourney(s,835,network));
  const {hop,settle,hold,pulse}=guardTiming;
  // Reserve both bond sites for a hop, including the final capture.
  const live=[],book=sections.map(()=>new Map()),histories=new Map();
  let mode=2,time=0,drive=.5,pBias=0,lesson='stream',elapsed=0,next=0,serial=0;
  function enqueue(at){
    const id=++serial;
    let trip=histories.get(id);
    if(!trip){
      trip=sections.map(s=>guardJourney(s,id+612,network,Infinity,true));
      if(id<=185)histories.set(id,trip);
    }
    let start=at;
    const slots=[];
    for(const j of trip){
      if(!j.hole)continue;
      const table=book[trip.indexOf(j)],path=j.hole.hops,last=path.length-1;
      for(let k=0;k<=last;k++){
        const b=path[k].b;
        const from=k?j.duration-settle-hop*(last-k+1):guardStart(j);
        const end=k===last?j.duration+hold+pulse:j.duration-settle-hop*(last-k-1);
        slots.push({b,table,from,end});
      }
    }
    for(let tries=0;tries<120;tries++){
      const prior=start;
      for(const {table,b,from,end} of slots){
        const entries=table.get(b);
        if(!entries)continue;
        for(const [a,c] of entries)
          if(start+from<c+.004&&start+end>a-.004)start=c+.005-from;
      }
      if(start===prior)break;
    }
    for(const {table,b,from,end} of slots){
      const entries=table.get(b)||[];
      table.set(b,[...entries.filter(e=>e[1]>at-10),[start+from,start+end]]);
    }
    const level=((id*.6180339887498949)%1)*.6;
    live.push({start,trip,level,end:start+Math.max(...trip.map(j=>j.duration))+hold+pulse,
      since:Math.max(0,time)});
  }
  function run(){
    while(next<=time+8){
      enqueue(next);
      next+=(.86+.28*guardRandom(serial+49187)())/3;
    }
    for(let i=live.length-1;i>=0;i--)if(live[i].end<time)live.splice(i,1);
  }
  function reset(){
    time=elapsed=serial=0;next=-36;mode=2;drive=.5;pBias=0;lesson='stream';
    live.length=0;
    for(const table of book)table.clear();
    run();
  }
  reset();
  const path=()=>lesson==='below'?below[mode]:lesson==='collection'?sample[mode]:null;
  const isClip=()=>!!path()||lesson==='recombination'||lesson==='supply';
  const clipStart=()=>lesson==='supply'?guardStart(capture[mode]):capture[mode].duration-1.13;
  // One timeline for the two outcomes, including while paused.
  const sharedSpan=Math.max(...below.map(j=>j.duration))/.48+.4;
  const duration=()=>lesson==='below'?sharedSpan:path()?path().duration/.48+.4:
    isClip()?capture[mode].duration-clipStart()+hold+pulse+.14:0;
  function frame(includeBackground=false){
    const out={holes:[],waves:[],electrons:[],fills:[],stage:''};
    if(path()){
      const j=path(),t=elapsed*.48;
      if(t<j.duration)out.electrons.push({p:guardPosition(j,t),size:1,tracked:true});
      out.stage=t<.34?'Leaving the injector':
        lesson==='below'&&Math.abs(t-below[3].hit)<.028?'Below the NMOS':
        j.deep&&t>=j.hit&&t<j.hit+.31?'Entering the deep N-well':
        t>=j.hit?(j.deep?'Collected by the deep N-well':j.fate==='well'?'Collected by the N-well':'Collected by the source'):
        lesson==='below'&&t>=below[3].hit?'Approaching the source':
        lesson==='below'&&t>.95?'Deep in the substrate':'Diffusing in P-type silicon';
    }else if(isClip()){
      guardCapture(capture[mode],clipStart()+elapsed,out,true);
    }else if(lesson==='stream'){
      if(includeBackground)network.background(mode,time,out);
      for(const event of live){
        if(event.level>=drive)continue;
        const j=event.trip[mode],t=time-event.start,left=j.duration-t;
        if(j.hole){
          // On entry, show only events with enough time to see the approach.
          if(event.start+j.duration>event.since+.17)guardCapture(j,t,out,false);
        }else if(t>=0&&left>0){
          const size=Math.min(1,.25+t/.09,left/.11);
          out.electrons.push({p:guardPosition(j,t),size,tracked:false});
        }
      }
    }
    return out;
  }
  function setLesson(name){
    if(!['stream','collection','below','recombination','supply','voltage'].includes(name))
      throw Error('Unknown observation');
    lesson=(drive>0||name==='voltage')?name:'stream';
    elapsed=0;
  }
  return {
    network,sections,sample,below,capture,reset,frame,setLesson,
    // This is a DC reference for the isolated body. The displayed
    // injection shift is always relative to the same reference at I=0.
    setBodyBias(v){
      if(v!==0&&v!==-.30)throw Error('Unknown isolated body bias');
      pBias=v;
    },
    get bodyBias(){return mode===3?pBias:0;},
    get terminalVoltages(){
      return {IN:sections[mode].injectorVoltage(drive),S:0,G:0,D:1.8,B:0,'P⁺':this.bodyBias,'N⁺':1.8};
    },
    get bodyVoltage(){return this.bodyBias+sections[mode].sample(drive)/1000;},
    get mode(){return mode;},get drive(){return drive;},get lesson(){return lesson;},
    get focus(){return isClip();},get span(){return duration();},
    get section(){return sections[mode];},get time(){return lesson==='stream'?time:elapsed;},
    get meeting(){return lesson==='below'?below[3].hit/.48:capture[mode].duration-clipStart()+hold*.5;},
    setMode(v){
      if(!sections[v])throw Error('Unknown ring geometry');
      if(mode!==v)for(const e of live)e.since=time;
      mode=v;elapsed=0;
    },
    setDrive(v){
      if(!Number.isFinite(v))throw Error('Invalid injection');
      const old=drive;drive=Math.max(0,Math.min(.6,v));
      for(const e of live)if(e.level>=old&&e.level<drive)e.since=time;
      if(!drive&&isClip())setLesson('stream');
    },
    seek(t){
      if(isClip()&&Number.isFinite(t))elapsed=Math.min(duration(),Math.max(0,t));
    },
    advance(dt){
      if(!dt)return;
      if(isClip())elapsed=(elapsed+dt)%duration();
      else if(lesson==='stream'){time+=dt;run();}
      else if(drive)elapsed+=dt;
    }
  };
}
