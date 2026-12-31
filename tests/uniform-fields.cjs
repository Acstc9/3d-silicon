'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {lab,launches,uniformLaunch,halfX,halfYZ,insideWindow}=vm.compileFunction(fs.readFileSync(__dirname+'/../models/uniform-fields/motion.js','utf8')+
 '\nreturn {lab:startingShot,launches,uniformLaunch,halfX,halfYZ,insideWindow}')();
const near=(a,b,err=2e-9)=>assert.ok(Number.isFinite(a)&&Math.abs(a-b)<err,a+' != '+b);
const state=(kind,opts={})=>({...lab,kind,charge:'both',...opts});
const fire=(kind,sign=1,opts={})=>uniformLaunch(state(kind,opts),sign);
const orbit=2*Math.PI/(1.75882000838e11*.002)*1e9;
for(const sign of [1,-1]){
  const E=fire('electric',sign,{vx:0}).at(8);
  near(E.speed,281.4112,.0001);near(E.y,sign*1.125645,.00001);
  near(E.fy,sign*32.04353268);
  const B=fire('magnetic',sign);
  const p=B.at(orbit/4);
  near(p.vx,0,.0002);near(p.vy,-sign*400,.0002);near(p.x,1.137126,.00001);near(p.y,-sign*p.x,.00001);
  const full=B.at(orbit);near(full.x,0,.00001);near(full.y,0,.00001);
  for(const v of [0,100,-150]){
    const parallel=fire('magnetic',sign,{vx:0,vz:v}).at(5);
    near(parallel.force,0);near(parallel.z,v*.005);near(parallel.x,0);near(parallel.y,0);
  }
  const helix=fire('magnetic',sign,{vz:100}).at(orbit);
  near(helix.z,.1*orbit);near(helix.x,0,.00001);
  const balance=fire('crossed',sign,{vx:100}).at(10);
  near(balance.feY,sign*32.04353268);near(balance.fmY,-sign*32.04353268);near(balance.fmX,0);
  near(balance.electricForce,balance.magneticForce);near(balance.force,0);near(balance.x,1);near(balance.y,0);
  const drift=fire('crossed',sign,{vx:0}).at(orbit);
  near(drift.x,.1*orbit,.00001);near(drift.y,0,.00001);
  const straight=fire('crossed',sign,{ey:0,bz:0,vx:100,vy:-200,vz:50}).at(8);
  near(straight.x,.8);near(straight.y,-1.6);near(straight.z,.4);
}
assert.equal(launches(lab).shots.length,0);
assert.ok(lab.electricForce&&lab.magneticForce&&!lab.force);
near(2*halfX,12.32);near(2*halfYZ,8.8);
const coast=axis=>launches(state('crossed',{vx:0,ey:0,bz:0,[axis]:500})).end;
near(coast('vx'),11.82);near(coast('vy'),8.3);near(coast('vz'),8.3);
const {electricFieldGrid}=vm.compileFunction(fs.readFileSync(__dirname+'/../engine/field-volume.js','utf8')+'\nreturn {electricFieldGrid}')();
const windowGrid=electricFieldGrid({resolution:42,level:v=>v/255});
windowGrid.fill((x,y,z)=>insideWindow(y,z)?{x:1,y:0,z:0}:null,[0,0,0],halfX);
assert.equal(windowGrid.pixels.reduce((a,v)=>a+v,0),42*30*30);
let checks=0;
for(const ey of [-600,-200,0,200,600])for(const bz of [-5,-2,-.1,0,1e-10,.1,2,5])
for(const vx of [-600,0,100,400])for(const vy of [-220,0,380]){
  const model=state('crossed',{ey,bz,vx,vy,vz:90}),{shots,end}=launches(model);
  assert.ok(end>0&&end<=36);
  for(const shot of shots){
    const stop=shot.at(end);
    assert.ok(Math.abs(stop.x)<=5.910001&&Math.max(Math.abs(stop.y),Math.abs(stop.z))<=4.150001);
    for(const part of [0,.19,.72,1]){
      const t=part*end,h=1e-4,a=shot.at(t-h),b=shot.at(t+h),p=shot.at(t);
      for(const d of ['x','y','z']){
        near((b[d]-a[d])/(2*h)*1e3,p['v'+d],.00002);
        near((b['v'+d]-a['v'+d])/(2*h)*9.1093837139e-1,p['f'+d],.00003);
      }
      near(p.fmX,p.fx);near(p.feY+p.fmY,p.fy);
      near(p.feY,shot.sign*.1602176634*ey);
      near(p.magneticForce,.1602176634*Math.abs(bz)*Math.hypot(p.vx,p.vy));
      near(p.vx*p.fmX+p.vy*p.fmY,0,1e-7);
      if(!ey)near(p.speed,Math.hypot(vx,vy,90),1e-6);
      near(.5*9.1093837139e-31*1e6*(p.speed**2-vx*vx-vy*vy-90**2),shot.sign*1.602176634e-19*ey*p.y*1e-3,1e-26);
      checks++;
    }
  }
}
console.log('Passed rest, quarter turn, radius, orbit, helix, force balance, drift and '+checks+' position, force and work checks.');
