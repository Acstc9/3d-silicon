'use strict';
// A square diffusion ring remains closed. Each metal ring has an opening
// at positive layout Y (negative world Z). Do not mirror the contacts.
function npnMask(contacts){
  function ring(a,b,open=false){
    return [[-b,-a,-b,b],[a,b,-b,b],[-a,a,a,b],...open?[]:[[-a,a,-b,-a]]];
  }
  const e=[-2.5,2.5,-2.5,2.5];
  return {
    metal:[e,...ring(3.5,4.5,true),...ring(6.5,8.5,true)],
    via:contacts.map(([x,z])=>[x-.11,x+.11,z-.11,z+.11]),
    active:[e,...ring(3.5,4.5),...ring(6.5,8.5)],
    oxide:[...ring(2.5,3.5),...ring(4.5,6.5),...ring(8.5,10)],
    nwell:[5.5,10],dnw:[7.5],pimp:[3,5],nimp:[3,6,9]
  };
}
function npnCrystal(api,front){
  const half=(10+front)/2,origin=[0,-npnSection.floor/2,front-half];
  const u={eb:{value:0},bc:{value:0},showActive:{value:1},showField:{value:1},showWells:{value:1}};
  const activeBody=crystalGlass(api,{
    extent:[10,npnSection.floor/2,half],origin,cut:.073,uniforms:u,
    declarations:'uniform float eb,bc,showActive,showField,showWells;\n'+
      'float corner(vec2 v,float r){vec2 h=v+vec2(r);return min(max(h.x,h.y),0.)+length(max(h,vec2(0.)))-r;}',
    // Signed distances to the N+ emitter and the P-well floor wrap the
    // junctions around the sidewalls. The cut extends through the same
    // geometry at every azimuth. Only the drawn depths are exaggerated.
    region:[
      'vec3 world=origin+p;',
      'float depth=-world.y;',
      'float radius=max(abs(world.x),abs(world.z));',
      'float E=corner(vec2(radius-2.5,depth-.92),.22);',
      'float B=corner(vec2(radius-5.5,depth-3.14),.46);',
      'float C=corner(vec2(radius-7.5,depth-6.26),.48);',
      'float S=corner(vec2(5.5-radius,depth-4.62),.25);',
      'float SUB=min(C,S);',
      'float emit=(1.-smoothstep(-.04,.04,E))*showActive;',
      'float base=(1.-smoothstep(-.05,.05,B))*showWells;',
      'float trough=(1.-smoothstep(-.05,.05,SUB))*showWells;',
      'float side=max((1.-base)*trough,emit);',
      'float rBE=E/max(.01,eb);',
      'float rBC=B/max(.01,bc);',
      'float D1=smoothstep(-.18,-.05,rBE)*(1.-smoothstep(.60,.95,rBE))*showActive;',
      'float D2=smoothstep(-.34,-.12,rBC)*(1.-smoothstep(.46,.83,rBC))*showWells;',
      'float depletion=max(D1,D2)*showField;',
      'float junction=max(stripe(E,.022)*showActive,stripe(B,.022)*showWells);',
      'float SUBedge=stripe(SUB,.025)*showWells;',
      'float substrate=(1.-trough);'
    ].join('\n'),
    finish:[
      'color=mix(color,vec3(.55,.48,.84),substrate*.84);',
      'float section=step(.9,k.z)*(1.-rear);',
      'float w=section*(.37+.18*depletion);',
      'color=mix(color,mix(vec3(1.,.50,.42),vec3(.13,.65,1.),side),w*(1.-depletion)*(1.-substrate));',
      'color=mix(color,vec3(.56,.32,.99),section*depletion*.73);',
      'color=mix(color,vec3(.98,1.,1.),max(junction,SUBedge)*.82);',
      'opacity+=section*(.25+.12*base+.18*depletion+.37*max(junction,SUBedge));',
      'opacity+=.05*emit;'
    ].join('\n')
  });
  return (bias,active)=>{
    activeBody.value=active==='body'?1:0;
    u.eb.value=bias.beWidth;u.bc.value=bias.bcWidth;
    u.showActive.value=+api.groups.active.visible;
    u.showWells.value=+api.groups.wells.visible;
    u.showField.value=+api.groups.depletion.visible;
  };
}

