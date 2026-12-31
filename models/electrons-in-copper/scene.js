'use strict';
// One world unit is one millimeter. The two planar faces stay at ±length / 2.
const edgeFraction=.023;
function wireDimensions({length,diameter}){
  const radius=diameter/2,round=edgeFraction*radius;
  return {radius,round,half:length/2,barrel:length-2*round,endRadius:radius-round,y:radius-1};
}

function wireControls({redraw}){
  const byId=id=>document.getElementById(id);
  const display=editableRange(byId('bias'),byId('biasText'),{unit:'mV',digits:2,
    commit(mV){update(mV);redraw();}
  });
  byId('thermalOn').onchange=()=>{wireDrive.random=byId('thermalOn').checked;redraw();};
  document.querySelector('#playback .timing>span').textContent='Motion';
  function update(mV){
    wireDrive.mV=mV;display(mV);
    byId('floating').textContent=String(mV/2).replace('-','−')+' mV';
  }
  byId('zero').onclick=()=>{update(0);redraw();};
  update(0);
  return {reset(){
    wireDrive.random=byId('thermalOn').checked=true;update(0);wireDrive.reset++;
    const rate=byId('rate');rate.value=1;rate.oninput();
  }};
}

// Fine drawing marks follow the wire axis. The transverse cut has a separate grain.
function wireLabels(T,half,y,radius){
  const stage=document.getElementById('stage'),center=new T.Vector3(),edge=new T.Vector3();
  const labels=['A','B'].map((name,i)=>{
    const tag=document.createElement('div'),net=document.createElement('strong');
    tag.className='wire-end';net.textContent=name;
    const reading=document.createElement('span');
    tag.append(net,reading);stage.append(tag);
    return {tag,reading,x:(i?1:-1)*half};
  });
  let last;
  return function draw(camera,mV){
    if(mV!==last){
      labels[0].reading.textContent='0 mV';
      labels[1].reading.textContent=mV===0?'0 mV':(mV>0?'+':'−')+Math.abs(mV).toFixed(2)+' mV';
      last=mV;
    }
    camera.updateMatrixWorld();
    const W=stage.clientWidth,H=stage.clientHeight;
    const up=new T.Vector3(0,1,0).applyQuaternion(camera.quaternion);
    for(const q of labels){
      center.set(q.x,y,0);
      edge.copy(center).addScaledVector(up,radius).project(camera);
      center.project(camera);
      q.sx=(1+center.x)*W/2;q.sy=(1-center.y)*H/2;
      q.lift=Math.abs(edge.y-center.y)*H/2+36;
      q.tag.hidden=center.z>1||center.z< -1||q.sx<0||q.sx>W||q.sy<0||q.sy>H;
    }
    const [a,b]=labels;
    const close=Math.abs(a.sx-b.sx)<112;
    for(const q of labels){
      if(q.tag.hidden)continue;
      const below=(close&&(q===a?a.sy>b.sy:b.sy>=a.sy))||q.sy-q.lift<16;
      const margin=48;
      const x=Math.max(margin,Math.min(W-margin,q.sx));
      const yy=q.sy+(below?1:-1)*q.lift;
      q.tag.classList.toggle('under',below);
      q.tag.style.left=x+'px';q.tag.style.top=yy+'px';
    }
  };
}

