'use strict';
function capacitorFixture({f,c,l,r}){
  const net={R:r,L:l*1e-9,C:c*1e-12};
  const sample=mhz=>seriesRLC(net,mhz*1e6);
  const point=sample(f),srf=point.f0/1e6;
  return {sample,point,srf,ratio:f/srf};
}
circuitLab({
  title:'Capacitor Self‑Resonance',
  params:[['f','Frequency','MHz',100,1,10000,.01,2,true],['c','Capacitance','pF',100,10,500,5],
    ['l','Lead ESL','nH',2.5,.5,10,.1,1],['r','ESR','Ω',.25,.05,3,.05,2]],
  solve:capacitorFixture,...resonanceScope(),
  home:{az:-.31,el:.32,zoom:1.15},
  scene(g){
    const {rod,hoop,socket,capacitor,lead,current,light,nickel,copper,glass,bevel}=g;
    const cap=capacitor(0,1.51,0,1.14,2.46,2.45);
    bevel([0,1.51,0],[1.73,2.65,2.60],glass(0xb9e1f4,.10),.09);
    const field=light(0xffbf6c,.44),paths=[];
    for(const sign of [-1,1]){
      const a=socket(sign*4.85,.93),b=[sign*.73,1.51,0];
      const pts=[a,[sign*3.68,.93,0],[sign*3.68,1.51,0],b];
      paths.push(current(lead(sign<0?pts:pts.reverse(),.085,copper,.36),7,0x80ccff,1.17));
      rod([sign*.83,1.51,0],[sign*1.25,1.51,0],.166,nickel);
      for(let n=0;n<5;n++)hoop([sign*(1.56+n*.398),1.51,0],.35,.017,field);
    }
    return (p,m,u,tag)=>{
      const a=2*Math.PI*u-m.point.phase,i=Math.cos(a);
      const s=Math.max(1,m.ratio);
      paths.forEach(f=>f(i));cap(Math.sin(a)/s);
      field.opacity=.97*Math.abs(i)*m.ratio/s;
      tag('C   '+p.c+' pF',[0,1.55,1.48],'#acdfff');
      tag('ESL   '+p.l.toFixed(1)+' nH',[-2.64,2.23,0],'#ffce8b');
      tag('ESR   '+p.r.toFixed(2)+' Ω',[2.64,2.23,0]);
    };
  }
});
