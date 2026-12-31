'use strict';
const lightSpeed=299792458,travelSpeed=-.52*lightSpeed,runPS=24,spacing=1.46;
const pulsePS=10,excursion=.5;
const endTime=kind=>kind==='pulse'?40:runPS;
function prescribedMotion(kind,t){
  if(kind==='rest')return {x:0,v:0,a:0};
  if(kind==='steady')return {x:travelSpeed*(t-12e-12),v:travelSpeed,a:0};
  if(kind!=='pulse')throw RangeError('Unknown motion');
  // In the source frame x is distance along the motion axis (lab Y here).
  // The first two derivatives vanish at each end, with no start/stop impulse.
  const T=pulsePS*1e-12,D=excursion*.001;
  if(t<=0||t>=T)return {x:0,v:0,a:0};
  const u=t/T,g=4*u*(1-u),d=4*(1-2*u);
  return {x:D*g*g*g,v:3*D*g*g*d/T,a:6*D*g*(d*d-4*g)/(T*T)};
}
function fieldSnapshot(kind,count,ps,component='total'){
  const t=ps*1e-12,now=prescribedMotion(kind,t);
  const offsets=Array.from({length:count},(_,i)=>(i-(count-1)/2)*spacing);
  const field=axialChargeFields(offsets.map(dx=>({q:-1.602176634e-19,
    motion(time){const w=prescribedMotion(kind,time);w.x+=dx*.001;return w;}})),component);
  const vertical=kind==='pulse',x=now.x*1000;
  return {x,kind,ps,vertical,component,offsets,positions:offsets.map(dx=>x+dx),
    world:(a,r=0,z=0)=>vertical?[-r,a,z]:[a,r,z],
    axial:(x,y,z)=>vertical?[y,-x,z]:[x,y,z],
    sample:(x,r)=>field(x*.001,r*.001,t)};
}
// The display cutoff is in V/m. Field samples and the probe are never clipped.
const fieldCutoff=1e-4;
const bCutoff=2e-13; // Tesla, 0.20 pT. Display only.
function sampleFields(frame,wx,wy,wz){
  const [x,y,z]=frame.axial(wx,wy,wz),r=Math.hypot(y,z);
  if(!r&&frame.positions.some(p=>Math.abs(x-p)<1e-10))return null;
  const f=frame.sample(x,r);
  function vector(a,b,c,m){
    const [x,y,z]=frame.world(a,b,c);
    return {x,y,z,m};
  }
  return {
    E:vector(f.ex,r?f.er*y/r:0,r?f.er*z/r:0,Math.hypot(f.ex,f.er)),
    B:vector(0,r?-f.bphi*z/r:0,r?f.bphi*y/r:0,r?Math.abs(f.bphi):0)
  };
}
function sampleElectric(frame,x,y,z){return sampleFields(frame,x,y,z)?.E??null;}
function sampleMagnetic(frame,x,y,z){return sampleFields(frame,x,y,z)?.B??null;}
// Align the charge spacing with whole texels so each source can reuse the same slice.
function slicePlan(kind,count,time,component='total'){
  const half=128,width=half*2;
  const movingFront=kind==='pulse',one=fieldSnapshot(kind,1,time,component);
  const center=movingFront?0:one.x;
  const stride=movingFront?24:count===1?43:count===3?23:18;
  const dx=spacing/stride,pad=(count-1)*stride/2;
  return {span:half*dx,center:[center,0,0],vertical:movingFront,key:[kind,count,component,movingFront?time:0].join('/'),
    fill(bytes,level,bBytes,bLevel){
      const w=width+2*pad,fx=new Float64Array(w),fr=new Float64Array(w),bf=new Float64Array(w);
      for(let j=0;j<half;j++){
        const r=(j+.5)*dx;
        for(let i=0;i<w;i++){
          const f=one.sample(center+(i+.5-half-pad)*dx,r);
          fx[i]=f.ex;fr[i]=f.er;bf[i]=f.bphi;
        }
        for(let i=0;i<width;i++){
          let ax=0,ar=0,ab=0;
          for(let n=0;n<count;n++){
            const k=i+n*stride;
            ax+=fx[k];ar+=fr[k];ab+=bf[k];
          }
          if(bBytes)bBytes[j*width+i]=Math.round(255*bLevel(Math.abs(ab)));
          bytes[j*width+i]=Math.round(255*level(Math.sqrt(ax*ax+ar*ar)));
        }
      }
    }
  };
}

