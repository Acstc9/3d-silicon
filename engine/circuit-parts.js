'use strict';
// Mechanical parts share a scale, finishes and the same XZ work plane.
// A current glyph is a signed *conventional* current. No model infers
// terminal voltage from a particle position.
function circuitParts(api){
  const {T,paint,add}=api,vec=p=>new T.Vector3(...p);
  const copper=paint('coil',0xf49252,.84,.075,1.43,.6,.03);
  const gold=paint('socket',0xfac16b,.81,.09,1.36);
  const nickel=paint('nickel',0xd9e1ed,.78,.12,1.19);
  const rubber=paint('socket body',0x25252c,.25,.24,.8);
  const ink=paint('glazed case',0x133733,.32,.15,.86);
  const cream=paint('ceramic',0xf0e3c9,.21,.17,.79);
  const light=(color,opacity=1)=>new T.MeshBasicMaterial({color,toneMapped:false,
    transparent:opacity<1,opacity,depthWrite:opacity===1});
  const glass=(color,opacity)=>new T.MeshPhongMaterial({color,specular:0xb7d3ff,shininess:56,
    transparent:true,opacity,depthWrite:false,side:T.DoubleSide});
  function make(g,m,pos){
    const o=add('parts',new T.Mesh(g,m),...pos);o.userData.passThrough=true;return o;
  }
  const box=(pos,d,m)=>make(new T.BoxGeometry(...d),m,pos);
  function bevel(pos,[w,h,d],mat,r=.045){
    r=Math.min(r,w*.19,h*.19,d*.19);
    const a=w/2-r,b=h/2-r,s=new T.Shape();
    s.moveTo(-a,-b);s.lineTo(a,-b);s.lineTo(a,b);s.lineTo(-a,b);s.closePath();
    const g=new T.ExtrudeGeometry(s,{depth:d-2*r,bevelSize:r,bevelThickness:r,bevelSegments:4});
    return make(g.translate(0,0,-d/2+r),mat,pos);
  }
  function rod(a,b,r,m=gold,n=28){
    const v=vec(a),w=vec(b),delta=w.clone().sub(v);
    const o=make(new T.CylinderGeometry(r,r,delta.length(),n),m,v.lerp(w,.5).toArray());
    o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());
    return o;
  }
  const ball=(p,r,m)=>make(new T.SphereGeometry(r,18,12),m,p);
  function hoop(pos,r,tube,mat,axis='x'){
    const o=make(new T.TorusGeometry(r,tube,10,64),mat,pos);
    if(axis==='x')o.rotation.y=Math.PI/2;
    if(axis==='y')o.rotation.x=Math.PI/2;
    return o;
  }
  function track(points,bend=.16){
    const path=new T.CurvePath(),nodes=points.map(vec);
    let cur=nodes[0];
    function join(to){
      if(cur.distanceTo(to)>1e-7)path.add(new T.LineCurve3(cur,to));
      cur=to;
    }
    for(let i=1;i<nodes.length-1;i++){
      const p=nodes[i],before=nodes[i-1],next=nodes[i+1];
      const r=Math.min(bend,.44*p.distanceTo(before),.44*p.distanceTo(next));
      join(p.clone().lerp(before,r/p.distanceTo(before)));
      const end=p.clone().lerp(next,r/p.distanceTo(next));
      path.add(new T.QuadraticBezierCurve3(cur,p,end));cur=end;
    }
    join(nodes.at(-1));return path;
  }
  function lead(points,r=.061,mat=copper,bend=.16){
    const curve=track(points,bend);
    make(new T.TubeGeometry(curve,Math.max(2,points.length*18),r,12,false),mat,[0,0,0]);
    return curve;
  }
  // Distributed arrows are anchored to the conductor. Their orientation and
  // opacity follow signed instantaneous current, with a fixed display scale.
  function current(curve,n=6,tint=0x7ac8ff,size=1){
    const mat=light(tint,.85),up=new T.Vector3(0,1,0);
    const list=Array.from({length:n},(_,i)=>{
      const f=(i+.5)/n,a=curve.getTangentAt(f);
      const o=make(new T.ConeGeometry(.126*size,.255*size,16),mat,curve.getPointAt(f).toArray());
      const q=d=>new T.Quaternion().setFromUnitVectors(up,a.clone().multiplyScalar(d));
      return [o,q(1),q(-1)];
    });
    return value=>{
      const k=Math.min(1,Math.abs(value));mat.opacity=.96*Math.sqrt(k);
      for(const [o,q,b] of list){
        o.visible=k>.008;o.quaternion.copy(value>=0?q:b);
        o.scale.set(1,.53+.67*k,1);
      }
    };
  }
  function socket(x,y,z=0){
    const disk=(a,b,r,m,n)=>rod([x,a,z],[x,b,z],r,m,n);
    disk(.014,.092,.36,rubber,48);disk(.088,.135,.335,nickel,48);
    disk(.135,.18,.313,gold,48);disk(.18,y-.16,.212,rubber,40);
    for(let i=0;i<4;i++)hoop([x,.25+(y-.46)*i/4,z],.211,.013,nickel,'y');
    disk(y-.18,y+.025,.23,gold,8);disk(y+.02,y+.08,.211,rubber,40);
    disk(y+.08,y+.15,.162,nickel,40);box([x,y+.153,z],[.235,.009,.038],rubber);
    return [x,y,z];
  }
  // A transparent dielectric separates the plates. Their two tints reverse
  // with polarity. Gold edges are conductors, never a path across the gap.
  function capacitor(x,y,z,spacing=.91,h=1.9,d=1.56){
    const tint=[light(0xff8862,.4),light(0x579dff,.4)];
    for(const [i,sign] of [-1,1].entries()){
      const u=x+sign*spacing/2;
      bevel([u,y,z],[.132,h,d],gold,.022);
      bevel([u+sign*.078,y,z],[.036,h-.14,d-.15],nickel);
      box([u-sign*.074,y,z],[.018,h-.12,d-.1],tint[i]);
      rod([u+sign*.064,y,z],[u+sign*.22,y,z],.136,nickel);
      box([u,y,z+d/2+.009],[.116,h-.04,.018],tint[i]);
    }
    const body=glass(0x75c8fa,.14);
    bevel([x,y,z],[spacing-.168,h-.14,d-.12],body);
    const glow=light(0x70ccff,.6);
    for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){
      const yy=y+j*h*.303,zz=z+k*d*.30;
      rod([x-spacing*.419,yy,zz],[x+spacing*.419,yy,zz],.017,glow,8);
    }
    return v=>{
      const amp=Math.min(1,Math.abs(v));
      glow.opacity=.88*amp;body.opacity=.075+.21*amp;
      tint.forEach((m,i)=>{m.color.set((v>0)===(i===0)?0xff7555:0x58b4ff);m.opacity=.87*amp;});
    };
  }
  // A continuous helix. The winding starts and ends at its lower tangent.
  function coil(x,y,z,length=4,r=.79,turns=7,gauge=.113){
    const points=[];
    for(let i=0;i<=64*turns;i++){
      const a=i*Math.PI/32;
      points.push(new T.Vector3(x-length/2+length*i/(64*turns),y-r*Math.cos(a),z+r*Math.sin(a)));
    }
    const curve=new T.CatmullRomCurve3(points);
    make(new T.TubeGeometry(curve,turns*56,gauge,18,false),copper,[0,0,0]);
    const aura=light(0xffbe6b,.3);
    for(const k of [-1,1])for(const depth of [-.28,.28]){
      const loop=[];
      for(let i=0;i<72;i++){
        const a=i*Math.PI/36;
        loop.push(new T.Vector3(x+Math.cos(a)*(length/2+.36),y+k*r*(.76+.58*Math.sin(a)),z+depth*r));
      }
      make(new T.TubeGeometry(new T.CatmullRomCurve3(loop,true),82,.015,7,true),aura,[0,0,0]);
    }
    const arrows=current(curve,turns*2,0x93d5ff,gauge/.072);
    return i=>{aura.opacity=.76*Math.min(1,Math.abs(i));arrows(i);};
  }

  // Planar electronic symbols have real thickness and accessible terminals.
  function triangle(pos,L,H,angle=0,inv=false){
    const s=new T.Shape();s.moveTo(-L*.5,-H*.5);s.lineTo(L*.5,0);s.lineTo(-L*.5,H*.5);s.closePath();
    function slab(offset,thickness,mat){
      const g=new T.ExtrudeGeometry(s,{depth:thickness,bevelSize:.033,bevelThickness:.028,bevelSegments:3});
      g.rotateX(-Math.PI/2);g.rotateY(angle);
      return make(g,mat,[pos[0],pos[1]+offset,pos[2]]);
    }
    slab(-.21,.35,rubber);slab(.145,.05,gold);slab(.201,.08,ink);
    const pt=(x,z,h=0)=>[pos[0]+x*Math.cos(angle)+z*Math.sin(angle),pos[1]+h,pos[2]-x*Math.sin(angle)+z*Math.cos(angle)];
    let output=L*.5;
    if(inv){
      ball(pt(output+.134,0),.151,cream);
      output+=.259;
    }else{
      for(const sign of [-1,1]){
        const v=sign*H*.225;
        rod(pt(-L*.375-.17,v,.328),pt(-L*.375+.17,v,.328),.039,cream);
        if(sign<0)rod(pt(-L*.375,v-.17,.328),pt(-L*.375,v+.17,.328),.039,cream);
      }
    }
    return {pt,output:pt(output,0),input:pt(-L*.5,0),plus:pt(-L*.5,-H*.225),minus:pt(-L*.5,H*.225)};
  }
  // Reuse a single line buffer for traveling waves and oscilloscope traces.
  function wave(n,color,width=.035){
    const tube=new T.BufferGeometry(),verts=new Float32Array((n+1)*18),index=[];
    for(let i=0;i<n;i++)for(let j=0;j<6;j++){
      const a=i*6+j,b=i*6+(j+1)%6;
      index.push(a,a+6,b,b,a+6,b+6);
    }
    const pos=new T.BufferAttribute(verts,3);pos.setUsage(T.DynamicDrawUsage);
    tube.setAttribute('position',pos);tube.setIndex(index);
    const mat=light(color);mat.side=T.DoubleSide;
    const obj=make(tube,mat,[0,0,0]);obj.frustumCulled=false;
    return (sample,visible=true)=>{
      obj.visible=visible;if(!visible)return;
      for(let i=0;i<=n;i++){
        const [x,y,z]=sample(i/n);
        for(let j=0;j<6;j++){
          const theta=j*Math.PI/3;
          pos.setXYZ(i*6+j,x,y+width*Math.cos(theta),z+width*Math.sin(theta));
        }
      }
      pos.needsUpdate=true;
    };
  }
  return {api,T,make,vec,box,bevel,rod,ball,hoop,track,lead,current,socket,capacitor,coil,triangle,wave,
    copper,gold,nickel,rubber,ink,cream,light,glass};
}
