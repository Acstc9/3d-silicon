'use strict';
const lab={...startingShot},byId=id=>document.getElementById(id);
let tracks=launches(lab),flightUI;
function fieldControls({panel,setPlaying,redraw,reduced}){
  const s=lab,$=byId,play=$('play'),pause=()=>setPlaying(false),show={};
  const isPaused=()=>play.classList.contains('still');
  const knobs={ey:['V/m',0],bz:['mT',1],vx:['km/s',0],vy:['km/s',0],vz:['km/s',0],time:['ns',2]};
  const flags=['drawField','velocity','electricForce','magneticForce','force','path'];
  const rewind=()=>{pause();s.time=0;refresh();redraw();};
  panel.querySelector('.timing>span').textContent='Motion';
  panel.querySelector('label[for=rate]').textContent='Playback speed';
  function updateModel(){
    tracks=launches(s);
    $('u_time').max=tracks.end;
    s.time=Math.min(s.time,tracks.end);
  }
  for(const [key,[unit,digits]] of Object.entries(knobs)){
    show[key]=editableRange($('u_'+key),$('n_'+key),{unit,digits,hold:key==='time'?pause:()=>{},
      commit:value=>{s[key]=value;if(key!=='time')updateModel();show[key](value);refresh();redraw();}});
  }
  function refresh(){
    const empty=!tracks.shots.length;
    show.time(s.time);
    if(isPaused())play.querySelector('span').textContent=empty?'Play':s.time>=tracks.end?'Replay':'Play';
  }
  const buttons=(attr,fn)=>panel.querySelectorAll('[data-'+attr+']').forEach(fn);
  function sync(){
    const empty=s.charge==='none';
    for(const key of ['kind','charge','style'])buttons(key,b=>{
      b.setAttribute('aria-pressed',b.dataset[key]===s[key==='style'?'view':key]);
      if(key==='style')b.disabled=!s.drawField;
    });
    $('eyRow').hidden=s.kind==='magnetic';$('bzRow').hidden=s.kind==='electric';
    for(const id of ['rewind','u_time','n_time','play'])$(id).disabled=empty;
    for(const key of flags)$('u_'+key).checked=s[key];
    for(const key of Object.keys(knobs))show[key](s[key]);
    refresh();
  }
  buttons('kind',b=>b.onclick=()=>{
    if(s.kind===b.dataset.kind)return;
    s.kind=b.dataset.kind;updateModel();sync();redraw();
  });
  buttons('charge',b=>b.onclick=()=>{
    const empty=s.charge==='none';
    if(b.dataset.charge==='none'){pause();s.time=0;}
    s.charge=b.dataset.charge;updateModel();sync();
    if(empty&&s.charge!=='none'&&!reduced.matches)setPlaying(true);
    redraw();
  });
  buttons('style',b=>b.onclick=()=>{s.view=b.dataset.style;sync();redraw();});
  buttons('zero',b=>b.onclick=()=>{s[b.dataset.zero]=0;updateModel();sync();redraw();});
  for(const key of flags)$('u_'+key).onchange=()=>{s[key]=$('u_'+key).checked;sync();redraw();};
  $('rewind').onclick=rewind;
  function reset(){
    play.disabled=false;pause();Object.assign(s,startingShot);
    $('rate').value='1';$('rate').oninput();updateModel();sync();
  }
  const click=play.onclick;
  play.onclick=()=>{if(isPaused()&&s.time>=tracks.end)s.time=0;click();refresh();};
  flightUI={pause,refresh};reset();
  return {reset};
}

