'use strict';
// Upright sliding conductor, positive x to the right and positive z out of
// the front. The lower rail is the reference. Input dimensions are SI.
function rodState(v,bz=-1,length=1,volts=-v*bz*length){
  if(![v,bz,length,volts].every(Number.isFinite)||!(length>0))throw RangeError('Rod parameters');
  const e=1.602176634e-19;
  return {v,bz,length,volts,emf:-v*bz*length,ey:-volts/length,
    magneticY:e*v*bz,electricY:e*volts/length};
}
// A finite stroke ends on a held frame. Play after reaching the rail starts
// another pass. Pausing never silently reverses the generator polarity.
function rodStroke(x,v,dt){
  if(![x,v,dt].every(Number.isFinite)||dt<0||Math.abs(x)>1)throw RangeError('Invalid rod stroke');
  if(Math.abs(x)===1&&x*v>0&&dt>0)x=-x;
  const next=x+.119*v*dt;
  return {x:Math.max(-1,Math.min(1,next)),end:dt>0&&v*next>0&&Math.abs(next)>=1};
}

// Width and height are drawing dimensions. The effective rod length belongs
// to rodState. Align the right ends of these rails with stationary contacts.
function movingRod(api,{layer,x=0,y=0,width=9,height=5,compact=false}){
  const {T}=api,marks=experimentMarks(api,layer),{place,arrow,flat,bead,label}=marks;
  const r=height*(compact?.112:.087),top=y+height/2,bottom=y-height/2;
  const copper=api.paint('moving-cu',0xf58c50,.72,.15,1.18,.72,.05);
  const rim=api.paint('rod-gold',0xffbd65,.76,.13,1.22,.8,.04);
  const rail=api.paint('sliding-rail',0xb4b6c3,.79,.17,1.2,.58,.04);
  const steel=api.paint('shoe',0x585a64,.7,.21,1.13,.68,.04);
  const clip=api.paint('rod-cut',0xe67739,.27,.18,.94,.44,.05);
  clip.transparent=true;clip.opacity=.19;clip.depthWrite=false;
  const body=[],dots=[],poles=[];
  const ink=flat(0x675844);
  for(const h of [bottom,top]){
    place(new T.BoxGeometry(width,.40*r,1.48*r),rail,x,h,0);
    place(new T.BoxGeometry(width,.095*r,.10*r),rim,x,h+.07*r,.744*r);
    for(const sign of [-1,1]){
      place(new T.BoxGeometry(.37*r,.68*r,1.76*r),steel,x+sign*(width/2-.23*r),h,0);
    }
    if(!compact)for(let i=-15;i<=15;i++){
      place(new T.BoxGeometry(.014,.13*r,.39*r),ink,x+i*width/32,h+.17*r,.45*r);
    }
  }
  function moving(g,m,dy=0,dz=0){
    const a=place(g,m,x,y+dy,dz);body.push(a);return a;
  }
  // A sectioned copper barrel surrounds the same set of blue markers.
  moving(new T.CylinderGeometry(r,r,height-.72*r,72,1,true,1.18,Math.PI*2-2.36),copper);
  moving(new T.CylinderGeometry(r,r,height-.72*r,72,1,true,-1.18,2.36),clip);
  for(const side of [-1,1]){
    const q=side*(height/2-.47*r);
    moving(new T.BoxGeometry(r*2.28,r*.54,r*1.96),steel,q);
    moving(new T.CylinderGeometry(1.055*r,1.055*r,.30*r,64),rim,q-side*.30*r);
    moving(new T.BoxGeometry(r*1.88,.084*r,.08*r),rim,q,r);
    const sign=flat(0xff7259);sign.transparent=true;sign.depthWrite=false;
    const a=moving(new T.BoxGeometry(r*.64,r*.113,.08*r),sign,q,1.12*r);
    const b=moving(new T.BoxGeometry(r*.113,r*.64,.08*r),sign,q,1.12*r);
    poles.push({side,sign,a,b});
  }
  const n=compact?5:9;
  for(let i=0;i<n;i++){
    const a=bead((compact?.22:.185)*r);
    dots.push({a,q:(i/(n-1)-.5)*2,dx:(i%3-1)*.37*r});
  }
  const speed=arrow(0xf0eee7,height*.007),fe=arrow(0xffcc68,height*.008),fm=arrow(0x5cf6d5,height*.008);
  const markers=[];
  const cols=compact?5:9,rows=compact?3:5;
  const m=flat(0x4be7c6);m.transparent=true;m.depthWrite=false;
  const ring=new T.TorusGeometry(.175*r,.022*r,8,38);
  const slash=new T.BoxGeometry(.22*r,.033*r,.033*r);
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
    const xx=x+((i+.5)/cols-.5)*width,yy=y+((j+.5)/rows-.5)*height*.83;
    const outer=place(ring,m,xx,yy,-1.32*r);
    const cross=[1,-1].map(d=>{const a=place(slash,m,xx,yy,-1.32*r);a.rotation.z=d*Math.PI/4;return a;});
    markers.push({outer,cross,dot:place(new T.SphereGeometry(.058*r,12,10),m,xx,yy,-1.32*r)});
  }
  const showTop=label('#f4d8a0',15),showRef=label('#dddde0',14),showV=label('#fff',14);
  const showE=label('#ffd574'),showM=label('#73f3d4');
  return function draw(camera,state,u,{forces=false,field=true}={}){
    const {v,bz,volts,magneticY,electricY}=state;
    const cx=x+u*(width*.5-r*1.56);
    for(const a of body)a.position.x=cx;
    for(const {a,q,dx} of dots){
      const shift=-volts/5*(compact?.53:.76)*r;
      a.position.set(cx+dx,y+q*(height*.5-r*(compact?1.73:1.99))+shift,.54*r);
    }
    for(const {side,sign,a,b} of poles){
      sign.color.setHex(side*volts>0?0xff6145:0x30aaff);
      sign.opacity=Math.sqrt(Math.min(1,Math.abs(volts)/5));
      a.visible=!!volts;b.visible=side*volts>0;
    }
    m.opacity=.58*Math.sqrt(Math.abs(bz));
    for(const {outer,cross,dot} of markers){
      outer.visible=field&&!!bz;
      dot.visible=field&&bz>0;
      for(const a of cross)a.visible=field&&bz<0;
    }
    const arrowLength=v/5*height*.31;
    speed(cx-arrowLength*.5,top+r*.96,0,arrowLength,0,0);
    if(!compact){
      showV(camera,cx,top+r*.96,0,v?signedReading(v,2)+' m/s':'At rest',-15);
      showTop(camera,x+width*.45,top,0,signedReading(volts)+' V',-23);
      showRef(camera,x+width*.45,bottom,0,'GND   0 V',22);
      const k=forces?height*.255/(5*1.602176634e-19):0;
      const origin=y-volts/5*.76*r,xf=cx-1.52*r,xm=cx+1.52*r;
      fe(xf,origin,1.03*r,0,k*electricY,0);fm(xm,origin,1.03*r,0,k*magneticY,0);
      showE(camera,xf,origin+k*electricY,r,forces&&electricY?'Fᴇ':'',-Math.sign(electricY)*14);
      showM(camera,xm,origin+k*magneticY,r,forces&&magneticY?'Fʙ':'',-Math.sign(magneticY)*14);
    }else{fe(0,0,0,0,0,0);fm(0,0,0,0,0,0);}
  };
}
