'use strict';
// Use the same µm coordinates for the gate, active edges, contacts and plan.
// The cutaway expands the shallow regions and shortens the upper conductors.
function mosDevice(width=3,length=1.20){return mosLayout({width,length,scale:4,halfWidth:1.43,display:{
  body:.94,junction:.294,field:.39,extension:.093,gateOxDrawn:.039,poly:.127,m1Bottom:.448,m1:.247
}});}
const switchingDevice=mosDevice();

// Extra body contact for the four-terminal illustration, outside the
// measured transistor. The original active, poly and contacts stay intact.
const bodyTap={x:-6.345,half:.90,left:-7.92};
function addBodyTerminal(device,api,front,tapLabel='P⁺'){
  const {layout,scale,stack,Z,metalTop}=device;
  const {box,pad,footprint,mark,materials:m}=api;
  const {x,half,left}=bodyTap,a=Z(0),cut=layout.cut*scale/2;
  const rail=(layout.metal.S[2]-layout.metal.S[0])*scale/2;
  const za=Z(layout.metal.S[3]),zb=Z(layout.metal.S[1]);
  const bottom=stack.m1Bottom*scale,trim=.012*scale;
  box('sti',m.oxide,left,x-half,-stack.field*scale,0,-a,a);
  box('sd',m.tap,x-half,x+half,-stack.junction*scale,0,-a,a);
  footprint('sd',x-half,x+half,-a,a,.0001);
  for(const y of layout.sdY){
    const z=Z(y);
    footprint('via',x-cut,x+cut,z-cut,z+cut,bottom);
    pad('via',m.plug,x-cut,x+cut,0,bottom,z-cut,z+cut,.017);
  }
  footprint('metal',x-rail,x+rail,za,zb,metalTop);
  pad('metal',m.liner,x-rail,x+rail,bottom,bottom+trim,za,zb,.006);
  pad('metal',m.metal,x-rail,x+rail,bottom+trim,metalTop,za,zb,.025);
  if(front>za+.025)mark('metal','B','#fff',x,metalTop+.009,(za+Math.min(front,zb))/2,.42,.44);
  if(front>za+.025)mark('metal','B','#fff',x,(metalTop+bottom)/2,Math.min(front,zb)+.006,.455,.46,'end');
  mark('metal','B','#fff',x,metalTop+.012,0,.74,.78,'plan');
  if(Math.abs(front)>=a)return;
  if(tapLabel==='N⁺')mark('sd',tapLabel,'#f2faff',x+.52,-.72,front+.012,.50,.29,'front');
  else mark('sd',tapLabel,'#fff',x,-.87,front+.012,.50,.29,'front');
}

// Expand the first few nm without displacing the junction, STI or substrate
// boundaries. Model coordinates and all physics retain micrometre units.
const surfaceScale=(()=>{
  const limit=.093,tau=.0026,fraction=.64;
  function show(h){
    if(h<=0||h>=limit)return h;
    return (1-fraction)*h+fraction*limit*Math.expm1(-h/tau)/Math.expm1(-limit/tau);
  }
  function depth(y){
    if(y<=0||y>=limit)return y;
    let lo=0,hi=limit;
    for(let i=0;i<25;i++){
      const h=.5*(lo+hi);
      if(show(h)<y)lo=h;else hi=h;
    }
    return (lo+hi)/2;
  }
  // The first 200 increments resolve the first 10 nm. After that use 1 nm steps.
  const fromSlider=v=>v<=200?v/20000:(.01+(v-200)/1000);
  const toSlider=h=>h<=.01?h*20000:200+1000*(h-.01);
  return {show,depth,toSlider,fromSlider};
})();

