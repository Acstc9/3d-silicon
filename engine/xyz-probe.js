'use strict';
// One coordinate unit equals one scene unit. Range can be shared or specified per axis.
function xyzCoordinates({home=[0,0,0],range=[-6,6,.01]}={}){
  const scales=home.map((h,i)=>{
    const [min,max,step]=Array.isArray(range[0])?range[i]:range;
    if(![h,min,max,step].every(Number.isFinite)||min>=max||step<=0||h<min||h>max)
      throw RangeError('Invalid probe bounds or initial position');
    const onGrid=v=>Math.abs((v-min)/step-Math.round((v-min)/step))<1e-7;
    const zero=Math.max(min,Math.min(max,0));
    if(![max,h,zero].every(onGrid))throw RangeError('Align the probe limits, zero and initial position with the step');
    const precision=v=>{
      const [frac,exp]=String(v).split('e');
      return Math.max(0,(frac.split('.')[1]?.length||0)-Number(exp||0));
    };
    const digits=Math.max(precision(step),precision(min));
    return {min,max,step,digits,zero};
  });
  if(scales.length!==3)throw RangeError('Expected X, Y and Z');
  const start=home.slice(),values=start.slice();
  function snap(i,value){
    const {min,max,step,digits}=scales[i];
    if(!Number.isFinite(value))throw RangeError('Expected a finite coordinate');
    const bounded=Math.min(max,Math.max(min,value));
    return Number((min+Math.round((bounded-min)/step)*step).toFixed(digits))||0;
  }
  function set(i,v){values[i]=snap(i,v);}
  function reset(i){
    if(i===undefined)values.splice(0,3,...start);
    else set(i,scales[i].zero);
  }
  // Move the origin without rounding its motion or changing the displayed offsets.
  function world(origin){return values.map((v,i)=>v+origin[i]);}
  function fromWorld(point,origin){point.forEach((v,i)=>set(i,v-origin[i]));}
  return {scales,snap,set,reset,world,fromWorld,get position(){return values.slice();}};
}

