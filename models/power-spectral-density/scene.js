'use strict';
(()=>{
 const el=id=>document.getElementById(id);
 const drawn=psdSamples('tones',7);
 let exactTime=0;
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
 function calculate(){
   analysis=psdRecord(source,seed,drawn,width);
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
   el('playback').querySelector('.timing>span').textContent='Transform';
   el('play').title='Play or pause the transform (Space)';
   const buttons=[...el('stops').querySelectorAll('button')];
   buttons.forEach((b,i)=>b.onclick=()=>jump(i));
   setProgress=rangeControl('progress',v=>{
     exactTime=progress=v;stage=Math.round(v);
     buttons.forEach((b,i)=>b.setAttribute('aria-pressed',i===stage));
     el('phase').textContent=labels[stage];
     revision++;redraw();return labels[stage];
   });
   for(const action of ['pointerdown','keydown','input'])el('progress').addEventListener(action,hold);
   // Moving a frequency control from the initial time trace reveals the bands.
   const inspect=()=>{hold();if(progress<.75)setProgress(1);};
   analysis=psdRecord(source,seed,drawn,width);
   setBand=rangeControl('band',v=>{index=v-1;update();return bandName(analysis.bands[index]);});
   for(const action of ['pointerdown','keydown','input'])el('band').addEventListener(action,inspect);
   el('widthHz').onchange=e=>{
     inspect();
     const low=index*width; width=Number(e.target.value);
     index=Math.floor(low/width);calculate();
   };
   el('solo').onclick=()=>{inspect();solo=!solo;update();};
   el('source').onchange=e=>{
     source=e.target.value;seed=471;index=0;solo=false;hold();calculate();
     if(source==='draw'){setProgress(0);draw();}
   };
   el('phases').onclick=()=>{hold();seed+=937;calculate();};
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
   canvas.onpointerdown=e=>{hold();canvas.setPointerCapture(e.pointerId);previous=null;sketch(e);};
   canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))sketch(e);};
   canvas.onpointerup=canvas.onpointercancel=()=>{previous=null;};
   canvas.onkeydown=e=>{
     if(!/^Arrow/.test(e.key))return;
     hold();e.preventDefault();e.stopPropagation();
     cursor=Math.min(63,Math.max(0,cursor+(e.key==='ArrowRight')-(e.key==='ArrowLeft')));
     drawn[cursor]=Math.min(16,Math.max(-16,drawn[cursor]+(e.key==='ArrowUp')-(e.key==='ArrowDown')));
     calculate();draw();
   };
   el('erase').onclick=()=>{hold();drawn.fill(0);draw();calculate();};
   function reset(){
     source='white';seed=471;width=4;index=0;solo=false;
     drawn.set(psdSamples('tones',7));cursor=0;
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
   const count=64, rings=6;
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
   const pool=Array.from({length:32},()=>({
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
   const quantity=label(),timeLabel=label(),freqLabel=label(),selection=label('#ffda88'),scaleLabel=label();
   const tickLabels=ticks.map(()=>label('#bfc5d0'));
   const labels=[quantity,timeLabel,freqLabel,selection,scaleLabel,...tickLabels];
   const points=new T.InstancedMesh(new T.SphereGeometry(1,10,8),material(0xffe2a8),count+1);
   add('plot',points,0,0,0);points.renderOrder=18;points.frustumCulled=false;
   const transform=new T.Matrix4();
   const ys=new Float64Array(count+1);
   const span=10.4;
   let last=-1,targets=[];
   function paint(){
     const [spread,square,mean,pack]=spectrumStage(progress);
     const {bands,peak,bandPeak,meanPeak,densityPeak}=analysis;
     const folded=pack>.98,flat=spread<.001;
     const settle=Math.min(1,pack*1.5);
     const rows=bands.length, single=flat||solo;
     const baseline=mix(mix(2.2,1.72,spread),.2,square);
     const height=single?1.93:Math.min(1.4,6.3/rows);
     const powerHeight=single?3.75:Math.min(3.25,16/rows);
     const divisor=mix(bandPeak**2,meanPeak,mean);
     const lift=powerHeight/divisor;
     const fullH=3.85/Math.max(densityPeak,1e-8);
     const zSpan=single?0:7.45*spread*(1-settle);
     const plotZ=single?0:zSpan/2;
     const zFront=plotZ+(folded?.5:0);
     targets=[];
     for(let i=0;i<pool.length;i++){
       const {line,area,bottom,column,cap,left,right}=pool[i],b=bands[i];
       const chosen=i===index,show=!!b&&(!single||chosen);
       line.mesh.visible=area.mesh.visible=bottom.visible=show&&!folded;
       column.visible=cap.visible=show&&pack>.03&&b.meanSquare>1e-12;
       left.visible=right.visible=show&&pack>.4&&b.meanSquare>1e-12;
       if(!show)continue;
       const fade=spread;
       const tint=new T.Color(ice).lerp(new T.Color(teal),1-i/(rows-1));
       if(chosen)tint.setHex(gold);
       const z=single?0:zSpan*(.5-i/(rows-1));
       const cx=mix(0,span*((i+.5)/rows-.5),pack);
       const w=mix(span,span/rows,pack);
       const x0=cx-w/2;
       const ymax=Math.max(0,b.meanSquare*mix(lift,fullH/width,pack));
       const alpha=chosen?1:fade*(rows>12?.64:.82);
       bottom.material.color.copy(tint);bottom.material.opacity=alpha*.29;
       place(bottom,cx,baseline,z,w,.014,.018);
       line.mesh.material.color.copy(tint);line.mesh.material.opacity=alpha;
       area.mesh.material.color.copy(tint);area.mesh.material.opacity=alpha*(chosen?.19+.31*square:.07+.13*square)*(1-pack);
       line.mesh.renderOrder=chosen?17:6;area.mesh.renderOrder=chosen?5:2;
       if(!folded){
         for(let j=0;j<=count;j++){
           const v=b.series[j%count],initial=analysis.ac[j%count]/peak*1.92;
           const ac=mix(initial,v/bandPeak*height,spread);
           const p=mix(v*v,b.meanSquare,mean)*lift;
           ys[j]=baseline+mix(mix(ac,p,square),ymax,pack);
         }
         const radius=chosen?.032:rows>12?.012:.019;
         for(let j=0;j<=count;j++){
           const x=x0+w*j/count,y=ys[j];
           area.vertices.setXYZ(2*j,x,baseline,z);
           area.vertices.setXYZ(2*j+1,x,y,z);
           const angle=Math.atan2(ys[Math.min(j+1,count)]-ys[Math.max(0,j-1)],w/count*(j===0||j===count?1:2));
           for(let l=0;l<rings;l++){
             const a=l*Math.PI*2/rings,r=radius*Math.cos(a);
             line.vertices.setXYZ(j*rings+l,x-Math.sin(angle)*r,y+Math.cos(angle)*r,z+radius*Math.sin(a));
           }
           if(chosen&&single)points.setMatrixAt(j,transform.makeScale(.043,.043,.043).setPosition(x,y,z));
         }
         area.vertices.needsUpdate=line.vertices.needsUpdate=true;
       }
       for(const part of [column,cap,left,right])part.material.color.copy(tint);
       column.material.opacity=pack*(chosen?.75:.44);cap.material.opacity=pack*.99;
       const d=.72*pack;
       place(column,cx,baseline+ymax/2,z,w*.997,Math.max(.0001,ymax),d);
       place(cap,cx,baseline+ymax,z,w,.027,d);
       for(const [part,sign] of [[left,-1],[right,1]]){
         place(part,cx+sign*w*.5,baseline+ymax/2,z+d/2,.011,ymax,.015);
         part.material.opacity=pack*(chosen?.95:.43);
       }
       if(chosen){
         // Put the tag on the front face of a tall column, clear of the axis title.
         const tagY=baseline+(ymax>1.1?ymax-.47:ymax+.42);
         selection.move(bandName(b),folded?cx:x0-.72,folded?tagY:baseline,folded?d/2:z,.36,!flat);
       }
       targets.push({i,z,x0,w});
     }
     points.visible=single&&!folded&&pack<.3;points.instanceMatrix.needsUpdate=true;
     const baseZ=zFront+.24;
     const yunit=folded?'nA²/Hz':square>.55?'nA²':'nA';
     const tickMax=folded?densityPeak:square>.55?divisor:flat?peak:bandPeak;
     const vHeight=folded?3.85:square>.55?powerHeight:flat?1.92:height;
     place(axis,0,baseline,baseZ,span+.22,.015,.018);
     place(vertical,-span/2,baseline+(square>.55?1.97:0),baseZ,.015,4,.015);
     depth.visible=zSpan>.3;place(depth,span/2+.28,baseline,0,.015,.015,zSpan);
     quantity.move(yunit,-span/2,baseline+(square>.55?4.52:2.48),baseZ,.38);
     scaleLabel.move(pretty(tickMax),-span/2-.69,baseline+vHeight,baseZ,.30,flat||folded||solo);
     timeLabel.move(folded?'Frequency  ·  Hz':'Time  ·  s',0,baseline-.32,baseZ+1.1,.36);
     freqLabel.move('Frequency   ·   Hz',span/2+.57,baseline+.26,-zSpan/2-.38,.33,zSpan>3);
     ticks.forEach((tick,i)=>{
       const x=span*(i/4-.5);
       place(tick,x,baseline,baseZ,.016,.06,.16);
       place(guides[i],x,baseline,0,.012,.013,zSpan+.05);
       guides[i].visible=zSpan>.01;
       tickLabels[i].move(folded?String(i*8):String(i/4),x,baseline-.12,baseZ+.47,.30);
     });
   }
   pick=ray=>{
     if(progress<.8)return;
     const point=new T.Vector3(),plane=new T.Plane(),psd=progress>=3.6;
     if(psd){
       plane.set(new T.Vector3(0,0,1),-.36);
       if(!ray.intersectPlane(plane,point)||point.y<0||point.y>4.6||Math.abs(point.x)>=span/2)return;
       index=Math.floor((point.x/span+.5)*analysis.bands.length);
     }else{
       if(solo)return;
       const y=progress<1.5?1.72:.2;
       plane.set(new T.Vector3(0,1,0),-y);
       if(!ray.intersectPlane(plane,point)||Math.abs(point.x)>span/2||Math.abs(point.z)>4.2)return;
       index=targets.reduce((a,b)=>Math.abs(b.z-point.z)<Math.abs(a.z-point.z)?b:a).i;
     }
     hold();setBand(index+1);
   };
   return {advance(dt){
     if(progress>=4)setProgress(0);
     const next=Math.min(4,exactTime+dt/1.45);
     setProgress(next);exactTime=next;
     if(progress>=4)hold();
   },present(){
     if(last!==revision){last=revision;paint();}
     const k=matchMedia('(max-width:760px) and (orientation:portrait)').matches?1.92:1;
     for(const m of labels)m.resize(k);
   }};
 }
 createViewer({title:'Power Spectral Density',subtitle:'',width:12.3,depth:9.1,base:-.46,top:4.6,gridStep:.7,cut:0,
   orbitOnly:true,animation:true,baseLayer:'plot',layers:[['plot','Spectrum','#f1c36e','Waveforms and spectral density']],
   home:{az:.41,el:.48,lens:.55,zoom:1.09},controls:control,build,pick:ray=>pick?.(ray)});
})();