// A uniform field can face the viewer everywhere. Keep the direction
// legible end-on by crossfading each arrow into a dot or cross in a circle.
function uniformDirections(api){
  const {T}=api,capacity=96;
  const profile=[[0,-.5],[.023,-.5],[.029,-.49],[.029,.14],[.105,.14],[.105,.165],[.009,.493],[0,.50]];
  const arrow=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),18);
  const head=new T.ConeGeometry(.275,1,22);
  function batch(g,endOn){
    const info=new T.InstancedBufferAttribute(new Float32Array(3*capacity),3);
    g.setAttribute('ink',info);
    const material=new T.ShaderMaterial({toneMapped:false,depthWrite:false,transparent:true,
      vertexShader:`attribute vec3 ink;varying vec3 mark;varying vec3 n;varying vec2 st;
        void main(){
          mark=ink;st=uv*2.-1.;
          n=normalize(normalMatrix*mat3(instanceMatrix)*normal);
          gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
        }`,
      fragmentShader:`varying vec3 mark;varying vec3 n;varying vec2 st;
        void main(){
          vec3 normalView=normalize(n),sun=normalize(vec3(-.45,.68,.73));
          float k=.5+.5*dot(normalView,sun);
          vec3 color=mix(vec3(.86,.48,.10),vec3(1.,.87,.45),k);
          color=mix(color,mix(vec3(.04,.64,.54),vec3(.34,1.,.88),k),mark.y);
          float opacity=mark.x;
          ${endOn?`
            float r=length(st),aa=max(.015,fwidth(r)*.65);
            float ring=1.-smoothstep(.064-aa,.064+aa,abs(r-.81));
            float symbol=mark.z>0.?1.-smoothstep(.19-aa,.19+aa,r):
              (1.-smoothstep(.088-aa,.088+aa,abs(abs(st.x)-abs(st.y))))*(1.-smoothstep(.47-aa,.47+aa,r));
            opacity*=max(ring,symbol);
          `:`
            color+=.27*pow(max(0.,dot(normalView,normalize(vec3(-.34,.41,1.)))),13.);
          `}
          gl_FragColor=vec4(color,opacity);
        }`});
    material.extensions.derivatives=true;
    const m=api.add('field',new T.InstancedMesh(g,material,capacity),0,0,0);
    m.frustumCulled=false;m.userData.passThrough=true;m.renderOrder=3;m.count=0;
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    return {begin(){m.count=0;},end(){m.visible=m.count>0;info.needsUpdate=m.instanceMatrix.needsUpdate=true;},
      put(matrix,opacity,mag,sign){const i=m.count++;m.setMatrixAt(i,matrix);info.setXYZ(i,opacity,mag?1:0,sign);}};
  }
  const full=batch(arrow,false),tip=batch(head,false),end=batch(new T.PlaneGeometry(1,1),true);
  const up=new T.Vector3(0,1,0),q=new T.Quaternion(),mat=new T.Matrix4(),pos=new T.Vector3();
  const dir=new T.Vector3(),sight=new T.Vector3(),ndc=new T.Vector3(),size=new T.Vector3();
  const smooth=T.MathUtils.smoothstep;
  return (camera,{e,b,points,bPoints,avoid,scale,fog})=>{
    full.begin();tip.begin();end.begin();
    const used=[],w=innerWidth,h=innerHeight;
    const px=h*camera.projectionMatrix.elements[5]/(2*(camera.isOrthographicCamera?1:camera.position.length()));
    function place(p,mag,strength){
      const sign=Math.sign(strength);
      pos.fromArray(p);dir.set(0,mag?0:sign,mag?sign:0);
      sight.copy(camera.position).sub(pos);
      const depth=camera.position.length()-sight.length();
      const toward=sight.normalize().dot(dir),transverse=Math.sqrt(Math.max(0,1-toward*toward));
      const side=smooth(transverse,.185,.32);
      ndc.copy(pos).project(camera);
      const x=ndc.x*w/2,y=ndc.y*h/2;
      let gain=(e&&b ? .84:1)*(.62+.36*smooth(depth,-4,3))*
        Math.min(1,.92*Math.pow(Math.abs(strength)/(mag?2:200),.19));
      for(const c of avoid)
        gain*=smooth(Math.hypot(x-c.x,y-c.y),.48*px*scale,.98*px*scale);
      const gap=Math.max(12,px*scale*(fog ? .54:.29));
      for(const c of used)gain*=smooth(Math.hypot(x-c.x,y-c.y),.56*gap,gap);
      if(gain<.035)return;
      if(gain>.24)used.push({x,y});
      if(side>.001){
        const extent=(fog ? .61:.235)*scale;
        const stretch=Math.min(1.95,1/Math.max(.1,transverse));
        q.setFromUnitVectors(up,dir);size.set(extent,extent*stretch,extent);
        (fog?full:tip).put(mat.compose(pos,q,size),gain*side,mag,toward);
      }
      if(side<.999){
        size.setScalar(.305*scale);
        end.put(mat.compose(pos,camera.quaternion,size),gain*(1-side),mag,toward);
      }
    }
    for(let i=0;i<Math.max(points.length,bPoints.length);i++){
      if(e&&points[i])place(points[i],false,e);
      if(b&&bPoints[i])place(bPoints[i],true,b);
    }
    full.end();tip.end();end.end();
  };
}

