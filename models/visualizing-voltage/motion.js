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
const drive={pulse:false,ps:0,omega:0,phase:0,actualSpeed:0,slope:0,V:0,target:0,random:false,section:false,x:6,r:.6,angle:0,metric:'potential',reset:0,ordered:0};
// Smooth the source command on the teaching clock. The electrostatic solution
// uses the instantaneous ramp voltage everywhere, including at the contact.
function rampVoltage(V,target,dt){
  if(!dt)return V;
  const d=target-V;
  if(Math.abs(d)<.001)return target;
  const k=.073,rate=16,turn=rate*k;
  const t=Math.max(0,(Math.abs(d)-turn)/rate);
  if(dt<t)return V+Math.sign(d)*rate*dt;
  return target-Math.sign(d)*Math.min(turn,Math.abs(d))*Math.exp(-(dt-t)/k);
}

// The probe uses the full electrostatic solution. Ordered tracers use its
// azimuthal mean. A single display gain acts on both components of motion.
const contactLength=2.36,pitch=2.35;
const moveWire=roundWireFlow(L);
const totalMobileCharge=copper.q*copper.n*Math.PI*(R/1000)**2*L/1000;
const visualGain=.110/(cableCharge(5)/(2*totalMobileCharge));
function motionPhase(V){return visualGain*cableCharge(V)/(2*totalMobileCharge);}
function projectedElectron(p,V){
  const q=moveWire(p,motionPhase(V));
  return {...q,x:q.x-L/2};
}

