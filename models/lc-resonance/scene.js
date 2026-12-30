'use strict';
function freeLoop(p){
  const L=p.l*1e-6,C=p.c*1e-12,z=Math.sqrt(L/C),d=p.r/(2*z);
  const w=1/Math.sqrt(L*C),T=2*Math.PI/w;
  function sample(ns){
    const {x,dx}=naturalResponse(ns*1e-9*w,d);
    return {v:x,i:-dx/z,cap:x*x,coil:dx*dx,lost:Math.max(0,1-x*x-dx*dx)};
  }
  return {sample,z,d,T,stop:T*3e9,f0:1/T,critical:2*z};
}
circuitLab({
  title:'LC Resonance',params:[['l','Inductance','µH',1,.25,4,.05,2],['c','Capacitance','pF',100,25,400,5],
    ['r','Wire R','Ω',0,0,900,.5,1]],
  actions:[['Ideal LC',()=>({r:0})],['Add loss',()=>({r:10})],['Restart',()=>null]],
  views:['Energy','Voltage','Current'],
  solve:freeLoop,replayOnChange:true,duration:(p,m)=>3.75*m.T/62.831853e-9,
  read:(p,m,u)=>{
    const q=m.sample(m.stop*u);
    return [['Natural f₀',labNumber(m.f0/1e6)+' MHz'],['Time',labNumber(m.stop*u,1)+' ns'],
      ['Stored',labNumber(100*(q.cap+q.coil),1)+'%'],['Heat',labNumber(100*q.lost,1)+'%']];
  },
  plot:(p,m,u,k)=>{
    const peak=1e3/m.z;
    return {title:['Energy (%)','Plate voltage (V)','Current (mA)'][k],
      keys:[['C','L','Heat'],['V(C)'],['I(L)']][k],x:[0,m.stop],xt:[0,1,2,3].map(i=>m.stop*i/3),
      y:[[0,100],[-1,1],[-peak,peak]][k],xlabel:'Time (ns)',cursor:u*m.stop,
      sample:t=>{const q=m.sample(t);return k===0?[q.cap*100,q.coil*100,q.lost*100]:[k===1?q.v:q.i*1e3];}};
  },
  home:{az:.18,el:.51,zoom:1.1},
  scene(g){
    const {coil,capacitor,lead,socket,current,copper}=g;
    const y=1.12,front=1.74,rear=-1.6;
    const cap=capacitor(0,y,front,.99,1.79,1.22),mag=coil(0,y+.73,rear,5,.73,8);
    const wire=copper.clone(),paths=[];
    for(const s of [-1,1]){
      const pts=[[s*.67,y,front],socket(s*4.63,y,front),socket(s*4.63,y,rear),[s*2.5,y,rear]];
      paths.push(current(lead(s<0?pts:pts.reverse(),.082,wire,.19),12,0x97f3cf,1.27));
    }
    return (p,m,u,tag)=>{
      const q=m.sample(u*m.stop),scaled=q.i*m.z;
      cap(q.v);mag(scaled);paths.forEach(f=>f(scaled));
      wire.emissive.setRGB(1,.15,.028).multiplyScalar(.35*Math.min(1,m.d*scaled**2*16));
      tag('L   '+labNumber(q.coil*100,1)+'%',[0,2.8,rear],'#ffbe78');
      tag('C   '+labNumber(q.cap*100,1)+'%',[0,1.11,2.48],'#8ad2ff');
      tag('R   '+labNumber(p.r,1)+' Ω',[3.19,y,front],undefined,22);
      tag(labNumber(q.i*1e3,2)+' mA',[-3.14,y,front],'#97f3cf',22);
    };
  }
});
