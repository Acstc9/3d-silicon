'use strict';
// A fixed observation volume in world units, independent of the source and camera.
// The same box can be supplied to the fog, vector and field-line renderers.
function fieldWindowBounds(halfSize,center=[0,0,0]){
  if(!Array.isArray(halfSize)||halfSize.length!==3||!halfSize.every(v=>Number.isFinite(v)&&v>0)||
     !Array.isArray(center)||center.length!==3||!center.every(Number.isFinite))
    throw RangeError('Expected three positive half-sizes and a finite center');
  const [hx,hy,hz]=halfSize,[a,b,c]=center;
  return {halfSize:[hx,hy,hz],center:[a,b,c],
    contains(x,y,z,pad=0){
      return Math.abs(x-a)<=hx-pad&&Math.abs(y-b)<=hy-pad&&Math.abs(z-c)<=hz-pad;
    }};
}

function fieldWindowFrame(api,{layer,windowBox,axes=true,axisSize=1}){
  const {T}=api,[x,y,z]=windowBox.halfSize,[cx,cy,cz]=windowBox.center;
  function add(m,order){
    api.add(layer,m,cx,cy,cz);m.renderOrder=order;
    m.raycast=()=>{};m.userData.passThrough=true;return m;
  }
  const edges=[],corners=[];
  for(const a of [-x,x])for(const b of [-y,y])for(const c of [-z,z]){
    const p=[a,b,c];
    for(let k=0;k<3;k++){
      const q=p.slice();q[k]=-p[k];
      if(p[k]<0)edges.push(...p,...q);
      q[k]=p[k]-Math.sign(p[k])*Math.min(.32*axisSize,Math.abs(p[k])*.16);
      corners.push(...p,...q);
    }
  }
  function lines(points,opacity){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(points,3));
    const mat=new T.LineBasicMaterial({color:0xb7c4d6,transparent:true,opacity,depthWrite:false,toneMapped:false});
    add(new T.LineSegments(g,mat),0);
  }
  lines(edges,.19);lines(corners,.39);
  if(!axes)return;
  const anchor=new T.Vector3(cx-x+.31*axisSize,cy-y+.19*axisSize,cz+z-1.55*axisSize);
  const up=new T.Vector3(0,1,0);
  for(const [axis,color] of [['X',0xffc9bb],['Y',0x9ee9ce],['Z',0x9acaff]]){
    const dir=new T.Vector3();dir[axis.toLowerCase()]=1;
    const ink=new T.MeshBasicMaterial({color,transparent:true,opacity:.86,depthWrite:false,toneMapped:false});
    for(const [geometry,k] of [[new T.CylinderGeometry(.013,.013,.86,10),.43],[new T.ConeGeometry(.059,.18,16),.92]]){
      const m=add(new T.Mesh(geometry,ink),4);
      m.scale.setScalar(axisSize);m.position.copy(anchor).addScaledVector(dir,k*axisSize);
      m.quaternion.setFromUnitVectors(up,dir);
    }
    const map=api.texture(92,92,ctx=>{
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='600 62px -apple-system,Helvetica,Arial';
      ctx.fillStyle='#fff';ctx.fillText(axis,46,47);
    });
    const label=add(new T.Sprite(new T.SpriteMaterial({map,color,toneMapped:false,depthWrite:false})),5);
    label.position.copy(anchor).addScaledVector(dir,1.22*axisSize);label.scale.setScalar(.31*axisSize);
  }
}
