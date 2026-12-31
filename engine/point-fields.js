'use strict';
// Retarded Liénard–Wiechert fields in vacuum for motion on the x axis.
// SI units. Each source gives its charge and a subluminal trajectory at any time.
// The radial direction points away from the axis. phi = x cross radial.
function axialChargeFields(sources){
  const c=299792458,k=8.9875517923e9;
  if(!sources.length||sources.some(s=>!Number.isFinite(s.q)||typeof s.motion!=='function'))throw RangeError('Expected point charges and trajectories');
  return function sample(x,rho,t){
    if(!(rho>=0)||![x,rho,t].every(Number.isFinite))throw RangeError('Expected meters and seconds');
    let ex=0,er=0,bphi=0;
    for(const s of sources){
      let tr=t,nx,nr,R,beta,dBeta,kappa;
      for(let iter=0;iter<20;iter++){
        const w=s.motion(tr),dx=x-w.x;
        R=Math.sqrt(dx*dx+rho*rho);
        if(!(R>0))throw RangeError('Field undefined on a point charge');
        nx=dx/R;nr=rho/R;beta=w.v/c;dBeta=w.a/(c*c);
        if(!(Math.abs(beta)<1)||!Number.isFinite(dBeta))throw RangeError('Invalid trajectory');
        kappa=1-nx*beta;
        const error=c*(tr-t)+R;
        if(Math.abs(error)<=2e-12*R+8*Number.EPSILON*c*Math.abs(t))break;
        if(iter===19)throw RangeError('Retarded time did not converge');
        tr-=error/(c*kappa);
      }
      const gain=k*s.q/(kappa*kappa*kappa*R*R);
      const ax=gain*((1-beta*beta)*(nx-beta)-nr*nr*dBeta*R);
      const ar=gain*nr*(1-beta*beta+nx*dBeta*R);
      ex+=ax;er+=ar;
      // Expand n cross E analytically with nx² + nr² = 1. A resting source
      // then contributes an exact zero even away from the symmetry axes.
      bphi+=gain*nr*((1-beta*beta)*beta+dBeta*R)/c;
    }
    return {ex,er,bphi};
  };
}
