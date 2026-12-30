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
function wireControls({redraw,panel}){
  const stage=byId('stage');
  function overlay(name,type='div'){
    const e=document.createElement(type);e.id=name;stage.parentNode.insertBefore(e,panel);return e;
  }
  const canvas=overlay('scope','canvas'),graph=overlay('graphHit'),slice=overlay('sectionHit');
  canvas.setAttribute('aria-hidden','true');
  const speed=byId('rate'),random=byId('random'),metric=byId('metric');
  const bind=(id,unit,commit)=>editableRange(byId(id),byId(id+'Text'),{digits:2,unit,commit});
  function voltage(v){
    drive.target=v;showVoltage(v);
    if(byId('play').classList.contains('still'))drive.V=v;
    redraw();
  }
  function position(x){drive.x=x;showPosition(x);redraw();}
  function radius(r,angle=drive.angle){
    drive.r=+within(r,0,H).toFixed(2);drive.angle=angle;showRadius(drive.r);
    for(const [id,active] of [['axis',drive.r===0],['wall',drive.r===R],['ground',drive.r===H&&angle===0]])
      byId(id).setAttribute('aria-pressed',String(active));
    redraw();
  }
  const showVoltage=bind('bias','V',voltage),showPosition=bind('slice','mm',position),showRadius=bind('radius','mm',radius);
  for(const b of panel.querySelectorAll('[data-v]'))b.onclick=()=>voltage(+b.dataset.v);
  byId('axis').onclick=()=>radius(0);
  byId('wall').onclick=()=>radius(R);
  byId('ground').onclick=()=>radius(H,0);
  function view(section){
    drive.section=section;stage.classList.toggle('section',section);
    byId('view3d').setAttribute('aria-pressed',String(!section));
    byId('sectionView').setAttribute('aria-pressed',String(section));
    slice.hidden=!section;redraw();
  }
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
  const hud={canvas,graph,slice,panel};
  const snapRadius=(r,tol)=>Math.abs(r-R)<tol?R:r<tol?0:r>H-tol?H:r;
  drag(graph,e=>{
    const box=graph.getBoundingClientRect();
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
    drive.V=0;drive.reset++;voltage(0);position(6);radius(R,0);
    random.checked=drive.random=false;metric.value=drive.metric='potential';
    speed.value='1';speed.oninput();view(false);
  }
  voltageUI=hud;
  // The camera and its animation clock are initialized after this callback.
  showVoltage(0);showPosition(6);showRadius(R);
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
  const outside=drive.angle===0?'Ground':'Air';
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
  const tip=project(5.32,R+.08,0),dc=project(-L/2-contactLength-.97,.96,0),g=project(-1.62,-H,1.58);
  // A short electron-direction cue appears only while the dial changes.
  const dv=drive.target-drive.V;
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
  plotText(c,'DC   '+numberText(V,2,true)+' V',dc[0],dc[1]-17,'#f1cf90',fs,'center',600);
  plotText(c,'GND   0 V',g[0],g[1]+18,'#e3d5bc',fs,'center',580);
  c.restore();
}
// Fine drawing marks follow the wire axis. The transverse cut has a separate grain.
function drawGrain(api,face){
  let seed=0x764ed9;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  const tex=api.texture(1024,512,(ctx,w,h)=>{
    const data=ctx.createImageData(w,h);
    for(let x=0;x<w;x++){
      const line=(random()-.5)*(face?23:12);
      const phase=random()*6.283;
      for(let y=0;y<h;y++){
        const u=x/w,v=y/h;
        const curving=face?6*Math.sin(u*73+v*4)+3*Math.cos(v*21+u*4):0;
        const variation=face?14*(u-v)+5*Math.cos(u*6+v*2):4*Math.cos(u*18);
        const k=4*(y*w+x);
        const c=230+line*(.75+.25*Math.sin(phase+10*v))+curving+variation+(random()-.5)*(face?24:10);
        data.data[k]=data.data[k+1]=data.data[k+2]=c;
        data.data[k+3]=255;
      }
    }
    ctx.putImageData(data,0,0);
  });
  tex.wrapS=tex.wrapT=api.T.RepeatWrapping;
  if(face){tex.center.set(.5,.5);tex.rotation=.35;}
  return tex;
}

// Preserve the glancing copper highlights, leaving the central path clear.
function translucentCopper(mat,T,face){
  mat.transparent=true;mat.depthWrite=false;mat.side=T.DoubleSide;
  mat.opacity=face ? .26 : .145;
  mat.customProgramCacheKey=()=>face?'wire-end':'wire-body';
  mat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <colorspace_fragment>',
      ['#include <colorspace_fragment>',
       'float grazing=1.-abs(dot(normalize(normal),normalize(geometryViewDir)));',
       'float glint=smoothstep(.58,1.,gl_FragColor.g);',
       'float alphaCu=opacity+.66*pow(grazing,1.8)+.19*glint;',
       'gl_FragColor.a=min(.9,alphaCu)*(gl_FrontFacing ? 1. : .76);'
      ].join('\n'));
  };
}

