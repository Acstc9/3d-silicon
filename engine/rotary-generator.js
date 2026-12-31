'use strict';
// One rectangular turn about +X. Side A is at +Y at zero phase.
// B is signed along Y. Voltage is measured from the bottom brush to OUT.
function rotaryState(omega,degrees,by=-1,length=.625,width=.4){
  if(![omega,degrees,by,length,width].every(Number.isFinite)||length<=0||width<=0)
    throw RangeError('Invalid armature geometry or speed');
  const angle=degrees*Math.PI/180,cos=Math.cos(angle);
  const projection=Math.abs(cos)<1e-12?0:cos;
  const emf=-omega*by*length*width*projection,contact=Math.sign(projection);
  // With open brushes (or a very light load), the longitudinal electric
  // field balances v cross B in each active side.
  const magneticX=-1.602176634e-19*emf/(2*length);
  return {angle,omega,by,emf,contact,volts:emf*contact,magneticX,electricX:-magneticX};
}
// The two contacts and the miniature in the wire lesson use these same
// landing points. Scene units describe a schematic, not the SI coil size.
function generatorPorts(x,y,scale=1){
  return {out:[x+5.28*scale,y+1.35*scale,0],ref:[x+5.28*scale,y-1.35*scale,0]};
}
function rotaryGenerator(api,{layer,x=0,y=0,scale=1,compact=false}){
  const {T}=api,{flat,place,label,arrow}=experimentMarks(api,layer);
  const box=fieldWindowBounds([2.48*scale,2.20*scale,2.04*scale],[x,y,0]);
  fieldWindowFrame(api,{layer,windowBox:box,axes:!compact,axisSize:.66*scale});
  const volume=electricFieldVolume(api,{layer,windowBox:box,cutoff:1,magneticCutoff:.012,
    octaves:40,resolution:8,scale:scale*1.34});
  const sites=[];
  for(const a of [-1.99,-1.02,0,1.02,1.99])for(const h of [-1.62,-.55,.55,1.62])
    for(const d of [-1.48,0,1.48])sites.push([x+a*scale,y+h*scale,d*scale]);
  const metal=(name,ink,m=.72,r=.13)=>api.paint('dc-'+name,ink,m,r,1.31,.6,.052);
  const copper=metal('armature',0xf69050),gold=metal('brass',0xffc45e,.77,.104);
  const steel=metal('steel',0xbccadb,.81),iron=metal('iron',0x454c57);
  const brush=metal('carbon',0x30313a,.24,.24),insulator=metal('ceramic',0x181b21,.06,.21);
  const red=metal('north',0xc9463b,.43,.16),blue=metal('south',0x2a6598,.43,.16);
  const film=metal('transparent-cu',0xfa8c42,.29,.105);
  film.transparent=true;film.opacity=.20;film.depthWrite=false;film.side=T.DoubleSide;
  const inset=metal('return',0x454c5c,.58,.31);
  const second=metal('brush-b',0xca663c,.78,.12);
  const axisGeo=(r,l)=>new T.CylinderGeometry(r,r,l,64).rotateZ(-Math.PI/2);
  // A mesh at the assembly origin can carry nested geometry in any viewer.
  const root=place(new T.BufferGeometry(),flat(0x000000),x,y,0);
  root.scale.setScalar(scale);
  const rotor=new T.Group();root.add(rotor);
  function part(parent,geo,m,a=0,h=0,d=0){
    const ob=new T.Mesh(geo,m);ob.position.set(a,h,d);parent.add(ob);
    ob.userData.passThrough=true;return ob;
  }
  const block=(p,m,a,b,c,w,h,d)=>part(p,new T.BoxGeometry(w,h,d),m,a,b,c);
  const roller=(p,m,a,b,c,r,l)=>part(p,axisGeo(r,l),m,a,b,c);
  function cable(p,m,points,r=.10){
    const path=new T.CurvePath();
    for(let j=1;j<points.length;j++)path.add(new T.LineCurve3(
      new T.Vector3(...points[j-1]),new T.Vector3(...points[j])));
    const g=new T.TubeGeometry(path,Math.max(3,points.length*7),r,22,false);
    part(p,g,m);
    for(const q of points.slice(1,-1))part(p,new T.SphereGeometry(r,24,16),m,...q);
  }
  // Pole shoes stay still. The blue-green box is the uniform air gap.
  const poles=[];
  for(const sign of [1,-1]){
    const shoe=block(root,sign>0?red:blue,0,sign*2.38,0,4.96,.31,4.08);
    block(root,inset,0,sign*2.22,0,4.96,.04,4.08);
    block(root,iron,0,sign*2.56,0,4.90,.065,4.01);
    const tag=label('#fff',compact?10:14);
    poles.push({sign,shoe,tag});
  }
  // The insulating hubs keep the crank and bearing collars out of the circuit.
  roller(rotor,steel,-.43,0,0,.105,7.98);
  roller(rotor,insulator,-2.58,0,0,.23,.40);
  for(const u of [-3.47,-3.13]){
    roller(root,iron,u,0,0,.33,.25);
    roller(root,steel,u-.116,0,0,.345,.05);
    roller(root,gold,u+.13,0,0,.259,.056);
  }
  roller(rotor,steel,-4.18,0,0,.285,.3);
  block(rotor,steel,-4.18,.70,0,.22,1.44,.418);
  roller(rotor,steel,-4.18,1.42,0,.209,.22);
  roller(rotor,gold,-4.04,1.42,0,.12,.09);
  roller(rotor,iron,-4.65,1.42,0,.155,1);
  roller(rotor,insulator,-4.81,1.42,0,.209,.89);
  for(let i=0;i<11;i++)roller(rotor,i===0||i===10?gold:brush,-5.24+i*.086,1.42,0,.225,.034);
  roller(rotor,steel,-5.285,1.42,0,.147,.065);
  // The U-turn routes around the insulated hub, clear of the shaft.
  cable(rotor,copper,[[-2.15,1.50,0],[-2.61,1.50,0],[-2.61,.50,0],[-2.61,.32,.42],
    [-2.61,-.32,.42],[-2.61,-.50,0],[-2.61,-1.50,0],[-2.15,-1.50,0]],.115);
  // The split-ring insulation rotates with the coil. The planar cut at local
  // Y=0 crosses the two stationary brushes when the coil emf passes zero.
  roller(rotor,insulator,3.76,0,0,.55,1.36);
  roller(rotor,steel,4.46,0,0,.27,.13);
  roller(rotor,gold,4.54,0,0,.143,.06);
  const markers=[],cores=[],sides=[],plusInk=flat(0xffe4a7);
  const blueInk=metal('electron',0x207cff,.17,.055);
  blueInk.emissive.setHex(0x034ecd);blueInk.userData.baseGlow.copy(blueInk.emissive);
  const coreInk=metal('core',0xff824d,.30,.105);
  coreInk.emissive.setHex(0x85280a);coreInk.userData.baseGlow.copy(coreInk.emissive);
  const ball=new T.SphereGeometry(compact?.097:.091,22,16),core=new T.SphereGeometry(.081,20,14);
  for(const sign of [1,-1]){
    const color=sign>0?0xf6c767:0xb7a6ff,mark=flat(color);
    const seg=new T.Shape();
    // Extrude along X. After Ry(pi/2), local [u,v] maps to [y,z]=[v,-u].
    const start=(sign>0?0:Math.PI)+.034,end=start+Math.PI-.068;
    seg.absarc(0,0,.71,start,end,false);
    seg.absarc(0,0,.54,end,start,true);seg.closePath();
    const arc=new T.ExtrudeGeometry(seg,{depth:1.12,bevelEnabled:false,curveSegments:48});
    arc.rotateY(Math.PI/2);
    part(rotor,arc,sign>0?copper:second,3.20);
    for(const a of [3.24,4.245]){
      const stripe=arc.clone();stripe.scale(.032,1.006,1.006);part(rotor,stripe,mark,a);
    }
    const h=sign*1.5;
    cable(rotor,copper,[[2.17,h,0],[2.69,h,0],[2.95,sign*.632,0],[3.31,sign*.632,0]],.106);
    for(const a of [-2.26,2.26]){
      roller(rotor,copper,a,h,0,.242,.37);
      roller(rotor,gold,a-.119*Math.sign(a),h,0,.252,.048);
      roller(rotor,mark,a+.064*Math.sign(a),h,0,.251,.048);
    }
    const tube=roller(rotor,film,0,h,0,.235,4.19);
    tube.renderOrder=2;
    for(let j=0;j<6;j++){
      const t=Math.PI*j/3;
      roller(rotor,copper,0,h+.234*Math.sin(t),.234*Math.cos(t),.009,4.18);
    }
    const n=compact?6:9;
    for(let j=0;j<n;j++){
      const a=(j/(n-1)-.5)*3.32;
      const coreNode=part(rotor,core,coreInk,a,h-.10*sign,0);
      cores.push(coreNode);
      if(!compact){
        // Fixed ion cores are part of the copper. Face the plus toward the viewer.
        const cross=new T.Group();coreNode.add(cross);
        block(cross,plusInk,0,0,.082,.103,.021,.008);
        block(cross,plusInk,0,0,.082,.021,.103,.008);
        markers.push(cross);
      }
      const electron=part(rotor,ball,blueInk,a,h+.104*sign,.015);
      sides.push({electron,a,sign});
    }
    // A flat stationary carbon brush bears directly on the copper arc.
    block(root,brush,3.76,.92*sign,0,.52,.42,.42);
    block(root,gold,3.76,sign*1.19,0,.57,.12,.46);
    block(root,steel,3.76,sign*1.30,0,.37,.18,.32);
    roller(root,steel,4.46,1.35*sign,0,.080,1.46);
    roller(root,iron,5.07,1.35*sign,0,.164,.31);
    roller(root,gold,5.23,1.35*sign,0,.177,.10);
  }
  const ports=generatorPorts(x,y,scale);
  const title=label('#e3e6ec',13),ringLabel=label('#ffd997',13);
  const brushTag=label('#eae4db',13);
  const showTop=label('#ffe1a7',14),showGnd=label('#e8e8ee',14);
  const keyA=label('#ffdd8a',14),keyB=label('#d4c9ff',14);
  const fB=arrow(0x5cf6d5,.029*scale),fE=arrow(0xffcf63,.029*scale);
  const q=new T.Quaternion(),inv=new T.Quaternion();
  function draw(camera,s,{field=true,forces=false,carriers=true}={}){
    const {angle,volts,emf,by}=s;
    rotor.rotation.x=angle;
    const dy=1.5*Math.cos(angle),dz=1.5*Math.sin(angle);
    for(const {shoe,sign,tag} of poles){
      shoe.material=!by?iron:sign*by<0?red:blue;
      tag(camera,x,y+sign*2.38*scale,2.055*scale,by?(sign*by<0?'N':'S'):'');
    }
    const b={x:0,y:by,z:0};
    volume(camera,{visible:field&&!!by,center:[x,y,0],span:2.48*scale,
      key:String(by),electric:false,magnetic:true,bPoints:sites,sampleB:()=>b,
      fill:(electric,level,magnetic,mag)=>{electric.fill(0);magnetic.fill(Math.round(255*mag(Math.abs(by))));}});
    rotor.getWorldQuaternion(inv).invert();
    q.copy(inv).multiply(camera.quaternion);
    for(const cross of markers)cross.quaternion.copy(q);
    for(const {electron,a,sign} of sides){
      electron.position.x=a-sign*.305*emf/5;
      electron.visible=carriers;
    }
    for(const ion of cores)ion.visible=carriers;
    const k=forces?1.37*scale/(4*1.602176634e-19):0;
    const fy=y+dy*scale,fz=(dz+.20)*scale;
    const dx=x-.305*scale*emf/5;
    fB(dx,fy+.21*scale,fz,k*s.magneticX,0,0);
    fE(dx,fy-.21*scale,fz,k*s.electricX,0,0);
    if(compact)return;
    const polarity=v=>Math.abs(v)<.005?'':v>0?' +':' −';
    keyA(camera,x+2.74*scale,y+dy*scale,dz*scale,'A'+polarity(emf),dy>=0?-16:16);
    keyB(camera,x+2.74*scale,y-dy*scale,-dz*scale,'B'+polarity(-emf),dy>=0?16:-16);
    title(camera,x-4.18*scale,y,0,'Crank',38);
    ringLabel(camera,x+4.45*scale,y,0,'Commutator',innerWidth<800?16:0);
    const narrow=innerWidth<800;
    brushTag(camera,x+3.76*scale,y+1.35*scale,0,narrow?'':'Brush',-26);
    showTop(camera,...ports.out,narrow?'OUT':'OUT  '+signedReading(volts)+' V',-38);
    showGnd(camera,...ports.ref,narrow?'GND':'GND  0 V',32);
  }
  return {draw,...ports};
}

// One physical turn at 20 rad/s takes 16 wall seconds on the normal clock.
function advanceRotor(angle,omega,dt){
  return ((angle+omega*dt*4.5)%360+360)%360;
}
