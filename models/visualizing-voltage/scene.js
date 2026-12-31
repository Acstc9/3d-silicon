'use strict';
// One world unit is one millimeter. The two planar faces stay at ±length / 2.
const edgeFraction=.023;
function wireDimensions({length,diameter}){
  const radius=diameter/2,round=edgeFraction*radius;
  return {radius,round,half:length/2,barrel:length-2*round,endRadius:radius-round,y:radius-1};
}


const within=(x,a,b)=>Math.max(a,Math.min(b,x));
const byId=id=>document.getElementById(id);
function numberText(v,n=2,plus=false){
  const digits=(+v.toFixed(n)||0).toFixed(n);
  return (+digits>0&&plus?'+':'')+digits.replace('-','−');
}
let voltageUI;
function wireControls({redraw,panel,setPlaying}){
  const stage=byId('stage');
  function overlay(name,type='div'){
    const e=document.createElement(type);e.id=name;stage.parentNode.insertBefore(e,panel);return e;
  }
  const canvas=overlay('scope','canvas'),graph=overlay('graphHit'),slice=overlay('sectionHit');
  canvas.setAttribute('aria-hidden','true');
  const speed=byId('rate'),random=byId('random'),metric=byId('metric');
  const bind=(id,unit,commit)=>editableRange(byId(id),byId(id+'Text'),{digits:2,unit,commit});
  function velocity(v){
    drive.omega=v;showVelocity(v);
    if(drive.pulse||byId('play').classList.contains('still')){
      drive.actualSpeed=v;drive.target=wireRotor(drive).volts;
      if(!drive.pulse)drive.V=drive.target;
      drive.slope=0;
    }
    redraw();
  }
  function position(x){drive.x=x;showPosition(x);redraw();}
  function radius(r,angle=drive.angle){
    drive.r=+within(r,0,H).toFixed(2);drive.angle=angle;showRadius(drive.r);
    for(const [id,active] of [['axis',drive.r===0],['wall',drive.r===R],['ground',drive.r===H&&angle===0]])
      byId(id).setAttribute('aria-pressed',String(active));
    redraw();
  }
  const showPhase=editableRange(byId('phase'),byId('phaseText'),{unit:'°',digits:1,hold:()=>setPlaying(false),
    commit:value=>{
      setPlaying(false);drive.phase=value;drive.actualSpeed=drive.omega;
      drive.target=drive.V=wireRotor(drive).volts;drive.slope=0;
      showPhase(value);redraw();
    }});
  const showVelocity=editableRange(byId('omega'),byId('omegaText'),{digits:1,unit:'rad/s',commit:velocity}),
    showPosition=bind('slice','mm',position),showRadius=bind('radius','mm',radius);
  for(const b of panel.querySelectorAll('[data-v]'))b.onclick=()=>velocity(+b.dataset.v);
  byId('axis').onclick=()=>radius(0);
  byId('wall').onclick=()=>radius(R);
  byId('ground').onclick=()=>radius(H,0);
  let timeShow;
  function scrub(v){setPlaying(false);drive.ps=v;timeShow(v);redraw();}
  timeShow=editableRange(byId('elapsed'),byId('elapsedText'),{unit:'ps',digits:1,commit:scrub,hold:()=>setPlaying(false)});
  for(const b of panel.querySelectorAll('[data-ps]'))b.onclick=()=>scrub(+b.dataset.ps);
  byId('startStep').onclick=()=>{drive.ps=0;timeShow(0);setPlaying(true);redraw();};
  function view(section,pulse=false){
    if(pulse){
      drive.actualSpeed=drive.omega;drive.target=rotaryState(drive.omega,0).volts;
      drive.ps=0;timeShow(0);setPlaying(true);
    }else if(drive.pulse){
      drive.V=drive.target=rotaryState(drive.actualSpeed,drive.phase).volts;
      drive.slope=0;setPlaying(true);
    }
    drive.pulse=pulse;showVelocity(drive.actualSpeed);
    byId('stepPanel').hidden=!pulse;
    byId('experiment').classList.toggle('switching',pulse);
    byId('pulseView').setAttribute('aria-pressed',String(pulse));
    byId('vLabel').textContent=pulse?'Voltage at probe':'Wire voltage';
    drive.section=section;stage.classList.toggle('section',section);
    byId('view3d').setAttribute('aria-pressed',String(!section&&!pulse));
    byId('sectionView').setAttribute('aria-pressed',String(section));
    slice.hidden=!section;redraw();
  }
  byId('pulseView').onclick=()=>view(false,true);
  byId('view3d').onclick=()=>view(false);
  byId('sectionView').onclick=()=>view(true);
  metric.onchange=()=>{drive.metric=metric.value;redraw();};
  random.onchange=()=>{
    drive.random=random.checked;
    if(!drive.random&&byId('play').classList.contains('still'))drive.ordered++;
    redraw();
  };
  panel.querySelector('#playback .timing>span').textContent='Motion';
  function drag(el,move){
    el.onpointerdown=e=>{e.preventDefault();el.setPointerCapture(e.pointerId);move(e);};
    el.onpointermove=e=>{if(el.hasPointerCapture(e.pointerId))move(e);};
  }
  const hud={setPlaying,timeShow,showPhase,showVelocity,canvas,graph,slice,panel};
  const snapRadius=(r,tol)=>Math.abs(r-R)<tol?R:r<tol?0:r>H-tol?H:r;
  drag(graph,e=>{
    const box=graph.getBoundingClientRect();
    if(drive.pulse){position(+within((e.clientX-box.left)*L/box.width,0,L).toFixed(2));return;}
    radius(snapRadius((e.clientX-box.left)*H/box.width,.027));
  });
  drag(slice,e=>{
    const {cx,cy,scale,radiusAt}=hud.disk;
    const dz=(cx-e.clientX)/scale,down=(e.clientY-cy)/scale;
    const r=snapRadius(radiusAt(scale*Math.hypot(down,dz)),.05);
    const angle=r===0?drive.angle:Math.abs(dz)<.06&&down>0?0:Math.atan2(dz,down);
    radius(r,angle);
  });
  function reset(){
    drive.ps=0;drive.phase=drive.actualSpeed=drive.slope=drive.target=drive.V=0;showPhase(0);drive.reset++;velocity(0);position(6);radius(R,0);
    random.checked=drive.random=false;metric.value=drive.metric='potential';
    speed.value='1';speed.oninput();view(false);
  }
  voltageUI=hud;
  // The camera and its animation clock are initialized after this callback.
  showPhase(0);showVelocity(0);showPosition(6);showRadius(R);
  byId('wall').setAttribute('aria-pressed','true');slice.hidden=true;
  return {reset};
}