function npnSolid(api,front,layout,plan){
  const {T,materials:m,groups,add,box,pad,mark,footprint,paint}=api;
  const clear=(key,tone,opacity)=>{
    const mat=paint(key,tone,.04,.12,.48,.57);
    mat.transparent=true;mat.opacity=opacity;mat.depthWrite=false;
    return mat;
  };
  const n=clear('npn-n',0x188dff,.42),p=clear('npn-p',0xff4135,.63);
  const oxide=clear('npn-sti',0xe2eaf2,.74);
  for(const [x1,x2,z1,z2] of layout.oxide){
    const g=box('oxide',oxide,x1,x2,-npnSection.sti,.005,z1,z2);
    if(g)g.renderOrder=1.3;
  }
  for(const [x1,x2,z1,z2] of layout.active){
    const base=Math.max(Math.abs(x2),Math.abs(x1),Math.abs(z1),Math.abs(z2))===4.5;
    const g=pad('active',base?p:n,x1,x2,-npnSection.emitter,.012,z1,z2,.06);
    if(g)g.renderOrder=1.2;
    footprint('active',x1,x2,z1,z2,1.40);
  }
  // Interior junction surfaces connect the cut face back into the sample.
  // Rounded corners continue along all four sides of the P-well.
  function well(radius,top,bottom,round,mat){
    const depth=Math.min(radius,front);
    const path=s=>{
      s.moveTo(-radius,top);s.lineTo(radius,top);s.lineTo(radius,bottom+round);
      s.quadraticCurveTo(radius,bottom,radius-round,bottom);s.lineTo(-radius+round,bottom);
      s.quadraticCurveTo(-radius,bottom,-radius,bottom+round);s.lineTo(-radius,top);
    };
    const mesh=api.profile('wells',mat,path,-radius,depth);
    if(mesh)mesh.renderOrder=.7;
  }
  well(7.5,-3.14,-npnSection.deep,.44,clear('npn-dnw',0x168cff,.16));
  well(5.5,-.015,-npnSection.base,.46,clear('npn-pwell',0xff674c,.19));
  function conductor(a,b,mat,lo,hi,bevel){
    // Extrude the complete U once. There is no physical seam between the
    // sidewalls and crossbar, including at the two boundary-straddling cuts.
    const r=b-bevel,s=a+bevel,h=b-bevel;
    const pts=[[-r,h],[-s,h],[-s,-s],[s,-s],[s,h],[r,h],[r,-r],[-r,-r]];
    const shape=new T.Shape(pts.map(([x,y])=>new T.Vector2(x,y)));
    const geom=new T.ExtrudeGeometry(shape,{depth:hi-lo-2*bevel,bevelSize:bevel,
      bevelThickness:bevel,bevelSegments:3,curveSegments:3});
    add('metal',new T.Mesh(geom,mat),0,lo+bevel,0).rotation.x=-Math.PI/2;
  }
  for(const [x1,x2,z1,z2] of layout.metal){
    if(front<Math.max(Math.abs(x1),Math.abs(x2),z2)||x1===-2.5){
      pad('metal',m.liner,x1,x2,.75,.786,z1,z2,.012);
      pad('metal',m.metal,x1,x2,.786,1.28,z1,z2,.028);
    }
    footprint('metal',x1,x2,z1,z2,1.43);
  }
  for(const [a,b] of [[3.5,4.5],[6.5,8.5]])if(front>=b){
    conductor(a,b,m.liner,.75,.786,.006);
    conductor(a,b,m.metal,.786,1.28,.014);
  }
  for(const [x1,x2,z1,z2] of layout.via){
    pad('via',m.plug,x1,x2,0,.754,z1,z2,.019);
    footprint('via',x1,x2,z1,z2,1.46);
  }
  for(const key of ['nwell','dnw','nimp','pimp']){
    const color=plan[key][1];
    const ink=new T.LineBasicMaterial({color,transparent:true,toneMapped:false,depthWrite:false});
    for(const r of layout[key]){
      const geometry=new T.BufferGeometry().setFromPoints([[-r,-r],[r,-r],[r,r],[-r,r]].map(([x,z])=>new T.Vector3(x,0,z)));
      const outline=add(key,new T.LineLoop(geometry,ink),0,1.48,0);
      outline.userData.plan=true;outline.visible=false;outline.renderOrder=4.2;
    }
  }
  const mask=add('mask',new T.Mesh(new T.PlaneGeometry(20.2,20.2),new T.MeshBasicMaterial({color:0x263348,toneMapped:false})),0,0,0);
  mask.rotation.x=-Math.PI/2;mask.visible=false;mask.userData.plan=true;
  for(const [name,x] of [['C',-7.5],['B',-4],['E',0],['B',4],['C',7.5]]){
    const text=mark('metal',name,'#ffffff',x,1.52,0,.71,.82,'plan');
    text.renderOrder=8;
  }
  return npnCrystal(api,front);
}

bipolarViewer(deviceData,npnTransport(deviceData),npnMask(deviceData.contacts),npnSolid);