// Attenuate both glyph and halo by the path through the copper. Clip their
// projected outlines at the cylindrical silhouette without moving the centers.
function wireOptics(mesh,y,radius,half){
  const mat=mesh.material;
  if(!mesh.isInstancedMesh)return;
  const sphere=mat.isMeshPhysicalMaterial,halo=mat.isShaderMaterial&&mat.uniforms.size;
  if(!sphere&&!halo)return;
  const paint=mat.onBeforeCompile;
  mat.customProgramCacheKey=()=>sphere?'cu-wire-tracers':'cu-wire-glow';
  mat.onBeforeCompile=(shader,renderer)=>{
    paint.call(mat,shader,renderer);
    shader.uniforms.wireY={value:y};
    shader.uniforms.wireR={value:radius};
    shader.uniforms.wireH={value:half+contactLength/2};
    shader.uniforms.wireShift={value:contactLength/2};
    const start=sphere?'#include <begin_vertex>':'gl_Position=projectionMatrix*center;';
    const surface=sphere?'(modelMatrix*instanceMatrix*vec4(position,1.)).xyz':
      'cameraPosition+(vec4(center.xyz,0.)*viewMatrix).xyz';
    shader.vertexShader='varying vec3 cuSurface;\n'+shader.vertexShader.replace(
      start,start+'\ncuSurface='+surface+';');
    shader.fragmentShader='varying vec3 cuSurface;uniform float wireY,wireR,wireH,wireShift;\n'+shader.fragmentShader.replace(
      /}\s*$/,[
        'vec3 toEye=normalize(cameraPosition-cuSurface);',
        'vec2 pCu=cuSurface.yz-vec2(wireY,0.);',
        'float aa=max(1.e-8,dot(toEye.yz,toEye.yz));',
        'float bb=dot(pCu,toEye.yz);',
        'float disc=bb*bb+aa*(wireR*wireR-dot(pCu,pCu));',
        'if (disc<0.) discard;',
        'float wall=(-bb+sqrt(disc))/aa;',
        'float backWall=(-bb-sqrt(disc))/aa;',
        'float xCu=sign(toEye.x)*(cuSurface.x+wireShift);',
        'float cosCu=max(abs(toEye.x),1.e-6);',
        'float nearCu=min(wall,(wireH-xCu)/cosCu);',
        'float farCu=max(backWall,(-wireH-xCu)/cosCu);',
        'if (nearCu<farCu) discard;',
        'float depthCue=exp(-.85*max(0.,nearCu)/wireR);',
        sphere?'gl_FragColor.rgb=mix(vec3(.065,.12,.235),gl_FragColor.rgb,.32+.85*depthCue);':
          'gl_FragColor.a*=.22+.37*depthCue;',
        '}'
      ].join('\n'));
  };
}

