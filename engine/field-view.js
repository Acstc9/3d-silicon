'use strict';
// Electric field in V/µm, force on a single carrier in pN. The
// coordinates are physical x-right, y-up even in the enlarged surface layer.
const pNPerVoltPerMicron=.1602176634;
function electronForce({ex,ey}){
  const q=-pNPerVoltPerMicron;
  const x=q*ex,y=q*ey,magnitude=Math.hypot(x,y);
  return {x,y,magnitude};
}

// Force and field share one visual scale. Only an electron reverses direction.
// The three velocity readings share a second scale in m/s.
const probeArrowPath='M12 52H245V10L372 72 245 134V92H12Z';
const probeVectors={
  force:{color:'#89caff',unit:'pN'},field:{color:'#ceb1ff',unit:'V/µm'},
  drift:{color:'#77baff',name:'Drift velocity'},
  diffusion:{color:'#ffb477',name:'Diffusion velocity'},
  net:{color:'#67e7c8',name:'Net velocity'}
};
// Mean electron motion, not conventional current. For nondegenerate silicon,
// n=ni exp((psi-Vn)/VT). Thus -D grad(log n)=mu (grad Vn + E).
// Use the independently solved grad Vn for the net to avoid cancellation.
function carrierMotion(s,mode){
  // For holes p = ni exp((Vp-psi)/VT). The physical field and Vp gradient
  // have already been transformed back before this projection.
  const c=s.mobility*100*(s.hole?-1:1); // cm²/(V·s) × V/µm → m/s
  const x=c*(mode==='net'?s.gx:mode==='drift'?-s.ex:s.gx+s.ex);
  const y=c*(mode==='net'?s.gy:mode==='drift'?-s.ey:s.gy+s.ey);
  return {x,y,magnitude:Math.hypot(x,y)};
}
function probeVector(local,mode){
  const force=electronForce(local);
  if(local.hole){force.x=-force.x;force.y=-force.y;}
  const unit=probeVectors[mode].unit,velocity=!unit;
  const {x,y,magnitude}=velocity?carrierMotion(local,mode):mode==='force'?force:
    {x:local.ex,y:local.ey,magnitude:Math.hypot(local.ex,local.ey)};
  const visible=velocity?magnitude>=.1:force.magnitude>=.0005;
  const ratio=velocity?Math.asinh(magnitude/300)/Math.asinh(1e5/300):
    Math.asinh(force.magnitude/.085)/Math.asinh(10/.085);
  const length=visible ? .185+.59*Math.min(1,ratio):0;
  function speed(a){
    if(a<.05)return '≈0 m/s';
    if(a<1000)return +a.toPrecision(3)+' m/s';
    return +(a/1000).toPrecision(4)+' km/s';
  }
  const label=velocity?speed(visible?magnitude:0):
    (visible?magnitude.toFixed(magnitude<1?3:2):'≈0')+' '+unit;
  function component(value,negative,positive){
    const v=Math.abs(value);
    const zero=!visible||(velocity?v<.05:v*(mode==='force'?1:pNPerVoltPerMicron)<.00005);
    const digits=v<.001?5:v<.1?4:v<1?3:2;
    return {direction:zero?'':value<0?negative:positive,
      label:velocity?speed(zero?0:v):(zero?'≈0':v.toFixed(digits))+' '+unit};
  }
  return {x,y,magnitude,visible,length,label,
    horizontal:component(x,'←','→'),vertical:component(y,'↓','↑')};
}
function densityLabel(n,reference){
  const [mantissa,power]=n.toExponential(2).split('e');
  const exponent=String(Number(power)).replace(/[-0-9]/g,c=>c==='-'?'⁻':'⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(c)]);
  const ratio=n/reference;
  const relative=ratio>=.001?'  ·  '+Number(ratio.toPrecision(3))+'× D':'';
  return Number(mantissa)+' × 10'+exponent+' cm⁻³'+relative;
}

// Keep the selector stationary when switching to the opposite vector.
// Leave the ring draggable even if the arrow vanishes at a field null.
function probeLabelPosition(x,y,reach,bounds,w,h){
  const {left,top,right,bottom}=bounds;
  if(x<left||x>right||y<top||y>bottom)return null;
  const gap=Math.max(17,reach+2);
  const above=y-gap-h,below=y+gap;
  const px=Math.max(left,Math.min(x-w/2,right-w));
  const py=above>=top?above:below+h<=bottom?below:y>(bottom+top)/2?top:bottom-h;
  return {x:Math.round(px),y:Math.round(py)};
}

// The profile is always a horizontal slice through the same movable probe.
function sectionDisplay(api,section,{scale,ceiling,front,probe,warp}){
  const {T,add,groups}=api;
  const holes=!!section.hole,source=section.sourceV||0;
  const carrier=holes?'Hole':'Electron',reference=holes?section.na:section.nd;
  const concentration=s=>holes?s.p:s.n;
  let z=front+.088;
  const half=scale*section.half, maxDepth=section.depth.at(-1);
  const ivHalf=4.2,W=11.7,H=2.98,cy=ceiling+2.04;
  const tex=api.texture(Math.round(140*W),Math.round(140*H),()=>{});
  const chart=add('energy',new T.Mesh(new T.PlaneGeometry(W,H),new T.MeshBasicMaterial({
    map:tex,transparent:true,depthWrite:false,toneMapped:false
  })),0,cy,z);
  chart.userData.passThrough=true;chart.renderOrder=6;
  const ctx=tex.image.getContext('2d'),u=tex.image.width/W;
  ctx.scale(u,u);ctx.lineCap='round';ctx.lineJoin='round';ctx.textBaseline='middle';
  const cx=W/2,x0=cx-half,x1=cx+half,top=.64,bottom=2.45;
  const compactPlot=matchMedia('(max-width:760px) and (orientation:portrait)');
  const blue='#6bbaff',ink='#e9f1ff',soft='#bcc7d6';
  function textAt(t,x,y,size,color,align='center',weight=560){
    if(compactPlot.matches)size*=size<.2?1.37:1.42;
    ctx.font=weight+' '+size+'px "Helvetica Neue", Arial, sans-serif';
    ctx.fillStyle=color;ctx.textAlign=align;
    ctx.fillText(t,x,y);
  }
  function stroke(x,y,X,Y,style,width=.012){
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);
    ctx.lineWidth=width;ctx.strokeStyle=style;ctx.stroke();
  }
  // Reuse the actual cutaway marker in the plot, with a transparent center.
  const diameter=.318;
  const circle=api.texture(192,192,c=>{
    c.beginPath();c.arc(96,96,64,0,2*Math.PI);
    c.lineWidth=50;c.strokeStyle='#ffffff';c.stroke();
    c.lineWidth=30;c.strokeStyle='#10467c';c.stroke();
  });
  const points=(section.columns-1)*8;
  const samples=new Float64Array(points+1);
  function label(v){
    return (Math.abs(v)<.0005?0:v).toFixed(3).replace('-','−')+(probe.curve==='energy'?' eV':' V');
  }
  function drawCurrent(){
    const {trace,ref,legend,x,y:amps,axis,log}=probe.iv;
    const {lo,hi}=trace;
    const toY=i=>log?Math.log10(Math.abs(i)):i;
    const values=[...trace.points,...(ref?.points||[])].map(r=>toY(r[1])).filter(Number.isFinite);
    const empty=!values.length;
    let loY=log?Math.floor(Math.min(...values)):Math.min(0,...values);
    let hiY=log?Math.ceil(Math.max(...values)):Math.max(0,...values);
    if(empty){loY=0;hiY=1;}
    if(loY===hiY)hiY=loY+1;
    const xp=v=>cx-ivHalf+2*ivHalf*(v-lo)/(hi-lo);
    const yp=i=>bottom-(toY(i)-loY)/(hiY-loY)*(bottom-top);
    const gold='#ebc27e',first=xp(lo),last=xp(hi);
    ctx.clearRect(0,0,W,H);
    const title=log?'|ID| · log (A)':'ID';
    textAt(title,first,.26,.25,ink,'left',610);
    textAt(mosAmp(log?Math.abs(amps):amps),last,.26,.27,blue,'right',620);
    if(legend){
      const size=Math.min(.185,8.25/legend.length);
      textAt(legend,cx,.26,compactPlot.matches?size*.76:size,gold);
    }
    const format=y=>log?'1e'+y:mosAmp(y).replace(' ','');
    if(!empty)for(const y of [loY,hiY]){
      const v=bottom-(y-loY)/(hiY-loY)*(bottom-top);
      stroke(first,v,last,v,'#656d78',.012);
      const tick=format(y);
      textAt(tick,first-.13,v,Math.min(.197,2.5/tick.length),soft,'right');
    }
    if(!log&&loY<0&&hiY>0)stroke(first,yp(0),last,yp(0),'#788899',.011);
    for(const v of [lo,hi])textAt(v.toFixed(2).replace('-','−'),xp(v),bottom+.23,.215,soft);
    textAt(axis+' (V)',cx,bottom+.23,.218,soft);
    stroke(xp(0),top,xp(0),bottom,'#686d73',.011);
    function path(data,color,dash){
      ctx.save();ctx.lineWidth=.041;ctx.strokeStyle=color;
      if(dash)ctx.setLineDash([.115,.082]);
      ctx.beginPath();
      let prior;
      for(const [v,i] of data.points){
        if(!Number.isFinite(yp(i))){prior=undefined;continue;}
        if(prior===undefined||(log&&i*prior<0))ctx.moveTo(xp(v),yp(i));
        else ctx.lineTo(xp(v),yp(i));
        prior=i;
      }
      ctx.stroke();ctx.restore();
    }
    if(ref)path(ref,gold,true);
    path(trace,blue,false);
    const px=xp(x),py=yp(amps);
    stroke(px,Number.isFinite(py)?py:top,px,bottom,'#aeccec',.014);
    if(Number.isFinite(py)){
      ctx.save();ctx.globalCompositeOperation='destination-out';
      ctx.beginPath();ctx.arc(px,py,diameter/3,0,2*Math.PI);ctx.fill();ctx.restore();
      ctx.drawImage(circle.image,px-diameter/2,py-diameter/2,diameter,diameter);
    }else textAt('Zero current',cx,top+.42,.21,ink);
    tex.needsUpdate=true;
  }
  function drawChart(resample,local){
    if(probe.iv)return drawCurrent();
    const {curve,h,x}=probe,energy=curve==='energy',density=curve==='density';
    if(resample)for(let i=0;i<=points;i++){
      const px=section.half*(2*i/points-1);
      const sample=section.sample(px,h);
      samples[i]=density?concentration(sample):sample.v;
    }
    const low=density?0:Math.min(holes?source-.315:-.68,Math.min(...samples)-.055);
    const high=density?1.09*Math.max(reference,...samples):holes?Math.max(source+.68,Math.max(...samples)+.055):Math.max(.315,Math.max(...samples)+.055);
    const logarithmic=density&&h===0;
    const gold='#ffc469';
    const floor=logarithmic?Math.min(13,Math.floor(Math.log10(Math.max(1e-40,Math.min(...samples))))):0;
    const y=v=>{
      if(logarithmic)return bottom-(bottom-top)*clamp((Math.log10(v)-floor)/(Math.max(19,Math.ceil(Math.log10(high)))-floor),0,1);
      const f=(v-low)/(high-low);
      return top+(energy&&!holes?f:1-f)*(bottom-top);
    };
    const px=cx+scale*x;
    const v=density?concentration(local):local.v,py=y(v);
    ctx.clearRect(0,0,W,H);
    textAt(logarithmic?carrier+(compactPlot.matches?' · log':' concentration · log'):density?carrier+' concentration':energy?carrier+' potential energy':'Electrostatic potential',cx-ivHalf,.268,.251,ink,'left',620);
    textAt(density?densityLabel(v,logarithmic||compactPlot.matches?Infinity:reference):label(energy?local.u:v),cx+ivHalf,.268,density ? .241:.278,blue,'right',650);
    if(logarithmic){
      for(const [n,label] of [[1e18,'10¹⁸'],[holes?section.nd:section.na,holes?'Nᴅ':'Nₐ'],[1e14,'10¹⁴']]){
        const ref=n===(holes?section.nd:section.na);
        stroke(x0,y(n),x1,y(n),ref?'#c9a265':'#545a63',ref?.014:.008);
        if(n<1e18||y(holes?section.nd:section.na)-y(n)>(compactPlot.matches?.29:.205))textAt(label,x0-.12,y(n),.19,ref?gold:soft,'right',510);
      }
      for(const {left,right} of probe.gaps){
        ctx.fillStyle='rgba(255,192,87,.13)';
        ctx.fillRect(cx+scale*left,top,scale*(right-left),bottom-top);
      }
    }else{
      const ref=density?reference:source;
      stroke(x0,y(ref),x1,y(ref),'#687485',.012);
      textAt(density?'1× D':energy?'0 eV':holes?'1.8 V':'0 V',x0-.12,y(ref),.19,soft,'right',510);
    }
    const trace=data=>{
      ctx.beginPath();
      for(let i=0;i<=points;i++){
        const x=x0+2*half*i/points,py=y(data[i]);
        if(i)ctx.lineTo(x,py);else ctx.moveTo(x,py);
      }
    };
    trace(samples);ctx.lineTo(x1,bottom);ctx.lineTo(x0,bottom);ctx.closePath();
    const grad=ctx.createLinearGradient(0,top,0,bottom);
    grad.addColorStop(0,'rgba(18,143,247,.30)');grad.addColorStop(1,'rgba(18,143,247,.015)');
    ctx.fillStyle=grad;ctx.fill();
    trace(samples);ctx.strokeStyle=blue;ctx.lineWidth=.042;ctx.stroke();
    if(logarithmic)for(const {left,right} of probe.gaps){
      ctx.save();
      ctx.beginPath();ctx.rect(cx+scale*left,top,scale*(right-left),bottom-top);ctx.clip();
      trace(samples);ctx.strokeStyle=gold;ctx.stroke();ctx.restore();
      if((right-left)*scale>.62)textAt(holes?'p < Nᴅ':'n < Nₐ',cx+scale*(left+right)/2,bottom+.19,.202,gold);
    }
    ctx.save();
    ctx.globalCompositeOperation='destination-out';
    ctx.beginPath();ctx.arc(px,py,diameter/3,0,2*Math.PI);ctx.fillStyle='#fff';ctx.fill();
    ctx.restore();
    ctx.drawImage(circle.image,px-diameter/2,py-diameter/2,diameter,diameter);
    const dx=section.gate*scale,contact=section.contact*scale;
    for(const pos of [cx-dx,cx+dx])stroke(pos,bottom-.065,pos,bottom+.032,'#7798b7',.018);
    textAt('S',cx-contact,bottom+.19,.208,soft);textAt('D',cx+contact,bottom+.19,.208,soft);
    tex.needsUpdate=true;
  }
  // One drag handle belongs to both readings. It survives hiding either
  // layer independently, including when the plot is tucked away.
  const handle=add('field',new T.Mesh(new T.PlaneGeometry(diameter,diameter),new T.MeshBasicMaterial({
    map:circle,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false
  })),0,0,z);
  handle.userData.passThrough=true;handle.renderOrder=5.89;
  // Draw a single outlined glyph starting at the rim. Its length is
  // compressed for visibility. Neither surface magnification nor energy
  // display mode changes the physical direction or magnitude.
  const outline=new Path2D(probeArrowPath);
  const glyphs={};
  for(const [mode,{color}] of Object.entries(probeVectors)){
    glyphs[mode]=api.texture(384,144,c=>{
      c.lineJoin='round';c.lineWidth=15;c.strokeStyle='#152236';c.stroke(outline);
      c.fillStyle=color;c.fill(outline);
    });
  }
  const arrow=add('field',new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
    map:glyphs[probe.vector],transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false
  })),0,0,z);
  arrow.renderOrder=5.8;arrow.userData.passThrough=true;
  function drawProbe(local){
    const owner=groups.field.visible?groups.field:groups.energy;
    if(handle.parent!==owner)owner.add(handle);
    const x=scale*probe.x,y=-scale*warp.show(probe.h);
    handle.position.set(x,y,z);
    const reading=probeVector(local,probe.vector);
    probe.report(reading);
    arrow.material.map=glyphs[probe.vector];
    arrow.visible=reading.visible;
    if(!arrow.visible)return;
    const {length,magnitude,x:fx,y:fy}=reading;
    const shift=(.121+.5*length)/magnitude;
    arrow.position.set(x+shift*fx,y+shift*fy,z);
    arrow.scale.set(length,.124+.155*length,1);
    arrow.rotation.z=Math.atan2(fy,fx);
  }
  // Project the top of the full arrow envelope, independent of the
  // instantaneous force. Bias sweeps therefore never move the click target.
  const origin=new T.Vector3(),upper=new T.Vector3();
  function placeReadout(camera){
    if(!groups.field.visible){probe.place(null);return;}
    camera.updateMatrixWorld();
    origin.copy(handle.position).add(groups.field.position);
    upper.copy(origin);upper.y+=.88;
    origin.project(camera);upper.project(camera);
    probe.place(origin,upper);
  }
  const plane=new T.Plane(new T.Vector3(0,0,1),-z),point=new T.Vector3(),ray=new T.Raycaster();
  let eye,cache=null,dragging=null,dx=0,dy=0;
  function hit(sx,sy){
    if(!eye)return false;
    ray.setFromCamera({x:sx,y:sy},eye);
    if(ray.ray.direction.z>-.12||!ray.ray.intersectPlane(plane,point))return false;
    point.x-=groups.energy.position.x;
    return true;
  }
  const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
  probe.pick=(sx,sy,mode)=>{
    if(!(groups.energy.visible||groups.field.visible)||!hit(sx,sy))return false;
    if(mode!=='drag'){
      const v=cy+.5*H-point.y;
      const graph=groups.energy.visible&&Math.abs(point.x)<=(probe.iv?ivHalf:half)+.08&&v>=top-.16&&v<=bottom+.15;
      const atHandle=Math.hypot(point.x-handle.position.x,point.y-handle.position.y)<.213;
      const onCut=Math.abs(point.x)<=half&&point.y<=0&&point.y>=-scale*maxDepth;
      const kind=graph?'profile':atHandle?'handle':onCut?'silicon':null;
      if(!kind||mode==='test')return kind;
      dragging=kind;
      dx=atHandle?point.x-handle.position.x:0;
      dy=atHandle?point.y-handle.position.y:0;
      if(atHandle)return kind;
    }
    if(dragging==='profile'&&probe.iv){
      probe.seek(clamp(.5+.5*point.x/ivHalf,0,1));return dragging;
    }
    const tx=clamp((point.x-dx)/scale,-section.half,section.half);
    probe.x=Math.abs(tx)<.003?0:tx;
    if(dragging!=='profile'){
      const depth=clamp((dy-point.y)/scale,0,maxDepth);
      probe.h=warp.depth(depth);
    }
    return dragging;
  };
  function draw(camera,changed){
    eye=camera;
    const {h,x,curve,vector}=probe,visible=groups.energy.visible,field=groups.field.visible;
    const narrow=compactPlot.matches;
    const resample=changed||!cache||narrow!==cache.narrow||probe.iv!==cache.iv||visible!==cache.visible||h!==cache.h||curve!==cache.curve;
    const moved=resample||x!==cache.x;
    if(moved||field!==cache.field||vector!==cache.vector){
      const local=section.sample(x,h);
      if(visible&&moved)drawChart(resample,local);
      drawProbe(local);
      cache={h,x,curve,vector,visible,field,iv:probe.iv,narrow};
    }
    placeReadout(camera);
  }
  draw.section=(front,enabled)=>{
    const next=front+.088;
    for(const group of [groups.field,groups.energy])for(const mesh of group.children){
      mesh.position.z+=next-z;mesh.layers.set(enabled?0:1);
    }
    z=next;plane.constant=-z;eye=cache=dragging=null;
  };
  draw.dispose=()=>{for(const glyph of Object.values(glyphs))glyph.dispose();};
  return draw;
}
