'use strict';
// The scale is fixed for a comparison. Use V/m throughout and world units for positions.
function electricFogScale(cutoff,octaves=8){
  if(![cutoff,octaves].every(v=>Number.isFinite(v)&&v>0))throw RangeError('Expected positive cutoff and octave span');
  return magnitude=>magnitude>cutoff?Math.min(1,Math.log2(magnitude/cutoff)/octaves):0;
}

// Atlas layout for a general field. X and Y run inside a tile and Z selects a tile.
// Rotational symmetry about X is optional and reduces this to one x/rho slice.
function electricFieldGrid({resolution:n,axial=false,level}){
  if(!Number.isInteger(n)||n<4||n>128)throw RangeError('Expected a resolution from 4 to 128');
  const columns=axial?2:Math.ceil(Math.sqrt(n));
  const width=n*columns,height=axial?n:n*Math.ceil(n/columns);
  const pixels=new Uint8Array(width*height);
  function fill(sample,center,span){
    const [cx,cy,cz]=center,dx=span*(axial?1:2)/n;
    for(let k=0;k<(axial?1:n);k++){
      const z=axial?cz:cz+(k+.5-n*.5)*dx;
      const start=(Math.floor(k/columns)*width+k%columns)*n;
      for(let j=0;j<n;j++){
        const y=cy+(j+.5-(axial?0:n*.5))*dx;
        for(let i=0;i<(axial?width:n);i++){
          const f=sample(cx+(i+.5-(axial?n:n*.5))*dx,y,z);
          pixels[start+j*width+i]=f?Math.round(255*level(Math.hypot(f.x,f.y,f.z))):0;
        }
      }
    }
  }
  return {width,height,columns,pixels,fill};
}

// Supply positions in world space. The field direction at each point comes from sample().
function fieldShells(shells){
  const offsets=[];
  for(const [r,n] of shells){
    for(let i=0;i<n;i++){
      const a=2.39996322973*i+1.97*r,u=1-2*(i+.5)/n,v=Math.sqrt(1-u*u);
      offsets.push([r*u,r*v*Math.cos(a),r*v*Math.sin(a)]);
    }
  }
  return offsets;
}