function wireScene(api){
  const {T,add}=api;
  const copper=copperFinish(api);
  copper.map=drawGrain(api,false);
  copper.roughness=.244;
  const end=api.paint('cu-cross-section',0xf18c60,.69,.265,.92,.39,.12);
  end.map=drawGrain(api,true);
  end.bumpMap=end.map;end.bumpScale=.0014;
  end.emissive.setHex(0x301207);
  const rim=api.paint('cu-round',0xf3986b,.84,.075,1.26,.66,.06);
  translucentCopper(copper,T,false);translucentCopper(end,T,true);
  rim.transparent=true;rim.opacity=.9;rim.depthWrite=false;
  const segments=192;
  function place(geometry,material){
    const m=add('copper',new T.Mesh(geometry,material),0,0,0);
    m.userData.passThrough=true;
    return m;
  }
  const round=edgeFraction;
  const barrel=place(new T.CylinderGeometry(1,1,1,segments,1,true),copper);
  barrel.rotation.z=-Math.PI/2;
  const profile=Array.from({length:13},(_,i)=>{
    const theta=Math.PI*i/24;
    return new T.Vector2(1-round+round*Math.cos(theta),round*(Math.sin(theta)-1));
  });
  const turn=new T.LatheGeometry(profile,segments);
  const disk=new T.CircleGeometry(1,segments);
  const ends=[1].map(side=>{
    const edge=place(turn,rim),cap=place(disk,end);
    edge.rotation.z=-side*Math.PI/2;
    cap.rotation.y=side*Math.PI/2;
    return {side,edge,cap};
  });
  const {radius,half,barrel:span,endRadius,y}=wireDimensions(wire);
  barrel.scale.set(radius,span,radius);barrel.position.y=y;
  for(const {side,edge,cap} of ends){
    edge.scale.setScalar(radius);edge.position.set(side*half,y,0);
    cap.scale.set(endRadius,endRadius,1);cap.position.copy(edge.position);
    edge.renderOrder=3;cap.renderOrder=1;
  }
  // A low-impedance source touches the entire left face. Only its return
  // terminal touches the plane. The right copper face is open.
  const graphite=api.paint('plane',0x47484a,.67,.20,1.03,.5,.03);
  const black=api.paint('dial',0x1a1b20,.53,.167,.9,.4,.03);
  const brass=api.paint('brass',0xf2b45b,.78,.12,1.18,.6,.035);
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
  const sourceX=-half-contactLength-.97,leadX=-half-contactLength/2;
  bar(-1.90,groundY-.086,0,16.95,.172,3.2,graphite);
  puck(sourceX,groundY+.13,0,.43,.26,silver,'y');
  puck(sourceX,groundY+.62,0,.154,1.24,silver,'y');
  // Thin conductive sleeves around a continuous metal path. Use open ends
  // so a tracer is never hidden by a cap at the wire/contact interface.
  const lead=api.paint('source-lead',0xbad6e4,.46,.19,1.1,.5,.034);
  lead.transparent=true;lead.opacity=.142;lead.side=T.DoubleSide;lead.depthWrite=false;
  function sleeve(x,rad,len,material){
    const m=place(new T.CylinderGeometry(rad,rad,len,96,1,true),material);
    m.position.set(x,y,0);m.rotation.z=-Math.PI/2;
    return m;
  }
  function lip(x,rad,tube,material){
    const m=place(new T.TorusGeometry(rad,tube,16,96),material);
    m.position.set(x,y,0);m.rotation.y=Math.PI/2;
  }
  sleeve(leadX,R,contactLength,lead);
  for(const x of [-half,-half-contactLength+.04]){
    sleeve(x,R+.024,.081,silver);
    lip(x,R+.018,.035,silver);
  }
  lip(-half+.085,R+.005,.021,rim);
  puck(-half-contactLength-.16,y,0,.64,.32,black,'x');
  puck(sourceX,y,0,.915,1.40,black);
  for(const z of [-.71,.71]){
    puck(sourceX,y,z,.92,.086,brass);
    puck(sourceX,y,z,.81,.093,black);
  }
  const face=api.texture(512,512,(g,w,h)=>{
    g.translate(w/2,h/2);
    const grad=g.createRadialGradient(0,-70,60,0,0,255);
    grad.addColorStop(0,'#303137');grad.addColorStop(.9,'#121316');grad.addColorStop(1,'#090a0c');
    g.fillStyle=grad;g.fillRect(-256,-256,512,512);
    for(let i=-20;i<=20;i++){
      g.save();g.rotate(Math.PI*i/26);
      g.fillStyle=i%5===0?'#ffdd9e':'#878581';g.fillRect(-2,-234,i%5===0?6:3,i%5===0?31:16);g.restore();
    }
    g.fillStyle='#d2c19d';g.font='500 48px Arial';g.textAlign='center';
    g.fillText('DC',0,-89);g.fillText('−',-135,125);g.fillText('+',135,125);
  });
  const faceMat=new T.MeshBasicMaterial({map:face,toneMapped:false});
  place(new T.CircleGeometry(.742,96),faceMat).position.set(sourceX,y,.76);
  const reading=faceText(api,'copper',sourceX,y,.766,1.15,.38);
  const tick=place(new T.BoxGeometry(.044,.12,.024),brass);
  function meter(V){
    const t=V*.47;
    tick.position.set(sourceX+.576*Math.sin(t),y+.576*Math.cos(t),.78);tick.rotation.z=-t;
    const text=numberText(V,2,true)+' V';
    reading.set(text,draw=>draw(text,.52,.5,'#ffe2ac','#19151a',4));
  }
  const marker=.054;
  let resetId=drive.reset,orderedId=drive.ordered,cloud=wireTransport(),lastV=NaN;
  const tracerAPI={...api,add:(_,mesh,mx,my,mz)=>{
    wireOptics(mesh,y,radius,half);
    mesh.userData.passThrough=true;
    return add('electrons',mesh,mx,my,mz);
  }};
  const electrons=carrierRenderer(tracerAPI,{atoms:[],bonds:[],holes:[]},
    {radius:marker,capacity:cloud.capacity,extent:[half+contactLength,1,1]});
  const center=new T.Vector3();
  return {
    advance(dt){cloud.advance(dt,drive);},
    present(camera,state,view,active){
      if(resetId!==drive.reset){cloud=wireTransport();resetId=drive.reset;}
      if(orderedId!==drive.ordered){cloud.order();orderedId=drive.ordered;}
      if(lastV!==drive.V){lastV=drive.V;meter(lastV);}
      api.groups.copper.visible=api.groups.electrons.visible=!drive.section;
      camera.updateMatrixWorld();
      const points=cloud.sample(drive.V);
      electrons.begin(camera,state,active);
      if(!drive.section)for(const p of points){
        center.set(p.x,y+p.y,p.z);
        electrons.mobile(center,p.size);
      }
      electrons.end();
      const s=voltageSample(drive.V,drive.r,drive.angle),layout=setupCanvas(voltageUI);
      const chartBottom=drawProfile(layout,s);
      if(drive.section)drawSection(layout,chartBottom,points,s);
      else drawWireOverlay(layout,camera,T,y,s);
    }
  };
}
createViewer({
  title:'Visualizing Voltage',subtitle:'',orbitOnly:true,animation:true,cut:0,baseLayer:'copper',
  width:17.65,depth:3.5,base:-2.38,top:4.2,gridStep:.6,maxZoom:9,
  home:{az:.315,el:.30,lens:.68,zoom:1.17,focusX:-1.64,focusY:.65},
  layers:[['copper','Copper','#ed8954'],['electrons','Electrons','#409eff']],
  controls:wireControls,build:wireScene
});
