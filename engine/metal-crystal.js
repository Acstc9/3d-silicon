'use strict';
// Conventional cubic cells, with one shared site at each coincident boundary.
// The half-cell indices are exact even when a face straddles adjacent cells.
function fccBlock(aPm, cells=[1,1,1]) {
  if(!(aPm>0 && Number.isFinite(aPm)) || cells.length!==3 ||
      !cells.every(n=>Number.isInteger(n)&&n>0)) throw RangeError('FCC cell dimensions');
  const [nx,ny,nz]=cells, sites=[], half=aPm/2;
  for(let i=-nx;i<=nx;i++)for(let j=-ny;j<=ny;j++)for(let k=-nz;k<=nz;k++){
    if((i+nx+j+ny+k+nz)%2)continue;
    const weight=1/((Math.abs(i)===nx?2:1)*(Math.abs(j)===ny?2:1)*(Math.abs(k)===nz?2:1));
    sites.push({i,j,k,x:i*half,y:j*half,z:k*half,weight});
  }
  return {sites,aPm,nearestPm:aPm/Math.SQRT2};
}
function fccShell(sites,center) {
  return sites.filter(p=>(p.i-center.i)**2+(p.j-center.j)**2+(p.k-center.k)**2===2);
}

// Use the viewer's fixed finish and its HDR reflections. Suppress the
// directional grain on atomic markers while retaining it on machined copper.
function copperFinish({paint},{polished=false}={}) {
  const m=paint(polished?'cu-core':'cu-metal',0xee7645,.84,polished ? .112 : .15,1.05,.74,.055);
  if(polished)m.map=null;
  m.emissive.setHex(0x35180e);
  m.userData.baseGlow.copy(m.emissive);
  return m;
}

// Soft overlapping density kernels, integrated along each line of sight.
// Opacity represents a qualitative envelope and has no density units.
function sharedCloud({T,add},layer,capacity) {
  const mesh=add(layer,new T.InstancedMesh(new T.PlaneGeometry(2,2),
    new T.ShaderMaterial({
      transparent:true,depthWrite:false,toneMapped:false,blending:T.NormalBlending,
      uniforms:{intensity:{value:1}},
      vertexShader:[
        'varying vec2 q;',
        'void main(){',
        ' vec4 center = modelViewMatrix * instanceMatrix * vec4(0.,0.,0.,1.);',
        ' q = position.xy;',
        ' center.xy += q * instanceMatrix[0].x;',
        ' gl_Position = projectionMatrix * center;',
        '}'
      ].join('\n'),
      fragmentShader:[
        'uniform float intensity;',
        'varying vec2 q;',
        'void main(){',
        ' float u=dot(q,q);',
        ' float f=exp(-4.2*u)*(1.-smoothstep(.7,1.,u));',
        ' gl_FragColor=vec4(.19,.56,.94,intensity*f);',
        '}'
      ].join('\n')
    }),capacity),0,0,0);
  mesh.frustumCulled=false;
  mesh.raycast=()=>{};
  mesh.renderOrder=2;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const mat=new T.Matrix4();
  return (points,radius,opacity)=>{
    if(points.length>capacity)throw RangeError('Cloud capacity exceeded');
    mesh.count=points.length;
    mat.makeScale(radius,radius,radius);
    for(let i=0;i<points.length;i++){
      const p=points[i];
      mesh.setMatrixAt(i,mat.setPosition(p.x,p.y,p.z));
    }
    mesh.material.uniforms.intensity.value=opacity;
    mesh.instanceMatrix.needsUpdate=true;
  };
}
