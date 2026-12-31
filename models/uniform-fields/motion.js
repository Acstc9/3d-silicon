'use strict';
// Constant orthogonal fields in vacuum. Coordinates in mm, t in ns,
// velocity in km/s, E along Y in V/m, B along Z in mT and force in aN.
// The charge carriers have equal mass. Each is an independent test launch.
const flightLimit=36,halfX=6.16,halfYZ=4.4,edgeMargin=.25;
const insideWindow=(y,z)=>Math.abs(y)<=halfYZ&&Math.abs(z)<=halfYZ;
const chargeC=1.602176634e-19,massKg=9.1093837139e-31;
const startingShot={kind:'electric',ey:200,bz:2,vx:400,vy:0,vz:0,charge:'none',
  time:0,view:'fog',drawField:true,path:true,velocity:true,electricForce:true,magneticForce:true,force:false};
function appliedField(s){
  return {E:s.kind==='magnetic'?0:s.ey,B:s.kind==='electric'?0:s.bz};
}
function testSigns(charge){
  return charge==='both'?[1,-1]:charge==='plus'?[1]:charge==='minus'?[-1]:[];
}
function uniformLaunch(s,sign){
  const {E,B}=appliedField(s),{vx:u,vy:v,vz:w}=s;
  const q=sign*chargeC,k=q/massKg*1e-12;
  const omega=k*B,ay=k*(E-u*B);
  // Use analytic integrals so a scrub, pause or frame drop cannot change
  // the orbit. The limits at vanishing B include acceleration from rest.
  function at(t){
    const a=omega*t,s=Math.sin(a),c=Math.cos(a);
    const sinc=Math.abs(a)<.001?1-a*a/6+a**4/120:s/a;
    const cosc=Math.abs(a)<.001?.5-a*a/24+a**4/720:(1-c)/(a*a);
    const third=Math.abs(a)<.001?a/6-a**3/120+a**5/5040:(a-s)/(a*a);
    const vx=u+v*s+ay*t*a*cosc,vy=v*c+ay*t*sinc;
    const x=.001*t*(u+v*a*cosc+ay*t*third);
    const y=.001*t*(v*sinc+ay*t*cosc),z=.001*w*t;
    // km/s times mT has the same numerical scale as V/m.
    const aN=q*1e18,feY=aN*E,fmX=aN*B*vy,fmY=-aN*B*vx;
    const fx=fmX,fy=aN*(E-B*vx);
    return {x,y,z,vx,vy,vz:w,feY,fmX,fmY,fx,fy,fz:0,speed:Math.hypot(vx,vy,w),
      electricForce:Math.abs(feY),magneticForce:Math.hypot(fmX,fmY),force:Math.hypot(fx,fy)};
  }
  return {at,sign,omega};
}
function launches(s){
  const shots=testSigns(s.charge).map(sign=>uniformLaunch(s,sign));
  const outside=t=>shots.some(shot=>{
    const p=shot.at(t);
    return Math.abs(p.x)>halfX-edgeMargin||Math.max(Math.abs(p.y),Math.abs(p.z))>halfYZ-edgeMargin;
  });
  // Pause both runs at the same instant. The display edge is not a wall.
  let end=flightLimit;
  if(shots.length)for(let i=1;i<=flightLimit*20;i++){
    if(!outside(i/20))continue;
    let tick=i*5-1;
    while(tick>0&&outside(tick/100))tick--;
    end=tick/100;break;
  }
  return {shots,end};
}
