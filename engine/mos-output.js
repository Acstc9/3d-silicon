'use strict';
function mosAmp(value){
  const exp=Math.max(-18,Math.min(0,3*Math.floor(Math.log10(Math.abs(value)||1)/3)));
  const unit=['a','f','p','n','µ','m',''][6+exp/3]+'A';
  const label=Number((value/10**exp).toPrecision(4)).toString().replace('-','−');
  return label+' '+unit;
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

// The current readout and both sweeps share the same signed dc model.
function mosTrace(dc,axis,g,d,b,negative=d<0){
  const gate=axis==='gate',lo=gate?-.60:negative?-.20:0,hi=gate||!negative?1.80:0;
  const points=Array.from({length:Math.round(100*(hi-lo))+1},(_,i)=>{
    const x=(i+Math.round(100*lo))/100;
    return [x,dc(gate?x:g,gate?d:x,b).d];
  });
  return {lo,hi,points};
}
function mosOutput(d,mos){
  let section=mos.section,dc=mosDC(deviceData,d.W,d.L);
  const p=!!section.hole;
  let probe,sweeping=false,clock=0,sign=1,previous='',trace=null,log=false;
  const pins=new Map();
  const gate=()=>p?mos.vsg:mos.vgs,drain=()=>p?mos.vsd:mos.drain,bulk=()=>p?mos.vbs:mos.bulk;
  const active=()=>probe.curve==='gate'||probe.curve==='drain';
  const xValue=()=>probe.curve==='gate'?gate():drain();
  const axisName=()=>probe.curve==='gate'?(p?'VSG':'VGS'):(p?'VSD':'VDS');
  function change(v){
    const x=Math.round(100*v)/100;
    if(x===xValue())return;
    if(probe.curve==='gate')mos.setManual(x);
    else mos.setBias(x,bulk());
  }
  function advance(dt){
    if(!sweeping||!dt)return;
    clock+=dt*sign*(trace.hi-trace.lo)/6;
    if(clock>=trace.hi||clock<=trace.lo){
      sign*=-1;clock=Math.max(trace.lo,Math.min(trace.hi,clock));
    }
    change(clock);
  }
  function bind(device,model){
    d=device;mos=model;section=mos.section;dc=mosDC(deviceData,d.W,d.L);
    previous='';trace=null;
  }
  function controls(ui){
    const {get,cycle,setPlaying,refresh,redraw}=ui;
    probe=ui.probe;
    const details=get('terminal-more'),toggle=get('more'),pin=get('pin'),scale=get('log');
    const outputs=Object.fromEntries(['d','g','s','b'].map(t=>[t,get('i'+t+'-value')]));
    details.append(get('diodes'),get('bulk'));
    toggle.onclick=()=>{
      details.hidden=!details.hidden;
      toggle.setAttribute('aria-expanded',!details.hidden);
    };
    let last='',version=0;
    function plot(){
      const g=gate(),v=drain(),b=bulk(),axis=probe.curve;
      const id=[d.W,d.L,g,v,b,axis,log,pins.has(axis)].join('/');
      if(last===id)return;
      last=id;
      const currents=dc(g,v,b);
      for(const t in outputs)outputs[t].value=mosAmp(currents[t]);
      cycle.hidden=pin.hidden=!active();scale.hidden=axis!=='gate';
      if(!active()){probe.iv=null;return;}
      const fixed=axis==='gate'?v:g;
      const negative=axis==='drain'&&(v<0||(v===0&&trace?.hi===0));
      const key=[axis,d.W,d.L,fixed,b,negative].join('/');
      if(key!==previous){
        previous=key;
        trace={...mosTrace(dc,axis,g,v,b,negative),W:d.W,L:d.L,fixed,b};
      }
      const pinned=pins.get(axis);
      const ref=pinned?.lo===trace.lo?pinned:null,diff=[];
      if(ref){
        if(trace.W!==ref.W)diff.push('W '+ref.W+' µm');
        if(trace.L!==ref.L)diff.push('L '+ref.L+' µm');
        if(fixed!==ref.fixed)diff.push((axis==='gate'?(p?'VSD':'VDS'):(p?'VSG':'VGS'))+' '+ref.fixed.toFixed(2)+' V');
        if(b!==ref.b)diff.push('VBS '+ref.b.toFixed(2)+' V');
      }
      pin.setAttribute('aria-pressed',!!ref);pin.textContent=ref?'Unpin':'Pin';
      pin.title=ref?'Remove reference curve':'Hold a reference curve';
      scale.setAttribute('aria-pressed',log);
      probe.iv={trace,ref,legend:diff.join(' · '),x:xValue(),y:currents.d,axis:axisName(),version:++version,log:axis==='gate'&&log};
    }
    function hold(){sweeping=false;cycle.setAttribute('aria-pressed',false);}
    probe.seek=fraction=>{
      hold();change(trace.lo+(trace.hi-trace.lo)*fraction);
      refresh();redraw();
    };
    pin.onclick=()=>{
      if(probe.iv.ref)pins.delete(probe.curve);
      else pins.set(probe.curve,trace);
      last='';plot();redraw();
    };
    scale.onclick=()=>{log=!log;plot();redraw();};
    cycle.onclick=()=>{
      if(sweeping){hold();return;}
      clock=xValue();sign=clock>=trace.hi?-1:1;
      sweeping=true;cycle.setAttribute('aria-pressed',true);setPlaying(true);redraw();
    };
    function reset(){
      hold();pins.clear();trace=null;previous='';log=false;last='';
      mos.setManual(.60);mos.advance(2.25);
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
  return {controls,build,advance,bind};
}
