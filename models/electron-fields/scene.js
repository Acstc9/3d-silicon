'use strict';
const electronLab={kind:'rest',time:0,count:1,eStyle:'fog',bStyle:'fog'};
const getFieldControl=id=>document.getElementById(id);
let clockUI,probe;
function motionControls({panel,setPlaying,redraw,reduced}){
  const s=electronLab,$=getFieldControl,btn=$('play'),vel=$('velocity');
  const pause=()=>setPlaying(false);
  const show=editableRange($('clock'),$('timeValue'),{unit:'ps',digits:1,hold:pause,
    commit:t=>{s.time=t;show(t);redraw();}});
  function refresh(){
    show(s.time);
    const value=Math.abs(prescribedMotion(s.kind,s.time*1e-12).v)/lightSpeed;
    vel.textContent=value>.0001?'←  '+value.toFixed(2)+' c':'0';
    if(s.time>=runPS&&btn.classList.contains('still'))btn.querySelector('span').textContent='Replay';
    else if(btn.classList.contains('still'))btn.querySelector('span').textContent='Play';
  }
  function update(){
    for(const b of panel.querySelectorAll('[data-kind]'))b.setAttribute('aria-pressed',b.dataset.kind===s.kind);
    for(const b of panel.querySelectorAll('[data-n]'))b.setAttribute('aria-pressed',+b.dataset.n===s.count);
    for(const b of panel.querySelectorAll('[data-e]')){
      b.setAttribute('aria-pressed',b.dataset.e===s.eStyle);b.disabled=!$('showE').checked;
    }
    for(const b of panel.querySelectorAll('[data-b]')){
      b.setAttribute('aria-pressed',b.dataset.b===s.bStyle);b.disabled=!$('showB').checked;
    }
    probe.followLabel=s.count===1?'Follow electron':'Follow middle';
    const rest=s.kind==='rest';
    btn.disabled=rest;panel.classList.toggle('rest',rest);
    $('clock').disabled=rest;$('timeValue').disabled=rest;
    panel.querySelector('.timing>span').textContent=rest?'At rest':'Motion';
    refresh();if(ready)redraw();
  }
  for(const b of panel.querySelectorAll('[data-kind]'))b.onclick=()=>{
    pause();s.kind=b.dataset.kind;s.time=0;update();
    if(s.kind!=='rest'&&!reduced.matches)setPlaying(true);
  };
  for(const b of panel.querySelectorAll('[data-n]'))b.onclick=()=>{s.count=+b.dataset.n;update();};
  for(const b of panel.querySelectorAll('[data-e]'))b.onclick=()=>{s.eStyle=b.dataset.e;update();};
  for(const b of panel.querySelectorAll('[data-b]'))b.onclick=()=>{s.bStyle=b.dataset.b;update();};
  probe=xyzProbe({host:$('probeSection'),redraw,unit:'mm',range:labProbeRange,home:labProbeHome,followLabel:'Follow electron'});
  $('showPath').onchange=()=>redraw();
  $('rewind').onclick=()=>{pause();s.time=0;refresh();redraw();};
  $('showE').onchange=$('showB').onchange=()=>{
    probe.available($('showE').checked||$('showB').checked);update();
  };
  function reset(){
    btn.disabled=false;pause();Object.assign(s,{kind:'rest',count:1,time:0,eStyle:'fog',bStyle:'fog'});
    $('rate').value='1';$('rate').oninput();
    $('showPath').checked=$('showE').checked=$('showB').checked=true;
    probe.available(true);probe.enabled=true;probe.following=false;probe.reset();
    update();
  }
  let ready=false;
  clockUI={refresh,pause};reset();ready=true;
  return {reset};
}

function fieldReading(frame,x,y,z,showE,showB){
  const fields=sampleFields(frame,x,y,z);
  const nearest=frame.positions.reduce((a,b)=>Math.abs(x-a)<=Math.abs(x-b)?a:b);
  const distance=Math.hypot(x-nearest,y,z);
  const row=(symbol,f,multiplier,unit,cutoff,color)=>({
    symbol,color,vector:f,text:f?formatProbe(f.m*multiplier)+' '+unit:'—',
    length:f?Math.min(1.32,Math.max(.1,distance-.25),.40+.25*Math.log1p(f.m/cutoff)):0
  });
  const E=showE?row('E',fields?.E,1e3,'mV/m',fieldCutoff,'#ffda86'):null;
  const B=showB?row('B',fields?.B,1e12,'pT',bCutoff,'#64ffe1'):null;
  return {...(E||B),secondary:E&&B,origin:[nearest,0,0],
    extra:frame.positions.length===1?distance.toFixed(2)+' mm':''};
}

