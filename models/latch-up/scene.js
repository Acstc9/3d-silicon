'use strict';
(()=>{
  const sim=latchTransport(),circuit=sim.circuit;
  const el=id=>document.getElementById(id),ui={};
  const plan={
    active:['DIFF','#ff3030',1,1,'Source, drain and body ties'],
    gate:['POLY1','#586aff',1,2,'Connected inverter gates'],
    via:['CONT','#00df7d',2,4,'Contact openings'],
    metal:['METAL1','#00e6e6',3,3,'Separate supply and shared output nets'],
    wells:['NWELL','#ffffcc',0,0,'N-well under PMOS'],
    mask:['Background','#24324b',0,0,'Layout background']
  };
  const layers=[
    ['metal','Metal 1','#00cddd','VDD, GND, IN and OUT'],
    ['via','Contacts','#ffc919','Contact plugs'],
    ['gate','Gates','#375afa','Polysilicon and gate oxide'],
    ['active','Doped regions','#e96b66','Sources, drains and tap diffusions'],
    ['oxide','STI','#cfdee8','Shallow trench isolation'],
    ['wells','N-well','#64b3ff','PNP base and NPN collector'],
    ['body','Silicon','#ed9a87','P substrate and N-well'],
    ['electrons','Free electrons','#2574e4','Blue conduction electrons'],
    ['holes','Holes','#eb3928','Vacancies on adjacent bonds'],
    ['transfer','Moving bond electrons','#287af3','Valence electrons moving against hole transport'],
    ['lattice','Silicon lattice','#99aabc','Diamond lattice',false],
    ['valence','Bound electrons','#2078ef','Occupied valence states',false],

    ['dopants','Fixed ions','#eda126','Donor and acceptor sites',false],
    ['labels','Labels','#557c96','Terminal and base voltages'],
    ['mask','Background','#24324b','Layout background']
  ];
  createViewer({
    title:'CMOS Latch-Up',technology:'Layout Techniques',subtitle:'CMOS inverter',
    device:'CMOS inverter with parasitic NPN and PNP transistors',animation:true,secondsPerUnit:4,
    width:21,depth:10,base:-6.57,top:2.68,baseLayer:'body',gridStep:1,
    home:{az:.13,el:.29,zoom:1.092,lens:.61,focusY:0},
    front:{zoom:1.095,focusY:.04},topView:{zoom:1.06,focusY:0},cut:50,fullPlan:true,plan,layers,
    controls({panel,redraw,rows,setPlaying,reduced,setSubtitle}){
      const timeline=el('timeline'),details=panel.querySelector('details');
      rows.mask.classList.add('plan-only');details.open=false;
      panel.querySelector('.timing span').textContent='Playback';
      const txt=(id,s)=>{const child=el(id);if(child.textContent!==s)child.textContent=s;};
      const play=el('play');
      function refresh(){
        for(const id of ['below','above'])el(id).setAttribute('aria-pressed',id===circuit.trigger);
        el('near').setAttribute('aria-pressed',circuit.near);
        el('far').setAttribute('aria-pressed',!circuit.near);
        for(const id of ['play','timeline','replay','below','above','near','far'])el(id).disabled=!circuit.powered;
        txt('supply',circuit.powered?'Cut power':'Restore power');
        setSubtitle(circuit.powered?'CMOS inverter':'VDD disconnected');
      }
      function change(trigger,near){
        // Paused comparisons keep the instant, view and section fixed.
        const paused=play.classList.contains('still'),t=circuit.frame().t;
        circuit.select(trigger,near);
        if(paused)circuit.seek(t);
        refresh();redraw();
      }
      for(const id of ['below','above'])el(id).onclick=()=>change(id,circuit.near);
      for(const id of ['near','far'])el(id).onclick=()=>change(circuit.trigger,id==='near');
      el('replay').onclick=()=>{
        circuit.seek(0);setPlaying(true);refresh();redraw();
      };
      el('supply').onclick=()=>{
        setPlaying(false);circuit.power(!circuit.powered);refresh();redraw();
      };
      timeline.oninput=()=>{setPlaying(false);circuit.seek(+timeline.value*circuit.span/1000);redraw();};
      ui.update=f=>{
        txt('phase',f.phase);el('phase').dataset.held=f.held;
        el('phase').dataset.recovered=f.phase==='Recovered';
        txt('vs',terminalReading(f.u));txt('vw',terminalReading(f.well));
        txt('idd',f.current.toFixed(2)+' mA');
        for(const [id,v,i] of [['vbe',f.u,f.cn],['veb',f.w,f.cp]]){
          txt(id,terminalReading(v));
          el(id).parentElement.style.setProperty('--drive',100*i/1.18+'%');
        }
        timeline.value=Math.round(f.t*1000/circuit.span);
        timeline.style.setProperty('--progress',+timeline.value/10+'%');
        timeline.setAttribute('aria-valuetext',Math.round(+timeline.value/10)+'% · '+f.phase);
      };
      // Keep the playhead directly above playback and the two actions below.
      el('playback').after(el('actions'));
      refresh();
      let wasOpen=false;
      return {reset(){
        circuit.power(true);circuit.select('below');details.open=false;
        el('rate').value=1;el('rate').oninput();refresh();setPlaying(!reduced.matches);
      },view(on){if(on){wasOpen=details.open;details.open=true;}else details.open=wasOpen;}};
    },
    build(api,front){
      const {T,add,box,pad,materials:m,groups,footprint,paint,mark,texture,captionColors}=api;
      const half=(front+5)/2;
      const u={show:{value:1},driveN:{value:0},pnp:{value:0}};
      const glass=crystalGlass(api,{extent:[10.5,3.285,half],origin:[0,-3.285,front-half],cut:.078,uniforms:u,
        declarations:'uniform float show,driveN,pnp;',
        region:[
          'vec3 world=p+origin;float h=-world.y;',
          'vec2 ds=vec2(.06-world.x,h-4.08)+vec2(.5);',
          'float edge=length(max(ds,vec2(0.)))+min(max(ds.x,ds.y),0.)-.5;',
          'float side=(1.-smoothstep(-.055,.055,edge))*show;',
          'float depletion=(1.-smoothstep(.025,.53,abs(edge)))*show;'
        ].join('\n'),
        finish:[
          'float section=step(.90,k.z)*(1.-rear);',
          'color=mix(color,mix(vec3(1.,.60,.53),vec3(.27,.65,1.),side),.50*section);',
          'color=mix(color,vec3(.63,.43,.98),depletion*.47);',
          'color=mix(color,vec3(1.),stripe(edge,.027)*show*.96);',
          'float glowB=driveN*exp(-.73*length(world.xy-vec2(-5.,-1.)))+pnp*exp(-.73*length(world.xy-vec2(5.,-1.)));',
          'color=mix(color,vec3(1.,.88,.43),glowB*section*.7);',
          'opacity+=section*(.30+.14*depletion+.21*glowB);'
        ].join('\n')
      });
      const clear=(key,tone,opacity)=>{
        const a=paint(key,tone,.05,.20,.55,.73);
        Object.assign(a,{transparent:true,opacity,depthWrite:false});return a;
      };
      const n=clear('n+',0x188bff,.62),p=clear('p+',0xff403d,.61),sti=clear('sti',0xe1ebef,.79);
      const well=api.profile('wells',clear('well',0x258eff,.18),s=>{
        s.moveTo(.06,0);s.lineTo(.06,-3.58);s.quadraticCurveTo(.06,-4.08,.56,-4.08);
        s.lineTo(10.48,-4.08);s.lineTo(10.48,0);s.lineTo(.06,0);
      },-5,5);
      if(well)well.renderOrder=.72;
      const mask=add('mask',new T.Mesh(new T.PlaneGeometry(21.15,10.15),new T.MeshBasicMaterial({color:0x233148,toneMapped:false})),0,0,0);
      mask.rotation.x=-Math.PI/2;mask.userData.plan=true;mask.visible=false;
      const outline=new T.BufferGeometry().setFromPoints([[.06,-5],[10.48,-5],[10.48,5],[.06,5]].map(([x,z])=>new T.Vector3(x,1.57,z)));
      const nw=add('wells',new T.LineLoop(outline,new T.LineBasicMaterial({color:0xffffcc,transparent:true,toneMapped:false})),0,0,0);
      nw.userData.plan=true;nw.visible=false;nw.renderOrder=6;
      function strip(id,mat,x1,x2,h,k,z1,z2,level=1.55){
        const tile=pad(id,mat,x1,x2,h,k,z1,z2,.025);
        if(tile&&id==='active')tile.renderOrder=1.2;
        footprint(id,x1,x2,z1,z2,level);return tile;
      }
      function contact(x,z,y=0){
        strip('via',m.plug,x-.151,x+.151,y,.92,z-.151,z+.151,1.65);
      }
      function metal(a,b,c,d){return strip('metal',m.metal,a,b,.915,1.40,c,d,1.62);}
      function iso(a,b,c,d){
        const g=box('oxide',sti,a,b,-.36,.003,c,d);if(g)g.renderOrder=1.4;
      }
      iso(-1.22,1.22,-2.2,2.2);iso(-10.5,10.5,-5,-2.2);iso(-10.5,10.5,2.2,5);
      for(const s of [-1,1]){
        const g=s*3.58;
        for(const [a,b] of [[1.22,3.11],[4.05,6.02]]){
          const x=s*(a+b)/2;
          strip('active',s>0?p:n,x-(b-a)/2,x+(b-a)/2,-.88,.008,-2.2,2.2);
          for(let j=-2;j<=2;j++)contact(x,j*.85);
        }
        footprint('active',g-.47,g+.47,-2.2,2.2,1.55);
        pad('gate',m.gateOx,g-.49,g+.49,.008,.066,-2.2,2.2,.012);
        strip('gate',m.gate,g-.47,g+.47,.065,.45,-4.23,2.67,1.6);
        contact(g,-3.65,.45);
        metal(s*5.04-.54,s*5.04+.54,-2.11,2.11);
        metal(s*2.165-.57,s*2.165+.57,-2.11,2.11);
      }
      const inputStrip=metal(-4.10,4.10,-4.05,-3.25);
      if(inputStrip&&front>-2.11)inputStrip.userData.recessed=true;
      metal(-1.595,1.595,-.43,.43);
      const terminals=metalTerminals(api,front);
      // The gate net is behind OUT. In Front use the gap between the
      // adjacent NMOS diffusions, keeping the OUT crossbar unobstructed.
      terminals.block('IN',0,front>-2.11?1.34:2.8,.915,1.40,-4.05,-3.25,
        {frontX:front>-2.11?-3.41:0,inline:true});
      terminals.bridge('OUT',[-2.735,-1.595],[1.595,2.735],.915,1.40,-2.11,2.11,-.43,.43);
      const batches=[];
      for(const [idx,d] of sim.taps.entries()){
        const starts=Object.values(groups).map(g=>g.children.length);
        for(const s of [-1,1]){
          const x=s*d;
          strip('active',s>0?n:p,x-.46,x+.46,-.87,0,-2.2,2.2);
          for(let j=-2;j<=2;j++)contact(x,j*.85);
          metal(x-.42,x+.42,-2.11,2.11);
          metal(s<0?x+.42:5.58,s<0?-5.58:x-.42,-.47,.47);
          const source=[s*5.04-.54,s*5.04+.54],tie=[x-.42,x+.42];
          mark('metal',s<0?'GND':'VDD','#fff',s*(4.50+d+.42)/2,1.75,0,1.14,.55,'plan').renderOrder=8;
          terminals.bridge(s<0?'GND':'VDD',s<0?tie:source,s<0?source:tie,
            .915,1.40,-2.11,2.11,-.47,.47);
          if(s<0){iso(-10.5,x-.46,-2.2,2.2);iso(x+.46,-6.02,-2.2,2.2);}
          else {iso(6.02,x-.46,-2.2,2.2);iso(x+.46,10.5,-2.2,2.2);}
        }
        const children=Object.values(groups).flatMap((g,i)=>g.children.slice(starts[i]));
        batches.push(children);
      }
      for(const [id,x,z] of [['OUT',0,0],['IN',0,-3.65]])
        mark('metal',id,'#fff',x,1.75,z,1.14,.55,'plan').renderOrder=8;
      const gfx=carrierRenderer(api,sim,{extent:[10.5,3.3,5],latticeDepth:1.32,radius:.123,size:1.02,
        capacity:170,latticeFade:true,separateBonds:true,waveLayer:'lattice'});
      const items=[];
      function label(text,x,y,w,color=captionColors.text,when=()=>true,follow=false,h=.5){
        const map=texture(Math.round(144*w/h),144,(c,width,height)=>{
          c.font='600 92px "Helvetica Neue", Arial, sans-serif';c.textAlign='center';c.textBaseline='middle';
          c.lineWidth=12;c.lineJoin='round';c.strokeStyle=captionColors.outline;
          c.strokeText(text,width/2,height*.52,width*.96);c.fillStyle=color;c.fillText(text,width/2,height*.52,width*.96);
        });
        const obj=add('labels',new T.Sprite(new T.SpriteMaterial({map,depthTest:false,depthWrite:false,toneMapped:false})),x,y,Math.min(.02,front+.03));
        obj.scale.set(w,h,1);obj.renderOrder=8;obj.userData.passThrough=true;
        items.push({obj,when,follow,x});return obj;
      }
      const {n:blue,p:red}=captionColors;
      const central=Math.abs(front)<2.2;
      for(const [s,mos,sd,tie] of [[-1,'NMOS','N⁺','P⁺'],[1,'PMOS','P⁺','N⁺']]){
        label(mos,s*3.58,2.64,2.85,captionColors.text,()=>front>-2.2,false,.58);
        label(tie+' tap',s*9.25,-.46,1.67,captionColors.text,()=>central,true);
        label(sd,s*2.17,-.46,.78,captionColors.text,()=>central);
        label(sd,s*5.04,-.46,.78,captionColors.text,()=>central);
      }
      label('Lateral NPN',-5.04,-1.42,2.77,blue,()=>central);
      label('Vertical PNP',5.04,-1.42,2.92,red,()=>central);
      // Anchor the two base potentials to the silicon, away from the
      // source contacts whose voltages remain on Metal 1.
      function reading(name,x,nodeY,captionY,ink){
        const z=Math.min(.05,front+.04);
        const map=texture(820,108,()=>{}),ctx=map.image.getContext('2d');
        const material=new T.SpriteMaterial({map,depthTest:false,depthWrite:false,toneMapped:false});
        const tag=add('labels',new T.Sprite(material),x,captionY,z);
        tag.scale.set(4.44,.585,1);
        const style=new T.LineBasicMaterial({color:ink,transparent:true,opacity:.72,
          depthTest:false,depthWrite:false,toneMapped:false});
        const bar=add('labels',new T.Line(new T.BufferGeometry().setFromPoints([
          new T.Vector3(0,0,0),new T.Vector3(0,captionY-nodeY+.28,0)]),style),x,nodeY,z);
        const dot=add('labels',new T.Mesh(new T.CircleGeometry(.085,24),new T.MeshBasicMaterial({
          color:ink,depthTest:false,depthWrite:false,transparent:true,toneMapped:false})),x,nodeY,z);
        let previous;
        return (v,visible)=>{
          for(const obj of [tag,dot,bar]){
            obj.renderOrder=8;obj.visible=visible;obj.userData.passThrough=true;
          }
          const value=terminalReading(v);
          if(value===previous)return;
          previous=value;
          const title=name+'  '+value;
          ctx.clearRect(0,0,820,108);
          ctx.textAlign='center';ctx.textBaseline='middle';
          ctx.font='600 65px "Helvetica Neue",Arial,sans-serif';
          ctx.strokeStyle=captionColors.outline;ctx.lineJoin='round';ctx.lineWidth=9;
          ctx.strokeText(title,410,56,800);ctx.fillStyle=ink;ctx.fillText(title,410,56,800);
          map.needsUpdate=true;
        };
      }
      const sub=reading('P-substrate',-5.04,-1.91,-3.25,red);
      const wellRead=reading('N-well',5.04,-1.91,-3.25,blue);
      const channels=[-1,1].map(s=>box('active',s>0?p:n,s*3.58-.48,s*3.58+.48,-.12,0,-2.2,2.2));
      function syncTaps(){
        for(const [i,objects] of batches.entries())for(const obj of objects)obj.layers.set(i===+circuit.near?0:1);
      }
      syncTaps();
      return {
        advance:dt=>circuit.advance(dt),
        present(eye,state,view,active){
          const f=sim.sample();
          ui.update(f);syncTaps();
          terminals.update({GND:0,VDD:f.rail,IN:f.vin,OUT:f.vout},view);
          const visible=central&&Math.cos(state.az)*Math.cos(state.el)>.34;
          sub(f.u,visible&&groups.body.visible);
          wellRead(f.well,visible&&groups.wells.visible&&groups.body.visible);
          glass.value=+(active==='body');
          u.driveN.value=f.cn/1.18;u.pnp.value=f.cp/1.18;u.show.value=+groups.wells.visible;
          for(const [i,m] of channels.entries())if(m)m.visible=f.powered&&(i===0?!!f.vin:!f.vin);
          for(const {obj,when,follow,x} of items){
            obj.visible=when(f)&&Math.cos(state.az)*Math.cos(state.el)>.34;
            if(follow)obj.position.x=Math.sign(x)*sim.taps[+f.near];
          }
          sim.draw(gfx,eye,state,active);
        }
      };
    }
  });
})();
