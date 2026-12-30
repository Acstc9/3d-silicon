'use strict';
// Circumferential mean flow in a uniform round wire. All coordinates use
// the unit of length. x=0 is the full-face contact, x=length the open end.
// For a change dQ of wire charge use du=dQ/(2 e n pi R² length).
// A single scale factor may magnify du for both components of a tracer.
function roundWireFlow(length) {
  if (!(length > 0 && Number.isFinite(length))) throw RangeError('Invalid wire length');
  // Integral curves in the wire satisfy dx/du=-2(L-x), dr/du=-r.
  // Continue at constant axial speed inside a straight, equal-area contact.
  // Time spent in the contact contributes no transverse compression.
  function transport(p, du) {
    if (!du) return {x:p.x, y:p.y, z:p.z};
    if (p.x===length) {
      const f=Math.exp(-du);
      return {x:length, y:p.y*f, z:p.z*f};
    }
    const t = p.x < 0 ? p.x/(2*length) : -.5*Math.log1p(-p.x/length);
    const next = t-du;
    const f = Math.exp(Math.max(0,next)-Math.max(0,t));
    return {x:next<0 ? next*2*length : -length*Math.expm1(-2*next), y:p.y*f, z:p.z*f};
  }
  return transport;
}

// Equal represented area per point. Each annular band has 2i+1 times
// the area of the first band. The last band may label the surface reservoir.
function annularTracers({bands,step,innerCount=3}){
  if(!Number.isInteger(bands)||bands<1||!Number.isInteger(innerCount)||innerCount<1||
     !(step>0&&Number.isFinite(step))) throw RangeError('Invalid annular sample');
  const rays=[];
  for(let i=0;i<bands;i++){
    const r=(i+.5)*step,n=innerCount*(2*i+1);
    for(let j=0;j<n;j++){
      const a=2*Math.PI*(j+(i%2)*.5)/n;
      rays.push({y:r*Math.cos(a),z:r*Math.sin(a),band:i,index:j});
    }
  }
  return rays;
}
