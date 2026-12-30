'use strict';
// SI units. Positive terminal current enters the device. Include the independently
// modeled current through each body junction once. The gate DC current is zero.
function mosCurrents(s,widthUM,ds,bs,hole=!!s.hole){
  const k=hole?-1:1;
  const mobile=s.stats.flux.total*(hole?s.na:s.nd)*s.mobility*1.602176634e-19*widthUM*1e-4;
  const bsAmps=bodyDiodeCurrent(k*bs,hole);
  const bdAmps=bodyDiodeCurrent(k*bs-ds,hole);
  return {d:k*(mobile-bdAmps),s:-k*(mobile+bsAmps),b:k*(bsAmps+bdAmps),g:0};
}

function mosAmp(value){
  const exp=Math.max(-18,Math.min(0,3*Math.floor(Math.log10(Math.abs(value)||1)/3)));
  const unit=['a','f','p','n','µ','m',''][6+exp/3]+'A';
  const label=Number((value/10**exp).toPrecision(4)).toString().replace('-','−');
  return label+' '+unit;
}

// Device-specific curve samples use a second instance of the same transport
// equations. The worker never changes the live device, probe or animation.
function mosCurveSolver(config){
  const {device,geometry,hole}=config;
  const m={...geometry,junction:x=>mosJunction(device,geometry.gate,x)};
  const core=mosSection(device,m,config);
  const source=hole?{get stats(){return core.stats;},mobility:core.mobility,na:core.nd}:core;
  return ({gate,drain,bulk,axis},x)=>{
    const g=axis==='gate'?x:gate,d=axis==='gate'?drain:x;
    core.solve(g,d,hole?-bulk:bulk);
    return mosCurrents(source,device.W,d,bulk,hole).d;
  };
}
function mosCurveQueue(send,schedule){
  let sample,active;
  return data=>{
    if(data.device){sample=mosCurveSolver(data);return;}
    active=data;
    const points=[];
    function next(){
      if(active!==data)return;
      const x=data.x.shift();
      points.push([x,sample(data,x)]);
      if(points.length===1||points.length%4===0||!data.x.length)
        send({key:data.key,points:points.slice(),done:!data.x.length});
      if(data.x.length)schedule(next);
    }
    if(data.x.length)schedule(next);
  };
}
function mosCurveWorker(config,receive){
  let worker,local,last;
  function fallback(){
    worker?.terminate();worker=null;
    local=mosCurveQueue(receive,fn=>setTimeout(fn,16));
    local(config);
    if(last)local({...last,x:[...last.x]});
  }
  try{
    const source=[siliconPoisson,mobilityReduction,electronContinuity,coupledSection,mosSection,mosJunction,
      bodyDiodeCurrent,mosCurrents,mosCurveSolver,mosCurveQueue].map(fn=>fn.toString()).join('\n');
    const code=source+'\nconst accept=mosCurveQueue(msg=>postMessage(msg),fn=>setTimeout(fn,0));onmessage=e=>accept(e.data);';
    const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
    try{worker=new Worker(url);}finally{URL.revokeObjectURL(url);}
    worker.onmessage=e=>receive(e.data);
    worker.onerror=()=>fallback();
    worker.postMessage(config);
  }catch{fallback();}
  return data=>{
    last=data;
    if(worker)worker.postMessage(data);
    else local({...data,x:[...data.x]});
  };
}

// Map only the silicon between the two diffusion extensions. The strong-inversion
// contour is the first majority-dopant density crossing reached from the interface. Keep the
// endpoints shared with the log plot, including any recovery near the drain.
function inversionProfile(section,steps=144){
  const {edge,hole}=section,na=hole?section.nd:section.na;
  const density=(x,h)=>section.sample(x,h)[hole?'p':'n'];
  const depths=[],gaps=[];
  let previous,left;
  for(let i=0;i<=steps;i++){
    const x=edge*(2*i/steps-1);
    const strong=density(x,0)>=na;
    if(i&&strong!==previous){
      let a=x-2*edge/steps,b=x;
      for(let j=0;j<10;j++){
        const mid=(a+b)/2;
        if((density(mid,0)>=na)===previous)a=mid;
        else b=mid;
      }
      const cross=(a+b)/2;
      if(strong)gaps.push({left,right:cross});
      else left=cross;
    }else if(!i&&!strong)left=x;
    previous=strong;
    let lo=0,hi=.093;
    if(strong)for(let j=0;j<13;j++){
      const mid=(hi+lo)/2;
      if(density(x,mid)>=na)lo=mid;
      else hi=mid;
    }
    depths.push(lo);
  }
  if(!previous)gaps.push({left,right:edge});
  // A uniformly depleted channel has no inverted middle section to terminate.
  return {depths,gaps:density(0,0)>=na?gaps:[]};
}

