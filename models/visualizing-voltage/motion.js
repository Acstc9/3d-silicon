'use strict';
// One drawing unit is one millimeter. V is relative to the grounded plane.
const wire=Object.freeze({length:12,diameter:1.20,height:1.80});
const R=wire.diameter/2,L=wire.length,H=wire.height;
const copper={n:8.47e28,sigma:58e6,q:1.602176634e-19,m:9.1093837139e-31,vF:1.57e6};
const tauCu=copper.m*copper.sigma/(copper.n*copper.q**2);
const lineModel=cylinderOverPlane({radiusM:R/1000,heightM:H/1000});
const cableCharge=V=>V*lineModel.capacitancePerM*(L/1000);
function voltageSample(V,r,angle=0){
  const down=r*Math.cos(angle),z=r*Math.sin(angle);
  const field=lineModel.sample(V,down/1000,z/1000);
  const E=Math.hypot(field.ed,field.ez);
  return {...field,down,z,E,F:copper.q*E};
}
const drive={V:0,target:0,random:false,section:false,x:6,r:.6,angle:0,metric:'potential',reset:0};
// Smooth the source command on the teaching clock. The electrostatic solution
// uses the instantaneous ramp voltage everywhere, including on the dial.
function rampVoltage(V,target,dt){
  if(!dt)return V;
  const d=target-V;
  if(Math.abs(d)<.001)return target;
  const k=.065,rate=18,turn=rate*k;
  const t=Math.max(0,(Math.abs(d)-turn)/rate);
  if(dt<t)return V+Math.sign(d)*rate*dt;
  return target-Math.sign(d)*Math.min(turn,Math.abs(d))*Math.exp(-(dt-t)/k);
}

// The displacement field has zero bulk divergence to first order. Its outward
// flux matches the sheet charging rate and falls to zero at the open end.
// Tracer displacements are exaggerated. The charge calculation above is SI.
function projectedElectron(p,V){
  const D=.0068*V;
  const flow=lineModel.chargingFlow(-p.y/1000,p.z/1000);
  const x=p.x-2*D*(L/2-p.x)/R;
  let y=p.y+D*flow.down,z=p.z-D*flow.z;
  const r=Math.hypot(y,z);
  if(r>R){y*=R/r;z*=R/r;}
  return {x,y,z};
}
// Reflect at the actual intersection with the circular wall. Transverse motion between events is exactly a straight line.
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


function wireTransport(count=236,seed=7293){
  let rng=seed;
  function random(){rng=(Math.imul(rng,1664525)+1013904223)>>>0;return (rng+.5)/4294967296;}
  // Include a short population inside the source. The same tracers cross the
  // left contact in either direction. No wrap to the open end is allowed.
  const reservoir=1.75,lo=-L/2-reservoir,hi=L/2;
  const points=Array.from({length:count},(_,i)=>{
    const x=lo+(hi-lo)*(i+random())/count,r=R*Math.sqrt(random()),angle=random()*2*Math.PI;
    return {x,y:r*Math.cos(angle),z:r*Math.sin(angle)};
  });
  const {advance:scatter,states}=metalFlights({count,tauSeconds:tauCu,speedMps:copper.vF,seed:seed^0xc129af35});
  const mmPerM=.18/(copper.vF*tauCu);
  function move(i,dx,dy,dz,v){
    const p=points[i];
    p.x+=dx*mmPerM;
    while(p.x>hi||p.x<lo){p.x=2*(p.x>hi?hi:lo)-p.x;v.vx=-v.vx;}
    crossSection(p,dy*mmPerM,dz*mmPerM,v,R);
  }
  function advance(dt,d){
    if(d.random)scatter(dt*2.12*tauCu/.18,[0,0,0],move);
    d.V=rampVoltage(d.V,d.target,dt);
  }
  return {advance,points,states};
}