// Mount once in controls(). Call bind() from build(), including after a scene rebuild.
function xyzProbe({host,redraw,home,range,unit='mm',scale=1,label='Probe',followLabel=''}){
  if(!host||!host.id||typeof redraw!=='function'||!Number.isFinite(scale)||scale<=0)
    throw Error('Provide a named host, redraw function and positive marker scale');
  const position=xyzCoordinates({home:typeof home==='function'?home():home,range});
  const panel=host.closest('#panel')||document.getElementById('panel');
  const pin=document.createElement('button');
  pin.className='xyz-pin';pin.type='button';pin.hidden=true;
  pin.title='Drag the ring in the view plane or use the X, Y and Z sliders.';
  pin.setAttribute('aria-label',label+' marker');
  pin.innerHTML='<i></i><span><b><em></em><strong></strong></b><small></small></span>';
  document.body.insertBefore(pin,panel);
  const detail=pin.querySelector('small'),first=pin.querySelector('b'),second=first.cloneNode(true);
  first.after(second);second.hidden=true;
  const rows=[first,second].map(el=>({el,symbol:el.querySelector('em'),value:el.querySelector('strong')}));
  host.classList.add('xyz-probe');
  host.setAttribute('aria-label',label+' position');
  host.innerHTML=`<div class="xyz-head">
    <label><input type="checkbox" checked><span></span></label><output hidden></output>
    <button type="button" aria-label="Reset probe position" title="Reset probe position">
      <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.5v4m0 9v4M1.5 10h4m9 0h4"/><circle cx="10" cy="10" r="6.7"/><circle cx="10" cy="10" r="1.7"/></svg>
    </button></div>`;
  host.querySelector('label span').textContent=label;
  const toggle=host.querySelector('input'),fallback=host.querySelector('output'),all=host.querySelector('button');
  let follow;
  const enabled=()=>toggle.checked&&!toggle.disabled;
  if(followLabel){
    const wrapper=document.createElement('label');
    wrapper.className='xyz-follow';
    follow=document.createElement('input');follow.type='checkbox';
    wrapper.append(follow,document.createTextNode(followLabel));
    toggle.closest('label').after(wrapper);
    follow.onchange=()=>invalidate();
  }
  const inputs=[],locked=[all],colors=[[.96,.81,.53],[.54,.88,.79],[.58,.76,.98]];
  // controls() runs before the viewer has initialized the frame scheduler.
  let active=-1,clearAxis,drag,moveByKey,pick;
  const invalidate=()=>{if(pick)redraw();};
  function sync(axis=-1){
    active=axis;
    clearTimeout(clearAxis);
    if(axis>=0)clearAxis=setTimeout(()=>{active=-1;invalidate();},800);
    position.position.forEach((v,i)=>inputs[i](v));
    invalidate();
  }
  function reset(i){
    if(i===undefined&&typeof home==='function')position.fromWorld(home(),[0,0,0]);
    else position.reset(i);
    sync(i);
  }
  all.onclick=()=>reset();
  for(const [i,key] of ['X','Y','Z'].entries()){
    const row=document.createElement('div'),axis=position.scales[i];
    row.className='xyz-row';row.dataset.axis=key;
    row.innerHTML=`<label>${key}</label><input type="range">
      <span class="reading"><input type="text" inputmode="decimal" autocomplete="off"><span></span></span>
      <button type="button"><svg viewBox="0 0 20 20" aria-hidden="true">
        <path d="M3.8 4v4.8h4.8 M4 8.4a6.4 6.4 0 1 1 .9 5.2"/></svg></button>`;
    const [slider,editor]=row.querySelectorAll('input'),button=row.querySelector('button');
    slider.id=host.id+key;
    row.querySelector('label').htmlFor=slider.id;
    slider.setAttribute('aria-label',label+' '+key);
    Object.assign(slider,{min:axis.min,max:axis.max,step:axis.step});
    slider.style.setProperty('--zero',(axis.zero-axis.min)*100/(axis.max-axis.min)+'%');
    editor.setAttribute('aria-label',label+' '+key+' in '+unit);
    row.querySelector('.reading span').textContent=unit;
    const what='Reset '+key+' to '+axis.zero+' '+unit;
    button.title=what;button.setAttribute('aria-label',what);
    button.onclick=slider.ondblclick=()=>reset(i);
    slider.title='Drag along '+key+'. Double-click to reset.';
    slider.addEventListener('pointerdown',()=>sync(i));
    locked.push(button,slider,editor);
    inputs.push(editableRange(slider,editor,{unit,digits:axis.digits,
      commit:v=>{position.set(i,v);sync(i);}}));
    host.appendChild(row);
  }
  function available(on){
    toggle.disabled=!on;
    if(follow)follow.disabled=!enabled();
    host.classList.toggle('muted',!enabled());
    for(const el of locked)el.disabled=!enabled();
    if(!enabled()){pin.hidden=true;fallback.hidden=true;}
    invalidate();
  }
  toggle.onchange=()=>available(!toggle.disabled);
  let dx=0,dy=0;
  pin.onpointerdown=e=>{
    e.preventDefault();pin.focus({preventScroll:true});pin.setPointerCapture(e.pointerId);
    const rect=pin.getBoundingClientRect();
    dx=e.clientX-rect.left-rect.width/2;dy=e.clientY-rect.top-rect.height/2;
  };
  pin.onpointermove=e=>{
    if(pin.hasPointerCapture(e.pointerId))drag?.(e.clientX-dx,e.clientY-dy);
  };
  pin.onkeydown=e=>{
    const delta={ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowDown:[0,-1],ArrowUp:[0,1]}[e.key];
    if(delta){e.preventDefault();moveByKey?.(delta,e.shiftKey?25:5);}
    if(e.key==='Home'){e.preventDefault();reset();}
  };
  function bind(api,layer){
    const {T}=api;
    const probe=new T.Vector3(),normal=new T.Vector3(),plane=new T.Plane();
    const caster=new T.Raycaster(),mark=new T.Vector3(),dir=new T.Vector3(),screen=new T.Vector3();
    const up=new T.Vector3(0,1,0);
    let anchor=[0,0,0];
    const markers=[];
    function makeMarker(){
      const line=new T.Mesh(new T.CylinderGeometry(.011*scale,.011*scale,1,10).translate(0,.5,0),
        new T.MeshBasicMaterial());
      const cone=new T.Mesh(new T.ConeGeometry(1,1,16),new T.MeshBasicMaterial());
      for(const arc of [line,cone]){
        api.add(layer,arc,0,0,0);arc.visible=false;
        arc.userData.passThrough=true;arc.material.toneMapped=false;arc.material.depthTest=false;
        arc.material.transparent=true;arc.material.depthWrite=false;arc.material.opacity=.98;arc.renderOrder=8;
      }
      return {line,cone};
    }
    // A single fading axis indicates the direction of the slider in use.
    const axisInk=new T.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,
      uniforms:{tint:{value:new T.Vector3()}},
      vertexShader:`varying float offset;
        void main(){offset=position.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`uniform vec3 tint;varying float offset;
        void main(){float a=(1.-smoothstep(.25,2.45,abs(offset)))*smoothstep(.085,.175,abs(offset));
        gl_FragColor=vec4(tint,a*.68);}`});
    const segment=new T.BufferGeometry().setFromPoints([new T.Vector3(-2.45,0,0),new T.Vector3(2.45,0,0)]);
    const guide=api.add(layer,new T.Line(segment,axisInk),0,0,0);
    guide.scale.setScalar(scale);
    guide.renderOrder=7;guide.userData.passThrough=true;guide.visible=false;

    let cam;
    function moveTo(point){
      position.fromWorld(point.toArray(),anchor);sync();
    }
    pick=ray=>{
      if(!enabled()||!cam)return;
      probe.fromArray(position.world(anchor));
      cam.getWorldDirection(normal);plane.setFromNormalAndCoplanarPoint(normal,probe);
      if(ray.intersectPlane(plane,mark))moveTo(mark);
    };
    drag=(x,y)=>{
      if(!cam)return;
      caster.setFromCamera({x:2*x/innerWidth-1,y:1-2*y/innerHeight},cam);
      pick(caster.ray);
    };
    moveByKey=(delta,n)=>{
      if(!cam)return;
      const step=Math.min(...position.scales.map(a=>a.step));
      mark.set(...delta,0).applyQuaternion(cam.quaternion).multiplyScalar(step*n);
      moveTo(mark.add(probe.fromArray(position.world(anchor))));
    };
    return function present(camera,read,followOrigin=[0,0,0]){
      cam=camera;anchor=follow?.checked?followOrigin:[0,0,0];
      for(const a of markers)a.line.visible=a.cone.visible=false;
      guide.visible=false;fallback.hidden=true;
      if(!enabled()||api.groups?.[layer]?.visible===false){pin.hidden=true;return null;}
      const xyz=position.world(anchor);
      probe.fromArray(xyz);screen.copy(probe).project(camera);
      const x=(screen.x+1)*innerWidth*.5,y=(1-screen.y)*innerHeight*.5;
      const edge=panel.getBoundingClientRect(),need=innerWidth<=760?112:132;
      const underPanel=x>edge.left-4&&x<edge.right+4&&y<edge.bottom+8&&y>edge.top-8;
      const outside=Math.abs(screen.z)>1||x<12||y<12||x>innerWidth-12||y>innerHeight-12||underPanel;
      const result=read(...xyz)||{};
      const {extra='',origin,secondary}=result;
      const readings=secondary?[result,secondary]:[result];
      const dual=!!secondary;
      if(outside){
        fallback.textContent=readings.map(r=>((r.symbol||'')+' '+(r.text??'—')).trim()).join('   ');fallback.hidden=false;
        if(!pin.matches(':active')){pin.hidden=true;return null;}
      }
      pin.hidden=false;
      if(active>=0){
        guide.position.copy(probe);
        guide.rotation.set(0,active===2?Math.PI/2:0,active===1?Math.PI/2:0);
        axisInk.uniforms.tint.value.fromArray(colors[active]);guide.visible=true;
      }
      pin.style.transform='translate3d('+x+'px,'+y+'px,0)';
      const leftSpace=x-(y>edge.top-50&&y<edge.bottom+50?edge.right+6:0);
      const sourceX=origin?mark.fromArray(origin).project(camera).x:0;
      const flip=leftSpace>=need&&(screen.x<sourceX||innerWidth-x<need);
      const margin=dual?84:64;
      const below=y<margin||(x<edge.right+need&&y<edge.bottom+margin&&y>=edge.bottom);
      pin.classList.toggle('flip',flip);pin.classList.toggle('below',below);
      second.hidden=!dual;detail.textContent=extra;
      for(const [i,item] of readings.entries()){
        const {symbol='',text='—',vector,length=scale*.6,color}=item,row=rows[i];
        row.symbol.textContent=symbol;row.value.textContent=text;
        row.el.style.color=color||'';row.symbol.style.color=color||'';
        if(!vector||!(length>0)||!(dir.copy(vector).lengthSq()>0))continue;
        const {line,cone}=markers[i]??=makeMarker();
        dir.normalize();
        const head=Math.min(.17*scale,length*.44),radius=Math.min(.069*scale,length*.175);
        line.material.color.set(color||'#fff3cb');cone.material.color.copy(line.material.color);
        line.visible=cone.visible=true;
        line.position.copy(probe);line.scale.set(1,length-head,1);
        cone.position.copy(probe).addScaledVector(dir,length-head*.5);cone.scale.set(radius,head,radius);
        line.quaternion.setFromUnitVectors(up,dir);cone.quaternion.copy(line.quaternion);
      }
      return {x,y,flip,below,dual};
    };
  }
  sync();
  return {bind,available,reset,pick:ray=>pick?.(ray),
    get following(){return !!follow?.checked;},
    set following(on){if(follow){follow.checked=!!on;invalidate();}},
    set followLabel(text){if(follow)follow.nextSibling.textContent=text;},
    get enabled(){return enabled();},get position(){return position.position;},
    set enabled(on){toggle.checked=!!on;available(!toggle.disabled);}};
}