function mosOutput(d,mos){
  const section=mos.section,p=!!section.hole;
  let probe,sweeping=false,axis='drain',clock=0,sign=1,range;
  const gate=()=>p?mos.vsg:mos.vgs,drain=()=>p?mos.vsd:mos.drain,bulk=()=>p?mos.vbs:mos.bulk;
  const xValue=()=>axis==='gate'?gate():drain();
  function domain(){
    if(axis==='gate')return [-.60,1.80];
    return drain()<0?[-.20,0]:[0,1.80];
  }
  function change(v){
    const x=Math.round(100*v)/100;
    if(x===xValue())return;
    if(axis==='gate')mos.setManual(x);
    else mos.setBias(x,bulk());
  }
  function advance(dt){
    if(!sweeping)return;
    clock+=dt*sign*(range[1]-range[0])/6;
    if(clock>=range[1]||clock<=range[0]){
      sign*=-1;clock=Math.max(range[0],Math.min(range[1],clock));
    }
    change(clock);
  }
  function controls(ui){
    const {panel,get,cycle,setPlaying,diodes,refresh,redraw}=ui;
    probe=ui.probe;
    const axisSelect=get('axis'),svg=get('iv'),path=get('iv-line'),fill=get('iv-area');
    const dot=get('iv-dot'),guide=get('iv-guide'),details=get('terminal-more'),toggle=get('more');
    const outputs=Object.fromEntries(['d','g','s','b'].map(t=>[t,get('i'+t+'-value')]));
    details.append(get('diodes'),get('bulk'));
    toggle.onclick=()=>{
      details.hidden=!details.hidden;
      toggle.setAttribute('aria-expanded',!details.hidden);
    };
    const cache=new Map();
    let key,values=[],timer,version=-1,activeRange;
    const submit=mosCurveWorker({
      device:{stack:d.stack,scale:d.scale,layout:{cut:d.layout.cut},W:d.W},
      geometry:{gate:mos.gate,outer:mos.outer,contact:mos.contact},hole:p,
      mobility:section.mobility,saturation:section.saturation
    },result=>{
      if(result.done){
        if(cache.size>=12)cache.delete(cache.keys().next().value);
        cache.set(result.key,result.points);
      }
      if(result.key!==key)return;
      values=result.points;draw();
      svg.setAttribute('aria-busy',!result.done);
    });
    function request(){
      activeRange=sweeping?range:domain();
      const [a,b]=activeRange;
      const state={axis,gate:gate(),drain:drain(),bulk:bulk()};
      const id=[axis,a,axis==='gate'?state.drain:state.gate,state.bulk].join('/');
      if(key===id)return;
      clearTimeout(timer);key=id;
      values=cache.get(key)||[];
      svg.setAttribute('aria-busy',!values.length);
      if(values.length)return;
      const start=[a,b,0],count=axis==='gate'?32:a<0?10:24;
      const points=new Set(start);
      if(axis==='drain'&&a===0)for(const x of [.10,.2,.4,.8,.05,.02,.01,.03,.06,.08,.12,.18])points.add(x);
      for(const stride of [8,4,2,1])for(let i=0;i<=count;i+=stride)
        points.add(Math.round(100*(a+(b-a)*i/count))/100);
      timer=setTimeout(()=>submit({...state,key:id,x:[...points]}),130);
    }
    const format=v=>String(Number(v.toPrecision(3))).replace('-','−');
    function draw(){
      const [a,b]=activeRange;
      const currents=mosCurrents(section,d.W,drain(),bulk());
      for(const id in outputs)outputs[id].value=mosAmp(currents[id]);
      const data=values.filter(([x])=>x!==xValue()).concat([[xValue(),currents.d]]).sort((l,r)=>l[0]-r[0]);
      const yy=data.map(row=>row[1]),lo=Math.min(0,...yy),hi=Math.max(0,...yy);
      const peak=Math.max(1e-18,Math.abs(lo),hi);
      const unit=Math.max(0,Math.min(6,6+Math.floor(Math.log10(peak)/3)));
      const scale=10**((unit-6)*3);
      const bottom=lo,top=hi===lo?peak:hi;
      const xp=x=>36+(x-a)/(b-a)*166;
      const yp=y=>76-(y-bottom)/(top-bottom)*61;
      const curve=data.map(([x,i],j)=>(j?'L':'M')+xp(x).toFixed(2)+' '+yp(i).toFixed(2)).join('');
      const complete=data[0][0]===a&&data.at(-1)[0]===b&&data.length>=5;
      path.setAttribute('d',complete?curve:'');
      fill.setAttribute('d',complete?curve+'V'+yp(0)+'H36Z':'');
      get('iv-zero').setAttribute('d','M36 '+yp(0)+'H202');
      get('iv-max').textContent=format(top/scale);
      get('iv-min').textContent=format(bottom/scale);
      get('iv-unit').textContent=['a','f','p','n','µ','m',''][unit]+'A';
      get('iv-first').textContent=format(a);get('iv-last').textContent=format(b);
      get('iv-label').textContent=(axis==='gate'?(p?'VSG':'VGS'):(p?'VSD':'VDS'))+' (V)';
      const x=xp(xValue()),y=yp(currents.d);
      dot.setAttribute('cx',x);dot.setAttribute('cy',y);
      guide.setAttribute('d','M'+x+' '+yp(0)+'V'+y);
      svg.setAttribute('aria-label',(axis==='gate'?'Gate':'Drain')+' bias on the current curve');
      svg.setAttribute('aria-valuemin',a);svg.setAttribute('aria-valuemax',b);
      svg.setAttribute('aria-valuenow',xValue());
      svg.setAttribute('aria-valuetext',xValue().toFixed(2)+' volts, '+outputs.d.value);
    }
    function plot(){
      if(version===section.version)return;
      version=section.version;request();draw();
    }
    function hold(){
      sweeping=false;cycle.setAttribute('aria-pressed',false);
    }
    let dragRange;
    function drag(e){
      const {x}=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
      const [a,b]=dragRange;
      change(a+Math.min(1,Math.max(0,(x-36)/166))*(b-a));refresh();redraw();
    }
    svg.onpointerdown=e=>{
      if(e.button!==0||!e.isPrimary)return;
      hold();dragRange=activeRange;svg.setPointerCapture(e.pointerId);drag(e);
    };
    svg.onpointermove=e=>{if(svg.hasPointerCapture(e.pointerId))drag(e);};
    svg.onkeydown=e=>{
      const v=xValue(),[a,b]=activeRange;
      const keys={ArrowLeft:v-.01,ArrowDown:v-.01,ArrowRight:v+.01,ArrowUp:v+.01,Home:a,End:b};
      if(!Object.hasOwn(keys,e.key))return;
      e.preventDefault();hold();change(keys[e.key]);refresh();redraw();
    };
    axisSelect.onchange=()=>{hold();axis=axisSelect.value;version=-1;plot();};
    cycle.onclick=()=>{
      if(sweeping){hold();version=-1;plot();return;}
      range=domain();clock=xValue();sign=clock>=range[1]?-1:1;
      sweeping=true;cycle.setAttribute('aria-pressed',true);setPlaying(true);
      version=-1;plot();redraw();
    };
    function reset(){
      hold();mos.setManual(.60);mos.advance(2.25);
      axis=axisSelect.value='drain';version=-1;
      details.hidden=true;toggle.setAttribute('aria-expanded',false);
    }
    return {plot,reset,hold};
  }
  function build(api,front,across){
    const {T}=api,steps=144;
    const {sheet,edge,markers}=api.retain('inversion',()=>{
      function mesh(geo,color,opacity){
        const mat=new T.MeshBasicMaterial({color,opacity,transparent:true,side:T.DoubleSide,depthWrite:false,toneMapped:false});
        const shape=api.add('inversion',new T.Mesh(geo,mat),0,0,0);
        shape.frustumCulled=false;shape.renderOrder=3.25;shape.userData.passThrough=true;
        return shape;
      }
      const ribbon=(color,opacity)=>mesh(new T.PlaneGeometry(1,1,steps,1),color,opacity);
      return {sheet:ribbon(0x44ccff,.37),edge:ribbon(0x77e1ff,.94),
        markers:[mesh(new T.PlaneGeometry(),0xffc461,.98)]};
    });
    let last;
    return changed=>{
      const show=across;
      if(show===last&&!changed)return;
      last=show;
      edge.visible=sheet.visible=show;
      for(const m of markers)m.visible=false;
      if(!show)return;
      const {depths,gaps}=inversionProfile(section,steps);
      probe.gaps=gaps;
      const fill=sheet.geometry.attributes.position,stroke=edge.geometry.attributes.position;
      for(let i=0;i<=steps;i++){
        const x=d.scale*section.edge*(2*i/steps-1);
        const y=-d.scale*surfaceScale.show(depths[i]);
        fill.setXYZ(i,x,0,front+.015);fill.setXYZ(i+steps+1,x,y,front+.015);
        stroke.setXYZ(i,x,Math.min(0,y+.026),front+.018);
        stroke.setXYZ(i+steps+1,x,y,front+.018);
      }
      fill.needsUpdate=stroke.needsUpdate=true;
      // Gold is a marker on the cut surface, independent of the depth scale.
      gaps.forEach(({left,right},i)=>{
        if(!markers[i]){
          const extra=markers[0].clone();extra.userData.retained=true;
          api.groups.inversion.add(extra);markers.push(extra);
        }
        const m=markers[i];m.visible=true;
        m.scale.set((right-left)*d.scale,.043,1);
        m.position.set((left+right)*d.scale/2,-.0215,front+.02);
      });
    };
  }
  return {controls,build,advance};
}
