'use strict';
// Time in ps and x in mm. Return fields in V/m and T.
function vacuumWave(x,t,mode){
  const c=299792458,w=2*Math.PI/20,phase=w*x/(c*1e-9);
  const right=mode==='standing'?150:mode==='right'?300:0;
  const left=mode==='standing'?150:mode==='left'?300:0;
  const r=right*Math.cos(phase-w*t),l=left*Math.cos(phase+w*t);
  return {E:r+l,B:(r-l)/c};
}