function formatProbe(m){
  if(m===0)return '0.00';
  if(m>=1e4||m<.001)return m.toExponential(2);
  return m.toFixed(m<.01?4:m<.1?3:2);
}

// A detached radiation field cannot be traced from a stationary electron.
// Seed samples at the three acceleration lobes and integrate the *summed*
// field there. Light travel locates seeds only, never the visible intensity.
function pulseSeeds(frame,visit){
  if(!frame.vertical)return;
  for(const u of [.113,.5,.887]){
    const emitted=u*pulsePS,r=(frame.ps-emitted)*lightSpeed*1e-9;
    if(r<=.09)continue;
    const a=prescribedMotion('pulse',emitted*1e-12).x*1000;
    for(const dx of frame.offsets)visit(a+dx,r);
  }
}
function radiationPaths(frame,{start,point,tip}){
  const copies=Math.ceil(8/frame.positions.length),weight=electricFogScale(fieldCutoff,5);
  let band=0;
  pulseSeeds(frame,(x,r)=>{
    const step=Math.min(.045,r*.05),steps=240;
    const trace=sign=>electricMeridian(frame.sample,x,r,{step,steps,sign});
    const path=trace(-1).reverse().slice(0,-1).concat(trace(1));
    for(let i=0;i<copies;i++){
      const phi=2*Math.PI*i/copies+band*.43,c=Math.cos(phi),s=Math.sin(phi);
      let drawing=false,marked=false;
      for(const p of path){
        const a=.94*Math.pow(weight(p.m),.54);
        if(a<=.01){drawing=false;continue;}
        if(!drawing){start();drawing=true;}
        point(p.x,p.r*c,p.r*s,p.dx,p.dr*c,p.dr*s,a);
        if(!marked&&i%2===0&&p.r>.93*r){
          tip(p.x,p.r*c,p.r*s,p.dx,p.dr*c,p.dr*s,.155,Math.min(1,a*2.2));
          marked=true;
        }
      }
    }
    band++;
  });
}

// Trace one meridian in the summed field and revolve it about X. These paths
// are instantaneous field directions, including the changing acceleration term.
function electricPaths(frame,{start,point,tip}){
  if(frame.component==='radiation')return radiationPaths(frame,{start,point,tip});
  const n=frame.positions.length;
  const azimuthCounts=n===1?[2,5,7,7,5,2]:n===3?[2,5,5,2]:[1,4,4,1];
  const rows=azimuthCounts.length;
  const steps=n===1?176:158,step=n===1 ? .064 : .081;
  const weight=electricFogScale(fieldCutoff,5);
  let k=0;
  for(const [j,x0] of frame.positions.entries()){
    const seed=n===1?.235:.19;
    for(let i=0;i<rows;i++){
      const theta=Math.PI*(i+.5)/rows,sin=Math.sin(theta);
      const copies=azimuthCounts[i];
      const path=electricMeridian(frame.sample,x0+Math.cos(theta)*seed,seed*sin,{step,steps});
      let last=path.length-1;
      while(last>=0&&path[last].m<=fieldCutoff)last--;
      if(last<1)continue;
      last=Math.min(last+1,path.length-1);
      for(let a=0;a<copies;a++,k++){
        const phase=2.39996323*i+1.83*j+2*Math.PI*a/copies,c=Math.cos(phase),s=Math.sin(phase);
        const at=Math.round((.88+1.57*((k*.618034)%1))/step);
        start();
        for(let h=0;h<=last;h++){
          const {x,r,m,dx,dr}=path[h],alpha=.94*Math.pow(weight(m),.54);
          point(x,r*c,r*s,dx,dr*c,dr*s,alpha);
          if(h===at&&k%(n===1?4:6)===0&&alpha>.015)
            tip(x,r*c,r*s,dx,dr*c,dr*s,.155,Math.min(.96,alpha*2.3));
        }
      }
    }
  }
}

