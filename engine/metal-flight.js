'use strict';
// Semiclassical Fermi-surface tracers in a uniform field. SI units.
// Keep physical velocity increments separate from the optional display gain.
function metalFlights({count,tauSeconds,speedMps,seed=1}){
  if(!Number.isSafeInteger(count)||count<1||![tauSeconds,speedMps].every(x=>x>0&&Number.isFinite(x)))
    throw RangeError('Invalid flight count, relaxation time or speed');
  function uniform(p){
    let z=p.seed=(p.seed+0x9e3779b9)|0;
    z=Math.imul(z^(z>>>16),0x21f0aaad);
    z=Math.imul(z^(z>>>15),0x735a2d97);
    return (((z^(z>>>15))>>>0)+.5)/4294967296;
  }
  function scatter(p){
    // Uniform solid angle, with a new free time drawn at each collision.
    const u=2*uniform(p)-1,phi=2*Math.PI*uniform(p);
    const transverse=speedMps*Math.sqrt(1-u*u);
    p.vx=speedMps*u;p.vy=transverse*Math.cos(phi);p.vz=transverse*Math.sin(phi);
    p.fx=p.fy=p.fz=0;
    p.left=-tauSeconds*Math.log(uniform(p));
  }
  const states=Array.from({length:count},(_,i)=>{
    const p={seed:(seed+Math.imul(i,0x85ebca6b))|0};
    scatter(p);return p;
  });
  // move receives one displacement in meters per uninterrupted segment.
  // Specular walls can reflect the velocity in the supplied state.
  function advance(seconds,[ax,ay,az],move,gain=1){
    if(seconds<0||gain<0||![seconds,ax,ay,az,gain].every(Number.isFinite))
      throw RangeError('Invalid field, duration or display gain');
    for(let i=0;i<count;i++){
      const p=states[i];
      let remaining=seconds;
      while(remaining>0){
        const dt=Math.min(p.left,remaining);
        const dx=(p.vx+gain*(p.fx+.5*ax*dt))*dt;
        const dy=(p.vy+gain*(p.fy+.5*ay*dt))*dt;
        const dz=(p.vz+gain*(p.fz+.5*az*dt))*dt;
        p.fx+=ax*dt;p.fy+=ay*dt;p.fz+=az*dt;
        move(i,dx,dy,dz,p);
        remaining-=dt;p.left-=dt;
        if(p.left<=0)scatter(p);
      }
    }
  }
  return {states,advance};
}