function buildFields(api){
  const {T}=api,$=getFieldControl,s=electronLab;
  // Keep the charge markers legible over the background lines. The probe
  // and its highlighted field line remain above the ordinary field samples.
  function addCharge(_,m,x,y,z){
    if(m.isInstancedMesh&&m.material.isMeshPhysicalMaterial){
      m.material.transparent=true;m.renderOrder=4.5;
    }
    return api.add('electrons',m,x,y,z);
  }
  const carriers=carrierRenderer({...api,add:addCharge},
    {atoms:[],bonds:[],holes:[]},{capacity:5,radius:.244,extent:[6,4,4]});
  const pos=new T.Vector3(),layer='electrons',windowBox=labWindow;
  fieldWindowFrame(api,{layer,windowBox});
  const gold=fieldLineLayer(api,{layer,windowBox,color:[1,.79,.37],width:4.7,capacity:34000});
  const mint=fieldLineLayer(api,{layer,windowBox,color:[.17,.98,.84],width:5.0});
  const selected=fieldLineLayer(api,{layer,windowBox,color:[.53,1,.91],width:6.4,order:5,capacity:260,tips:4});
  const path=fieldLineLayer(api,{layer,windowBox,color:[.29,.66,1],width:4.5,order:4,capacity:32,tips:1});
  const hx=windowBox.halfSize[0];
  const axisPath=new T.BufferGeometry().setFromPoints([new T.Vector3(-hx,0,0),new T.Vector3(hx,0,0)]);
  const axis=api.add(layer,new T.Line(axisPath,new T.LineDashedMaterial({
    color:0xe1e6ee,dashSize:.115,gapSize:.09,transparent:true,opacity:.32,depthWrite:false,toneMapped:false
  })),0,0,0);
  axis.computeLineDistances();axis.renderOrder=4;axis.userData.passThrough=true;axis.raycast=()=>{};
  const {points,bPoints}=fixedSamples();
  const volume=electricFieldVolume(api,{layer,windowBox,cutoff:fieldCutoff,magneticCutoff:bCutoff,
    capacity:points.length+bPoints.length,axial:true,scale:1.1});
  const probeView=probe.bind(api,layer);
  let prev='';
  return {
    advance(dt){
      if(s.kind==='rest'){clockUI.pause();return;}
      if(s.time>=runPS)s.time=0;
      s.time=Math.min(runPS,s.time+8*dt);
      if(s.time>=runPS)clockUI.pause();
    },
    present(camera,state,view,active){
      camera.updateMatrixWorld();
      const E=$('showE').checked,B=$('showB').checked,moving=s.kind!=='rest';
      const eFog=E&&s.eStyle==='fog',bFog=B&&s.bStyle==='fog'&&moving;
      const rings=B&&moving&&!bFog;
      const snapshot=fieldSnapshot(s.kind,s.count,s.time);
      const avoid=probeView(camera,(x,y,z)=>fieldReading(snapshot,x,y,z,E,B),[snapshot.x,0,0]);
      if(prev!==s.time){prev=s.time;clockUI.refresh();}
      if(eFog||bFog){
        volume(camera,{...slicePlan(s.kind,s.count,s.time),points,bPoints,avoid,
          electric:eFog,magnetic:bFog,sample:(x,y,z)=>sampleElectric(snapshot,x,y,z),
          sampleB:(x,y,z)=>sampleMagnetic(snapshot,x,y,z)});
      }else volume(camera,{visible:false});
      axis.visible=moving&&($('showPath').checked||rings);
      path({visible:moving&&$('showPath').checked,key:[s.kind,s.count,s.time].join('/'),draw:pen=>{
        for(const [a,b] of travelledPath(s.kind,snapshot)){
          pen.start();
          pen.point(a,0,0,-1,0,0,.96);
          pen.point(b,0,0,-1,0,0,.64);
        }
      }});
      const key=[s.kind,s.count,s.kind==='ramp'?s.time:0].join('/');
      const common={avoid,key,originX:snapshot.x};
      gold({...common,visible:E&&!eFog,draw:pen=>electricPaths(snapshot,pen)});
      mint({...common,visible:rings,draw:pen=>magneticPaths(snapshot,s.kind,s.time,pen)});
      const loop=rings&&probe.enabled?probeCircle(snapshot,probe.position,probe.following):null;
      selected({avoid,visible:!!loop,key:loop&&[loop.x,loop.r,loop.phase,loop.sign].join('/'),
        draw:pen=>pen.ring(loop,.98,256,3,.185,Math.PI/3)});
      carriers.begin(camera,state,active);
      for(const x of snapshot.positions)carriers.mobile(pos.set(x,0,0),s.count===1?1:.81);
      carriers.end();
    }
  };
}
createViewer({title:'How Charges Generate Fields',subtitle:'',animation:true,orbitOnly:true,cut:0,
  width:13.2,depth:9.1,base:-4.57,top:4.57,gridStep:1,
  layers:[['electrons','Electrons','#469cff']],baseLayer:'electrons',
  home:{az:.46,el:.235,lens:.6,zoom:innerWidth<=760?1.02:1.075,focusY:-.08},
  controls:motionControls,build:buildFields,pick:ray=>probe.pick(ray)});
