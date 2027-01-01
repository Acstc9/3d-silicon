'use strict';
(()=>{
 const el=id=>document.getElementById(id);
 const drawn=psdSamples('tones',7);
 let exactTime=0,focusHz=1;
 const labels=['Time signal','Frequency bands','Current squared','Mean square','Power density'];
 let source='white',seed=471,width=4,index=0,solo=false,progress=0,analysis,stage=0,revision=0;
 let setProgress,setBand,redraw,setPlaying,pick;
 const pretty=x=>x<1e-9?'0':x<.01?x.toPrecision(2):String(+x.toFixed(2));
 const bandName=b=>b.start===b.end?b.start+' Hz':b.start+'–'+b.end+' Hz';
 const mix=(a,b,t)=>a+(b-a)*t;
 function update(){
   revision++;
   const b=analysis.bands[index];
   el('solo').setAttribute('aria-pressed',solo);
   el('rms').textContent=pretty(b.rms)+' nA';
   el('power').textContent=pretty(b.meanSquare)+' nA²';
   el('density').textContent=pretty(b.density)+' nA²/Hz';
   el('freq').textContent=bandName(b);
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
     exactTime=progress=v;
     const phases=spectrumStage(v),between=phases.findIndex(p=>p>0&&p<1);
     stage=between>=0?-1:Math.round(v);
     const title=stage<0?buttons[between].textContent+' → '+buttons[between+1].textContent:labels[stage];
     buttons.forEach((b,i)=>b.setAttribute('aria-pressed',i===stage));
     el('phase').textContent=title;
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
   el('widthHz').onchange=e=>{
     inspect(1);
     width=Number(e.target.value);calculate();
   };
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
     source='white';seed=471;width=4;focusHz=1;solo=false;
     previous=null;drawn.set(psdSamples('tones',7));cursor=0;
     el('widthHz').value=width;el('source').value=source;
     el('rate').value='1';el('rate').oninput();
     calculate();setProgress(0);setPlaying(!api.reduced.matches);
   }
   // Reset the clock without changing the view when replaying the last stage.
   el('play').addEventListener('click',()=>{if(progress===4&&!el('play').classList.contains('still'))setProgress(0);});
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
   const pool=Array.from({length:sampleCount/2},()=>({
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
   const quantity=label(),timeLabel=label(),freqLabel=label(),selection=label('#ffda88'),scaleLabel=label(),negLabel=label(),zeroLabel=label();
   const tickLabels=ticks.map(()=>label('#bfc5d0'));
   const labels=[quantity,timeLabel,freqLabel,selection,scaleLabel,negLabel,zeroLabel,...tickLabels];
   const points=new T.InstancedMesh(new T.SphereGeometry(1,10,8),material(0xffe2a8),sampleCount);
   add('plot',points,0,0,0);points.renderOrder=18;points.frustumCulled=false;
   const transform=new T.Matrix4();
   const ys=new Float64Array(count+1);
   const span=10.4;
   let last=-1,targets=[],mobile=false;
   const normal=new T.Vector3(0,0,1),plane=new T.Plane(),point=new T.Vector3();
   const a=new T.Vector3(),bEnd=new T.Vector3(),bounds=new T.Box3();
   function paint(){
     const [spread,square,mean,pack]=spectrumStage(progress);
     const {bands,traces,peak,bandPeak,densityPeak,rowGap}=analysis;
     const folded=pack===1,flat=spread===0;
     // Give every mean its own horizontal slot before bringing rows forward.
     const slot=Math.min(1,pack*2),settle=Math.max(0,pack*2-1);
     const rows=bands.length, single=flat||solo;
     const baseline=mix(mix(2.2,1.72,spread),.2,square);
     const height=single?1.93:Math.min(1.4,Math.max(3.8/rows,2.5*rowGap));
     const powerHeight=single?3.75:Math.min(3.25,Math.max(6.4/rows,4*rowGap));
     const divisor=bandPeak**2;
     const lift=powerHeight/divisor;
     const fullH=3.85/densityPeak;
     const zSpan=single?0:7.45*spread*(1-settle);
     const plotZ=single?0:zSpan/2;
     const zFront=plotZ+settle*.36;
     targets=[];
     for(let i=0;i<pool.length;i++){
       const {line,area,bottom,column,cap,left,right}=pool[i],b=bands[i];
       const chosen=i===index,show=!!b&&(!single||chosen);
       const nonzero=show&&b.meanSquare>analysis.floor;
       line.mesh.visible=area.mesh.visible=bottom.visible=show&&!folded;
       column.visible=cap.visible=nonzero&&pack>0;
       left.visible=right.visible=nonzero&&pack>.4;
       if(!show)continue;
       const fade=spread;
       const tint=new T.Color(ice).lerp(new T.Color(teal),1-i/(rows-1));
       if(chosen)tint.setHex(gold);
       const z=single?0:zSpan*(.5-i/(rows-1));
       const cx=mix(0,span*((i+.5)/rows-.5),slot);
       const w=mix(span,span/rows,slot);
       const x0=cx-w/2;
       const ymax=mix(b.meanSquare*lift,b.density*fullH,settle);
       const alpha=chosen?1:fade*(rows>12?.64:.82);
       bottom.material.color.copy(tint);bottom.material.opacity=alpha*((chosen||nonzero) ? .35 : .12);
       place(bottom,cx,baseline,z,w,.014,.018);
       line.mesh.material.color.copy(tint);line.mesh.material.opacity=alpha*(1-pack);
       area.mesh.material.color.copy(tint);area.mesh.material.opacity=alpha*(chosen?.19+.31*square:.07+.13*square)*(1-pack);
       line.mesh.renderOrder=chosen?17:6;area.mesh.renderOrder=chosen?5:2;
       const trace=traces.bands[i];
       // Empty bands only need a baseline once separation has finished.
       if(!nonzero&&!chosen&&spread===1)line.mesh.visible=area.mesh.visible=false;
       if(line.mesh.visible){
         for(let j=0;j<=count;j++){
           const k=j===count?0:j,v=trace[k],initial=traces.ac[k]/peak*1.92;
           const ac=mix(initial,v/bandPeak*height,spread);
           const p=mix(v*v,b.meanSquare,mean)*lift;
           ys[j]=baseline+mix(mix(ac,p,square),ymax,settle);
         }
         const radius=chosen?.024:rows>12?.012:.017;
         const dx=w/count;
         for(let j=0;j<=count;j++){
           const x=x0+w*j/count,y=ys[j];
           area.vertices.setXYZ(2*j,x,baseline,z);
           area.vertices.setXYZ(2*j+1,x,y,z);
           const dy=ys[Math.min(j+1,count)]-ys[Math.max(0,j-1)];
           const run=dx*(j===0||j===count?1:2),scale=radius/Math.sqrt(run*run+dy*dy);
           for(let l=0;l<rings;l++){
             const r=scale*circle[l][0];
             line.vertices.setXYZ(j*rings+l,x-dy*r,y+run*r,z+radius*circle[l][1]);
           }
           if(chosen&&single&&j<count&&j%traceSteps===0)
             points.setMatrixAt(j/traceSteps,transform.makeScale(.039,.039,.039).setPosition(x,y,z));
         }
         area.vertices.needsUpdate=line.vertices.needsUpdate=true;
       }
       for(const part of [column,cap,left,right])part.material.color.copy(tint);
       column.material.opacity=pack*(chosen?.75:.44);cap.material.opacity=pack*.99;
       const d=.72*settle+.018*(1-settle);
       place(column,cx,baseline+ymax/2,z,w*.997,Math.max(.0001,ymax),d);
       place(cap,cx,baseline+ymax,z,w,.027,d);
       for(const [part,sign] of [[left,-1],[right,1]]){
         place(part,cx+sign*w*.5,baseline+ymax/2,z+d/2,.011,ymax,.015);
         part.material.opacity=pack*(chosen?.95:.43);
       }
       if(chosen){
         // Put the tag on the front face of a tall column, clear of the axis title.
         const tagY=baseline+(ymax>1.1?ymax-.47:ymax+.68);
         const inset=mobile&&i===0&&!single ? .68 : .93;
         selection.move(bandName(b),folded?cx:x0-inset,folded?tagY:baseline+(square===1?.33:0),folded?d/2:z,mobile ? .31 : .36,!flat&&stage>=0);
       }
       targets.push({i,z,x0,w,baseline,ymax,vertices:line.mesh.visible?area.vertices:null});
     }
     points.visible=single&&mean<1;points.material.opacity=(1-mean)*(solo?1:1-spread);
     if(points.visible)points.instanceMatrix.needsUpdate=true;
     const baseZ=zFront;
     // Align ticks with the front edge and keep text below negative peaks.
     const half=mix(1.92,height,spread)*(1-square);
     const axisY=baseline-half-.12*(1-square);
     const topY=baseline+half+square*mix(powerHeight,3.85,settle);
     const yunit=folded?'nA²/Hz':square>.55?'nA²':'nA';
     const tickMax=folded?densityPeak:square>.55?divisor:flat?peak:bandPeak;
     const vHeight=folded?3.85:square>.55?powerHeight:flat?1.92:height;
     place(axis,0,axisY,baseZ,span+.08,.015,.018);
     place(vertical,-span/2,(axisY+topY)/2,baseZ,.015,topY-axisY+.12,.015);
     depth.visible=zSpan>.3;place(depth,span/2+.28,baseline,0,.015,.015,zSpan);
     const quantitative=stage>=0&&(flat||folded||solo);
     quantity.move(yunit,-span/2,Math.max(topY+.70,baseline+1.14),baseZ,.38,stage>=0||spread<1);
     scaleLabel.move(pretty(tickMax),-span/2-.75,baseline+vHeight,baseZ,.31,quantitative);
     negLabel.move('−'+pretty(tickMax),-span/2-.84,baseline-vHeight,baseZ,.31,quantitative&&square===0);
     zeroLabel.move('0',-span/2-.48,baseline,baseZ,.31,flat);
     timeLabel.move(folded?'Frequency  ·  Hz':'Time  ·  s',0,axisY-1.04,baseZ,.37,pack===0||folded);
     freqLabel.move(mobile?'Hz':'Frequency   ·   Hz',span/2+.36,baseline+.46,-zSpan/2-.38,.33,zSpan>3&&pack===0);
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
     for(const {i,z,x0,w,baseline,ymax,vertices} of targets){
       if(stage===4){
         bounds.min.set(x0,baseline-.03,z-.36);
         bounds.max.set(x0+w,baseline+Math.max(.06,ymax),z+.36);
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
     if(progress>=4)setProgress(0);
     const next=Math.min(4,exactTime+dt/1.45);
     setProgress(next);exactTime=next;
     if(progress>=4)hold();
   },present(){
     const compact=matchMedia('(max-width:760px) and (orientation:portrait)').matches;
     if(last!==revision||mobile!==compact){last=revision;mobile=compact;paint();}
     const k=mobile?2.08:1;
     for(const m of labels)m.resize(k);
   }};
 }
 createViewer({title:'Power Spectral Density',subtitle:'',width:12.3,depth:9.1,base:-.46,top:4.6,gridStep:.7,cut:0,
   orbitOnly:true,animation:true,baseLayer:'plot',layers:[['plot','Spectrum','#f1c36e','Waveforms and spectral density']],
   home:{az:.41,el:.48,lens:.55,zoom:1.09},controls:control,build,pick:ray=>pick?.(ray)});
})();