const quantity={
  potential:{name:'Electrostatic potential',unit:'V',max:5,value:s=>s.potential},
  field:{name:'Electric field',unit:'kV/m',max:7,value:s=>s.E*.001},
  force:{name:'Force on electron',unit:'fN',max:1.1,value:s=>s.F*1e15},
  charge:{name:'Net charge density',unit:'nC/m²',max:60,value:s=>s.sigma*1e9}
};
function setupCanvas(hud){
  const W=innerWidth,Ht=innerHeight,dpr=Math.min(devicePixelRatio||1,2.4);
  const {canvas,panel}=hud,p=panel.getBoundingClientRect();
  const mobile=matchMedia('(max-width:760px) and (orientation:portrait)').matches;
  const left=mobile?0:p.right,top=mobile?p.bottom:0,aw=W-left,ah=Ht-top;
  const w=Math.round(dpr*W),h=Math.round(dpr*Ht);
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
  const ctx=canvas.getContext('2d');
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,Ht);
  ctx.textBaseline='middle';ctx.lineCap='round';ctx.lineJoin='round';
  return {ctx,W,Ht,left,top,aw,ah,mobile,cx:left+aw/2,unit:within(aw/650,.8,1.1)};
}
function plotText(c,text,x,y,color='#f8f8f8',size=13,align='center',weight=540){
  c.fillStyle=color;c.font=weight+' '+size+'px -apple-system,BlinkMacSystemFont,"Helvetica Neue",Arial,sans-serif';
  c.textAlign=align;c.fillText(text,x,y);
}
function strokeLine(c,x,y,xx,yy,color,width=1){
  c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function circle(c,x,y,r,fill,stroke,width=1){
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);
  if(fill){c.fillStyle=fill;c.fill();}
  if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke();}
}
function hitArea(el,x,y,w,h){
  const style=el.style;
  style.left=x+'px';style.top=y+'px';style.width=Math.max(w,0)+'px';style.height=Math.max(h,0)+'px';
}
function drawProfile(layout,sample){
  const {ctx:c,cx,aw,ah,top}=layout,hud=voltageUI,metric=drive.metric,q=quantity[metric];
  const narrow=aw<510;
  const w=Math.min(525,aw*(narrow ? .79 : .64)),left=cx-w/2,right=cx+w/2;
  const py=top+Math.max(31,ah*.075),h=within(ah*.183,55,153);
  const bottom=py+h,unipolar=metric==='field'||metric==='force';
  const x=r=>left+w*r/H,y=v=>py+h*(1-(unipolar?v/q.max:.5+.5*v/q.max));
  const axis=y(0),edge=x(R),fs=narrow?11:13,ink='#a3a6af',blue='#73c7ff';
  c.save();
  const shade=c.createLinearGradient(0,py,0,bottom);
  shade.addColorStop(0,'#d5864924');shade.addColorStop(1,'#d586490c');
  c.fillStyle=shade;c.fillRect(left,py,w*R/H,h);
  for(const z of [left,edge,right])strokeLine(c,z,py,z,bottom,'#ffffff26');
  strokeLine(c,left,axis,right,axis,'#ffffff42');
  plotText(c,q.name,left,py-16,'#edeff5',fs+.5,'left',590);
  const density=metric==='charge',onSheet=sample.region.endsWith('surface');
  const reading=density&&!onSheet?'0 C/m³':numberText(q.value(sample),metric==='force'?3:2,density)+' '+q.unit;
  plotText(c,reading,right,py-16,blue,fs+1,'right',630);
  const ticks=unipolar?[0,q.max]:[-q.max,0,q.max];
  for(const tick of ticks)plotText(c,(tick+'').replace('-','−'),left-8,y(tick),ink,fs-1,'right');
  const outside=drive.angle===0?'Ground':'Vacuum';
  for(const [text,xx] of [['Center',left],['Surface',edge],[outside,right]])
    plotText(c,text,xx,bottom+14,text==='Surface'?'#e8af83':ink,fs);
  if(density){
    strokeLine(c,left,axis,right,axis,'#7896aa',1.4);
    for(const r of [R,H]){
      const v=q.value(voltageSample(drive.V,r,drive.angle));
      if(v===0)continue;
      const color=v>0?'#ff937f':blue;
      strokeLine(c,x(r),axis,x(r),y(v),color,2.5);circle(c,x(r),y(v),3.5,color);
    }
  }else{
    c.beginPath();c.moveTo(left,y(q.value(voltageSample(drive.V,0))));
    c.lineTo(edge,y(q.value(voltageSample(drive.V,0))));
    if(unipolar){c.strokeStyle=blue;c.lineWidth=2;c.stroke();c.beginPath();}
    for(let i=0;i<=120;i++){
      const r=R+(H-R)*i/120;
      c.lineTo(x(r),y(q.value(voltageSample(drive.V,r,drive.angle))));
    }
    c.lineWidth=2.3;c.strokeStyle=blue;c.shadowColor='#4cb5ff88';c.shadowBlur=6;c.stroke();c.shadowBlur=0;
  }
  circle(c,x(drive.r),y(q.value(sample)),5,'#10151d',blue,2);
  hitArea(hud.graph,left,py-5,w,h+29);
  c.restore();
  return bottom+27;
}

