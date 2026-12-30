'use strict';
// The crown is a second handle for the same voltage input. Keep the dial on
// the vertical XY plane. The layer owns all geometry, including the crown.
function sourceScale(volts,limit){
  if(!(limit>0))throw RangeError('Positive full scale required');
  const t=Math.max(-1,Math.min(1,volts/limit)),v=Math.round(100*volts)/100||0;
  return {needle:-1.93*t,crown:Math.PI*1.4*t,
    label:(v<0?'−':v>0?'+':'')+Math.abs(v).toFixed(2)+' V'};
}
function adjustableSource(api,{layer,x,y,z=0,radius:r,limit,input='bias'}){
  const {T,add,paint,texture,groups}=api;
  const caseMat=paint('source.case',0x282930,.59,.13,1.08);
  const gold=paint('source.gold',0xffc36f,.83,.083,1.26);
  const steel=paint('source.steel',0xd1d0cb,.82,.11,1.12);
  const black=paint('source.enamel',0x100f13,.16,.19,.84);
  function part(g,m,u=0,v=0,w=0){
    const o=add(layer,new T.Mesh(g,m),x+r*u,y+r*v,z+r*w);
    o.scale.setScalar(r);o.userData.passThrough=true;
    return o;
  }
  const disk=(a,d,w,m)=>part(new T.CylinderGeometry(a,a,d,96).rotateX(Math.PI/2),m,0,0,w);
  const ring=(a,b,w,m)=>part(new T.TorusGeometry(a,b,12,96),m,0,0,w);
  disk(.988,.42,0,caseMat);disk(.936,.042,-.226,black);
  ring(.95,.042,-.185,steel);ring(.918,.025,-.233,gold);
  disk(.962,.065,.228,gold);ring(.93,.056,.235,gold);
  disk(.888,.05,.259,black);ring(.846,.017,.287,steel);
  const canvas=texture(768,768,()=>{}),ctx=canvas.image.getContext('2d');
  const flat=color=>new T.MeshBasicMaterial({color,toneMapped:false});
  part(new T.CircleGeometry(.831,112),new T.MeshBasicMaterial({map:canvas,toneMapped:false}),0,0,.29);
  const hand=part(new T.ConeGeometry(.032,.62,5).translate(0,.28,0),flat(0xffb555),0,0,.325);
  disk(.074,.025,.35,gold);disk(.041,.02,.372,black);
  // Axially fluted crown, machined bands and an engraved witness mark.
  const post=(a,h,v,m)=>part(new T.CylinderGeometry(a,a,h,56),m,0,v,0);
  post(.094,.16,1.035,steel);post(.155,.052,1.09,black);
  const head=new T.CylinderGeometry(.196,.196,.173,64,1,false);
  const p=head.attributes.position;
  for(let i=0;i<p.count;i++){
    const a=Math.atan2(p.getX(i),p.getZ(i)),k=Math.cos(32*a)>0?1:.884;
    p.setXYZ(i,p.getX(i)*k,p.getY(i),p.getZ(i)*k);
  }
  const teeth=part(head.toNonIndexed(),gold,0,1.195,0);
  teeth.geometry.computeVertexNormals();head.dispose();
  post(.178,.022,1.108,gold);post(.177,.026,1.284,gold);
  post(.139,.014,1.304,caseMat);
  const index=part(new T.BoxGeometry(.023,.012,.101).translate(0,0,.068),gold,0,1.316,0);
  const stage=document.getElementById('stage'),slider=document.getElementById(input);
  const hit=new T.Vector3(),edge=new T.Vector3();
  let drag=null,last='',sx,sy,reach;
  const abort=new AbortController();
  stage.sourceCrown?.abort();stage.sourceCrown=abort;
  const listen=(event,f)=>stage.addEventListener(event,f,{capture:true,signal:abort.signal});
  const near=e=>groups[layer].visible&&!slider.disabled&&Math.hypot(e.clientX-sx,e.clientY-sy)<reach;
  listen('pointerdown',e=>{
    if(e.button!==0||e.isPrimary===false||!near(e)||drag)return;
    e.stopImmediatePropagation();stage.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,initial:+slider.value};
    stage.style.cursor='grabbing';
  });
  listen('pointermove',e=>{
    if(!drag){stage.style.cursor=near(e)?'ew-resize':'';return;}
    if(e.pointerId!==drag.id)return;
    if(slider.disabled||!groups[layer].visible)return;
    e.stopImmediatePropagation();
    slider.value=String(drag.initial+limit*(e.clientX-drag.x+drag.y-e.clientY)/115);
    slider.dispatchEvent(new Event('input',{bubbles:true}));
  });
  for(const event of ['pointerup','pointercancel','lostpointercapture'])listen(event,e=>{
    if(e.pointerId===drag?.id){drag=null;stage.style.cursor='';e.stopImmediatePropagation();}
  });
  return function read(volts,camera){
    hit.set(x,y+1.19*r,z).project(camera);edge.set(x,y+1.19*r,z+.2*r).project(camera);
    sx=(hit.x+1)*innerWidth/2;sy=(1-hit.y)*innerHeight/2;
    const reachY=Math.hypot((edge.x-hit.x)*innerWidth,(edge.y-hit.y)*innerHeight)/2;
    edge.set(x+.22*r,y+1.19*r,z).project(camera);
    reach=Math.max(15,reachY,Math.hypot((edge.x-hit.x)*innerWidth,(edge.y-hit.y)*innerHeight)/2);
    const {label,needle,crown}=sourceScale(volts,limit);
    hand.rotation.z=needle;teeth.rotation.y=index.rotation.y=crown;
    if(last===label)return;
    last=label;
    const g=ctx;g.save();g.translate(384,384);
    const face=g.createRadialGradient(-80,-200,0,0,0,396);
    face.addColorStop(0,'#34363d');face.addColorStop(1,'#101115');
    g.fillStyle=face;g.fillRect(-384,-384,768,768);
    for(let i=-20;i<=20;i++){
      g.save();g.rotate(1.93*i/20);g.fillStyle=i%5?'#a69e90':'#ffdc9c';
      g.fillRect(-3,-352,i%5?5:9,i%5?22:43);g.restore();
    }
    g.textAlign='center';g.textBaseline='middle';g.fillStyle='#ffe2ab';
    g.font='600 43px Arial';g.fillText('−'+limit,-231,80);g.fillText('+'+limit,231,80);
    g.font='500 52px Arial';g.fillText('DC',0,308);
    g.fillStyle='#0b0c0f';g.fillRect(-219,125,438,113);
    g.fillStyle='#fff1cf';g.font='600 96px Menlo, monospace';
    g.fillText(label,0,188,406);g.restore();canvas.needsUpdate=true;
  };
}
