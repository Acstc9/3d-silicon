'use strict';
// One camera, physical cutaway and probe for the complementary MOS devices.
function mosView(d,makeTransport){
  const make=device=>makeTransport(device,{automaticPairs:true});
  let mos=make(d);
  let section=mos.section;
  const pChannel=!!section.hole;
  let diodes=mosBodyDiodes(mos,d);
  const driveID=pChannel?'vsg':'vgs',biasID=pChannel?'vsd':'vds';
  // One bias state. Manual controls, curve sweeps and the probe use it directly.
  mos.setManual(.60);mos.advance(2.25);
  const study=mosOutput(d,mos);
  let lateral=mosBodyPath(mos,diodes,d);
  const carrier=pChannel?'hole':'electron';
  const spec=pChannel?{
    ...d.spec,title:'PMOS',
    plan:{...d.spec.plan,body:['N-well','#c1def5',1,0,'Illustrative N-well around the device and body tap']}
  }:d.spec;
  const probe={h:0,x:0,curve:'density',vector:'net',gaps:[]};
  const {dieX,base,stack,scale}=d;
  let {dieZ,Z}=d;
  let {gate,outer,radius}=mos;
  const cx=(dieX+bodyTap.left)/2,halfX=(dieX-bodyTap.left)/2;
  const parts=spec.layers.map(row=>row.slice());
  const color=(key,tone)=>{parts.find(r=>r[0]===key)[2]=tone;};
  color('body','#ff9b8e');color('gateOx','#e5f4ff');
  parts.find(r=>r[0]==='sd').splice(1,3,'N⁺ and P⁺ regions','#60baff','N⁺ source and drain, P⁺ body contact');
  parts.find(r=>r[0]==='metal')[3]='METAL1 · Bulk, source, gate and drain';
  parts.find(r=>r[0]==='via')[3]='CONT · Diffusion, gate and body contacts';
  if(pChannel){
    parts.find(r=>r[0]==='sd').splice(1,3,'P⁺ and N⁺ regions','#ff807b','P⁺ source and drain, N⁺ well contact');
    parts.find(r=>r[0]==='body').splice(1,3,'N-well','#68bdfb','N-type silicon below the channel and the well tap');
  }
  const carriers=[
    ['field','Probe arrow',probeVectors.force.color,'Drag the ring in silicon to sample the selected vector. Arrow length uses a compressed scale.'],
    ['energy','Plot','#6bbaff','Drag along a profile to move X or a characteristic to change bias.'],
    ['inversion','Inversion layer','#70daff','Strong inversion contour at the cut'],
    ['electrons','Free electrons','#0876f4',pChannel?'Conduction electrons in the N-well and N⁺ tap':'Mobile electrons in the diffusions and channel'],
    ['holes','Holes','#ed392e','Vacancies moving as neighboring valence electrons fill them'],
    ['transfer','Bond transfers','#0876f4','Valence electrons filling an adjacent vacancy through the shared atom'],
    ['valence','Bond electrons','#0876f4','Electrons occupying their covalent bond sites',false],
    ['lattice','Crystal lattice','#a1a7c3','Silicon atoms and covalent bonds'],
    ['dopants','Dopants','#eca52e',pChannel?'Fixed acceptors in P⁺ and donors in the N-well':'Fixed acceptors in P silicon and donors in the N⁺ regions'],
    ['depletion','Depletion region','#b3a6de','Depleted silicon at the two junctions and under the gate']
  ];
  const chartSpace=3.57;
  let updateUI,headroom=chartSpace,across=true;
  createViewer({
    ...spec,get top(){return spec.top+headroom;},width:2*halfX,get depth(){return d.spec.depth;},subtitle:'',technology:'',
    layers:[...carriers,...parts],animation:true,fullPlan:true,
    home:{az:.045,el:.106,lens:.37,zoom:1.032},
    controls({panel,rows,rebuild,redraw,setPlaying,reduced}){
      const get=id=>panel.querySelector('#'+id);
      const cycle=get('cycle'),layers=panel.querySelector('details');
      const reset=get('reset');
      reset.title='Reset view, layers and voltages';reset.setAttribute('aria-label',reset.title);
      panel.querySelector('.timing span').replaceWith(cycle);
      for(const key in rows)rows[key].classList.add(key);
      rows.dopants.querySelector('svg').insertAdjacentHTML('beforebegin','<small><b>B⁻</b><b>P⁺</b></small>');
      const guide=get('guide');
      guide.title='Documentation';guide.setAttribute('aria-label',guide.title);
      guide.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.1a11.2 11.2 0 0 0-3.55 21.83c.56.1.77-.24.77-.54v-2.1c-3.14.68-3.8-1.34-3.8-1.34-.5-1.31-1.25-1.66-1.25-1.66-1.03-.7.08-.69.08-.69 1.14.08 1.74 1.17 1.74 1.17 1.01 1.73 2.64 1.23 3.28.94.1-.73.4-1.23.72-1.51-2.5-.28-5.14-1.25-5.14-5.55 0-1.23.45-2.23 1.17-3.01-.12-.28-.51-1.42.11-2.96 0 0 .95-.3 3.08 1.15a10.66 10.66 0 0 1 5.62 0c2.13-1.45 3.08-1.15 3.08-1.15.62 1.54.23 2.68.11 2.96.73.78 1.17 1.78 1.17 3.01 0 4.31-2.64 5.26-5.16 5.54.41.35.77 1.03.77 2.09v3.11c0 .3.2.65.78.54A11.2 11.2 0 0 0 12 1.1Z"/></svg>';
      reset.before(guide);
      const depth=get('slice'),position=get('position'),quantity=get('quantity');
      const stage=document.getElementById('stage');
      const badge=get('force-key'),vector=get('vector'),magnitude=get('magnitude');
      const horizontal=get('horizontal'),vertical=get('vertical');
      stage.after(badge);
      rows.field.setAttribute('aria-label','Show probe arrow');
      function component(out,reading){
        if(out.value!==reading.label)out.value=reading.label;
        if(out.dataset.direction!==reading.direction)out.dataset.direction=reading.direction;
      }
      probe.report=reading=>{
        if(magnitude.value!==reading.label)magnitude.value=reading.label;
        component(horizontal,reading.horizontal);
        component(vertical,reading.vertical);
      };
      // Keep clear of the controls on the left (or above on a phone).
      const compact=matchMedia('(max-width:760px) and (orientation:portrait)');
      let bounds,w,h,badgeWidth,badgeHeight;
      function measure(){
        const rect=panel.getBoundingClientRect();
        w=stage.clientWidth;h=stage.clientHeight;
        badgeWidth=badge.offsetWidth;badgeHeight=badge.offsetHeight;
        bounds={left:compact.matches?6:rect.right+6,top:compact.matches?rect.bottom+6:6,
          right:w-6,bottom:h-6};
      }
      new ResizeObserver(measure).observe(panel);
      window.addEventListener('resize',measure);
      measure();
      probe.place=(origin,upper)=>{
        if(!origin||inPlan||origin.z>1||origin.z< -1){
          if(!badge.hidden)badge.hidden=true;
          return;
        }
        const x=(1+origin.x)*w/2,y=(1-origin.y)*h/2;
        if(!badgeWidth){
          badge.hidden=false;
          badgeWidth=badge.offsetWidth;badgeHeight=badge.offsetHeight;
        }
        const pos=probeLabelPosition(x,y,Math.abs(upper.y-origin.y)*h/2,bounds,badgeWidth,badgeHeight);
        if(pos&&compact.matches)pos.y=Math.round(bounds.top);
        if(badge.hidden!==(pos===null))badge.hidden=pos===null;
        if(!pos)return;
        const transform='translate('+pos.x+'px, '+pos.y+'px)';
        if(badge.style.transform!==transform)badge.style.transform=transform;
      };
      let resizeChart=null,inPlan=false,openBeforePlan=false;
      get('curve-key').append(rows.energy);
      rows.energy.setAttribute('aria-label','Show plot');
      rows.energy.addEventListener('click',()=>{
        const target=rows.energy.getAttribute('aria-pressed')==='true'?chartSpace:0;
        resizeChart={from:headroom,to:target,start:performance.now()};
      });
      function limits(){
        const reach=Math.round(section.half*1000);
        depth.max=Math.round(surfaceScale.toSlider(section.depth.at(-1)));
        position.min=-reach;position.max=reach;
      }
      limits();
      function readout(slider,value,label){
        slider.value=value;
        const ratio=(value-slider.min)/(slider.max-slider.min);
        slider.style.setProperty('--progress',100*ratio+'%');
        slider.setAttribute('aria-valuetext',label);
        get(slider.id+'-value').value=label;
      }
      function syncProbe(refresh=true){
        const nm=+(probe.h*1000).toFixed(2),offset=Math.round(probe.x*1000);
        readout(depth,surfaceScale.toSlider(probe.h),nm?nm+' nm':'Surface');
        readout(position,offset,offset?(offset<0?'−':'+')+Math.abs(offset)+' nm':'Gate center');
        if(refresh)redraw();
      }
      // Keep the two independent choices in place. An explicit new
      // selection restores just that layer if it was previously hidden.
      function syncChoices(){
        quantity.value=probe.curve;
        vector.value=probe.vector;
        for(const selector of [quantity,vector]){
          const caption=selector===vector?probeVectors[probe.vector].name:null;
          selector.parentNode.querySelector('.picked').textContent=caption||selector.selectedOptions[0].textContent;
        }
        quantity.title=['drain','gate'].includes(probe.curve)?'Drag the curve to change the voltage on the horizontal axis.':
          probe.curve==='density'?'Log scale at the surface. Linear at depth. D is the density at the drain contact.':
          pChannel&&probe.curve==='potential'?'Source contact at 1.80 V. Drag along the profile to move the probe.':
          'Zero is at the source contact. Drag along the profile to move the probe.';
        vector.title=probeVectors[probe.vector].name?'Mean '+carrier+' velocity · 300 K · μ₀ = '+section.mobility+' cm²/(V·s)':'Select a force, field or mean '+carrier+' velocity.';
        badge.style.setProperty('--tone',probeVectors[probe.vector].color);
        rows.field.style.setProperty('--color',probeVectors[probe.vector].color);
      }
      function choose(key){
        syncChoices();
        if(rows[key].getAttribute('aria-pressed')==='false')rows[key].click();
        redraw();
      }
      quantity.onchange=()=>{lesson.hold();probe.curve=quantity.value;lesson.plot();choose('energy');};
      vector.onchange=()=>{probe.vector=vector.value;choose('field');};
      syncChoices();
      position.oninput=()=>{probe.x=position.valueAsNumber/1000;syncProbe();};
      depth.oninput=()=>{probe.h=surfaceScale.fromSlider(depth.valueAsNumber);syncProbe();};
      syncProbe(false);
      const thermal=get('thermal'),caption=thermal.querySelector('span');
      const trackLabel=caption.textContent;
      let lastEvent;
      function syncEvent(){
        lastEvent=mos.eventLabel;
        thermal.disabled=!!lastEvent;
        caption.textContent=lastEvent||trackLabel;
      }
      thermal.onclick=()=>{
        lesson.hold();
        if(!mos.generatePair())return;
        setPlaying(true);updateUI(false);redraw();
      };
      // Drag the probe in two dimensions in the cut, or along X on the graph.
      let pointer=null;
      const scan=(e,mode)=>{
        if(inPlan||!probe.pick)return false;
        const rect=stage.getBoundingClientRect();
        const x=2*(e.clientX-rect.left)/rect.width-1,y=1-2*(e.clientY-rect.top)/rect.height;
        return probe.pick(x,y,mode);
      };
      stage.addEventListener('pointerdown',e=>{
        if(e.button!==0||e.shiftKey||pointer!==null||inPlan)return;
        const kind=scan(e,'start');
        if(!kind)return;
        stage.style.cursor=kind==='profile'?'ew-resize':'grabbing';
        pointer=e.pointerId;
        stage.setPointerCapture(pointer);
        e.stopImmediatePropagation();syncProbe();
      },true);
      stage.addEventListener('pointermove',e=>{
        if(pointer===e.pointerId){
          e.stopImmediatePropagation();
          if(scan(e,'drag'))syncProbe();
        }else if(!e.buttons&&e.pointerType==='mouse'){
          const kind=scan(e,'test');
          stage.style.cursor=kind==='profile'?'ew-resize':kind==='handle'?'grab':kind==='silicon'?'crosshair':'';
        }
      },true);
      for(const type of ['pointerup','pointercancel','lostpointercapture'])
        stage.addEventListener(type,e=>{if(pointer===e.pointerId){pointer=null;stage.style.cursor='';}});
      stage.addEventListener('dblclick',e=>{
        if(!probe.iv&&scan(e,'test')==='profile'){
          probe.x=0;
          syncProbe();
        }
      });
      layers.open=layers.open&&window.innerHeight>=1100;
      const hold=()=>lesson.hold();
      function resizeDevice(w,l,resetting=false){
        if(w===d.W&&l===d.L)return;
        hold();
        const g=pChannel?mos.vsg:mos.vgs,v=pChannel?mos.vsd:mos.drain,b=pChannel?mos.vbs:mos.bulk;
        const next=mosDevice(w,l),model=make(next);
        if(!resetting){model.setManual(g);model.setBias(v,b);model.advance(2.25);}
        // Hold a fractional position under the gate, or the actual offset
        // from the nearest gate edge when the probe is in a diffusion.
        const old=section.gate;
        d=next;mos=model;section=mos.section;
        probe.x=Math.abs(probe.x)<=old?probe.x*section.gate/old:
          probe.x+Math.sign(probe.x)*(section.gate-old);
        ({gate,outer,radius}=mos);({dieZ,Z}=d);
        probe.x=Math.max(-section.half,Math.min(section.half,probe.x));
        probe.gaps=[];probe.pick=null;
        diodes=mosBodyDiodes(mos,d);lateral=mosBodyPath(mos,diodes,d);study.bind(d,mos);
        limits();syncProbe(false);syncEvent();rebuild();
      }
      function adjust(id,commit,values){
        return editableRange(get(id),get(id+'-value'),{unit:values?'µm':'V',values,hold,
          commit:value=>{commit(value);updateUI(inPlan);redraw();}});
      }
      const width=adjust('width',w=>resizeDevice(w,d.L),deviceData.w);
      const length=adjust('length',l=>resizeDevice(d.W,l),deviceData.l);
      const vg=adjust(driveID,v=>mos.setManual(v));
      const vd=adjust(biasID,v=>mos.setBias(v,pChannel?mos.vbs:mos.bulk));
      const vb=adjust('vbs',v=>mos.setBias(pChannel?mos.vsd:mos.drain,v));
      const diodePanel=document.createElement('section');
      diodePanel.id='diodes';
      diodePanel.setAttribute('aria-label','Body diodes');
      diodePanel.innerHTML='<div>Body diodes <span>Track</span></div>';
      get('drive').append(diodePanel);
      const diodeRows=diodes.branches.map((branch,index)=>{
        const button=document.createElement('button');
        button.type='button';
        button.innerHTML='<b>'+branch.label+'</b><span></span><span></span><i aria-hidden="true"></i>';
        diodePanel.append(button);
        button.onclick=()=>{diodes.select(diodes.branches[index]);updateUI(false);redraw();};
        let volts,pressed;
        return ()=>{
          branch=diodes.branches[index];
          if(volts!==branch.volts){
            volts=branch.volts;
            const voltage=(volts>0?'+':'')+volts.toFixed(2).replace('-','−')+' V';
            const current=bodyDiodeLabel(branch.amps);
            button.children[1].textContent=voltage;
            button.children[2].textContent=current;
            const name=branch.terminal==='S'?'source':'drain';
            button.disabled=volts<=0;
            const action=volts>0?'Track '+name+' diode':(volts<0?'Reverse bias':'Zero bias')+' · '+name+' diode';
            button.title=action+' · Positive from '+branch.label.replace('–',' to ');
            button.setAttribute('aria-label',action+', '+voltage+', '+current);
          }
          if(pressed!==(diodes.selected===branch)){
            pressed=diodes.selected===branch;button.setAttribute('aria-pressed',pressed);
          }
        };
      });
      const lesson=study.controls({panel,get,cycle,diodes,probe,redraw,setPlaying,refresh:()=>updateUI(inPlan)});
      updateUI=()=>{
        diodes.bias();
        for(const refresh of diodeRows)refresh();
        width(d.W);length(d.L);
        if(lastEvent!==mos.eventLabel)syncEvent();
        vg(pChannel?mos.vsg:mos.vgs);vd(pChannel?mos.vsd:mos.drain);vb(pChannel?mos.vbs:mos.bulk);
        lesson.plot();
      };
      updateUI(false);
      return {
        view(plan){
          if(plan!==inPlan){
            if(plan){openBeforePlan=layers.open;layers.open=true;badge.hidden=true;}
            else layers.open=openBeforePlan;
            inPlan=plan;stage.style.cursor='';
          }
          updateUI(plan);
        },
        update(now){
          if(!resizeChart)return false;
          const {from,to,start}=resizeChart;
          const t=reduced.matches?1:Math.min(1,Math.max(0,(now-start)/240));
          headroom=from+(to-from)*t*t*(3-2*t);
          if(t===1)resizeChart=null;
          return !!resizeChart;
        },
        reset(){
          resizeDevice(3,1.2,true);resizeChart=null;headroom=chartSpace;lateral.reset();diodes.reset();mos.reset();lesson.reset();probe.x=0;
          probe.h=0;probe.curve='density';probe.vector='net';syncChoices();
          get('rate').value=1;get('rate').oninput();
          syncProbe();syncEvent();updateUI(false);
        }
      };
    },
    build(api,front){
      const {T,groups,paint,mark}=api,m=api.materials;
      for(const group of Object.values(groups))group.position.x=-cx;
      const glass=(id,tone,alpha)=>{
        const mat=paint(id,tone,.055,.17,.89,.71);
        mat.transparent=true;mat.opacity=alpha;mat.depthWrite=false;
        return mat;
      };
      const materials={...m,oxide:glass('milky isolation',0xe2eff5,.67),
        tap:glass('p tap',0xf55662,.42),sd:glass('n diffusion',0x2a9cff,.21),gateOx:glass('thin dielectric',0xdff9ff,.52),
        gate:paint('poly gate',0x2349da,.16,.23,.68,.79)};
      if(pChannel){
        materials.tap=glass('n tap',0x249eff,.39);
        materials.sd=glass('p diffusion',0xff584d,.23);
      }
      materials.sd.emissive.setHex(pChannel?0x500c07:0x032350);
      materials.sd.userData.baseGlow.copy(materials.sd.emissive);
      const rear=glass('rear isolation',0xe2eff5,.1);
      // Preserve the complete layout polygons in Top. Crop the solid device
      // at the visible plane in 3D/Front and insert the transparent silicon.
      const terminals=metalTerminals(api,front);
      function terminal(layer,name,color,x,y,z,w,h,where){
        if(layer==='metal'&&where!=='plan'){
          const bounds=d.layout.metal[name==='B'?'S':name];
          const h=where==='end'?.85:Math.min(.85,2*(z-d.Z(bounds[3]))-.02);
          terminals.face(name,x,y,z,name==='G'?1.26:.92,where,h);
          return;
        }
        return mark(layer,name,color,x,y,z,w,h,where);
      }
      d.spec.build({...api,materials,
        box(layer,mat,...args){
          if(layer==='body')return;
          const behind=layer==='sti'&&args[2]<0&&args[5]<=-Z(0)&&front>-Z(0);
          if(layer==='sti'&&args[2]<0&&(args[5]<=-Z(0)||args[4]>=Z(0)))args[0]=bodyTap.left;
          return api.box(layer,behind?rear:mat,...args);
        },
        profile(layer,mat,path,...args){
          if(layer==='body')return;
          if(layer==='sti'&&Array.isArray(path)&&path[0][0]<0)
            path=path.map(([x,y])=>[x===-dieX?bodyTap.x+bodyTap.half:x,y]);
          return api.profile(layer,mat,path,...args);
        },
        mark(layer,...args){if(layer==='metal'&&args.at(-1)!=='plan')return terminal(layer,...args);}
      },front);
      addBodyTerminal(d,{...api,materials,mark:terminal},front,pChannel?'N⁺':'P⁺');
      if(pChannel)api.footprint('body',bodyTap.left,dieX,-dieZ,dieZ,base);
      for(const [name,[x0,y0,x1,y1]] of Object.entries(d.layout.metal)){
        mark('metal',name,'#ffffff',d.X((x0+x1)/2),d.metalTop+.012,Z((y0+y1)/2),.74,.78,'plan');
      }
      for(const mesh of groups.sd.children)if(!mesh.userData.plan)mesh.renderOrder=1.2;
      // In the PMOS projection the bond chains align with the center of
      // each diffusion. Leave the middle of the chains clear for vacancies.
      across=Math.abs(front)<Z(0);
      document.getElementById('panel').classList.toggle('outside-channel',!across);
      for(const id of ['field-key','bulk'])document.getElementById(id).inert=!across;
      if(across)for(const side of [-1,1]){
        if(pChannel)mark('sd','P⁺','#fff6f3',side*(outer-.26),-.72,front+.012,.50,.29,'front');
        else mark('sd','N⁺','#fbfdff',side*(gate+1.15),-.87,front+.012,.50,.29,'front');
      }
      // Draw each tag on the cut face of its own trench, not on silicon.
      for(const [left,right] of across?[[bodyTap.left,bodyTap.x-bodyTap.half],[bodyTap.x+bodyTap.half,-outer],[outer,dieX]]:[[bodyTap.left,dieX]])
        mark('sti','STI','#2c4050',(left+right)/2,-.87,front+.025,.60,.29,'front');
      mark('body',pChannel?'N-well':'P-type','#fffcf6',0,base+.29,front+.013,1.10,.31,'front');
      // Keep the metallurgical junction separate from the continuous
      // majority carrier deficit, which comes from the live potential solution.
      const {fieldMap,density,samples,values}=api.retain('profile',()=>{
        const cols=512,lines=160,pixels=new Uint8Array(cols*lines*4);
        for(let j=0;j<lines;j++)for(let i=0;i<cols;i++){
          const x=cx+halfX*(2*(i+.5)/cols-1),y=base*(j+.5)/lines;
          const pixel=4*(j*cols+i);
          pixels[pixel]=mos.inDiffusion({x,y,z:0})?255:0;
          pixels[pixel+3]=255;
        }
        const fieldMap=new T.DataTexture(pixels,cols,lines,T.RGBAFormat);
        fieldMap.minFilter=fieldMap.magFilter=T.LinearFilter;fieldMap.needsUpdate=true;
        const samples=192,values=new Uint8Array(section.columns*samples*4);
        const density=new T.DataTexture(values,section.columns,samples,T.RGBAFormat);
        density.minFilter=density.magFilter=T.LinearFilter;
        fieldMap.userData.retained=density.userData.retained=true;
        return {fieldMap,density,samples,values};
      });
      const channel={value:0},band={value:1},implants={value:1};
      let version=-1;
      const dimensions=new T.Vector4(gate,outer,Z(0),stack.field*scale);
      const tap={value:new T.Vector2(bodyTap.x,bodyTap.half)};
      const activeBody=crystalGlass(api,{
        extent:[halfX,-base/2,(dieZ+front)/2],origin:[cx,base/2,(front-dieZ)/2],cut:.078,
        uniforms:{band,implants,channel,tap,density:{value:density},texel:{value:new T.Vector2(1/section.columns,1/samples)},device:{value:dimensions},crossSection:{value:fieldMap}},
        declarations:'uniform vec4 device; uniform vec2 texel,tap; uniform sampler2D crossSection,density; uniform float channel,implants;',
        region:`
          vec3 world=p+origin;
          float under=-world.y,ax=abs(world.x);
          float inActive=1.-smoothstep(device.z-.03,device.z+.03,abs(world.z));
          bool isolation=ax>device.y+.035&&abs(world.x-tap.x)>tap.y+.012;
          if((isolation||abs(world.z)>device.z)&&under<device.w&&rear<.5)discard;
          vec2 sampleAt=vec2(.5+.5*p.x/extent.x,.5-.5*p.y/extent.y);
          vec2 data=texture2D(crossSection,sampleAt).rg;
          float implant=implants*inActive*data.r;
          float side=${pChannel?'1.-implant':'implant'};
          float underGate=1.-smoothstep(device.x+.02,device.x+.13,ax);
          vec2 uv=vec2(.5+.5*world.x/device.y,.5*under/extent.y);
          vec2 local=texture2D(density,uv*(1.-texel)+.5*texel).rg;
          float deficit=local.r;
          float depletion=band*inActive*deficit*(1.-data.r)*(1.-smoothstep(device.y,device.y+.34,ax));
          float sheet=underGate*inActive*channel*local.g;
        `,
        finish:`
          color=mix(color,vec3(.56,.39,.97),.55*depletion);
          color=mix(color,${pChannel?'vec3(1.,.16,.26)':'vec3(.04,.58,1.)'},sheet*.87);
          opacity=clamp(opacity+.27*implant+.33*sheet+.29*depletion,0.,.96);
        `
      });
      // The 2D probe is only defined through active silicon.
      const drawSection=api.retain('probe',()=>sectionDisplay(api,section,{scale,front,ceiling:d.metalTop,probe,warp:surfaceScale}));
      drawSection.section(front,across);
      const inversion=study.build(api,front,across);
      const particles=carrierRenderer(api,mos,{extent:[halfX,-base,dieZ],radius,capacity:mos.capacity+3,size:.77,latticeFade:true,separateBonds:true});
      return {
        advance(dt){study.advance(dt);mos.advance(dt);diodes.advance(dt);lateral.advance(dt);},
        present(camera,state,view,active){
          updateUI(false);
          rear.opacity=.038+.65*(1-Math.max(0,Math.cos(state.az)*Math.cos(state.el)));
          activeBody.value=active==='body'?1:0;
          band.value=groups.depletion.visible?1:0;implants.value=groups.sd.visible?1:0;
          channel.value=(pChannel?groups.holes:groups.electrons).visible?1:0;
          terminals.update(pChannel?mos.terminals:{B:mos.bulk,S:0,G:mos.vgs,D:mos.drain});
          const changed=version!==section.version;
          inversion(changed);
          if(changed){
            section.tint(values,samples,surfaceScale.depth);density.needsUpdate=true;version=section.version;
          }
          if(across)drawSection(camera,changed);else probe.place(null);
          particles.begin(camera,state,active,mos.waves);
          for(const h of mos.holes)particles.showHole(mos.viewHole(h),h.special&&h.event.focus);
          for(const e of mos.electrons){
            const f=e.mode==='in'?e.age/.14:e.mode==='out'?(e.duration-e.age)/.12:1;
            const pos=mos.viewPoint(e);
            particles.mobile(pos,Math.min(1,f));
            if(e.pairHighlight&&!e.exit){
              const opacity=pChannel||e.mode==='bulk'?1:Math.min(1,(1.55-e.age)/.48);
              if(opacity>0)particles.track(pos,false,opacity);
            }
          }
          diodes.present(particles);lateral.present(particles);
          particles.end();
        }
      };
    }
  });
}