// The two views share the exact same electron sample, probe and instant.
function drawSign(c,x,y,sign,amplitude,sz){
  if(!sign||amplitude<=.002)return;
  const color=sign>0?'#ff9479':'#73c6ff';
  c.save();c.globalAlpha=Math.min(1,Math.sqrt(amplitude));
  c.shadowColor='#100e0c';c.shadowBlur=4;
  strokeLine(c,x-sz,y,x+sz,y,color,Math.max(1.6,sz*.4));
  if(sign>0)strokeLine(c,x,y-sz,x,y+sz,color,Math.max(1.6,sz*.4));
  c.restore();
}
function probePoint(c,p,vector,scale=1,bounds){
  const [x,y]=p,blue='#7ad7ff';
  if(vector){
    const [u,v]=vector,len=Math.hypot(u,v);
    if(len>.001){
      const color=drive.metric==='field'?'#f9ca84':'#a8d2ff';
      const ux=u/len,uy=v/len,D=Math.min(scale*(13+Math.min(52,len)),bounds?.limit??Infinity);
      const inset=bounds&&(
        x+ux*D<bounds.left||x+ux*D>bounds.right||y+uy*D<bounds.top||y+uy*D>bounds.bottom);
      const offset=inset?-D-8:0;
      const ex=x+ux*(D+offset),ey=y+uy*(D+offset);
      strokeLine(c,x+ux*offset,y+uy*offset,ex,ey,color,2.5);
      for(const k of [-1,1])strokeLine(c,ex,ey,ex-8*ux-4*k*uy,ey-8*uy+4*k*ux,color,2.5);
    }
  }
  circle(c,x,y,6*scale,null,'#101926',4);circle(c,x,y,6*scale,null,blue,2);
}
function pointerVector(s,project){
  if(!['field','force'].includes(drive.metric)||s.E<1e-8)return null;
  const k=(drive.metric==='force'?-1:1)/s.E;
  const [x,y]=project(s.ed*k,s.ez*k);
  const length=Math.hypot(x,y);
  return length<1e-6?null:[x*s.E/(130*length),y*s.E/(130*length)];
}
function drawBall(c,x,y,r,f){
  if(r<.2)return;
  c.save();c.globalAlpha=f;
  const g=c.createRadialGradient(x-r*.36,y-r*.45,.02,x,y,r);
  for(const [d,tone] of [[0,'#f5ffff'],[.21,'#67d2ff'],[.52,'#0d77e4'],[.86,'#072660'],[1,'#6dbbff']])g.addColorStop(d,tone);
  c.shadowColor='#248efa88';c.shadowBlur=r*.67;
  circle(c,x,y,r,g);c.restore();
}
// The disk is magnified relative to the outside gap. Invert this same
// piecewise map for dragging. The profile and the 3D scene stay linear.
function sectionSize(aw,ah){
  const extent=Math.max(1,Math.min((ah-58)/2,(aw-42)/2));
  const radius=extent*.695,scale=radius/R;
  return {scale,extent,cy:(ah-22)/2,
    screenAt:r=>r<=R?r*scale:radius+(r-R)*(extent-radius)/(H-R),
    radiusAt:px=>px<=radius?px/scale:R+(px-radius)*(H-R)/(extent-radius)};
}
// Looking into the open (+x) end, positive z is to the viewer's left.
function drawSection(layout,top,points,s){
  const {aw,Ht,ctx:c,cx}=layout;
  const ah=Ht-top,size=sectionSize(aw,ah),scale=size.scale,r=R*scale;
  const cy=top+size.cy,gy=cy+size.extent;
  const unit=within(r/105,.77,1.14),V=drive.V,amount=Math.abs(V/5);
  voltageUI.disk={...size,cx,cy};
  hitArea(voltageUI.slice,layout.left,top,aw,ah);
  const surface=V>0?'#ff805b':'#49a5ff';
  const g=c.createRadialGradient(cx-r*.23,cy-r*.27,r*.1,cx,cy,r);
  for(const [d,col] of [[0,'#382728'],[.75,'#54372d'],[.92,'#74452e'],[.98,'#ae6b42'],[1,'#ebac7b']])g.addColorStop(d,col);
  circle(c,cx,cy,r,g,'#ffc295',1.3);
  const seen=sliceTracers(points,drive.x);
  c.save();c.beginPath();c.arc(cx,cy,r,0,Math.PI*2);c.clip();
  for(const p of seen)
    drawBall(c,cx-p.z*scale,cy-p.y*scale,Math.max(2.8,r*.063)*p.size,p.opacity);
  c.restore();
  if(amount>0){
    c.save();
    c.globalAlpha=Math.sqrt(amount);
    c.shadowColor=surface;c.shadowBlur=9;
    circle(c,cx,cy,r+1.4,null,surface,2.7*unit);c.restore();
    const count=r<80?12:20;
    for(let i=0;i<count;i++){
      const a=(i+.5)*Math.PI*2/count,rr=r+14*unit;
      drawSign(c,cx-rr*Math.sin(a),cy+rr*Math.cos(a),V,amount,4.55*unit);
    }
  }
  const span=Math.min(aw*.4,2.05*r);
  const groundInk=c.createLinearGradient(0,gy,0,gy+11);
  groundInk.addColorStop(0,'#92949b');groundInk.addColorStop(.2,'#5a5c61');groundInk.addColorStop(1,'#333439');
  c.fillStyle=groundInk;c.fillRect(cx-span,gy,2*span,11);
  plotText(c,'GND   0 V',cx,gy+26,'#dadce2',12);
  const dx=-Math.sin(drive.angle),dy=Math.cos(drive.angle);
  const dist=size.screenAt(drive.r),px=cx+dx*dist,py=cy+dy*dist;
  const end=[cx+dx*size.extent,cy+dy*size.extent];
  c.save();c.beginPath();c.rect(layout.left,top,aw,ah);c.clip();
  strokeLine(c,cx,cy,...end,'#aedfff62',1.2);
  strokeLine(c,cx,cy,px,py,'#91d6ffcc',1.35);
  circle(c,cx,cy,2,'#f3fbff');
  probePoint(c,[px,py],pointerVector(s,(d,z)=>[-z,d]),unit,
    {left:layout.left+6,right:layout.left+aw-6,top:top+6,bottom:gy+4,
     limit:Math.max(16,(size.extent-r)*.88)});
  c.restore();
  const dir=Math.sin(drive.angle)<-.45?-1:1;
  const offset=dir*(r+32*unit),align=dir===1?'left':'right';
  if(aw>2*r+204){
    plotText(c,'Wire',cx+offset,cy-11,'#c3bdba',12,align);
    plotText(c,numberText(V,2,true)+' V',cx+offset,cy+10,'#f5dcc0',15,align,600);
    plotText(c,'Magnified drift',cx+offset,cy+34,'#b0bbc7',11,align,460);
  }else{
    plotText(c,numberText(V,2,true)+' V',cx+span,gy-19,'#f5dcc0',12,'right');
    plotText(c,'Magnified drift',cx-span,gy-19,'#b0bbc7',11,'left',460);
  }
}
function drawStep(layout,camera,T,wireY,pulse){
  const {ctx:c,cx,aw,ah,top,W,Ht}=layout;
  const w=Math.min(530,aw*.73),left=cx-w/2,right=cx+w/2;
  const h=within(ah*.18,53,143),y=top+Math.max(34,ah*.075),z=y+h/2;
  const x=mm=>left+w*mm/L,vy=v=>z-v*h/10;
  const step=pulse.sample(drive.x),fs=aw<500?11:13;
  const project=(x,y,z)=>{const p=new T.Vector3(x-L/2,y+wireY,z).project(camera);return [(p.x+1)*W/2,(1-p.y)*Ht/2];};
  c.save();
  plotText(c,'Voltage along wire',left,y-16,'#edeff5',fs,'left');
  plotText(c,numberText(step.v)+' V',right,y-16,'#83c9ff',fs,'right');
  for(const a of [-5,0,5]){
    strokeLine(c,left,vy(a),right,vy(a),'#ffffff33');
    plotText(c,String(a),left-7,vy(a),'#b9b9bd',fs-1,'right');
  }
  for(const a of [0,6,12])plotText(c,a+' mm',x(a),y+h+14,'#c7bec1',fs);
  const segments=[0,L];
  if(pulse.front>0&&pulse.front<L)segments.splice(1,0,pulse.front);
  c.beginPath();
  for(let k=1;k<segments.length;k++){
    const a=segments[k-1],b=segments[k],v=pulse.sample((a+b)/2).v;
    c.lineTo(x(a),vy(v));c.lineTo(x(b),vy(v));
  }
  c.strokeStyle='#7ecaff';c.lineWidth=2.5;c.stroke();
  const probe=x(drive.x);
  strokeLine(c,probe,y,probe,y+h,'#ffffff66');
  circle(c,probe,vy(step.v),5,'#121316','#a4d9ff',2.1);
  hitArea(voltageUI.graph,left,y-6,w,h+28);
  for(let j=0;j<18;j++){
    const q=(j+.5)*L/18,v=pulse.sample(q).v;
    if(v!==0)drawSign(c,...project(q,.34,.52),v,Math.abs(v)/5,aw<520?3:5);
  }
  for(let k=0;k<64;k++){
    const ring=t=>project(drive.x,.656*Math.cos(t),.656*Math.sin(t));
    if(k<32)strokeLine(c,...ring(k*Math.PI/32),...ring((k+1)*Math.PI/32),'#93d9ff',1.9);
    else strokeLine(c,...ring(k*Math.PI/32),...ring((k+1)*Math.PI/32),'#8ac6ee66',1.4);
  }
  c.shadowColor='#07080b';c.shadowBlur=5;
  const print=(mm,label)=>{const [u,v]=project(mm,.87,0);plotText(c,label,u,v-14,'#ffe0b0',fs);};
  const [gx,gy]=project(-contactLength-3.18,.96,0);
  plotText(c,numberText(drive.target,2,true)+' V',gx,gy-14,'#ffe0b0',fs);
  print(L-.58,numberText(pulse.sample(L).v,2,true)+' V');
  const [ax,ay]=project(drive.x,-.86,0);
  plotText(c,numberText(drive.x)+' mm',ax,ay+12,'#a4deff',fs);
  if(pulse.front>0&&pulse.front<L&&drive.target){
    const [u,v]=project(pulse.front,.65,.3);
    plotText(c,drive.ps<pulse.td?'→':'←',u,v-8,'#ffcf7a',22);
  }
  c.restore();
}
function drawWireOverlay(layout,camera,T,wireY,s){
  const {ctx:c,W,Ht,unit,aw}=layout,V=drive.V,amount=Math.abs(V)/5;
  const pos=new T.Vector3();
  function project(x,y,z){
    pos.set(x,y+wireY,z).project(camera);
    return [(pos.x+1)*W/2,(1-pos.y)*Ht/2];
  }
  const axial=drive.x-L/2;
  const eyeY=camera.position.y-wireY,eyeZ=camera.position.z;
  const base=project(axial,0,0),probe=project(axial,-s.down,s.z);
  const end=project(axial,-H*Math.cos(drive.angle),H*Math.sin(drive.angle));
  const size=within(Math.hypot(...project(0,R,0).map((p,i)=>p-project(0,0,0)[i]))/32,.68,1.3);
  const visible=(x,y,z)=>eyeY*y+eyeZ*z>=R*R;
  if(amount>0){
    const steps=aw<530?6:10;
    for(let j=0;j<8;j++){
      const a=j*Math.PI/4,ny=-Math.cos(a),nz=Math.sin(a);
      if(!visible(0,R*ny,R*nz)||(eyeY*ny+eyeZ*nz)/Math.hypot(eyeY,eyeZ)<.21)continue;

      for(let i=0;i<steps;i++){
        const x=L*((i+.34+.32*(j%2))/steps-.5);
        drawSign(c,...project(x,ny*(R+.01),nz*(R+.01)),V,amount,4.5*size);
      }
    }
  }
  c.save();
  // The illuminated band locates the selected slice in the uncut solid.
  for(let i=0;i<74;i++){
    const t=2*Math.PI*i/74,u=2*Math.PI*(i+1)/74;
    const p=R*Math.cos(t),z=R*Math.sin(t);
    strokeLine(c,...project(axial,p,z),...project(axial,R*Math.cos(u),R*Math.sin(u)),
      visible(axial,p,z)?'#99d9ffd5':'#91bcdd46',1.6);
  }
  strokeLine(c,...base,...end,'#a4d9ff6e',1);
  strokeLine(c,...base,...probe,'#9cdbffd9',1.55);
  circle(c,...base,2,'#cff0ff');
  const vec=pointerVector(s,(d,z)=>{
    const p=project(axial,-s.down-d*.01,s.z+z*.01);
    return [p[0]-probe[0],p[1]-probe[1]];
  });
  const rim=project(axial,-R,0),plane=project(axial,-H,0);
  const gap=Math.hypot(plane[0]-rim[0],plane[1]-rim[1]);
  probePoint(c,probe,vec,unit,{left:0,top:0,right:W,bottom:Ht,limit:Math.max(18,.9*gap)});
  c.shadowColor='#08090a';c.shadowBlur=5;
  const tip=project(5.32,R+.08,0),dc=project(-L/2-contactLength-3.18,.96,0),g=project(-1.62,-H,1.58);
  // A short electron-direction cue appears only while the voltage changes.
  const dv=drive.slope*.06;
  if(Math.abs(dv)>.009&&!byId('play').classList.contains('still')){
    const mid=-L/2-contactLength/2,delta=Math.sign(dv)*contactLength*.30;
    const a=project(mid+delta,.80,0),b=project(mid-delta,.80,0);
    const w=b[0]-a[0],h=b[1]-a[1],len=Math.hypot(w,h);
    if(len>16){
      const ink='#83ccff';
      c.save();c.globalAlpha=Math.min(1,Math.abs(dv)/.095);
      strokeLine(c,...a,...b,ink,2);
      for(const k of [-1,1])strokeLine(c,...b,b[0]-(6*w+3*k*h)/len,b[1]-(6*h-3*k*w)/len,ink,2);
      plotText(c,'e⁻',(a[0]+b[0])/2,(a[1]+b[1])/2-11,ink,12);
      c.restore();
    }
  }
  const fs=aw<550?11:13;
  plotText(c,'Wire   '+numberText(V,2,true)+' V',tip[0],tip[1]-16,'#ffe0c2',fs,'center',600);
  plotText(c,'Generator   '+numberText(V,2,true)+' V',dc[0],dc[1]-17,'#f1cf90',fs,'center',600);
  plotText(c,'GND   0 V',g[0],g[1]+18,'#e3d5bc',fs,'center',580);
  c.restore();
}
// Fine drawing marks follow the wire axis. The transverse cut has a separate grain.
function wireScene(api){
  const {T,add}=api;
  const {radius,half,y}=wireDimensions(wire);
  const optics=openCopperWire(api,{length:wire.length,radius,y,layer:'copper',leadLength:contactLength});
  function place(geometry,material){
    const mesh=add('copper',new T.Mesh(geometry,material),0,0,0);
    mesh.userData.passThrough=true;return mesh;
  }
  // Only the fixed brushes connect to the external circuit.
  const graphite=api.paint('plane',0x47484a,.67,.20,1.03,.5,.03);
  const black=api.paint('dial',0x1a1b20,.53,.167,.9,.4,.03);
  const silver=api.paint('contact',0xd9d4c8,.8,.15,1.17,.65,.06);
  const groundY=y-H;
  function bar(x,y,z,w,h,d,mat){
    const m=place(new T.BoxGeometry(w,h,d),mat);
    m.position.set(x,y,z);return m;
  }
  function puck(x,y,z,r,d,mat,axis='z'){
    const m=place(new T.CylinderGeometry(r,r,d,96),mat);
    m.position.set(x,y,z);
    if(axis==='x')m.rotation.z=-Math.PI/2;
    if(axis==='z')m.rotation.x=Math.PI/2;
    return m;
  }
  const scale=.57,leadX=-half-contactLength/2;
  const [dx,dy]=generatorPorts(0,0,scale).out;
  const machine=rotaryGenerator(api,{layer:'copper',x:-half-contactLength-dx,y:y-dy,scale,compact:true});
  const [pin,reference]=machine.ref,edge=pin-.25,far=half+.56;
  bar((edge+far)/2,groundY-.086,0,far-edge,.172,3.2,graphite);
  // A separate return connects the lower socket to the reference plane.
  puck(pin+.096,reference,0,.065,.235,silver,'x');
  puck(pin+.18,(reference+groundY)/2,0,.06,reference-groundY+.035,silver,'y');
  puck(pin+.18,groundY+.033,0,.132,.067,black,'y');
  puck(pin+.18,groundY+.075,0,.111,.039,silver,'y');
  const lead=api.paint('source-lead',0xbad6e4,.46,.19,1.1,.5,.034);
  lead.transparent=true;lead.opacity=.34;lead.side=T.DoubleSide;lead.depthWrite=false;
  function sleeve(x,rad,len,material){
    const m=place(new T.CylinderGeometry(rad,rad,len,96,1,true),material);
    m.position.set(x,y,0);m.rotation.z=-Math.PI/2;
    return m;
  }
  function lip(x,rad,tube,material){
    const m=place(new T.TorusGeometry(rad,tube,16,96),material);
    m.position.set(x,y,0);m.rotation.y=Math.PI/2;
  }
  // The solid end plate collects the full section. Only the display
  // lead beyond that plate is narrowed to a single row of tracers.
  const marker=.054,neckRadius=marker*1.08;
  const direct=sleeve(leadX,neckRadius,contactLength,lead);
  const disconnect=puck(machine.out[0]+.14,y,0,.08,.31,silver,'x');
  const switchArm=place(new T.CylinderGeometry(.045,.045,.69,32).rotateZ(-Math.PI/2).translate(.345,0,0),
    api.paint('knife',0xffbe55,.74,.14,1.19,.66,.05));
  switchArm.position.set(machine.out[0]+.26,y,0);
  const switchEnd=puck(machine.out[0]+.95,y,0,.09,.12,silver,'x');
  const leadSleeve=sleeve(leadX+.475,neckRadius,contactLength-.95,lead);

  puck(-half-.041,y,0,R,.082,silver,'x');
  lip(-half,R,.027,silver);
  for(const x of [-half-.095,-half-contactLength+.012]){
    puck(x,y,0,.116,.155,black,'x');
    lip(x,.109,.018,silver);
  }
  let resetId=drive.reset,orderedId=drive.ordered,cloud=wireTransport();
  const tracerAPI={...api,add:(_,mesh,mx,my,mz)=>{
    optics(mesh);
    mesh.userData.passThrough=true;
    return add('electrons',mesh,mx,my,mz);
  }};
  const electrons=carrierRenderer(tracerAPI,{atoms:[],bonds:[],holes:[]},
    {radius:marker,capacity:cloud.capacity,extent:[half+contactLength,1,1]});
  const center=new T.Vector3();
  return {
    advance(dt){
      if(drive.pulse){
        if(drive.ps>=82)drive.ps=0;
        drive.ps=Math.min(82,drive.ps+dt*27.33333333);voltageUI.timeShow(drive.ps);
        if(drive.ps>=82)voltageUI.setPlaying(false);
        return;
      }
      const v=updateDrive(drive,dt);
      cloud.advance(dt,drive,v);
      voltageUI.showPhase(drive.phase);
      if(!byId('omega').matches(':active')&&document.activeElement!==byId('omegaText')){
        voltageUI.showVelocity(drive.actualSpeed);
      }
    },
    present(camera,state,view,active){
      if(resetId!==drive.reset){cloud=wireTransport();resetId=drive.reset;}
      if(orderedId!==drive.ordered){cloud.order();orderedId=drive.ordered;}
      api.groups.copper.visible=api.groups.electrons.visible=!drive.section;
      camera.updateMatrixWorld();
      const pulse=drive.pulse?switchingWire(drive.target,drive.ps):null;
      if(pulse){
        const p=pulse.sample(drive.x);
        drive.V=p.v;
        byId('pulseI').textContent=numberText(p.i*1000,2,true)+' mA';
      }
      direct.visible=!pulse;
      switchArm.visible=switchEnd.visible=disconnect.visible=leadSleeve.visible=!!pulse;
      switchArm.rotation.z=pulse&&drive.ps===0?.80:0;
      machine.draw(camera,wireRotor(drive));
      const read=byId('wireV'),value=numberText(drive.V,2,true)+' V';
      if(read.textContent!==value)read.textContent=value;
      const points=pulse?surfaceSteps(pulse):cloud.sample(drive.V);
      electrons.begin(camera,state,active);
      if(!drive.section)for(const p of (pulse?points:leadView(points,drive.V))){
        if(pulse&&p.x<machine.out[0]+.98)continue;
        center.set(p.x,y+p.y,p.z);
        electrons.mobile(center,p.size);
      }
      electrons.end();
      const s=voltageSample(drive.V,drive.r,drive.angle),layout=setupCanvas(voltageUI);
      if(pulse){drawStep(layout,camera,T,y,pulse);return;}
      const chartBottom=drawProfile(layout,s);
      if(drive.section)drawSection(layout,chartBottom,points,s);
      else drawWireOverlay(layout,camera,T,y,s);
    }
  };
}
createViewer({
  title:'Visualizing Voltage',subtitle:'',orbitOnly:true,animation:true,cut:0,baseLayer:'copper',
  width:21.6,depth:3.5,base:-2.96,top:4.2,gridStep:.6,maxZoom:9,
  home:{az:.315,el:.30,lens:.68,zoom:1.17,focusX:-4.27,focusY:.35},
  layers:[['copper','Copper','#ed8954'],['electrons','Electrons','#409eff']],
  controls:wireControls,build:wireScene
});
