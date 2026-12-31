'use strict';
// Small single-panel experiments. Controls keep one physical state while the
// viewer owns its clock and camera. Time inputs alone pause on scrub.
function experimentInputs(api,initial,change=()=>{}){
  const s={...initial},root=api.panel.querySelector('[data-lab]');
  const show={},el=id=>document.getElementById(id);
  const put=(id,v)=>{const node=el(id);if(node&&node.textContent!==v)node.textContent=v;};
  function sync(){
    for(const [key,fn] of Object.entries(show))fn(s[key]);
    for(const b of root.querySelectorAll('[data-pick]'))b.setAttribute('aria-pressed',String(String(s[b.dataset.pick])===b.dataset.value));
    for(const c of root.querySelectorAll('input[type=checkbox]'))c.checked=s[c.id];
  }
  function set(k,v){
    s[k]=v;
    change(k,s,api);
    sync();api.redraw();
  }
  for(const range of root.querySelectorAll('input[type=range]')){
    const key=range.id;
    const update=editableRange(range,el(key+'Text'),{unit:range.dataset.unit,digits:+range.dataset.digits,
      commit:v=>set(key,v),hold:()=>{if(range.hasAttribute('data-scrub'))api.setPlaying(false);}});
    const presets=root.querySelectorAll('[data-pick="'+key+'"]');
    show[key]=value=>{
      update(value);
      for(const b of presets){
        const v=String(Number(b.dataset.value)===value);
        if(b.getAttribute('aria-pressed')!==v)b.setAttribute('aria-pressed',v);
      }
    };
  }
  for(const b of root.querySelectorAll('[data-pick]')){
    const k=b.dataset.pick;
    b.onclick=()=>set(k,typeof s[k]==='number'?Number(b.dataset.value):b.dataset.value);
  }
  for(const c of root.querySelectorAll('input[type=checkbox]'))c.onchange=()=>set(c.id,c.checked);
  api.panel.querySelector('#playback .timing>span').textContent='Playback';
  sync();
  return {s,show,el,put,set,sync,setPlaying:api.setPlaying,
    reset(){Object.assign(s,initial);el('rate').value='1';el('rate').oninput();
      change('reset',s,api);sync();api.setPlaying(!api.reduced.matches);}};
}

// 3D arrows, moving markers and crisp labels anchored to world coordinates.
// Vector arguments are display lengths, signed in the scene's coordinates.
function experimentMarks(api,layer){
  const {T}=api,up=new T.Vector3(0,1,0),d=new T.Vector3(),p=new T.Vector3();
  const flat=color=>new T.MeshBasicMaterial({color,toneMapped:false});
  function place(geometry,material,x=0,y=0,z=0){
    const mesh=api.add(layer,new T.Mesh(geometry,material),x,y,z);
    mesh.userData.passThrough=true;return mesh;
  }
  function bead(radius,sign=-1){
    const color=sign<0?0x2390ff:0xff413c;
    const m=api.paint('tracer-'+sign,color,.24,.11,1,.6,.04);
    m.emissive.setHex(sign<0?0x0144b7:0xb90804);
    m.userData.baseGlow.copy(m.emissive);
    const node=place(new T.SphereGeometry(radius,36,24),m);
    const tex=api.texture(96,96,c=>{
      const g=c.createRadialGradient(48,48,0,48,48,48);
      g.addColorStop(0,'#fff');g.addColorStop(.36,'#ffffff55');g.addColorStop(1,'#ffffff00');
      c.fillStyle=g;c.fillRect(0,0,96,96);
    });
    const halo=new T.Sprite(new T.SpriteMaterial({map:tex,color,depthWrite:false,transparent:true,opacity:.48,
      blending:T.AdditiveBlending,toneMapped:false}));
    halo.scale.setScalar(radius*5);node.add(halo);return node;
  }
  function arrow(color,r=.034){
    const mat=flat(color),shaft=place(new T.CylinderGeometry(r,r,1,14),mat),
      tip=place(new T.ConeGeometry(2.8*r,1,22),mat);
    return (x,y,z,dx,dy,dz)=>{
      const len=d.set(dx,dy,dz).length();
      shaft.visible=tip.visible=len>1e-5;
      if(!tip.visible)return;
      d.normalize();const head=Math.min(.52*len,6.8*r),k=Math.min(1,len/(7*r));
      shaft.scale.set(k,len-head,k);tip.scale.set(k,head,k);
      shaft.position.set(x,y,z).addScaledVector(d,(len-head)/2);
      tip.position.set(x,y,z).addScaledVector(d,len-head*.5);
      tip.quaternion.setFromUnitVectors(up,d);shaft.quaternion.copy(tip.quaternion);
    };
  }
  function label(color,size=14){
    // Position in device CSS pixels. Keep type upright while orbiting.
    const stage=document.getElementById('stage'),e=document.createElement('span');
    e.style.cssText='position:absolute;pointer-events:none;transform:translate(-50%,-50%);z-index:1;white-space:nowrap;color:'+color+
      ';font:600 '+size+'px -apple-system,BlinkMacSystemFont,Arial,sans-serif;letter-spacing:-.15px;text-shadow:0 1px 5px #000,0 0 4px #09090b,0 0 2px #000';
    stage.style.isolation='isolate';stage.append(e);
    return (camera,x,y,z,text,oy=0)=>{
      p.set(x,y,z).project(camera);
      e.hidden=!text||Math.abs(p.x)>1||Math.abs(p.y)>1||Math.abs(p.z)>1||!api.groups[layer].visible;
      if(e.hidden)return;
      e.style.left=(1+p.x)*stage.clientWidth/2+'px';
      e.style.top=((1-p.y)*stage.clientHeight/2+oy)+'px';
      if(e.textContent!==text)e.textContent=text;
    };
  }
  return {place,bead,arrow,flat,label};
}
function signedReading(value,digits=2){
  const v=Number(value.toFixed(digits));
  return (v>0?'+':'')+v.toFixed(digits).replace('-','−');
}
