'use strict';
function inductorFixture({f,c,l,r}){
  const net={R:r,L:l*1e-9,C:c*1e-12};
  const sample=mhz=>parallelCoil(net,mhz*1e6);
  const point=sample(f),srf=point.f0/1e6;
  const w=2*Math.PI*f*1e6,x=w*net.L;
  const winding=1/Math.hypot(x,r),stray=w*net.C;
  return {sample,point,srf,winding,stray,lag:Math.atan2(x,r),scale:Math.max(winding,stray)};
}
circuitLab({
  title:'Inductor Self‑Resonance',
  params:[['f','Frequency','MHz',100,1,10000,.01,2,true],['l','Inductance','nH',100,20,240,5],
    ['c','Stray C','pF',2.5,.5,10,.1,1],['r','Wire R','Ω',2,.5,10,.1,1]],
  solve:inductorFixture,...resonanceScope(),
  home:{az:.31,el:.31,zoom:1.14},
  scene(g){
    const {socket,coil,lead,current,copper,light,rod}=g;
    const n=8,w=5.86,y=.65,r=.99;
    const winding=coil(0,y+r,0,w,r,n,.128),paths=[];
    for(const sign of [-1,1]){
      const a=socket(sign*4.92,y),b=[sign*w/2,y,0];
      paths.push(current(lead(sign<0?[a,b]:[b,a],.098,copper),3,0x94f8d7,1.4));
    }
    const electric=light(0x71cfff,.36);
    for(let i=0;i<n-1;i++){
      for(const theta of [2,2.35,2.7]){
        const x=-w/2+w/n*(i+theta/(2*Math.PI)),a=y+r*(1-Math.cos(theta)),z=r*Math.sin(theta);
        rod([x+.134,a,z],[x+w/n-.134,a,z],.031,electric,10);
      }
    }
    // Sign of the displacement current is shown on the equivalent end-to-end branch.
    const branch=current(g.track([[-2.42,1.32,1.22],[2.42,1.32,1.22]]),8,0x75cbff,.83);
    return (p,m,u,tag)=>{
      const t=2*Math.PI*u,il=m.winding*Math.cos(t-m.lag),ic=-m.stray*Math.sin(t);
      winding(il/m.scale);branch(ic/m.scale);paths.forEach(f=>f((il+ic)/m.scale));
      electric.opacity=Math.abs(Math.cos(t))*.94*Math.min(1,p.f/m.srf);
      tag('L   '+p.l+' nH',[-1.76,2.97,0],'#ffcc91');
      tag('Cₚ   '+p.c.toFixed(1)+' pF',[1.67,2.97,0],'#95d4ff');
      tag('I(C)   '+labNumber(ic*1e3,2)+' mA',[0,.80,1.53],'#95d4ff');
      tag('I(L)   '+labNumber(il*1e3,2)+' mA',[0,1.64,1.26],'#ffe2ac');
    };
  }
});
