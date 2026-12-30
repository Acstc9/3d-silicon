'use strict';
// Text is drawn on the model. Only the glyphs are re-painted on a bias change.
function faceText(api,layer,x,y,z,w,h,order=6){
  const {T}=api;
  const height=144,width=Math.round(height*w/h);
  const map=api.texture(width,height,()=>{});
  const mat=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false});
  const mesh=api.add(layer,new T.Mesh(new T.PlaneGeometry(w,h),mat),x,y,z);
  mesh.renderOrder=order;
  mesh.userData.passThrough=true;
  const c=map.image.getContext('2d');
  c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
  let last;
  function set(value,draw){
    if(last===value)return;
    last=value;c.clearRect(0,0,width,height);
    draw((str,f,at,ink,outline,thickness=5)=>{
      c.font='600 '+Math.round(f*height)+'px "Helvetica Neue",Arial,sans-serif';
      c.strokeStyle=outline;c.fillStyle=ink;c.lineWidth=thickness;
      c.strokeText(str,width/2,height*at,.95*width);
      c.fillText(str,width/2,height*at,.95*width);
    });
    map.needsUpdate=true;
  }
  return {mesh,set};
}

// Voltages are node potentials in the model's reference frame. Round only
// for display. Keep the sign of negative readings, including millivolts.
function terminalReading(volts,decimals=2,estimated=false){
  if(!Number.isFinite(volts))return '';
  const digits=volts.toFixed(decimals);
  const value=Number(digits)===0?(0).toFixed(decimals):digits.replace('-','−');
  return (estimated&&Number(digits)!==0?'≈':'')+value+' V';
}

// One bank per cut, in the same group as the conductors. The viewer
// selects the exposed end or upper face. Top keeps its layout-only marks.
function metalTerminals(api,front,decimals=2){
  const faces=[];
  // A rear bridge and a strip at the section can project to one continuous
  // rectangle in Front. Separate their depths without altering the layout.
  const rear=api.groups.metal.children.filter(mesh=>mesh.userData.recessed);
  const shaded=rear.length?api.paint('Recessed Al',0x00a3b4,.49,.162,.64,.92,.047):null;
  function face(name,x,y,z,width,where='top',height=.85,options={}){
    if(height<.14||width<.18)return;
    const label=faceText(api,'metal',x,y,z,width-.028,height);
    const mesh=label.mesh;
    mesh.userData.label=where;
    mesh.userData.terminal=name;
    if(where==='top')mesh.rotation.x=-Math.PI/2;
    const thin=height<.62;
    const inline=thin&&width>=height*4.25;
    faces.push({label,name,options,thin,inline});
    return mesh;
  }
  // Axis-aligned Metal 1 bar. Build only where metal survives the cut.
  function block(name,x,width,bottom,top,back,end,options={}){
    const stop=Math.min(front,end);
    if(stop-back<=.025)return;
    const h=top-bottom;
    face(name,x,(bottom+top)/2,stop+.009,width,'end',h-.018,{...options,orbitX:x});
    const length=Math.min(.94,stop-back-.02);
    face(name,x,top+.012,(back+stop)/2,Math.min(width,1.70),'top',length,options);
  }
  function update(values,view){
    for(const mesh of rear)mesh.material=view==='front'?shaded:api.materials.metal;
    const enabled=api.groups.labels?.visible!==false;
    for(const {label,name,options,thin,inline} of faces){
      const mesh=label.mesh;
      if(!mesh.visible)continue;
      if(mesh.userData.label==='end'&&options.frontX!=null)mesh.position.x=view==='front'?options.frontX:options.orbitX;
      const value=values[name];
      if(!enabled||!Number.isFinite(value)){mesh.visible=false;continue;}
      const text=terminalReading(value,options.digits??decimals,options.estimated);
      label.set(text,draw=>{
        const paint=(s,size,at)=>draw(s,size,at,'#fff','rgba(1,43,73,.64)',thin?7:5);
        if(inline)paint(name+'  '+text,.64,.54);
        else if(thin){
          paint(name,.49,.26);paint(text,.445,.765);
        }else{
          paint(name,.41,.32);paint(text,.275,.755);
        }
      });
    }
  }
  return {face,block,update};
}