function electricFieldVolume(api,{layer,cutoff,octaves=8,axial=false,resolution=axial?128:36,
  capacity=160,scale=1}){
  if(!(scale>0&&Number.isFinite(scale)&&Number.isInteger(capacity)&&capacity>0))throw RangeError('Invalid field display scale or arrow capacity');
  const {T}=api,level=electricFogScale(cutoff,octaves);
  const grid=electricFieldGrid({resolution,axial,level});
  const tex=new T.DataTexture(grid.pixels,grid.width,grid.height,T.RedFormat,T.UnsignedByteType);
  tex.magFilter=tex.minFilter=T.LinearFilter;tex.generateMipmaps=false;
  const u={sliceMap:{value:tex},span:{value:1},eye:{value:new T.Vector3()},
    direction:{value:new T.Vector3()},parallel:{value:false}};
  const lookup=axial?`
    float sampleGrid(vec3 p){
      float rho=length(p.yz);
      return rho>=1.?0.:texture2D(sliceMap,vec2(.5+.5*p.x,rho)).r;
    }`:`
    vec2 tile(float z){return vec2(mod(z,${grid.columns}.),floor(z/${grid.columns}.));}
    float sampleGrid(vec3 p){
      const float n=${resolution}.;
      vec3 grid=clamp((.5+.5*p)*n-.5,vec3(0.),vec3(n-1.));
      vec2 local=(grid.xy+.5)/n;
      vec2 dims=vec2(${grid.columns}.,${grid.height/resolution}.);
      float k=floor(grid.z);
      float a=texture2D(sliceMap,(local+tile(k))/dims).r;
      float b=texture2D(sliceMap,(local+tile(min(k+1.,n-1.)))/dims).r;
      return mix(a,b,fract(grid.z));
    }`;
  const mat=new T.ShaderMaterial({uniforms:u,side:T.BackSide,
    transparent:true,depthWrite:false,toneMapped:false,blending:T.NormalBlending,
    vertexShader:`varying vec3 back;
    void main(){back=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 back;uniform vec3 eye;uniform float span;uniform sampler2D sliceMap;
    uniform vec3 direction;uniform bool parallel;
    ${lookup}
    void main(){
      vec3 ray=parallel?direction:normalize(eye-back);
      vec3 side=step(vec3(0.),ray)*2.-1.;
      vec3 t=(side-back)/(side*max(abs(ray),vec3(1e-7)));
      float travel=min(t.x,min(t.y,t.z));
      if(!parallel)travel=min(travel,length(eye-back));
      if(travel<=0.)discard;
      vec3 delta=ray*travel/64.;
      vec3 p=back+delta*.5;
      float sum=0.,peak=0.;
      for(int j=0;j<64;j++){
        float f=sampleGrid(p);
        peak=max(peak,f);
        sum+=f*sqrt(f);
        p+=delta;
      }
      float amount=sum*travel*span/64.;
      float fog=1.-exp(-.54*amount-.64*peak*peak);
      vec3 gold=mix(vec3(.92,.405,.075),vec3(1.,.735,.25),smoothstep(0.,.72,fog));
      gold=mix(gold,vec3(1.,.9,.59),smoothstep(.46,1.,peak)*.82);
      float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5;
      gl_FragColor=vec4(gold,clamp(fog+grain*min(fog*.18,.0045),0.,1.));
    }`});
  const mesh=api.add(layer,new T.Mesh(new T.BoxGeometry(2,2,2),mat),0,0,0);
  mesh.renderOrder=1;mesh.userData.passThrough=true;mesh.raycast=()=>{};
  const up=new T.Vector3(0,1,0),pos=new T.Vector3(),size=new T.Vector3();
  const rot=new T.Quaternion(),mat4=new T.Matrix4();
  // A single beveled silhouette keeps both parts of a glyph aligned at any zoom.
  const glyphCount=capacity;
  const glyphForm=new T.LatheGeometry([
    [0,-.163],[.012,-.163],[.018,-.157],[.018,.023],[.022,.030],[.058,.030],
    [.064,.035],[.064,.042],[.011,.154],[.005,.162],[0,.165]
  ].map(([r,y])=>new T.Vector2(r,y)),20);
  const weightAttr=new T.InstancedBufferAttribute(new Float32Array(glyphCount),1);
  glyphForm.setAttribute('visibility',weightAttr);
  const glyphMat=new T.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,
    vertexShader:`attribute float visibility;varying float fade;varying vec3 n;varying vec3 at;
      void main(){
        fade=visibility;n=normalize(normalMatrix*mat3(instanceMatrix)*normal);
        vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);
        at=-p.xyz;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`varying float fade;varying vec3 n;varying vec3 at;
      void main(){
        vec3 N=normalize(n),V=normalize(at),L=normalize(vec3(-.43,.77,.91));
        float shine=pow(max(dot(N,normalize(V+L)),0.),13.);
        float light=clamp(.39+.63*dot(N,L),0.,1.);
        float rim=pow(1.-clamp(dot(V,N),0.,1.),2.);
        vec3 c=mix(vec3(.86,.54,.13),vec3(1.,.854,.435),light);
        c+=vec3(.25,.26,.39)*shine+.082*rim;
        gl_FragColor=vec4(c,fade);
      }`});
  const glyphs=api.add(layer,new T.InstancedMesh(glyphForm,glyphMat,glyphCount),0,0,0);
  glyphs.frustumCulled=false;glyphs.instanceMatrix.setUsage(T.DynamicDrawUsage);
  glyphs.userData.passThrough=true;glyphs.renderOrder=3;glyphs.count=0;
  const v=new T.Vector3(),sight=new T.Vector3(),ndc=new T.Vector3(),used=[];
  function electricArrow(eye,x,y,z,f,avoid){
    if(!f)return;
    const magnitude=v.set(f.x,f.y,f.z).length();
    if(!(magnitude>cutoff))return;
    v.divideScalar(magnitude);
    if(eye.isOrthographicCamera)eye.getWorldDirection(sight);
    else sight.set(x,y,z).sub(eye.position).normalize();
    const foreshortening=Math.sqrt(Math.max(0,1-v.dot(sight)**2));
    let visibility=T.MathUtils.smoothstep(foreshortening,.475,.76);
    ndc.set(x,y,z).project(eye);
    if(Math.abs(ndc.z)>1||Math.abs(ndc.x)>1.1||Math.abs(ndc.y)>1.1)return;
    const px=(1+ndc.x)*innerWidth*.5,py=(1-ndc.y)*innerHeight*.5;
    const distance=eye.position.distanceTo(mesh.position);
    const pxScale=scale*innerHeight*eye.projectionMatrix.elements[5]/(2*(eye.isOrthographicCamera?1:Math.max(distance,scale*.01)));
    const gap=Math.max(17,pxScale*.56);
    for(const [a,b,w] of used)
      visibility*=1-w*(1-T.MathUtils.smoothstep(Math.hypot(px-a,py-b),gap*.62,gap*1.16));
    if(avoid){
      const dx=px-avoid.x,dy=py-avoid.y;
      visibility*=T.MathUtils.smoothstep(Math.hypot(dx,dy),Math.max(18,pxScale*.54),Math.max(26,pxScale*.84));
      const h=Math.max(0,Math.abs((avoid.flip?-dx:dx)-71)-57);
      const k=Math.max(0,Math.abs((avoid.below?dy:-dy)-22)-20);
      visibility*=T.MathUtils.smoothstep(Math.hypot(h,k),1,16);
    }
    visibility*=T.MathUtils.smoothstep(magnitude/cutoff,1,1.42);
    if(visibility<.025)return;
    used.push([px,py,T.MathUtils.smoothstep(visibility,.12,.66)]);
    const depth=(distance-sight.set(x,y,z).distanceTo(eye.position))/scale;
    const fade=.6+.4*T.MathUtils.smoothstep(depth,-2.8,1.6);
    const i=glyphs.count++;
    rot.setFromUnitVectors(up,v);
    const k=scale*Math.min(1.28,Math.max(1,52/pxScale));
    glyphs.setMatrixAt(i,mat4.compose(pos.set(x,y,z),rot,size.setScalar(k)));
    weightAttr.setX(i,visibility*fade);
  }
  let lastKey,lastSpan;
  // A cache key identifies a field profile in coordinates relative to center.
  // Without one, resample the full field. The probe always samples the solver directly.
  return function present(camera,{visible=true,center=[0,0,0],span,sample,points=[],key,avoid,fill}){
    mesh.visible=visible;
    glyphs.visible=false;
    if(!visible)return;
    if(!Number.isFinite(span)||span<=0)throw RangeError('Expected a positive half-width');
    if(points.length>capacity)throw RangeError('Increase electricFieldVolume capacity');
    if(key===undefined||lastKey!==key||span!==lastSpan){
      if(fill)fill(grid.pixels,level);
      else grid.fill(sample,center,span);
      tex.needsUpdate=true;lastKey=key;lastSpan=span;
    }
    mesh.position.fromArray(center);mesh.scale.setScalar(span);
    u.span.value=span/scale;
    u.eye.value.copy(camera.position).sub(mesh.position).divideScalar(span);
    u.parallel.value=!!camera.isOrthographicCamera;
    if(u.parallel.value)camera.getWorldDirection(u.direction.value).negate();
    glyphs.count=0;used.length=0;
    for(const [x,y,z] of points)electricArrow(camera,x,y,z,sample(x,y,z),avoid);
    glyphs.visible=glyphs.count>0;
    glyphs.instanceMatrix.needsUpdate=true;weightAttr.needsUpdate=true;
  };
}
