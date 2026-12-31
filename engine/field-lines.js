'use strict';
// A meridian of an axially symmetric electric field. Integrate against E for a
// negative source, retaining the signed tangent for the direction markers.
function electricMeridian(sample,x,r,{step,steps,sign=-1}){
  if(!(step>0&&Number.isFinite(step)&&Number.isInteger(steps)&&steps>0&&Math.abs(sign)===1))
    throw RangeError('Expected positive step and steps, and a sign of +1 or -1');
  const path=[],h=step*sign;
  for(let i=0;i<=steps&&r>0;i++){
    const {ex,er}=sample(x,r),m=Math.hypot(ex,er);
    if(!m)break;
    const dx=ex/m,dr=er/m;
    path.push({x,r,m,dx,dr});
    const mid=r+dr*h*.5;
    if(mid<=0||i===steps)break;
    const f=sample(x+dx*h*.5,mid),a=Math.hypot(f.ex,f.er);
    if(!a||dx*f.ex+dr*f.er<=0)break;
    x+=h*f.ex/a;r+=h*f.er/a;
  }
  return path;
}

// For a purely azimuthal B, every point on this circle has the same magnitude.
// Start at the chosen point so even a coarse tessellation includes the probe.
function magneticCircle(sample,x,y,z){
  const r=Math.hypot(y,z);
  if(!r)return null;
  const {bphi}=sample(x,r);
  if(!bphi)return null;
  return {x,r,phase:Math.atan2(z,y),m:Math.abs(bphi),sign:Math.sign(bphi)};
}

