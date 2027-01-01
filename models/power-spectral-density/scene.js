'use strict';
(()=>{
 const el=id=>document.getElementById(id);
 const drawn=psdSamples('tones',7);
 let exactTime=0,focusHz=1;
 let drive='voltage',resistance=1,spectrum='load',sample=8;
 let load=psdLoad(drive,resistance,spectrum);
 const lastStage=5;
 function titleAt(i){
   const v=drive==='voltage';
   return ['Time signal','Frequency bands',v?'Voltage squared':'Current squared',
     v?'Power · v² / R':'Power · i² R','Mean power',spectrum==='load'?'Power in R':'Signal PSD'][i];
 }
 let source='white',seed=471,width=4,index=0,solo=false,fitY=false,progress=0,analysis,stage=0,revision=0;
 let setProgress,setBand,redraw,setPlaying,pick;
 const pretty=x=>Math.abs(x)<1e-9?'0':x<0?'−'+pretty(-x):x<.01?String(+x.toPrecision(2)):String(+x.toFixed(2));
 const bandName=b=>b.start===b.end?b.start+' Hz':b.start+'–'+b.end+' Hz';
 const mix=(a,b,t)=>a+(b-a)*t;
 function readings(){
   const b=analysis.bands[index],i=Math.round(progress);
   const compare=i>0&&i<lastStage;
   el('comparison').hidden=!compare;
   el('numbers').hidden=compare;
   el('timeRow').hidden=i===4;
   el('meanRow').hidden=i!==4;
   const rms=pretty(b.rms)+' '+load.unit;
   el('meanRms').textContent=el('rms').textContent=rms;
   el('power').textContent=pretty(b.meanSquare)+' '+load.unit+'²';
   el('watts').textContent=pretty(b.meanSquare*load.factor)+' W';
   el('density').textContent=pretty(b.density*load.psdFactor)+' '+load.psdUnit;
   if(compare){
     const m=psdComparison(analysis,load,i,sample,index);
     for(const id of ['full','sum','band'])el(id+'Value').textContent=pretty(m[id])+' '+m.unit;
   }
 }
 function update(){
   revision++;
   el('solo').setAttribute('aria-pressed',solo);
   el('fitY').setAttribute('aria-pressed',fitY);
   el('freq').textContent=bandName(analysis.bands[index]);
   readings();
   redraw();
 }
 function calculate(refocus=false){
   analysis=psdRecord(source,seed,drawn,width);
   if(refocus)focusHz=psdFocus(analysis);
   index=Math.floor((focusHz-1)/width);
   el('phases').hidden=!['white','flicker'].includes(source);
   el('editor').hidden=source!=='draw';
   el('band').max=analysis.bands.length;
   setBand(index+1);
 }
 function hold(){setPlaying(false);}
 function jump(t){hold();setProgress(t);}
 function control(api){
   // rangeControl updates the initial readings before the viewer can draw.
   setPlaying=api.setPlaying;redraw=()=>{};
   el('clock').append(el('playback'));
   el('reset').title='Reset the lesson and view';
   el('reset').setAttribute('aria-label',el('reset').title);
   el('playback').querySelector('.timing>span').textContent='Transform';
   el('play').title='Play or pause the transform (Space)';
   const buttons=[...el('stops').querySelectorAll('button')];
   buttons.forEach((b,i)=>b.onclick=()=>jump(i));
   setProgress=rangeControl('progress',v=>{
     const oldStage=Math.round(progress);
     exactTime=progress=v;
     const phases=spectrumStage(v),between=phases.findIndex(p=>p>0&&p<1);
     stage=between>=0?-1:Math.round(v);
     const title=stage<0?buttons[between].textContent+' → '+buttons[between+1].textContent:titleAt(stage);
     buttons.forEach((b,i)=>b.setAttribute('aria-pressed',i===stage));
     el('phase').textContent=title;
     if(oldStage!==Math.round(v))readings();
     revision++;redraw();return title;
   });
   for(const action of ['pointerdown','input'])el('progress').addEventListener(action,hold);
   // A source or frequency change should land on a measurable stage, even
   // when made halfway through a morph. Scrubbing itself remains continuous.
   const inspect=(earliest=0)=>jump(Math.max(earliest,Math.round(progress)));
   analysis=psdRecord(source,seed,drawn,width);
   setBand=rangeControl('band',v=>{index=v-1;update();return bandName(analysis.bands[index]);});
   el('band').addEventListener('input',()=>{focusHz=psdFocus(analysis,analysis.bands[index]);});
   for(const action of ['pointerdown','input'])el('band').addEventListener(action,()=>inspect(1));
   const setSample=rangeControl('sample',v=>{
     sample=v;
     const time=String(1000*v/sampleCount)+' ms';
     el('sampleTime').textContent=time;
     update();return time;
   });
   for(const action of ['pointerdown','input'])el('sample').addEventListener(action,()=>inspect(1));
   function changeLoad(){
     load=psdLoad(drive,resistance,spectrum);
     inspect();update();
   }
   const showR=editableRange(el('resistance'),el('ohms'),{
     unit:'Ω',digits:1,hold,commit:value=>{resistance=value;showR(value);changeLoad();}
   });
   showR(resistance);
   el('drive').onchange=e=>{drive=e.target.value;changeLoad();};
   el('spectrum').onchange=e=>{
     spectrum=e.target.value;
     load=psdLoad(drive,resistance,spectrum);
     jump(lastStage);update();
   };
   el('widthHz').onchange=e=>{
     inspect(1);
     width=Number(e.target.value);calculate();
   };
   el('fitY').onclick=()=>{hold();fitY=!fitY;update();};
   el('solo').onclick=()=>{inspect(1);solo=!solo;update();};
   el('source').onchange=e=>{
     source=e.target.value;seed=471;solo=false;inspect();calculate(true);
     if(source==='draw'){setProgress(0);draw();}
   };
   el('phases').onclick=()=>{inspect();seed+=937;calculate();};
   let previous=null,cursor=0;
   const canvas=el('sketch'),ctx=canvas.getContext('2d');
   function draw(){
     ctx.clearRect(0,0,600,160);ctx.strokeStyle='#45454b';ctx.lineWidth=2;
     ctx.beginPath();ctx.moveTo(0,80);ctx.lineTo(600,80);ctx.stroke();
     ctx.lineWidth=4;ctx.strokeStyle='#f5c66f';ctx.beginPath();
     drawn.forEach((v,i)=>ctx.lineTo(i*600/63,80-4.5*v));ctx.stroke();
     ctx.beginPath();ctx.fillStyle='#fff';ctx.arc(cursor*600/63,80-4.5*drawn[cursor],5,0,Math.PI*2);ctx.fill();
   }
   const sketch=e=>{
     const r=canvas.getBoundingClientRect(),u=(e.clientX-r.left)/r.width,v=(e.clientY-r.top)/r.height;
     cursor=Math.max(0,Math.min(63,Math.round(63*u)));
     const value=Math.max(-16,Math.min(16,(.5-v)*160/4.5));
     if(previous!==null&&cursor!==previous){
       const original=drawn[previous];
       for(let j=Math.min(previous,cursor);j<=Math.max(previous,cursor);j++)drawn[j]=mix(original,value,(j-previous)/(cursor-previous));
     }
     drawn[cursor]=value;previous=cursor;draw();calculate();
   };
   canvas.onpointerdown=e=>{if(e.button!==0)return;hold();canvas.setPointerCapture(e.pointerId);previous=null;sketch(e);};
   canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))sketch(e);};
   canvas.onpointerup=e=>{if(previous!==null)sketch(e);previous=null;};
   canvas.onpointercancel=canvas.onlostpointercapture=()=>{previous=null;};
   canvas.onkeydown=e=>{
     if(!/^Arrow/.test(e.key))return;
     hold();e.preventDefault();e.stopPropagation();
     cursor=Math.min(63,Math.max(0,cursor+(e.key==='ArrowRight')-(e.key==='ArrowLeft')));
     drawn[cursor]=Math.min(16,Math.max(-16,drawn[cursor]+(e.key==='ArrowUp')-(e.key==='ArrowDown')));
     calculate();draw();
   };
   el('erase').onclick=()=>{hold();drawn.fill(0);draw();calculate();};
   function reset(){
     source='white';seed=471;width=4;focusHz=1;solo=false;fitY=false;
     drive='voltage';resistance=1;spectrum='load';load=psdLoad(drive,resistance,spectrum);
     el('drive').value=drive;el('spectrum').value=spectrum;showR(resistance);setSample(8);
     previous=null;drawn.set(psdSamples('tones',7));cursor=0;
     el('widthHz').value=width;el('source').value=source;
     el('rate').value='1';el('rate').oninput();
     calculate();setProgress(0);setPlaying(!api.reduced.matches);
   }
   // Reset the clock without changing the view when replaying the last stage.
   el('play').addEventListener('click',()=>{if(progress===lastStage&&!el('play').classList.contains('still'))setProgress(0);});
   redraw=api.redraw;
   return {reset};
 }
 function build(api){
   const {T,add,texture}=api;
   const gold=0xffce70,teal=0x72e9e1,ice=0x80acfc;
   const material=(color,opacity=1)=>new T.MeshBasicMaterial({color,opacity,transparent:true,
     side:T.DoubleSide,depthWrite:false,toneMapped:false,forceSinglePass:true});
   const object=(geometry,mat,order=1)=>{
     const mesh=add('plot',new T.Mesh(geometry,mat),0,0,0);
     mesh.frustumCulled=false;mesh.renderOrder=order;return mesh;
   };
   const unit=new T.BoxGeometry();
   const bar=(color,opacity,order)=>object(unit,material(color,opacity),order);
   function place(m,x,y,z,w,h,d){m.position.set(x,y,z);m.scale.set(w,h,d);}
   // A strip for the area and a round, screen-facing crest for each band.
   // Each vertex stays on the same sample as the transform is scrubbed.
   const count=sampleCount*traceSteps, rings=6;
   const circle=Array.from({length:rings},(_,l)=>{
     const angle=l*Math.PI*2/rings;
     return [Math.cos(angle),Math.sin(angle)];
   });
   function strip(stride,shade,closed=false){
     const vertices=new T.BufferAttribute(new Float32Array((count+1)*stride*3),3);
     vertices.setUsage(T.DynamicDrawUsage);
     const geo=new T.BufferGeometry(),triangles=[];
     for(let s=0;s<count;s++)for(let j=0;j<(closed?stride:stride-1);j++){
       const a=s*stride+j,b=s*stride+(j+1)%stride;
       triangles.push(a,b,a+stride,b,b+stride,a+stride);
     }
     geo.setAttribute('position',vertices);geo.setIndex(triangles);
     return {vertices,mesh:object(geo,shade)};
   }
   const bead=new T.SphereGeometry(1,14,10);
   const pool=Array.from({length:sampleCount/2+1},()=>({
     dot:object(bead,material(teal),26),stem:bar(teal,.72,20),
     line:strip(rings,material(teal),true),area:strip(2,material(teal)),
     bottom:bar(teal,.35,1),column:bar(teal,.8,2),cap:bar(teal,1,3),
     left:bar(teal,.52,2),right:bar(teal,.52,2)
   }));
   const axis=bar(0xd2deeb,.61,12),vertical=bar(0xd2deeb,.58,12),depth=bar(0xa8c5da,.55,12);
   const guides=Array.from({length:5},()=>bar(0xc7d7eb,.14,0));
   const ticks=Array.from({length:5},()=>bar(0xdce2ea,.62,13));
   // Repaint a fixed label texture only on a change of text.
   function label(ink='#d9e1ec'){
     const map=texture(768,112,()=>{}),c=map.image.getContext('2d');
     const m=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,depthTest:false,toneMapped:false}));
     add('plot',m,0,0,0);m.renderOrder=100;
     let last,scale=.28;
     return {move(value,x,y,z,h=.28,visible=true){
       m.visible=visible;
       scale=h;
       if(last!==value&&visible){
         last=value;c.clearRect(0,0,768,112);c.textAlign='center';c.textBaseline='middle';
         c.font='550 67px "Helvetica Neue",Arial,sans-serif';c.lineWidth=11;c.lineJoin='round';
         c.strokeStyle='#101116';c.strokeText(value,384,57,750);c.fillStyle=ink;c.fillText(value,384,57,750);map.needsUpdate=true;
       }
       m.position.set(x,y,z);
     },resize(k){m.scale.set(768/112*scale*k,scale*k,1);}};
   }
   const quantity=label(),timeLabel=label(),freqLabel=label(),selection=label('#ffda88');
   const meanTags=Array.from({length:3},()=>label('#d4ecfc'));
   const fullTag=label('#eff4ff'),cursorGuide=bar(0xe2edf7,.51,16);
   const ruler=Array.from({length:5},()=>({tick:bar(0xdce2ea,.70,13),text:label('#cbd4e0')}));
   const tickLabels=ticks.map(()=>label('#bfc5d0'));
   const labels=[quantity,timeLabel,freqLabel,selection,fullTag,...meanTags,...ruler.map(r=>r.text),...tickLabels];
   const points=new T.InstancedMesh(new T.SphereGeometry(1,10,8),material(0xffe2a8),sampleCount);
   add('plot',points,0,0,0);points.renderOrder=18;points.frustumCulled=false;
   const transform=new T.Matrix4();
   const ys=new Float64Array(count+1);
   const span=10.4;
   let last=-1,targets=[],mobile=false;
   const normal=new T.Vector3(0,0,1),plane=new T.Plane(),point=new T.Vector3();
   const a=new T.Vector3(),bEnd=new T.Vector3(),bounds=new T.Box3();
   function paint(){
     const [spread,square,power,mean,pack]=spectrumStage(progress);
     const {bands,traces}=analysis;
     const scale=psdRulers(analysis,fitY,solo,index,load);
     const folded=pack===1,flat=spread===0;
     // Give every mean its own horizontal slot before bringing rows forward.
     const slot=Math.min(1,pack*2),settle=Math.max(0,pack*2-1);
     const rows=bands.length, single=flat||solo;
     const extent=3.84,half=extent*.5*(1-square);
     const baseline=.2+half;
     const gain=extent/(2*scale.current),signalGain=extent/(2*scale.signal);
     const lift=extent*mix(1/scale.squared,load.factor/scale.watts,power);
     const fullH=extent*load.psdFactor/scale.density;
     const zSpan=single?0:8.1*spread*(1-settle);
     const baseZ=zSpan/2;
     const withTime=stage>=1&&stage<=3;
     const xTime=span*(sample/sampleCount-.5);
     const cursorSize=mobile?.108:.067;
     cursorGuide.visible=withTime&&!single;
     place(cursorGuide,xTime,baseline,0,.018,.018,zSpan);
     const frequencyEnd=-zSpan*.22;
     const complete={meanSquare:analysis.rms**2,density:0};
     const atMean=stage===4;
     const labeledMeans=atMean&&!single&&bands.filter(b=>b.meanSquare>analysis.floor).length<=3;
     const fullText=atMean?'Full · '+pretty(complete.meanSquare*load.factor)+' W':'Full signal';
     fullTag.move(fullText,-span/2-(mobile?1.25:1),baseline,-baseZ,mobile?.31:.35,!single&&stage>=1&&stage<lastStage);
     for(const tag of meanTags)tag.move('',0,0,0,.32,false);
     let tagIndex=0;
     targets=[];
     for(let i=0;i<pool.length;i++){
       const full=i===pool.length-1;
       const {line,area,bottom,column,cap,left,right,dot,stem}=pool[i];
       const b=full?complete:bands[i],chosen=!full&&i===index;
       const show=full?!single&&slot<1:!!b&&(!single||chosen);
       const nonzero=show&&b.meanSquare>analysis.floor;
       line.mesh.visible=area.mesh.visible=bottom.visible=show&&!folded;
       column.visible=cap.visible=!full&&nonzero&&pack>0;
       left.visible=right.visible=!full&&nonzero&&pack>.4;
       stem.visible=dot.visible=withTime&&show&&(full||chosen||nonzero);
       if(!show)continue;
       const tint=full?new T.Color(0xeff4ff):new T.Color(ice).lerp(new T.Color(teal),1-i/(rows-1));
       if(chosen)tint.setHex(gold);
       const z=single?0:full?-baseZ:mix(baseZ,frequencyEnd,i/(rows-1));
       const cx=full?0:mix(0,span*((i+.5)/rows-.5),slot);
       const w=full?span:mix(span,span/rows,slot);
       const x0=cx-w/2;
       const ymax=mix(b.meanSquare*lift,b.density*fullH,settle);
       const alpha=chosen?1:full?spread*(1-slot):spread*(rows>12?.64:.85);
       bottom.material.color.copy(tint);bottom.material.opacity=alpha*((chosen||nonzero) ? .35 : .12);
       place(bottom,cx,baseline,z,w,.014,.018);
       line.mesh.material.color.copy(tint);line.mesh.material.opacity=alpha*(1-pack);
       area.mesh.material.color.copy(tint);area.mesh.material.opacity=alpha*(chosen?.19+.31*square:.07+.13*square)*(1-pack);
       line.mesh.renderOrder=chosen?17:full?8:6;area.mesh.renderOrder=chosen?5:2;
       const trace=full?traces.ac:traces.bands[i];
       // Empty bands only need a baseline once separation has finished.
       if(!nonzero&&!chosen&&!full&&spread===1)line.mesh.visible=area.mesh.visible=false;
       if(line.mesh.visible){
         for(let j=0;j<=count;j++){
           const k=j===count?0:j,v=trace[k];
           const ac=mix(traces.ac[k]*signalGain,v*gain,spread);
           const p=mix(v*v,b.meanSquare,mean)*lift;
           ys[j]=baseline+mix(mix(ac,p,square),ymax,settle);
         }
         const radius=chosen?.024:full?.021:rows>12?.012:.017;
         const dx=w/count;
         for(let j=0;j<=count;j++){
           const x=x0+w*j/count,y=ys[j];
           area.vertices.setXYZ(2*j,x,baseline,z);
           area.vertices.setXYZ(2*j+1,x,y,z);
           const dy=ys[Math.min(j+1,count)]-ys[Math.max(0,j-1)];
           const run=dx*(j===0||j===count?1:2),normalScale=radius/Math.sqrt(run*run+dy*dy);
           for(let l=0;l<rings;l++){
             const r=normalScale*circle[l][0];
             line.vertices.setXYZ(j*rings+l,x-dy*r,y+run*r,z+radius*circle[l][1]);
           }
           if(chosen&&single&&j<count&&j%traceSteps===0)
             points.setMatrixAt(j/traceSteps,transform.makeScale(.039,.039,.039).setPosition(x,y,z));
         }
         if(dot.visible){
           const y=ys[sample*traceSteps],size=cursorSize*(full||chosen?1:rows>12?.56:.8);
           dot.material.color.copy(tint);stem.material.color.copy(tint);
           place(dot,xTime,y,z,size,size,size);
           place(stem,xTime,(baseline+y)/2,z,.016,Math.abs(y-baseline),.016);
         }
         area.vertices.needsUpdate=line.vertices.needsUpdate=true;
       }
       if(full)continue;
       for(const part of [column,cap,left,right])part.material.color.copy(tint);
       column.material.opacity=pack*(chosen?.75:.44);cap.material.opacity=pack*.99;
       // A deep top face can make a very low bar look taller than its value.
       const d=Math.min(.25,.14*ymax);
       const edge=Math.min(.018,ymax*.1);
       place(column,cx,baseline+ymax/2,z-d/2,w*.997,ymax,d);
       place(cap,cx,baseline+ymax-edge/2,z-d/2,w,edge,d);
       for(const [part,sign] of [[left,-1],[right,1]]){
         place(part,cx+sign*w*.5,baseline+ymax/2,z,.011,ymax,Math.min(.015,d));
         part.material.opacity=pack*(chosen?.95:.43);
       }
       if(labeledMeans&&nonzero){
         const watts=pretty(b.meanSquare*load.factor)+' W';
         meanTags[tagIndex++].move(mobile?watts:bandName(b)+' · '+watts,span/2+(mobile?.89:1.36),baseline,z,mobile?.28:.34);
       }
       if(chosen){
         // Put the tag on the front face of a tall column, clear of the axis title.
         const tagY=baseline+(ymax>1.1?ymax-.47:ymax+.68);
         selection.move(bandName(b),folded?cx:x0+w+.89,folded?tagY:baseline,z,mobile ? .31 : .36,!flat&&stage>=0&&!(labeledMeans&&nonzero));
       }
       targets.push({i,z,d,x0,w,baseline,ymax,vertices:line.mesh.visible?area.vertices:null});
     }
     points.visible=single&&mean<1;points.material.opacity=(1-mean)*(solo?1:1-spread);
     if(points.visible)points.instanceMatrix.needsUpdate=true;
     // Align ticks with the front edge and keep text below negative peaks.
     const axisY=.2,topY=axisY+extent;
     const yunit=folded?load.psdUnit:power===1?'W':square===1?load.unit+'²':load.unit;
     const tickMax=folded?scale.density:power===1?scale.watts:square===1?scale.squared:flat?scale.signal:scale.current;
     place(axis,0,axisY,baseZ,span+.08,.015,.018);
     place(vertical,-span/2,axisY+extent/2,baseZ,.015,extent+.12,.015);
     depth.visible=zSpan>.3;place(depth,span/2+.14,baseline,(baseZ+frequencyEnd)/2,.015,.015,baseZ-frequencyEnd);
     const measured=stage>=0||(!fitY&&spread<1);
     quantity.move(yunit,-span/2,topY+(mobile ? .98 : .56),baseZ,.38,measured);
     ruler.forEach(({tick,text},i)=>{
       const value=(square===0?i/2-1:i/4)*tickMax;
       const y=axisY+i*extent/4;
       tick.visible=measured;
       place(tick,-span/2-.06,y,baseZ,.15,.018,.018);
       const tickText=(value<0?'−':'')+pretty(Math.abs(value));
       text.move(tickText,-span/2-(mobile ? .66 : .53),y,baseZ,tickText.length>4&&mobile ? .25 : .30,measured);
     });
     timeLabel.move(folded?'Frequency  ·  Hz':'Time  ·  s',0,axisY-1.04,baseZ,.37,pack===0||folded);
     freqLabel.move(mobile?'Hz':'Frequency   ·   Hz',span/2+(mobile?.66:1.48),baseline,frequencyEnd-.52,.33,zSpan>3&&pack===0&&!labeledMeans&&(!mobile||index<rows-2));
     ticks.forEach((tick,i)=>{
       const hz=i===0?1:i*8;
       const x=span*((folded?(hz-.5)/32:i/4)-.5);
       tick.visible=pack===0||folded;
       place(tick,x,axisY-.04,baseZ,.016,.12,.022);
       place(guides[i],x,baseline,0,.012,.013,zSpan+.05);
       guides[i].visible=zSpan>.01&&pack===0;
       tickLabels[i].move(folded?String(hz):String(i/4),x,axisY-.36,baseZ,.32,tick.visible);
     });
   }
   pick=ray=>{
     if(stage<1||solo)return;
     // Test the actual traces and column faces in the current camera view.
     let hit=-1,best=Infinity,fill=-1,near=Infinity;
     for(const {i,z,d,x0,w,baseline,ymax,vertices} of targets){
       if(stage===lastStage){
         bounds.min.set(x0,baseline-.03,z-d);
         bounds.max.set(x0+w,baseline+Math.max(.06,ymax),z);
         if(ray.intersectBox(bounds,point)){
           const dist=point.distanceToSquared(ray.origin);
           if(dist<best){hit=i;best=dist;}
         }
         continue;
       }
       // Reuse precisely the same sampled geometry that was painted.
       const y=j=>vertices?vertices.getY(2*j+1):baseline;
       a.set(x0,y(0),z);
       for(let j=1;j<=count;j++){
         bEnd.set(x0+w*j/count,y(j),z);
         const d=ray.distanceSqToSegment(a,bEnd);
         if(d<.075**2&&d<best){best=d;hit=i;}
         a.copy(bEnd);
       }
       plane.set(normal,-z);
       if(!ray.intersectPlane(plane,point)||point.x<x0||point.x>x0+w)continue;
       const u=(point.x-x0)*count/w,k=Math.min(count-1,Math.floor(u));
       const crest=mix(y(k),y(k+1),u-k);
       if((point.y-baseline)*(point.y-crest)<=0||Math.abs(point.y-baseline)<.045){
         const dist=point.distanceToSquared(ray.origin);
         if(dist<near){near=dist;fill=i;}
       }
     }
     if(hit===-1)hit=fill;
     if(hit===-1)return;
     hold();focusHz=psdFocus(analysis,analysis.bands[hit]);setBand(hit+1);
   };
   return {advance(dt){
     if(progress>=lastStage)setProgress(0);
     const next=Math.min(lastStage,exactTime+dt/1.45);
     setProgress(next);exactTime=next;
     if(progress>=lastStage)hold();
   },present(){
     const compact=matchMedia('(max-width:760px) and (orientation:portrait)').matches;
     if(last!==revision||mobile!==compact){last=revision;mobile=compact;paint();}
     const k=mobile?2.08:1;
     for(const m of labels)m.resize(k);
   }};
 }
 createViewer({title:'Power Spectral Density',subtitle:'',width:12.3,depth:9.1,base:-.46,top:4.6,gridStep:.7,cut:0,
   orbitOnly:true,animation:true,baseLayer:'plot',layers:[['plot','Spectrum','#f1c36e','Waveforms and spectral density']],
   home:{az:.29,el:.73,lens:0,zoom:1.04},controls:control,build,pick:ray=>pick?.(ray)});
})();
