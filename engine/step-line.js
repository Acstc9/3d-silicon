'use strict';
// SI units. The step is the source open-circuit voltage. Rs = Z0, so only
// the outgoing front and its first reflection are needed.
function matchedVoltageStep({volts,z0,load,length,speed}){
  if(![volts,z0,length,speed].every(Number.isFinite)||!(load===Infinity||Number.isFinite(load)))
    throw RangeError('Invalid step parameters');
  const td=length/speed,eps=td*Number.EPSILON*12;
  const wave=matchedSourceLine({z0,load,length,speed},t=>t>=-eps?volts/2:0);
  const capacitancePerM=1/(z0*speed);
  function delays(x,t){
    if(!Number.isFinite(x)||!Number.isFinite(t)||x<0||x>length)throw RangeError('Point outside the line');
    return [Math.max(0,t-x/speed),Math.max(0,t-2*td+x/speed)];
  }
  function chargeThrough(x,t){
    const [out,back]=delays(x,t);
    return volts/(2*z0)*(out-wave.gamma*back);
  }
  function sample(x,t){
    const transferred=chargeThrough(x,t);
    // The initial frame represents the open switch just before contact.
    const p=t<=0?{inc:0,ref:0,v:0,i:0}:wave.sample(x,t);
    return {...p,transferred,chargePerM:capacitancePerM*p.v};
  }
  return {td,z0,gamma:wave.gamma,capacitancePerM,sample,chargeThrough};
}