// Ordered markers repeat along x and continue into a source reservoir.
// x is measured from the left face. The continuation through the connector
// keeps each streamline at constant radius once it has left the copper.
function wireLabels(){
  const rays=annularTracers({bands:4,step:R/4}),out=[];
  const minX=-contactLength-2*L*motionPhase(5)-.25;
  for(const [ray,b] of rays.entries()){
    const offset=((b.index/3+b.band/4+1/24)%1)*pitch;
    for(let i=0;;i++){
      const x0=L-i*pitch-offset;
      const x=x0<0?-L*Math.log1p(-x0/L):x0;
      if(x<minX)break;
      const f=x0<0?Math.sqrt(1-x0/L):1;
      // Leave the downward probe radius between two markers.
      const a=b.band%2 ? Math.PI/(3*(2*b.band+1)) : 0;
      const point={x,y:f*(b.y*Math.cos(a)-b.z*Math.sin(a)),
        z:f*(b.z*Math.cos(a)+b.y*Math.sin(a)),ray};
      if(Math.hypot(point.y,point.z)<=R)out.push(point);
    }
  }
  return out;
}
// Tracers continue past the left face into the metal connector.
// Their only fade in 3D is at the end hidden inside the source.
function inMetal(p){
  return p.x>=-L/2-contactLength&&p.x<=L/2&&Math.hypot(p.y,p.z)<=R+1e-12;
}
function markerWeight(p){
  const clip=t=>Math.min(1,Math.max(0,t));
  return clip((p.x+L/2+contactLength)/.13);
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


// Ordered and scattered views use the same material points. Thermal flights
// start at the current positions and reflect at the copper boundary. Turning
// them off crossfades to the original sampling pattern at the present bias.
function thermalStep(p,du){
  const q=moveWire(p,du);
  const r=Math.hypot(q.y,q.z);
  if(r>R){
    // The amplified increment may reach the wall during a flight.
    // Limit the normal displacement. The next flight reflects there.
    const f=(R-1e-10)/r;
    q.y*=f;q.z*=f;
  }
  return q;
}
function wireTransport(seed=7293){
  const rest=wireLabels(),count=rest.length;
  const points=rest.map(p=>({...p}));
  const {advance:scatter,states}=metalFlights({count,tauSeconds:tauCu,speedMps:copper.vF,seed});
  const mmPerM=.18/(copper.vF*tauCu);
  const lo=-contactLength-.65;
  let mix=0,lastPhase=0;
  function move(i,dx,dy,dz,v){
    const p=points[i];
    if(p.x<lo)return;
    p.x+=dx*mmPerM;
    while(p.x>L||p.x<lo){p.x=2*(p.x>L?L:lo)-p.x;v.vx=-v.vx;}
    crossSection(p,dy*mmPerM,dz*mmPerM,v,R);
  }
  function advance(dt,d,voltage){
    if(!(dt>0))return;
    d.V=voltage??rampVoltage(d.V,d.target,dt);
    if(!d.random&&mix===0)return;
    const phase=motionPhase(d.V);
    if(mix===0){
      for(let i=0;i<count;i++)Object.assign(points[i],moveWire(rest[i],phase));
    }else if(phase!==lastPhase){
      for(const p of points)Object.assign(p,thermalStep(p,phase-lastPhase));
    }
    lastPhase=phase;
    if(d.random){
      mix=1;
      scatter(dt*2.12*tauCu/.18,[0,0,0],move);
    }else mix=Math.max(0,mix-dt/.166);
  }
  function sample(V){
    const visible=[];
    function insert(p,ray,weight){
      if(!inMetal(p))return;
      const size=markerWeight(p)*weight;
      if(size>.001)visible.push({...p,ray,size});
    }
    for(let i=0;i<count;i++){
      if(mix<1)insert(projectedElectron(rest[i],V),rest[i].ray,Math.sqrt(1-mix));
      if(mix>0){
        const p=thermalStep(points[i],motionPhase(V)-lastPhase);
        p.x-=L/2;insert(p,null,Math.sqrt(mix));
      }
    }
    return visible;
  }
  return {advance,sample,rest,points,states,order(){mix=0;},capacity:count*2};
}

// Ordered rows repeat at a known pitch. Project the nearest sample on
// each ray once. Random motion instead resolves a slab of the same wire.
function sliceTracers(points,x){
  const rays=new Map(),scattered=[];
  for(const p of points){
    if(p.x< -L/2)continue;
    const distance=Math.abs(p.x+L/2-x);
    if(p.ray!==null){
      if(!rays.has(p.ray)||distance<rays.get(p.ray).distance)rays.set(p.ray,{...p,distance,opacity:1});
    }else if(distance<.76){
      const weight=Math.min(1,(.76-distance)/.14);
      scattered.push({...p,opacity:weight*(.84+.16*(p.x+L/2-x)/.76)});
    }
  }
  return [...rays.values(),...scattered].sort((a,b)=>a.x-b.x);
}

// A representative row in the thin external lead. The plate separates this
// sample from the volumetric flow inside the wire. Its signed displacement
// is proportional to charge transferred, including during a reversal.
function leadView(points,V){
  const out=points.filter(p=>p.x>=-L/2);
  const spacing=contactLength/10,travel=2*L*motionPhase(V);
  for(let i=0;i<10;i++){
    const d=spacing*((((i+.5)+travel/spacing)%10+10)%10);
    out.push({x:-L/2-d,y:0,z:0,size:1});
  }
  return out;
}

// The step experiment connects the running generator at the 0 degree crest.
// Less than 2e-9 rad elapses during the wave's entire round trip.
function wireRotor(d){
  return rotaryState(d.actualSpeed,d.pulse?0:d.phase);
}
function updateDrive(d,dt){
  const last=d.V;
  d.actualSpeed=4*rampVoltage(d.actualSpeed/4,d.omega/4,dt);
  d.phase=advanceRotor(d.phase,d.actualSpeed,dt);
  d.target=wireRotor(d).volts;
  d.slope=dt?(d.target-last)/dt:0;
  return d.target;
}
const cVacuum=299792458;
function switchingWire(v,ps){
  const z0=1/(cVacuum*lineModel.capacitancePerM);
  const wave=matchedVoltageStep({volts:v,z0,load:Infinity,length:L*.001,speed:cVacuum});
  const sample=mm=>wave.sample(mm*.001,ps*1e-12);
  return {sample,td:wave.td*1e12,lead:sample(0).transferred/cableCharge(1),
    front:L-Math.abs(L-ps*cVacuum*1e-9)};
}
// Representative markers just below the metal surface. The displacement
// is proportional to charge through the original section, with a common gain.
function surfaceSteps(pulse){
  const out=[];
  for(let k=0;k<9;k++)for(let j=0;j<15;j++){
    const x=(j+.73+.12*(k%2))*L/15,q=pulse.sample(x).transferred;
    const a=k*2*Math.PI/9;
    out.push({x:x-L/2-.44*q/cableCharge(5),y:.536*Math.cos(a),z:.536*Math.sin(a),size:.95});
  }
  return leadView(out,pulse.lead);
}
