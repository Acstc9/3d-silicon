'use strict';
// SI throughout. Phasors use exp(+jωt). Domain checks keep numerical
// singularities out of the illustration and out of the logarithmic axes.
function seriesRLC({R,L,C},f){
  if(!(R>=0&&L>0&&C>0&&f>0))throw RangeError('Require R ≥ 0 and positive L, C, f');
  const w=2*Math.PI*f,X=w*L-1/(w*C);
  return {re:R,im:X,z:Math.hypot(R,X),phase:Math.atan2(X,R),f0:1/(2*Math.PI*Math.sqrt(L*C))};
}
function parallelCoil({R,L,C},f){
  if(!(R>=0&&L>0&&C>0&&f>0))throw RangeError('Invalid winding');
  const w=2*Math.PI*f,D=R*R+(w*L)**2,g=R/D,b=w*C-w*L/D;
  const w02=1/(L*C)-(R/L)**2;
  return {re:g/(g*g+b*b),im:-b/(g*g+b*b),z:1/Math.hypot(g,b),phase:Math.atan2(-b,g),
    f0:w02>0?Math.sqrt(w02)/(2*Math.PI):null};
}
// Unit initial displacement, zero initial velocity, normalized time ωn t.
// Returns x and dx/d(ωn t). The slow root avoids cancellation at high loss.
function naturalResponse(t,damping){
  if(!(t>=0&&damping>=0))throw RangeError('Negative time or damping');
  const d=damping,k=Math.sqrt(Math.abs(1-d*d));
  if(k<1e-7){const e=Math.exp(-t);return {x:(1+t)*e,dx:-t*e};}
  if(d<1){
    const e=Math.exp(-d*t),s=Math.sin(k*t)/k;
    return {x:e*(Math.cos(k*t)+d*s),dx:-e*s};
  }
  const fast=d+k,slow=1/fast,a=Math.exp(-slow*t),b=Math.exp(-fast*t);
  return {x:(fast*a-slow*b)/(2*k),dx:(b-a)/(2*k)};
}
// Voltage wave on a uniform lossless line. The source is matched and
// absorbs the returning wave. Amplitudes at the port are incident amplitudes.
function matchedSourceLine({z0,load,length,speed},pulse){
  if(!(z0>0&&load>=0&&length>0&&speed>0))throw RangeError('Invalid line');
  const gamma=load===Infinity?1:(load-z0)/(load+z0),td=length/speed;
  function sample(x,t){
    const inc=pulse(t-x/speed),ref=gamma*pulse(t-2*td+x/speed);
    return {inc,ref,v:inc+ref,i:(inc-ref)/z0};
  }
  return {gamma,td,sample};
}
// Common frequency, phase and terminal displays for two-terminal fixtures.
// The cursor is evaluated at the actual frequency, even for a narrow peak.
function resonanceScope(){
  return {
    sweep:'f',duration:()=>1.22,
    actions:[['Below SRF',(p,m)=>({f:m.srf*.5})],['At SRF',(p,m)=>({f:m.srf})],['Above SRF',(p,m)=>({f:m.srf*2})]],
    views:['Impedance','Phase','Waves'],timeViews:[2],
    read:(p,m)=>{
      const {z,phase}=m.point,deg=phase*180/Math.PI;
      return [['SRF',labNumber(m.srf)+' MHz'],['|Z|',z>=1000?labNumber(z/1000)+' kΩ':labNumber(z)+' Ω'],
        ['Phase',labNumber(deg,1)+'°'],['Response',Math.abs(deg)<.05?'Resistive':deg>0?'Inductive':'Capacitive']];
    },
    plot:(p,m,u,view)=>{
      if(view===2)return {
        title:'Normalized',keys:['V','I'],x:[0,1e3/p.f],y:[-1,1],xlabel:'Time (ns)',cursor:u*1e3/p.f,
        sample:ns=>{const a=ns*p.f*2*Math.PI/1000;return [Math.cos(a),Math.cos(a-m.point.phase)];}
      };
      const edge=[m.sample(1).z,m.sample(10000).z,m.sample(m.srf).z];
      const a=Math.floor(Math.log10(Math.min(...edge))),b=Math.ceil(Math.log10(Math.max(...edge)));
      return {
        title:view?'Phase (°)':'Impedance (Ω)',keys:[view?'∠Z':'|Z|'],xlabel:'Frequency (MHz)',
        x:[1,10000,true],y:view?[-90,90]:[10**a,10**b,true],
        sample:x=>{const v=m.sample(x);return [view?v.phase*180/Math.PI:v.z];},
        cursor:p.f,ref:m.srf,extra:[.999,.9999,1.0001,1.001].map(k=>m.srf*k)
      };
    }
  };
}
