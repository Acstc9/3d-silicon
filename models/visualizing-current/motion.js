'use strict';
const radiusCu=.0006,conductivityCu=58e6,densityCu=8.47e28,eCu=1.602176634e-19;
function currentAt(j,s){
  const ac=s.mode==='ac',a=ac?s.amp:s.bias,angle=ac?s.phase*Math.PI/180:0;
  const density=a*(j.re*Math.cos(angle)-j.im*Math.sin(angle));
  return {density,peak:Math.abs(a)*Math.hypot(j.re,j.im),current:a*Math.cos(angle),
    drift:-density/(densityCu*eCu),drop:density*.012/conductivityCu};
}
// Integrate local axial current over phase exactly, with an enlarged
// displacement per cycle. Direction and relative radial phase are preserved.
function electronOffset(j,s,dcDistance){
  if(s.mode==='dc')return dcDistance;
  const phase=s.phase*Math.PI/180;
  return -.135e-6*s.amp*(j.re*Math.sin(phase)+j.im*Math.cos(phase));
}
