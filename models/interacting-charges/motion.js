'use strict';
const pairE=1.602176634e-19,pairMass=9.1093837139e-31,pairK=8.9875517923e9;
// The driven particle traverses 1.5 mm in 12 ps with smooth acceleration.
function driveA(t){
  const u=Math.max(0,Math.min(1,t/12e-12)),l=.0015,T=12e-12;
  return {x:-.00225+l*u*u*u*(10+u*(-15+6*u)),v:l/T*30*u*u*(1-u)**2,
    a:l/T/T*60*u*(1-u)*(1-2*u)};
}
// Relative two-body motion from rest. The center of mass stays at .75 mm.
// Solve the integral of energy conservation for the elapsed time.
function releasePair(us,sign){
  const d0=.003,tau=Math.sqrt(pairMass*d0**3/(4*pairK*pairE**2)),t=us*1e-6/tau;
  if(t<0||sign===1&&t>=Math.PI/2)throw RangeError('Time outside the free flight');
  const repels=sign<0;
  let lo=0,hi=Math.PI/2;
  for(let i=0;i<46;i++){
    const z=(lo+hi)/2;
    const elapsed=z+(repels?Math.sinh(2*z):Math.sin(2*z))/2;
    if(elapsed<t)lo=z;else hi=z;
  }
  const d=d0*(repels?Math.cosh(lo):Math.cos(lo))**2;
  return {a:.00075-d/2,b:.00075+d/2};
}
function pairFrame(mode,t,sign){
  if(mode==='parallel')return parallelPair(t,sign);
  const time=t*1e-12,free=mode==='free',qA=-pairE,qB=sign*pairE;
  const {a,b}=free?releasePair(t,sign):{a:driveA(time).x,b:.00225};
  const fixed=x=>()=>({x,v:0,a:0});
  const A={q:qA,motion:free?fixed(a):driveA},B={q:qB,motion:fixed(b)};
  const other=(source,x)=>axialChargeFields([source])(x,0,time).ex;
  const atB=other(A,b),atA=other(B,a),total=axialChargeFields([A,B]);
  function sample(x,y,z,magnetic=false){
    const rho=Math.hypot(y,z);
    if(Math.hypot(x-a*1e3,rho)<.13||Math.hypot(x-b*1e3,rho)<.13)return null;
    const {ex,er,bphi}=total(x*.001,rho*.001,time);
    if(magnetic)return {x:0,y:rho?-bphi*z/rho:0,z:rho?bphi*y/rho:0};
    return {x:ex,y:rho?er*y/rho:0,z:rho?er*z/rho:0};
  }
  return {a:a*1000,b:b*1000,fa:qA*atA,fb:qB*atB,atB,bz:0,ma:0,mb:0,sample,sampleB:(x,y,z)=>sample(x,y,z,true)};
}

// Two prescribed world lines parallel to X. Translate the observer back to
// each source axis before evaluating the same retarded vacuum solution.
function parallelPair(ps,sign){
  const speed=299792458*.5,time=(ps-15)*1e-12,x=speed*time*1e3;
  const field=q=>axialChargeFields([{q,motion:t=>({x:t*speed,v:speed,a:0})}]);
  const A=field(-pairE),B=field(sign*pairE);
  // A is above B. At B, radial and azimuthal point along −Y and −Z.
  const other=A(x*.001,.003,time),atB=-other.er,bz=-other.bphi;
  const fb=sign*pairE*atB,mb=-sign*pairE*speed*bz;
  function both(u,y,z,magnetic){
    const ra=Math.sqrt((y-1.5)**2+z*z),rb=Math.sqrt((y+1.5)**2+z*z);
    if((u-x)**2+Math.min(ra,rb)**2<.13**2)return null;
    const a=A(u*.001,ra*.001,time),b=B(u*.001,rb*.001,time);
    const k=ra?(magnetic?a.bphi:a.er)/ra:0,h=rb?(magnetic?b.bphi:b.er)/rb:0;
    const dy=k*(y-1.5)+h*(y+1.5),dz=(k+h)*z;
    return magnetic?{x:0,y:-dz,z:dy}:{x:a.ex+b.ex,y:dy,z:dz};
  }
  return {a:x,b:x,atB,bz,fb,fa:-fb,mb,ma:-mb,sample:(...r)=>both(...r,false),sampleB:(...r)=>both(...r,true)};
}