function fieldBackground(api){
  // Sample a rectangular viewing window without stretching the coordinates.
  // At 42 cells across X, exactly 30 cells span the original Y and Z extents.
  const resolution=42,windowGrid=electricFieldGrid({resolution,level:v=>v/255});
  const on={x:1,y:0,z:0};
  windowGrid.fill((x,y,z)=>insideWindow(y,z)?on:null,[0,0,0],halfX);
  const layer='field',volume=electricFieldVolume(api,{layer,cutoff:4.9,magneticCutoff:.000049,
    octaves:40,resolution,scale:1.62,capacity:155});
  const eLayer=fieldLineLayer(api,{layer,color:[1,.79,.37],width:3.1,capacity:150,tips:70});
  const bLayer=fieldLineLayer(api,{layer,color:[.17,.98,.84],width:3.1,capacity:150,tips:70});
  const directions=uniformDirections(api);
  const cols=[-5.625,-3.75,-1.875,0,1.875,3.75,5.625],bands=[-3,0,3];
  const points=[],bPoints=[],bothE=[],bothB=[];
  for(const x of cols)for(const band of bands){
    for(const offset of bands){
      points.push([x,offset,band]);bPoints.push([x,band,offset]);
    }
    for(const offset of [-1.7,1.7]){
      bothE.push([x,offset,band]);bothB.push([x,band,offset]);
    }
  }
  function draw({point,start},vertical,sign,weight){
    const dy=vertical?sign:0,dz=vertical?0:sign;
    for(const x of cols)for(const offset of bands){
      const y=vertical?0:offset,z=vertical?offset:0;
      start();
      for(const a of [-4.36,-3.92,0,3.92,4.36]){
        point(x,y+a*dy,z+a*dz,0,dy,dz,Math.abs(a)>4?0:weight*.62);
      }

    }
  }
  return (camera,observers,scale)=>{
    const s=lab,{E,B}=appliedField(s),e=s.drawField&&E!==0,b=s.drawField&&B!==0;
    const fog=s.view==='fog',empty=!tracks.shots.length;
    const key=[E,B,empty].join('/');
    const avoid=observers[0]?{x:observers[0].x+innerWidth/2,y:innerHeight/2-observers[0].y}:null;
    directions(camera,{e:e?E:0,b:b?B:0,points:e&&b?bothE:points,bPoints:e&&b?bothB:bPoints,avoid:observers,scale,fog});
    const gain=(e&&b ? .76:1)*(empty?1:.76);
    const alpha=(value,ref)=>gain*Math.min(1,.68*Math.pow(Math.abs(value)/ref,.28));
    eLayer({visible:!fog&&e,key,avoid,draw:p=>draw(p,true,Math.sign(E),alpha(E,200))});
    bLayer({visible:!fog&&b,key,avoid,draw:p=>draw(p,false,Math.sign(B),alpha(B,2))});
    if(!fog||!(e||b)){volume(camera,{visible:false});return;}
    const Evec={x:0,y:E,z:0},Bvec={x:0,y:0,z:B*.001};
    volume(camera,{key,span:halfX,electric:e,magnetic:b,
      sample:()=>Evec,sampleB:()=>Bvec,
      fill(a,level,m,mag){
        const warmth=Math.round(255*level(Math.abs(E))),mint=Math.round(255*mag(Math.abs(B)*.001));
        for(let i=0;i<a.length;i++){
          const mask=windowGrid.pixels[i];
          a[i]=mask*warmth;m[i]=mask*mint;
        }
      }});
  };
}