// Quasi-static MOS section. The effective doping, flat-band voltage and
// oxide coupling illustrate this device's threshold and body coefficient.
// They are independent of the exaggerated vertical scale of the drawing.
// In the PMOS transform the potential and the signed biases are negated,
// and normalized electrons are the physical holes. The same discrete flux
// equations then apply, with the hole mobility and saturation velocity.
// The silicon section and carrier placement use the same lateral extension.
function mosJunction(device,gate,x){
  const {stack,scale}=device;
  const t=Math.max(0,Math.min(1,(Math.abs(x)-gate+.016*scale)/(.171*scale)));
  return scale*(stack.extension+(stack.junction-stack.extension)*t*t*(3-2*t));
}
function mosSection(device,m,{mobility=300,saturation=1e5}={}){
  const {scale,stack,layout}=device,half=m.outer/scale,gate=m.gate/scale;
  // Effective section parameters, separate from the terminal DC data.
  // Shorter devices use stronger body screening to limit deep punch-through.
  // Reference gate half-length is 0.6 µm. The visible contour follows the
  // same density used in Poisson, including when the dimensions change.
  const lengthRatio=gate/.6;
  const vt=.02585,ni=1e10,na=3e16/lengthRatio**1.25,nd=1e18,gamma=.42;
  const phiP=vt*Math.log(na/ni),phiN=vt*Math.log(nd/ni);
  const coupling=Math.sqrt(2*1.602176634e-19*na/(11.7*8.8541878e-14))*1e-4/gamma;
  const flat=.49+.11*(1-lengthRatio)-2*phiP-gamma*Math.sqrt(2*phiP);
  const depth=[0,.00025,.0005,.001,.0015,.002,.003,.004,.0055,.007,.009,.012,.016,.023,.034,.048,.065,.085];
  for(let j=1;j<=38;j++)depth.push(.085+(stack.body-.085)*j/38);
  const edge=gate-.016,contact=m.contact/scale;
  const top=x=>Math.abs(Math.abs(x)-contact)<=layout.cut/2?{contact:true,offset:phiN}:
      {oxide:Math.abs(x)<=gate+1e-9?coupling:0};
  // Align cell faces with the gate and the two 16 nm extensions at every L.
  // Keep the contact mesh fixed relative to the gate edge.
  const inner=gate>.1?gate-.1:gate-.04;
  const count=Math.max(5,Math.round(inner/.025));
  const right=Array.from({length:count},(_,i)=>inner*(i+1)/count);
  for(const offset of [-.076,-.056,-.040,-.029,-.022,-.018,-.014,-.010,-.006,-.002,
    .002,.006,.010,.014,.018,.022,.029,.040,.056,.076,.100,.130,.160,.190,.220,.250,.280,.310,.340,.370,.40,.44,.48])
    if(gate+offset>inner+1e-9)right.push(Math.round((gate+offset)*1e6)/1e6);
  const grid=Float64Array.from([...right.slice().reverse().map(x=>-x),0,...right]);
  const setup={half,grid,columns:grid.length,depth,vt,ni,top,mobility,saturation,
    dopant:(x,h)=>Math.abs(x)>=edge&&h<=m.junction(x*scale)/scale?nd:-na};
  const solver=siliconPoisson(setup);
  const transport=electronContinuity({...setup,dx:solver.dx,offset:phiN});
  const coupled=coupledSection(solver,transport,2*edge);
  let lastG,lastD,lastB,version=0,stats;
  function solve(vg,vd,vb){
    if(vg===lastG&&vd===lastD&&vb===lastB)return null;
    stats=coupled.solve(vg-phiP-flat,vd,vb,vb-phiP);
    lastG=vg;lastD=vd;lastB=vb;version++;
    return stats;
  }
  function sample(x,h){
    const s=solver.sample(x,h),fn=coupled.field.sample(x,h);
    s.v=s.psi-phiN;s.u=-s.v;
    s.vn=fn.psi;s.gx=-fn.ex;s.gy=-fn.ey;s.mobility=mobility/mobilityReduction(mobility,saturation,s.ex,s.ey);
    s.n=ni*Math.exp((s.psi-s.vn)/vt);s.p=ni*Math.exp((lastB-s.psi)/vt);
    return s;
  }
  const carriers=sample;
  function surface(x){
    if(Math.abs(x)>=edge)return x<0?'N⁺ source':'N⁺ drain';
    const {p,n}=carriers(x,0);
    if(p>na)return 'Accumulation';
    if(n<p)return 'Depletion';
    return n<na?'Weak inversion':'Strong inversion';
  }
  const threshold=b=>flat+2*phiP+gamma*Math.sqrt(2*phiP-b);
  const deficit=psi=>Math.max(0,(psi+phiP-lastB)/vt);
  const holeCost=(x,h)=>deficit(solver.sample(x,h).psi);
  // Half density provides a length for particle placement only. The tint
  // uses the continuous majority-carrier deficit all the way into the bulk.
  function width(x){
    let a=0,b=stack.body;
    for(let k=0;k<16;k++){
      const h=(a+b)/2;
      if(holeCost(x,h)>Math.LN2)a=h;else b=h;
    }
    return (a+b)/2;
  }
  function tint(pixels,lines,depthAt){
    solver.raster(lines,(i,psi,j,w,k,t)=>{
      pixels[4*i]=Math.round(255*(1-Math.exp(-deficit(psi))));
      const v=(1-t)*coupled.field.atColumn(k,j,w)+t*coupled.field.atColumn(k+1,j,w);
      const n=ni*Math.exp((psi-v)/vt);
      pixels[4*i+1]=Math.round(255*n/(n+2*nd));
      pixels[4*i+3]=255;
    },depthAt);
  }
  function restart(){coupled.reset();lastG=undefined;}
  return {solve,sample,threshold,mobility,saturation,restart,get stats(){return stats;},nd,half,gate,contact,depth,grid,dx:solver.dx,phiP,phiN,
    holeCost,width,tint,carriers,surface,na,vt,edge,columns:solver.columns,get version(){return version;}};
}
