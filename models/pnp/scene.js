'use strict';
// Layout X is world X, layout Y is -Z. The two metal levels cross but
// connect only at the eighteen VIA12 positions of the vertical PNP.
function pnpMask({contacts,via12}){
  const ring=(a,b)=>[[-b,-a,-b,b],[a,b,-b,b],[-a,a,a,b],[-a,a,-b,-a]];
  const outer=[-1,1].flatMap(s=>[
    [s*7.5-1,s*7.5+1,-8.5,8.5],
    [s*5.5-1,s*5.5+1,-8.5,-6.5],[s*5.5-1,s*5.5+1,6.5,8.5]]);
  const square=(list,d)=>list.map(([x,z])=>[x-d,x+d,z-d,z+d]);
  return {
    active:[[-2.5,2.5,-2.5,2.5],...ring(3.5,4.5),...ring(6.5,8.5)],
    oxide:[...ring(2.5,3.5),...ring(4.5,6.5),...ring(8.5,9.5)],
    metal:[[-2.5,2.5,-2.5,8.5],[-3.5,3.5,-8.5,-3.5],
      [-4.5,-3.5,-4.5,4.5],[3.5,4.5,-4.5,4.5],...outer],
    metal2:[[-8.5,8.5,-8.5,-6.5],[-8.5,8.5,6.5,8.5],
      [-4.5,-3.5,1.15,4.5],[3.5,4.5,1.15,4.5],[-3.5,3.5,3.5,4.5]],
    via:square(contacts,.11),via12:square(via12,.13),
    nwell:[5.5],nimp:[3,5],pimp:[3,5.5,9.5]
  };
}
function pnpSolid(api,front,layout,plan){
  const {T,materials:m,add,box,pad,mark,footprint,paint}=api;
  const translucent=(key,tone,opacity)=>{
    const material=paint(key,tone,.04,.12,.48,.57);
    Object.assign(material,{transparent:true,opacity,depthWrite:false});return material;
  };
  const n=translucent('pnp-n',0x188dff,.49),p=translucent('pnp-p',0xff4135,.61);
  const oxide=translucent('pnp-sti',0xe2eaf2,.74);
  for(const [a,b,c,d] of layout.oxide){
    const g=box('oxide',oxide,a,b,-.35,.005,c,d);
    if(g)g.renderOrder=1.3;
  }
  for(const [a,b,c,d] of layout.active){
    const base=Math.max(-a,b,-c,d)===4.5;
    const g=pad('active',base?n:p,a,b,-.92,.012,c,d,.056);
    if(g)g.renderOrder=1.2;
    footprint('active',a,b,c,d,2.45);
  }
  const well=api.profile('wells',translucent('base',0x228bff,.19),s=>{
    s.moveTo(-5.5,0);s.lineTo(5.5,0);s.lineTo(5.5,-2.68);
    s.quadraticCurveTo(5.5,-3.14,5.04,-3.14);s.lineTo(-5.04,-3.14);
    s.quadraticCurveTo(-5.5,-3.14,-5.5,-2.68);s.lineTo(-5.5,0);
  },-5.5,5.5);
  if(well)well.renderOrder=.7;
  const m2=paint('Al2',0x997aea,.48,.18,.61,.90,.05);
  for(const [layer,mat,h1,h2,top] of [['metal',m.metal,.75,1.28,2.49],['metal2',m2,1.82,2.29,2.55],
     ['via',m.plug,0,.754,2.57],['via12',m.plug,1.276,1.824,2.6]]){
    for(const [a,b,c,d] of layout[layer]){
      if(layer.startsWith('metal'))pad(layer,m.liner,a,b,h1,h1+.036,c,d,.012);
      const bar=pad(layer,mat,a,b,h1+(layer.startsWith('metal')?.036:0),h2,c,d,.018);
      if(layer==='metal'&&bar&&d<0&&front>d+.01)bar.userData.recessed=true;
      footprint(layer,a,b,c,d,top);
    }
  }
  for(const key of ['nwell','nimp','pimp']){
    const ink=new T.LineBasicMaterial({color:plan[key][1],transparent:true,toneMapped:false,depthWrite:false});
    for(const r of layout[key]){
      const geom=new T.BufferGeometry().setFromPoints([[-r,-r],[r,-r],[r,r],[-r,r]].map(([x,z])=>new T.Vector3(x,0,z)));
      const l=add(key,new T.LineLoop(geom,ink),0,2.64,0);
      l.userData.plan=true;l.visible=false;l.renderOrder=7;
    }
  }
  const mask=add('mask',new T.Mesh(new T.PlaneGeometry(19.2,19.2),new T.MeshBasicMaterial({color:0x263348,toneMapped:false})),0,0,0);
  mask.rotation.x=-Math.PI/2;mask.visible=false;mask.userData.plan=true;
  for(const [name,x] of [['C',-7.5],['B',-4],['E',0],['B',4],['C',7.5]])
    mark('metal',name,'#fff',x,2.7,0,.71,.82,'plan').renderOrder=8;
  const half=(9.5+front)/2;
  const u={eb:{value:0},bc:{value:0},showActive:{value:1},showField:{value:1},showWells:{value:1}};
  const glass=crystalGlass(api,{extent:[9.5,3.82,half],origin:[0,-3.82,front-half],cut:.073,uniforms:u,
    declarations:'uniform float eb,bc,showActive,showField,showWells; float corner(vec2 v,float r){vec2 h=v+vec2(r);return min(max(h.x,h.y),0.)+length(max(h,vec2(0.)))-r;}',
    region:[
      'vec3 world=origin+p;float depth=-world.y;float radius=max(abs(world.x),abs(world.z));',
      'float E=corner(vec2(radius-2.5,depth-.92),.22);',
      'float B=corner(vec2(radius-5.5,depth-3.14),.46);',
      'float side=(1.-smoothstep(-.05,.05,B))*showWells*(1.-(1.-smoothstep(-.04,.04,E))*showActive);',
      'float rBE=E/max(.01,eb);float rBC=B/max(.01,bc);',
      'float D1=smoothstep(-.18,-.05,rBE)*(1.-smoothstep(.60,.95,rBE))*showActive;',
      'float D2=smoothstep(-.34,-.12,rBC)*(1.-smoothstep(.46,.83,rBC))*showWells;',
      'float depletion=max(D1,D2)*showField;',
      'float junction=max(stripe(E,.022)*showActive,stripe(B,.022)*showWells);'
    ].join('\n'),
    finish:[
      'float section=step(.9,k.z)*(1.-rear);',
      'color=mix(color,mix(vec3(1.,.54,.52),vec3(.13,.65,1.),side),.42*section*(1.-depletion));',
      'color=mix(color,vec3(.56,.32,.99),section*depletion*.73);',
      'color=mix(color,vec3(.98,1.,1.),junction*.84);',
      'opacity+=section*(.28+.09*side+.18*depletion+.37*junction);'
    ].join('\n')
  });
  return (bias,active)=>{
    glass.value=active==='body'?1:0;u.eb.value=bias.beWidth;u.bc.value=bias.bcWidth;
    u.showActive.value=+api.groups.active.visible;u.showWells.value=+api.groups.wells.visible;
    u.showField.value=+api.groups.depletion.visible;
  };
}
bipolarViewer(deviceData,pnpTransport(deviceData),pnpMask(deviceData),pnpSolid);