function testSphere(api,sign){
  const {T}=api;
  const uniforms={positive:{value:sign>0},shared:{value:false}};
  const material=new T.ShaderMaterial({uniforms,toneMapped:false,transparent:true,depthWrite:true,
    vertexShader:`varying vec3 N;
      void main(){N=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform bool positive;uniform bool shared;varying vec3 N;
      void main(){
        vec3 n=normalize(N);vec2 uv=n.xy;
        float t=shared?smoothstep(-.04,.04,uv.x):(positive?0.:1.);
        vec3 mid=mix(vec3(1.,.255,.15),vec3(.09,.50,1.),t);
        vec3 low=mix(vec3(.50,.026,.011),vec3(.025,.11,.56),t);
        vec3 ice=mix(vec3(1.,.79,.5),vec3(.53,.96,1.),t);
        float gloss=pow(max(0.,dot(n,normalize(vec3(-.43,.57,.75)))),35.);
        float rim=1.-clamp(n.z,0.,1.);
        vec3 col=mix(low,mid,.55+.45*n.y);
        col=mix(col,ice,.68*smoothstep(.51,.9,rim)+.46*exp(-pow(abs(length(uv)-.85)*10.,2.))*max(-n.y,0.));
        col+=1.23*gloss+.13*pow(max(n.y,0.),5.);
        float d=max(abs(uv.x)-.39,abs(uv.y)-.067);
        if(positive)d=min(d,max(abs(uv.x)-.067,abs(uv.y)-.39));
        if(shared)d=min(d,max(abs(uv.x)-.29,abs(uv.y+.51)-.046));
        float mark=1.-smoothstep(-.032,.032,d);
        gl_FragColor=vec4(mix(col,vec3(1.),mark),1.);
      }`});
  const ball=api.add('particles',new T.Mesh(new T.SphereGeometry(1,52,36),material),0,0,0);
  ball.renderOrder=10;ball.userData.passThrough=true;
  return (p,r,shared=false)=>{
    ball.visible=!!p;if(!p)return;
    uniforms.shared.value=shared;
    ball.position.set(p.x,p.y,p.z);ball.scale.setScalar(r);
  };
}

