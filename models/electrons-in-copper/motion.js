'use strict';
// The geometric model uses mm. All material calculations use SI.
const wire=Object.freeze({length:12,diameter:1.20});
const cu=Object.freeze({n:8.47e28,sigma:58e6,q:1.602176634e-19,m:9.1093837139e-31,vF:1.57e6});
const tauCu=cu.m*cu.sigma/(cu.n*cu.q**2);
const flightView=Object.freeze({pathMm:.18,speed:2.12});
const wireDrive={mV:0,reset:0};
// Visual relaxation in playback time. No physical transient time is assigned.
function inducedPosition(x,polarization){
  const remaining=wire.length/2-Math.abs(x);
  return x+.29*polarization*Math.min(1,remaining/.43);
}
function reflectEnd(p,v,half){
  while(p.x>half||p.x< -half){
    p.x=Math.sign(p.x)*2*half-p.x;
    v.vx=-v.vx;
  }
}

// Reflect at the actual intersection with the circular wall. The field
// is axial, so transverse motion between events is exactly a straight line.
function crossSection(p,dy,dz,v,R){
  let y=p.y,z=p.z;
  while((y+dy)**2+(z+dz)**2>R*R){
    const a=dy*dy+dz*dz;
    if(a<1e-28)break;
    const dot=y*dy+z*dz;
    const u=Math.max(0,Math.min(1,(Math.sqrt(Math.max(0,dot*dot+a*(R*R-y*y-z*z)))-dot)/a));
    y+=dy*u;z+=dz*u;
    const len=Math.hypot(y,z),ny=y/len,nz=z/len;
    const d=2*(dy*ny+dz*nz),w=2*(v.vy*ny+v.vz*nz);
    dy=(dy-d*ny)*(1-u);dz=(dz-d*nz)*(1-u);
    v.vy-=w*ny;v.vz-=w*nz;
    // Leave a floating-point margin at a grazing incidence.
    y=ny*(R-1e-11);z=nz*(R-1e-11);
  }
  p.y=y+dy;p.z=z+dz;
}

function wireTransport(count,seed=98214){
  const radius=wire.diameter/2,half=wire.length/2;
  const base=seed;
  function rand(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return (seed+.5)/4294967296;
  }
  const points=Array.from({length:count},()=>{
    const x=(rand()-.5)*wire.length,angle=2*Math.PI*rand(),r=radius*Math.sqrt(rand());
    return {x,y:r*Math.cos(angle),z:r*Math.sin(angle)};
  });
  const flights=metalFlights({count,seed:base^0x64bb7421,tauSeconds:tauCu,speedMps:cu.vF});
  const mmPerM=flightView.pathMm/(cu.vF*tauCu);
  function move(i,dx,dy,dz,v){
    const p=points[i];
    p.x+=dx*mmPerM;
    reflectEnd(p,v,half);
    crossSection(p,dy*mmPerM,dz*mmPerM,v,radius);
  }
  // Reflect every tracer in a closed reference volume. A bounded, monotone
  // displacement represents a small redistribution of the same population.
  let polarization=0;
  function advance(dt,{mV,random=true}){
    const seconds=dt*flightView.speed*tauCu/flightView.pathMm;
    if(random)flights.advance(seconds,[0,0,0],move);
    polarization+=(mV-polarization)*(-Math.expm1(-dt/.12));
    if(Math.abs(polarization-mV)<1e-6)polarization=mV;
  }
  function reset(){polarization=0;}
  return {points,advance,states:flights.states,reset,get polarization(){return polarization;}};
}
