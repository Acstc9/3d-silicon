'use strict';
// Image solution for an infinitely long circular conductor in a homogeneous
// dielectric above an infinite plane. SI units. "down" starts at the wire
// axis and increases toward the plane. z runs parallel to the plane.
function cylinderOverPlane({radiusM:a,heightM:h,permittivity:eps=8.8541878128e-12}){
  if(![a,h,eps].every(Number.isFinite)||!(h>a&&a>0&&eps>0))throw RangeError('Invalid conductor geometry or permittivity');
  const b=Math.sqrt((h-a)*(h+a)),alpha=Math.acosh(h/a),t=a/(h+b);
  const capacitancePerM=2*Math.PI*eps/alpha;
  // Surface samples return the dielectric-side limit and free sheet charge.
  function sample(volts,down,z=0){
    if(![volts,down,z].every(Number.isFinite))throw RangeError('Expected volts and meters');
    const tol=1e-10*a,r=Math.hypot(down,z);
    if(r<a-tol)return {region:'Copper',potential:volts,ed:0,ez:0,sigma:0};
    if(down>h+tol)return {region:'Ground',potential:0,ed:0,ez:0,sigma:0};
    const wire=Math.abs(r-a)<=tol,ground=Math.abs(h-down)<=tol;
    const y=h-down,u=(y-b)**2+z*z,v=(y+b)**2+z*z,k=volts/alpha;
    const potential=wire?volts:ground?0:.5*k*Math.log1p(4*y*b/u);
    const ed=k*((y+b)/v-(y-b)/u),ez=k*z*(1/u-1/v);
    const sigma=wire?eps*(ed*down+ez*z)/a:ground?-eps*ed:0;
    return {region:wire?'Wire surface':ground?'Ground surface':'Air',potential,ed,ez,sigma};
  }
  // Quasistatic charging of a uniform, open-ended cylindrical segment.
  // Cross-sectional conventional current, normalized by the circumferential
  // mean of d(sigma)/dt. The compatible axial component is 2*distanceToOpenEnd/a.
  function chargingFlow(down,z){
    const u=down/a,v=z/a,B=1-t*u,C=t*v;
    const m=2*t/(B*B+C*C);
    return {down:u+B*m,z:v-C*m};
  }
  return {capacitancePerM,sample,chargingFlow};
}