// Attenuate both glyph and halo by the path through the copper. Clip their
// projected outlines at the cylindrical silhouette without moving the centers.
function wireScene(api){
  const {T,add}=api,{radius,half,y}=wireDimensions(wire);
  const optics=openCopperWire(api,{length:wire.length,radius,y,layer:'copper',faces:[-1,1]});
  const {ends,end}=optics;
  function place(geometry,material){return add('copper',new T.Mesh(geometry,material),0,0,0);}
  // Both electrodes are outside the floating specimen. The air gaps stay open.
  const plateX=half+1.12,plateR=.77;
  const metal=api.paint('field-plates',0xd7c6a9,.72,.18,1.03,.6,.06);
  const plateShape=new T.CylinderGeometry(plateR,plateR,.095,96);
  const fade=api.texture(16,128,(ctx,w,h)=>{
    const gradient=ctx.createLinearGradient(0,0,0,h);
    gradient.addColorStop(0,'rgba(255,255,255,1)');
    gradient.addColorStop(1,'rgba(255,255,255,0)');
    ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);
  });
  for(const e of ends){
    const plate=place(plateShape,metal);plate.rotation.z=-Math.PI/2;
    plate.position.set(e.side*plateX,y,0);
    e.cap.material=end.clone();
    const skin=new T.MeshBasicMaterial({map:fade,transparent:true,depthWrite:false,toneMapped:false});
    e.band=place(new T.CylinderGeometry(radius+.002,radius+.002,.42,96,1,true),skin);
    e.band.rotation.z=-e.side*Math.PI/2;
    e.band.position.set(e.side*(half-.22),y,0);e.band.renderOrder=2;
    e.sign=document.createElement('div');e.sign.className='wire-charge';
    document.getElementById('stage').append(e.sign);
  }
  const tip=new T.Vector3(),stage=document.getElementById('stage');
  function charge(camera,s){
    const strength=Math.abs(s),w=stage.clientWidth,h=stage.clientHeight;
    for(const e of ends){
      const negative=e.side*s>0;
      const color=negative?0x309dff:0xff644d;
      e.band.material.color.setHex(color);e.band.material.opacity=.85*strength;
      e.cap.material.color.copy(end.color).lerp(new T.Color(color),strength);
      e.cap.material.emissive.copy(end.emissive).lerp(new T.Color(color),strength*.78);
      e.cap.material.opacity=.26+.4*strength;
      tip.set(e.side*(half-.18),y-radius-.04,0).project(camera);
      const label=e.sign,sign=negative?'−':'+';
      if(label.textContent!==sign)label.textContent=sign;
      label.hidden=strength<.001||tip.z>1||tip.z< -1;
      label.style.opacity=Math.min(1,Math.sqrt(strength)*1.55);
      label.style.color=negative?'#71c4ff':'#ff9581';
      label.style.left=((tip.x+1)*w/2)+'px';label.style.top=((1-tip.y)*h/2+19)+'px';
    }
  }
  const count=196,marker=.064;
  let resetId=wireDrive.reset;
  let transport=wireTransport(count);
  const tracerAPI={...api,add:(_,mesh,mx,my,mz)=>{
    optics(mesh);
    mesh.userData.passThrough=true;
    return add('electrons',mesh,mx,my,mz);
  }};
  const electrons=carrierRenderer(tracerAPI,{atoms:[],bonds:[],holes:[]},
    {radius:marker,capacity:count,extent:[half,1,1]});
  const drawLabels=wireLabels(T,plateX,y,plateR);
  const center=new T.Vector3();
  return {
    advance(dt){transport.advance(dt,wireDrive);},
    present(camera,state,view,active){
      electrons.begin(camera,state,active);
      if(resetId!==wireDrive.reset){transport=wireTransport(count);resetId=wireDrive.reset;}
      const s=transport.polarization;
      for(const p of transport.points){
        center.set(inducedPosition(p.x,s),y+p.y,p.z);
        electrons.mobile(center);
      }
      electrons.end();
      drawLabels(camera,wireDrive.mV);charge(camera,s);
    }
  };
}
createViewer({
  title:'Free Electrons in Copper',subtitle:'',orbitOnly:true,animation:true,cut:0,baseLayer:'copper',
  width:14.5,depth:2,base:-1.17,top:1,gridStep:.5,maxZoom:9,
  home:{az:.30,el:.39,lens:.84,zoom:1.07,focusX:.15},
  layers:[['copper','Copper','#ed8954'],['electrons','Electrons','#409eff']],
  controls:wireControls,build:wireScene
});
