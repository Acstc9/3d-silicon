'use strict';
// The continuity operator returns a normalized, depth-integrated electron
// flux. Positive electron flow toward D is positive drain current into D.
function nmosCurrent(section,widthUM){
  return section.stats.flux.total*section.nd*section.mobility*1.602176634e-19*widthUM*1e-4;
}

// Map only the silicon between the two N+ extensions. The strong-inversion
// contour is the first n = NA crossing reached from the interface. Keep the
// endpoints shared with the log plot, including any recovery near N+ drain.
function inversionProfile(section,steps=144){
  const {na,edge}=section;
  const depths=[],gaps=[];
  let previous,left;
  for(let i=0;i<=steps;i++){
    const x=edge*(2*i/steps-1);
    const strong=section.sample(x,0).n>=na;
    if(i&&strong!==previous){
      let a=x-2*edge/steps,b=x;
      for(let j=0;j<10;j++){
        const mid=(a+b)/2;
        if((section.sample(mid,0).n>=na)===previous)a=mid;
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
      if(section.sample(x,mid).n>=na)lo=mid;
      else hi=mid;
    }
    depths.push(lo);
  }
  if(!previous)gaps.push({left,right:edge});
  return {depths,gaps};
}

function nmosOutput(d,mos,table){
  const section=mos.section;
  let probe;
  function controls(ui){
    const {panel,get,cycle,diodes,syncChoices,syncProbe,refresh,redraw}=ui;
    probe=ui.probe;
    const tabs=get('experiments'),pinch=get('pinch-tab'),switching=get('switching-tab');
    panel.querySelector('nav').before(tabs);
    get('drive').after(get('output-plot'));
    const gate=get('vgs'),drain=get('vds'),gateTip=gate.closest('.meter');
    const reference=get('reference').querySelector('b');
    const original={cycle:cycle.title,gate:gateTip.title,source:reference.textContent};
    const iv=get('iv'),line=get('iv-line'),area=get('iv-area'),dot=get('iv-dot');
    const guide=get('iv-guide'),current=get('id-value');
    let row,unit,multiplier,ceiling,saved,version=-1;
    const xp=vd=>31+171*vd/.8;
    const yp=amps=>80-68*(amps*multiplier/ceiling);
    function plot(){
      if(!mos.output||section.version===version)return;
      version=section.version;
      const next=table.microamps[Math.round(100*mos.vgs)-table.firstGateCV];
      if(row!==next){
        row=next;
        multiplier=row.at(-1)<1?1000:1;
        unit=multiplier===1?'µA':'nA';
        const peak=row.at(-1)*multiplier;
        const step=multiplier===1?.5:peak<200?20:100;
        ceiling=Math.ceil(peak/step)*step;
        get('iv-max').textContent=ceiling;
        get('iv-mid').textContent=ceiling/2;
        const path=row.map((a,i)=>(i?'L':'M')+xp(i/100).toFixed(2)+' '+yp(a).toFixed(2)).join('');
        line.setAttribute('d',path);
        area.setAttribute('d',path+'V80H31Z');
      }
      const amps=nmosCurrent(section,d.W)*1e6;
      const x=xp(mos.drain),y=yp(amps);
      dot.setAttribute('cx',x);dot.setAttribute('cy',y);
      guide.setAttribute('d','M'+x+' 80V'+y);
      current.value=(amps*multiplier).toFixed(multiplier===1?3:1)+' '+unit;
      iv.setAttribute('aria-valuenow',mos.drain);
      iv.setAttribute('aria-valuetext',mos.drain.toFixed(2)+' volts, '+current.value);
    }
    function setDrain(volts){
      mos.setCycle(false);mos.setBias(volts,0);refresh();redraw();
    }
    function drag(e){
      const {x}=new DOMPoint(e.clientX,e.clientY).matrixTransform(iv.getScreenCTM().inverse());
      setDrain((x-31)*.8/171);
    }
    iv.onpointerdown=e=>{
      if(e.button!==0||!e.isPrimary)return;
      iv.setPointerCapture(e.pointerId);drag(e);
    };
    iv.onpointermove=e=>{if(iv.hasPointerCapture(e.pointerId))drag(e);};
    iv.onkeydown=e=>{
      const v=mos.drain;
      const keys={ArrowLeft:v-.01,ArrowDown:v-.01,ArrowRight:v+.01,ArrowUp:v+.01,Home:0,End:.8};
      if(Object.hasOwn(keys,e.key)){e.preventDefault();setDrain(keys[e.key]);}
    };
    function reset(){
      if(mos.output)Object.assign(probe,{x:.45,h:0,curve:'density',vector:'net'});
    }
    function activate(on){
      if(mos.output===on)return;
      if(on)saved={x:probe.x,h:probe.h,curve:probe.curve,vector:probe.vector};
      diodes.reset();mos.setOutput(on);
      panel.classList.toggle('output',on);
      get('condition').textContent=on?'Surface condition at probe X':'Surface condition';
      pinch.setAttribute('aria-pressed',on);switching.setAttribute('aria-pressed',!on);
      reference.textContent=on?'S, B  0.00 V':original.source;
      gate.min=on?'.55':'-.60';gate.max=on?'1.00':'1.80';
      drain.min=on?'0':'-.20';drain.max=on?'.80':'.20';
      gateTip.title=on?'Set VGS, then use Sweep to vary VDS at this gate voltage.':original.gate;
      cycle.title=on?'Sweep the drain voltage at constant VGS':original.cycle;
      cycle.lastChild.textContent=on?' Sweep':' Cycle';
      probe.output=on;probe.gaps=[];
      if(on)reset();else Object.assign(probe,saved);
      syncChoices();syncProbe(false);
      version=-1;refresh();redraw();
    }
    function choose(on){
      activate(on);
      if(location.protocol!=='file:')history.replaceState(null,'',location.pathname+location.search+(on?'#pinch-off':''));
    }
    pinch.onclick=()=>choose(true);
    switching.onclick=()=>choose(false);
    const followHash=()=>activate(location.hash==='#pinch-off');
    window.addEventListener('hashchange',followHash);
    if(location.hash==='#pinch-off')queueMicrotask(followHash);
    return {plot,reset};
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
      const show=mos.output&&across;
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
  return {controls,build};
}