function flightArrows(api){
  const {T}=api,up=new T.Vector3(0,1,0);
  const shaft=new T.CylinderGeometry(1,1,1,18),head=new T.ConeGeometry(1,1,30);
  function arrow(color){
    const ink=new T.MeshBasicMaterial({color,transparent:true,depthWrite:false,toneMapped:false});
    const stick=api.add('particles',new T.Mesh(shaft,ink),0,0,0);
    const cone=api.add('particles',new T.Mesh(head,ink),0,0,0);
    for(const m of [stick,cone]){m.renderOrder=9;m.userData.passThrough=true;}
    return (anchor,dir,len,scale)=>{
      stick.visible=cone.visible=len>1e-6;
      if(!stick.visible)return;
      const h=Math.min(len*.34,.237*scale),r=.024*scale;
      stick.quaternion.setFromUnitVectors(up,dir);cone.quaternion.copy(stick.quaternion);
      stick.scale.set(r,len-h,r);cone.scale.set(.087*scale,h,.087*scale);
      stick.position.copy(anchor).addScaledVector(dir,(len-h)/2);
      cone.position.copy(anchor).addScaledVector(dir,len-h/2);
    };
  }
  const types=[
    ['velocity',0xf8fbff,'speed',p=>[p.vx,p.vy,p.vz]],
    ['electricForce',0xffc343,'electricForce',p=>[0,p.feY,0]],
    ['magneticForce',0x42ffda,'magneticForce',p=>[p.fmX,p.fmY,0]],
    ['force',0xd7b3ff,'force',p=>[p.fx,p.fy,p.fz]]
  ];
  const arrows=[0,1].flatMap(i=>types.map(([flag,color,value,components])=>({
    i,flag,value,components,draw:arrow(color),pos:new T.Vector3(),dir:new T.Vector3(),
    projected:new T.Vector3(),side:new T.Vector3()
  })));
  const eye=new T.Vector3(),right=new T.Vector3(),sky=new T.Vector3(),anchor=new T.Vector3();
  return (items,camera,scale,coincident)=>{
    const active=[];
    right.setFromMatrixColumn(camera.matrixWorld,0);sky.setFromMatrixColumn(camera.matrixWorld,1);
    for(const a of arrows){
      const p=items[a.i],mag=p?p[a.value]:0;
      if(!lab[a.flag]||mag<1e-7){a.draw(null,null,0);continue;}
      const vector=a.components(p);
      if(a.i===1&&coincident&&a.components(items[0]).every((v,j)=>Math.abs(v-vector[j])<1e-7)){
        a.draw(null,null,0);continue;
      }
      a.pos.set(p.x,p.y,p.z);a.dir.fromArray(vector).normalize();
      eye.copy(camera.position).sub(a.pos).normalize();
      a.projected.copy(a.dir).addScaledVector(eye,-eye.dot(a.dir)).normalize();
      a.side.crossVectors(a.projected,eye).normalize();
      // Place the positive trial on the left of the split marker when possible.
      if(a.side.dot(right)<0||(Math.abs(a.side.dot(right))<1e-6&&a.side.dot(sky)<0))a.side.negate();
      // Use one display scale for all three forces, including the resultant.
      a.length=(.214+(a.flag==='velocity'?1.46*Math.tanh(mag/540):1.34*Math.tanh(mag/88)))*scale;
      active.push(a);
    }
    // Separate coincident shafts sideways. Keep the actual vector directions.
    for(const [i,a] of active.entries()){
      let rank=0,neighbors=0;
      for(const [j,b] of active.entries()){
        if(i===j||(!coincident&&a.i!==b.i))continue;
        const overlap=T.MathUtils.smoothstep(a.projected.dot(b.projected),.90,.998);
        rank+=Math.sign(i-j)*overlap;neighbors+=overlap;
      }
      const shift=scale*.105*rank/Math.max(1,.68*neighbors);
      anchor.copy(a.pos).addScaledVector(a.side,shift);
      a.draw(anchor,a.dir,a.length,scale);
    }
  };
}

function worldAxes(api){
  const {T}=api,anchor=new T.Vector3(-halfX+.28,-4.25,3.5),up=new T.Vector3(0,1,0);
  for(const [axis,color] of [['X',0xffc9bb],['Y',0x9ee9ce],['Z',0x9acaff]]){
    const dir=new T.Vector3();dir[axis.toLowerCase()]=1;
    const ink=new T.MeshBasicMaterial({color,transparent:true,opacity:.83,depthWrite:false,toneMapped:false});
    for(const [geometry,k] of [[new T.CylinderGeometry(.013,.013,.86,10),.43],[new T.ConeGeometry(.059,.18,16),.92]]){
      const m=api.add('field',new T.Mesh(geometry,ink),0,0,0);
      m.position.copy(anchor).addScaledVector(dir,k);m.quaternion.setFromUnitVectors(up,dir);m.renderOrder=4;
    }
    const map=api.texture(92,92,ctx=>{
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='600 62px -apple-system,Helvetica,Arial';
      ctx.fillStyle='#fff';ctx.fillText(axis,46,47);
    });
    const label=api.add('field',new T.Sprite(new T.SpriteMaterial({map,color,toneMapped:false,depthWrite:false})),0,0,0);
    label.position.copy(anchor).addScaledVector(dir,1.22);label.scale.setScalar(.31);label.renderOrder=5;
  }
}