// Each circle lies in a YZ plane. The signed azimuthal field sets circulation.
// The locations are samples, with extra coverage of the travelling front.
function magneticPaths(frame,kind,time,{ring}){
  const n=frame.positions.length,extent=(n-1)*spacing/2;
  let id=0;
  function add(x,r){
    const loop=magneticCircle(frame.sample,x,r,0);
    const i=id++;
    if(!loop||loop.m<=bCutoff)return;
    const opacity=.84*Math.min(1,Math.log2(loop.m/bCutoff)/4.5)**.41;
    ring(loop,opacity,112,i%4===0?1:0,.148,2.39996323*i);
  }
  // Use the one-electron steady field to distribute samples inside the visible
  // envelope. The instantaneous solver below determines their actual strength.
  const beta2=(travelSpeed/lightSpeed)**2;
  const bRef=fieldSnapshot('steady',1,12).sample(0,1).bphi; // at 1 mm
  const area=Math.abs(bRef)/bCutoff; // squared transverse radius in mm²
  const halfPlanes=2,radii=5;
  for(let i=-halfPlanes;i<=halfPlanes;i++){
    const u=i/halfPlanes,stagger=Math.abs(i)%2;
    for(let j=0;j<radii-stagger;j++){
      const r=.42+2.61*(j+.5*stagger)/(radii-1);
      // Sample more closely near the magnetic null on the axis.
      const span=.93*Math.sqrt((1-beta2)*Math.max(0,(area*r)**(2/3)-r*r));
      add(frame.x+u*(extent+span),r);
    }
  }
  pulseSeeds(frame,(center,radius)=>{
    const count=Math.ceil(6/n);
    for(let i=0;i<count;i++){
      const u=(2*i+1)/count-1;
      add(center+radius*u,radius*Math.sqrt(1-u*u));
    }
  });
}

function probeCircle(frame,coordinates,following){
  const [x,y,z]=frame.axial(...coordinates);
  return magneticCircle(frame.sample,x+(following?frame.x:0),y,z);
}

// Lab coordinates in mm. The grid stays put as the sources cross it.
const labWindow=fieldWindowBounds([6.16,4.4,4.4]);
const labProbeHome=[0,2,0],labProbeRange=labWindow.halfSize.map(h=>[-h,h,.01]);
const probeHome=kind=>kind==='pulse'?[2,0,0]:labProbeHome;
function fixedSamples(){
  const points=[],bPoints=[];
  for(let i=-4;i<=4;i++){
    const x=i*1.38;
    for(let j=-3;j<=3;j++)for(let k=-3;k<=3;k++){
      if(j<3&&k<3)points.push([x,(j+.5)*1.32,(k+.5)*1.32]);
      if(j||k)bPoints.push([x,j*1.30,k*1.30]);
    }
    for(const sign of [-1,1])bPoints.push([x,sign*.62,0],[x,0,sign*.62]);
  }
  return {points,bPoints};
}

// Draw only the part of the trajectory already traversed. Merge overlapping
// intervals so that displaying five electrons never brightens a shared path.
function travelledPath(kind,frame){
  if(kind==='pulse'){
    const reach=frame.ps>=pulsePS/2?excursion:frame.x;
    return reach<1e-9?[]:frame.offsets.map(x=>[x,x+reach]);
  }
  const dx=prescribedMotion(kind,0).x*1000-frame.x;
  if(dx<1e-9)return [];
  const intervals=[];
  for(const x of frame.positions){
    const tail=intervals.at(-1);
    if(tail&&x<=tail[1])tail[1]=x+dx;
    else intervals.push([x,x+dx]);
  }
  return intervals;
}
