'use strict';
// The radial coordinate is in model units. The left face mates to a
// separate source contact, the right face is cut and polished.
function openCopperWire(api,{length,radius,y,layer='parts',leadLength=0,faces=[1]}){
  const edgeFraction=.023,contactLength=leadLength;
  const half=length/2,endRadius=radius*(1-edgeFraction),span=length-2*radius*edgeFraction;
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
          'float depthCue=.83;',
          'if(cuSurface.x>=-(wireH-wireShift)){',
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
          'depthCue=exp(-.85*max(0.,nearCu)/wireR);',
          '}',
          sphere?'gl_FragColor.rgb=mix(vec3(.065,.12,.235),gl_FragColor.rgb,.32+.85*depthCue);':
            'gl_FragColor.a*=.22+.37*depthCue;',
          '}'
        ].join('\n'));
    };
  }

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
    const m=add(layer,new T.Mesh(geometry,material),0,0,0);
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
  const ends=faces.map(side=>{
    const edge=place(turn,rim),cap=place(disk,end);
    edge.rotation.z=-side*Math.PI/2;
    cap.rotation.y=side*Math.PI/2;
    return {side,edge,cap};
  });

  barrel.scale.set(radius,span,radius);barrel.position.y=y;
  for(const {side,edge,cap} of ends){
    edge.scale.setScalar(radius);edge.position.set(side*half,y,0);
    cap.scale.set(endRadius,endRadius,1);cap.position.copy(edge.position);
    edge.renderOrder=3;cap.renderOrder=1;
  }
  return Object.assign(mesh=>wireOptics(mesh,y,radius,half),{ends,end});
}