function chargeScene(api){
  const {T}=api,s=lab,field=fieldBackground(api),projected=new T.Vector3();
  worldAxes(api);
  const vectors=flightArrows(api);
  const objects=[1,-1].map(sign=>({
    sign,marker:testSphere(api,sign),
    curve:fieldLineLayer(api,{layer:'particles',color:sign>0?[1,.383,.29]:[.25,.65,1],
      order:6,width:4.8,capacity:800,tips:1})
  }));
  function markPath(pen,shot,common){
    // Independent launches with identical straight paths share the same
    // centerline. Interleave their colors rather than hiding one path.
    const n=Math.max(2,Math.ceil(s.time/.055));
    const sample=(p,fraction)=>{
      if(p.speed<1e-7)return;
      pen.point(p.x,p.y,p.z,p.vx/p.speed,p.vy/p.speed,p.vz/p.speed,.66+.25*fraction);
    };
    if(common){
      const speed=shot.at(0).speed;
      if(!speed)return;
      const dt=.094/(speed*.001);
      for(let a=shot.sign===1?0:dt;a<s.time;a+=2*dt){
        const b=Math.min(a+dt,s.time);
        pen.start();sample(shot.at(a),a/s.time);sample(shot.at(b),b/s.time);
      }
      return;
    }
    pen.start();
    for(let i=0;i<=n;i++)sample(shot.at(s.time*i/n),i/n);
  }
  function measure(id,items,key,unit){
    const out=byId(id);
    const values=items.map(p=>p[key].toFixed(1));
    const text=!values.length?'—':values.length===1||values[0]===values[1]?values[0]+' '+unit:
      '<span class="warm">'+values[0]+'</span><span class="cool">'+values[1]+'</span> '+unit;
    if(text!==out.innerHTML)out.innerHTML=text;
  }
  return {
    advance(dt){
      if(!tracks.shots.length){flightUI.pause();return;}
      s.time=Math.min(tracks.end,s.time+dt*8);
      if(s.time>=tracks.end)flightUI.pause();
    },
    present(camera){
      camera.updateMatrixWorld();
      const items=tracks.shots.map(shot=>shot.at(s.time)),first=items[0];
      const pixels=innerHeight*camera.projectionMatrix.elements[5]/(2*(camera.isOrthographicCamera?1:Math.max(.1,camera.position.length())));
      const scale=Math.min(1.86,Math.max(.76,76/pixels));
      const radius=.217*scale;
      const observers=items.map(p=>{
        projected.set(p.x,p.y,p.z).project(camera);
        return {x:projected.x*innerWidth*.5,y:projected.y*innerHeight*.5};
      });
      field(camera,observers,scale);
      const coincident=items.length===2&&Math.hypot(first.x-items[1].x,first.y-items[1].y,first.z-items[1].z)<.035*scale;
      const common=items.length===2&&tracks.shots[0].at(0).force===0;
      const key=[s.kind,s.ey,s.bz,s.vx,s.vy,s.vz,s.time,common].join('/');
      for(const obj of objects){
        const i=tracks.shots.findIndex(shot=>shot.sign===obj.sign),p=items[i],merged=coincident&&i===1;
        obj.curve({visible:!!p&&s.path&&s.time>0,key,draw:pen=>markPath(pen,tracks.shots[i],common)});
        obj.marker(merged?null:p,radius,coincident);
      }
      vectors(items,camera,scale,coincident);
      measure('vNow',items,'speed','km/s');
      measure('feNow',items,'electricForce','aN');measure('fmNow',items,'magneticForce','aN');
      measure('fNow',items,'force','aN');flightUI.refresh();
    }
  };
}
createViewer({title:'How Fields Act on Charges',subtitle:'',animation:true,orbitOnly:true,cut:0,
  width:13.2,depth:9.1,base:-4.57,top:4.57,gridStep:1,
  layers:[['field','Applied field','#f4c47d'],['particles','Test charges','#80b5ff']],baseLayer:'field',
  home:{az:.46,el:.235,lens:.6,zoom:innerWidth<=760?1.04:1.17,focusY:-.08},
  controls:fieldControls,build:chargeScene});