// Batched screen-width paths with world-space tangents. Width is in CSS pixels.
// Geometry can be translated along X for steady motion without resampling.
function fieldLineLayer(api,{layer,color,width=1.7,order=2,capacity=20000,tips=96,windowBox=null}){
  if(![capacity,tips].every(n=>Number.isInteger(n)&&n>0)||!(width>0))throw RangeError('Invalid field line capacity or width');
  const {T}=api,g=new T.BufferGeometry();
  const dynamic=(count,n)=>new T.BufferAttribute(new Float32Array(count*n),n).setUsage(T.DynamicDrawUsage);
  const p=dynamic(2*capacity,3),t=dynamic(2*capacity,3),edge=dynamic(2*capacity,2);
  const indices=new T.BufferAttribute(new (capacity<=32768?Uint16Array:Uint32Array)(capacity*6),1).setUsage(T.DynamicDrawUsage);
  g.setAttribute('position',p);g.setAttribute('slope',t);g.setAttribute('edge',edge);g.setIndex(indices);
  const uniforms={viewSize:{value:new T.Vector2()},tint:{value:new T.Vector3(...color)},widthPx:{value:width},
    readout:{value:new T.Vector4()}};
  // Clip interpolated world positions, including translated cached paths.
  const boundary=windowBox?'varying vec3 inBox;uniform vec3 boxCenter,boxHalf;':'';
  const clip=windowBox?'if(any(greaterThan(abs(inBox),boxHalf)))discard;':'';
  if(windowBox){
    uniforms.boxCenter={value:new T.Vector3(...windowBox.center)};
    uniforms.boxHalf={value:new T.Vector3(...windowBox.halfSize)};
  }
  const fade=`uniform vec4 readout;
    float clearText(vec4 clip,vec2 size){
      vec2 screen=(clip.xy/clip.w*vec2(.5,-.5)+.5)*size;
      vec2 gap=max(abs(screen-readout.xy)-readout.zw,vec2(0.));
      return mix(.13,1.,smoothstep(0.,19.,length(gap)));
    }`;
  function add(m,rank){
    m.renderOrder=rank;m.frustumCulled=false;m.visible=false;
    m.userData.passThrough=true;m.raycast=()=>{};
    return api.add(layer,m,0,0,0);
  }
  const ink=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false,
    vertexShader:`attribute vec3 slope;attribute vec2 edge;uniform vec2 viewSize;uniform float widthPx;
      varying vec2 v; ${fade} ${boundary}
      void main(){
        ${windowBox?'inBox=(modelMatrix*vec4(position,1.)).xyz-boxCenter;':''}
        vec4 c=projectionMatrix*modelViewMatrix*vec4(position,1.);
        vec4 d=projectionMatrix*modelViewMatrix*vec4(slope,0.);
        vec2 a=(d.xy*c.w-c.xy*d.w)*viewSize;
        vec2 normal2=vec2(-a.y,a.x)/max(length(a),.00001);
        v=vec2(edge.x,edge.y*clearText(c,viewSize));
        gl_Position=c;gl_Position.xy+=normal2*edge.x*widthPx*c.w/viewSize;
      }`,
    fragmentShader:`uniform vec3 tint;varying vec2 v; ${boundary}
      void main(){
        ${clip}
        // Retain the original half-opacity contour. Antialias only the edge,
        // with a transition of about one physical pixel at every line width.
        float pixel=length(vec2(dFdx(v.x),dFdy(v.x)));
        float aa=clamp(.5*pixel,.0001,.41);
        float coverage=1.-smoothstep(.59-aa,.59+aa,abs(v.x));
        gl_FragColor=vec4(tint,v.y*coverage);
      }`});
  ink.extensions.derivatives=true;ink.forceSinglePass=true;
  const lines=add(new T.Mesh(g,ink),order);
  const cone=new T.ConeGeometry(.33,1,16);
  const alpha=new T.InstancedBufferAttribute(new Float32Array(tips),1);
  cone.setAttribute('strength',alpha);
  const tipInk=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,toneMapped:false,
    vertexShader:`attribute float strength;uniform vec2 viewSize;varying float weight;varying float light; ${fade} ${boundary}
      void main(){
        ${windowBox?'inBox=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz-boxCenter;':''}
        mat4 mv=modelViewMatrix*instanceMatrix;
        vec4 c=projectionMatrix*mv*vec4(position,1.);
        vec3 dir=normalize(mv[1].xyz);
        vec3 eye=isOrthographic?vec3(0.,0.,1.):normalize(-mv[3].xyz);
        weight=strength*clearText(c,viewSize)*(1.-smoothstep(.68,.94,abs(dot(eye,dir))));
        light=.5+.5*dot(normalize(mat3(mv)*normal),normalize(vec3(-.4,.8,.5)));
        gl_Position=c;
      }`,
    fragmentShader:`uniform vec3 tint;varying float weight;varying float light; ${boundary}
      void main(){${clip}gl_FragColor=vec4(tint*(.76+.35*light)+vec3(.14)*pow(light,6.),weight);}`});
  const arrows=add(new T.InstancedMesh(cone,tipInk,tips),order+1);
  arrows.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const up=new T.Vector3(0,1,0),q=new T.Quaternion(),pos=new T.Vector3(),v=new T.Vector3(),matrix=new T.Matrix4();
  let count=0,index=0,first=true,prev,base=0;
  function start(){first=true;}
  function point(x,y,z,dx,dy,dz,a){
    if(count>=capacity)throw RangeError('Increase field line capacity');
    const i=2*count++;
    for(let j=i;j<i+2;j++){
      p.setXYZ(j,x,y,z);t.setXYZ(j,dx,dy,dz);edge.setXY(j,j===i?-1:1,a);
    }
    if(!first){
      indices.setXYZ(index,i-2,i-1,i);indices.setXYZ(index+3,i,i-1,i+1);
      index+=6;
    }
    first=false;
  }
  function tip(x,y,z,dx,dy,dz,size,a){
    if(arrows.count>=tips)throw RangeError('Increase field line tips');
    q.setFromUnitVectors(up,v.set(dx,dy,dz).normalize());
    const i=arrows.count++;
    arrows.setMatrixAt(i,matrix.compose(pos.set(x,y,z),q,v.setScalar(size)));
    alpha.setX(i,a);
  }
  function ring({x,r,phase,sign},opacity,segments=112,marks=0,size=.14,at=0){
    start();
    for(let i=0;i<=segments;i++){
      const angle=phase+2*Math.PI*i/segments,c=Math.cos(angle),s=Math.sin(angle);
      point(x,r*c,r*s,0,-sign*s,sign*c,opacity);
    }
    for(let j=0;j<marks;j++){
      const angle=phase+at+2*Math.PI*j/marks,c=Math.cos(angle),s=Math.sin(angle);
      tip(x,r*c,r*s,0,-sign*s,sign*c,Math.min(size,r*.35),Math.min(1,opacity*2.6));
    }
  }
  return function present({visible=true,key,originX=0,draw,avoid,vertical=false}){
    lines.visible=arrows.visible=false;
    if(!visible)return;
    uniforms.viewSize.value.set(innerWidth,innerHeight);
    const box=uniforms.readout.value;
    if(avoid)box.set(avoid.x+(avoid.flip?-72:72),avoid.y+(avoid.below?1:-1)*(avoid.dual?33:22),57,avoid.dual?29:19);
    else box.set(-500,-500,0,0);
    if(key===undefined||prev!==key){
      count=index=arrows.count=0;first=true;
      draw({start,point,tip,ring});
      g.setDrawRange(0,index);
      for(const attr of [p,t,edge,indices,arrows.instanceMatrix,alpha])attr.needsUpdate=true;
      prev=key;base=originX;
    }
    // Rotate the source frame without changing the viewing window.
    for(const node of [lines,arrows]){
      node.rotation.z=vertical?Math.PI/2:0;
      node.position.set(vertical?0:originX-base,vertical?originX-base:0,0);
    }
    lines.visible=index>0;arrows.visible=arrows.count>0;
  };
}
