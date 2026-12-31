'use strict';
// Phasors use exp(+i omega t). Radius and skin depth are in meters.
// For an isolated round conductor, J(r)/Javg = J0(kr)/(2 J1(ka)/(ka)).
// The series argument is -(kr/2)^2 = i (r/delta)^2 / 2.
function roundCurrentProfile(radius,frequency,sigma=58e6,mu=4*Math.PI*1e-7){
  if(![radius,frequency,sigma,mu].every(Number.isFinite)||radius<=0||frequency<0||sigma<=0||mu<=0)
    throw RangeError('Expected a conductor radius, nonnegative frequency and positive material constants');
  const delta=frequency?1/Math.sqrt(Math.PI*frequency*mu*sigma):Infinity;
  if(radius/delta>12)throw RangeError('Radius exceeds the validated series range of 12 skin depths');
  function series(r,average){
    const z=.5*(r/delta)**2;
    let x=1,y=0,re=x,im=y;
    for(let j=1;j<80;j++){
      const scale=z/(j*(j+average));
      [x,y]=[-y*scale,x*scale];
      re+=x;im+=y;
      if(Math.abs(x)+Math.abs(y)<1e-16)break;
    }
    return {re,im};
  }
  const d=series(radius,1),den=(d.re*d.re+d.im*d.im)*Math.PI*radius**2;
  function perAmpere(r){
    if(!(r>=0&&r<=radius))throw RangeError('Sample inside the conductor');
    const p=series(r,0);
    return {re:(p.re*d.re+p.im*d.im)/den,im:(p.im*d.re-p.re*d.im)/den};
  }
  return {delta,perAmpere};
}
