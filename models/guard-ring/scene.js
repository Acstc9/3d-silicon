'use strict';
(()=>{
const sim=guardSimulation(),g=guardGeometry,{X,H,Z,cx}=g;
const ui={depth:g.probe[1],plan:false,refresh:()=>{},report:()=>{}};
const percentage=f=>(100*f).toFixed(1)+'%';
const volts=v=>(v===0?'0.00':v.toFixed(2).replace('-','−'))+' mV';
const layers=[
  ['electrons','Free electrons','#1876fc','Injected electrons and mobile electrons in N-type silicon'],
  ['holes','Holes','#e74333','Vacancies in P-type silicon and holes from P⁺ contacts'],
  ['events','Recombination pulse','#ffa232','Energy transfer after an empty bond is filled'],
  ['potential','Local voltage','#4d85ba','Electrostatic potential change relative to zero injection'],
  ['current','Hole current','#df4a32','Direction of the net hole current from grounded contacts'],
  ['transfer','Bond transfers','#1675ed','Valence electrons filling adjacent vacancies'],
  ['valence','Bond electrons','#1675ed','Occupied valence sites',false],
  ['lattice','Crystal lattice','#aab6cc','Covalent bonds in silicon'],
  ['dopants','Dopants','#e5a632','Fixed ionized acceptors and donors in the silicon lattice',false],
  ['depletion','Depletion region','#a692dc','Collecting edges in the P-type substrate'],
  ['probe','Body probe','#3755af','Change of potential below the center of the gate'],
  ['labels','Labels','#66869a','Region names, terminal voltages and contacts'],
  ['metal','Metal 1','#00cddd','Conducting strips and guard rings'],
  ['via','Contacts','#ffca18','Contact plugs'],
  ['gate','Polysilicon','#365bff','NMOS gate extended beyond the active region'],
  ['sd','N⁺ and P⁺ regions','#53b6fb','Blue N⁺ regions and red P⁺ taps'],
  ['well','N-well','#83bdfd','Outer N-well with a positive bias'],
  ['deep','Deep N-well','#459bef','Buried N-type region connecting all four sides of the N-well'],
  ['oxide','STI and gate oxide','#e3ecf5','Shallow isolation and thin gate dielectric'],
  ['body','P-type substrate','#f7ac9f','P-type silicon in the substrate and the NMOS body']
];
const plan={
  metal:['METAL1','#00e6e6',3,3,'Cyan first metal'],
  via:['CONT','#00cc66',2,4,'Green contact openings'],
  gate:['POLY1','#0000ff',2,2,'Blue gate'],
  sd:['DIFF','#ff0000',1,1,'Red active silicon'],
  well:['N-well','#badbf7',1,0,'Illustrative N-well boundary'],
  deep:['DNW','#7db7eb',3,-1,'Buried deep N-well footprint'],
  labels:['Labels','#6986a0',1,5,'Terminal and guard ring labels']
};
createViewer({
  title:'Guard Rings',technology:'Bulk CMOS   ·   1.8 V',subtitle:'P-type substrate',
  device:'Guard rings around a sensitive NMOS',width:X*2,depth:Z*2,base:-H,top:3.0,
  layers,plan,fullPlan:true,animation:true,cut:50,baseLayer:'body',gridStep:1,
  home:{az:.166,el:.364,zoom:1.085,lens:.54},front:{zoom:1.105},topView:{zoom:1.05},
  controls({panel,redraw,rows,setPlaying,showSection,reduced}){
    const get=id=>panel.querySelector('#'+id);
    const btns=Array.from(get('modes').querySelectorAll('button'));
    const bars=get('split').children,drive=get('drive'),cut=get('cut'),details=panel.querySelector('details');
    let open=false;
    for(const key in rows)rows[key].classList.add(key);
    details.open=false;
    panel.querySelector('.timing span').textContent='Playback';
    panel.querySelector('[data-view=top]').title='Top view of the complete guard layout';
    get('reset').title='Reset view, rings and injection';get('reset').setAttribute('aria-label',get('reset').title);
    const focus=get('focus'),timeline=get('timeline'),depth=get('sampleDepth');
    const progress=(elem,v)=>{
      elem.value=v;
      elem.style.setProperty('--progress',100*(v-Number(elem.min))/(Number(elem.max)-Number(elem.min))+'%');
    };
    const closeUp=()=>{
      const p=sim.capture[sim.mode].hole.point;
      return {x:p.x,y:p.y+.14,zoom:3.13};
    };
    function refresh(redrawNow=true){
      const {mode,section,drive:I,lesson}=sim;
      progress(drive,I);
      get('bias').value=I.toFixed(2)+' µA';drive.setAttribute('aria-valuetext',get('bias').value);
      btns.forEach((b,i)=>{
        const s=sim.sections[i],[v,f]=b.querySelectorAll('b');
        b.setAttribute('aria-pressed',i===mode);
        v.textContent=volts(s.sample(I));f.textContent=I?percentage(s.flux.mos):'—';
      });
      ['mos','well','bulk'].forEach((key,i)=>{
        const v=section.flux[key];
        get(key).value=I?percentage(v):'—';bars[i].style.width=(I?100*v:0)+'%';
      });
      const map=lesson==='voltage';
      panel.classList.toggle('mapping',map);
      focus.value=lesson;
      for(const option of focus.options)option.disabled=!I&&!['stream','voltage'].includes(option.value);
      panel.querySelector('.dest').hidden=lesson!=='stream';
      get('clip').hidden=!sim.focus;
      get('meet').hidden=lesson==='collection';
      get('field').hidden=!map;
      get('probe-depth').hidden=!map;
      progress(depth,ui.depth);
      get('depthValue').value=ui.depth.toFixed(2)+' µm';
      depth.setAttribute('aria-valuetext',get('depthValue').value);
      rows.well.hidden=mode<2;
      rows.deep.hidden=mode!==3;
      panel.classList.toggle('triple',mode===3);
      get('pBias').hidden=mode!==3;
      for(const b of get('pBias').querySelectorAll('button'))
        b.setAttribute('aria-pressed',Number(b.value)===sim.bodyBias);
      get('wellTitle').textContent=mode===3?'N-well + deep N-well':'N-well ring';
      get('meet').textContent=lesson==='below'?'Pause below ring':'Pause at contact';
      get('meet').title=lesson==='below'?'Pause just before the paths diverge':'Pause as the electron fills the hole';
      ui.refresh();if(redrawNow)redraw();
    }
    btns.forEach((b,i)=>b.onclick=()=>{
      const t=sim.time;
      sim.setMode(i);
      if(sim.lesson==='below'&&get('play').classList.contains('still'))sim.seek(t);
      refresh();
    });
    for(const b of get('pBias').querySelectorAll('button'))
      b.onclick=()=>{sim.setBodyBias(Number(b.value));refresh();};
    drive.oninput=()=>{
      const close=sim.lesson==='recombination';
      sim.setDrive(drive.valueAsNumber);
      if(close&&!sim.focus)showSection();
      refresh();
    };
    focus.onchange=()=>{
      const previous=sim.lesson;
      sim.setLesson(focus.value);
      if(sim.lesson!=='stream'||previous==='recombination'){
        if(sim.lesson!=='stream'){cut.value=50;cut.oninput();}
        showSection(sim.lesson==='recombination'?closeUp():null);
      }
      if(!reduced.matches)setPlaying(true);
      refresh();
    };
    depth.oninput=()=>{ui.depth=depth.valueAsNumber;refresh();};
    get('replay').onclick=()=>{
      sim.seek(0);setPlaying(true);redraw();
    };
    get('meet').onclick=()=>{
      sim.seek(sim.meeting);setPlaying(false);redraw();
    };
    timeline.oninput=()=>{
      setPlaying(false);sim.seek(timeline.valueAsNumber*sim.span/1000);redraw();
    };
    ui.report=label=>{
      if(!sim.focus)return;
      if(get('phase').value!==label)get('phase').value=label;
      const pos=Math.round(sim.time/sim.span*1000);
      if(timeline.valueAsNumber!==pos)progress(timeline,pos);
      timeline.setAttribute('aria-valuetext',label+' · '+Math.round(pos/10)+'%');
    };
    refresh(false);
    return {
      view(on){
        if(on!==ui.plan){if(on){open=details.open;details.open=true;}else details.open=open;}
        ui.plan=on;refresh();
      },
      reset(){sim.reset();open=false;details.open=false;ui.depth=g.probe[1];get('rate').value=1;get('rate').oninput();refresh();}
    };
  },
  build(api,front){
    const cut=front<Z-.0001,limit=front,central=Math.abs(front)<1.46;
    const {T,groups,materials:m,paint,mark,box,pad,footprint,add,texture}=api;
    const cuts=[],masks=[],rearBars=[];
    function batch(min,max,side,draw){
      const counts=Object.fromEntries(Object.entries(groups).map(([k,v])=>[k,v.children.length]));
      draw();
      const meshes=[];
      for(const [k,v] of Object.entries(groups))meshes.push(...v.children.slice(counts[k]));
      if(side==='any'&&front<=-1.46)for(const m of meshes){
        if(m.userData.layer==='labels'&&!m.userData.plan)m.userData.absent=true;
      }
      if(side==='any')for(const m of meshes){
        if(m.userData.layer==='labels'&&!m.userData.plan)m.position.z=Math.min(front,m.position.z);
      }
      if(side==='cut')for(const mesh of meshes){
        if(mesh.userData.layer!=='labels')continue;
        mesh.position.z+=front;
        const text=mesh.userData.text;
        if(text==='P-type substrate')continue;
        if(text?.startsWith('Deep N-well'))mesh.userData.absent=Math.abs(front)>=g.deep[1];
        else if(text?.startsWith('Isolated P-well'))mesh.userData.absent=Math.abs(front)>=3.2;
        else if(mesh.userData.span)mesh.userData.absent=Math.abs(front)>mesh.userData.span;
        else mesh.userData.absent=!central;
      }
      masks.push({min,max,side,meshes});
    }
    const glass=(key,tone,a)=>{
      const mat=paint(key,tone,.055,.13,.74,.68);
      mat.transparent=true;mat.opacity=a;mat.depthWrite=false;
      return mat;
    };
    const nplus=glass('n+',0x2b9dff,.47),pplus=glass('p+',0xff5148,.5);
    const nwell=glass('N-well',0x3dacf5,.23),isolation=glass('STI',0xd6e9f3,.49);
    const deepGlass=glass('Deep N-well',0x248feb,.30),pinkWell=glass('P-well',0xff8869,.14);
    const layerGate=paint('guard poly',0x234fea,.15,.19,.6,.6);
    let ringSpan=0;
    function markFace(text,x,y,w,h,tone='#ffffff',z=.017){
      const mesh=mark('labels',text,tone,x,y,z,w,h,'front');
      mesh.userData.span=ringSpan;
      return mesh;
    }
    const stamp=(text,x,z,w,h)=>mark('labels',text,'#ffffff',x,1.43,z,w,h,'plan');
    const config={value:sim.mode},depl={value:1},wellColor={value:1},deepColor={value:1};
    const biasLabels=[],probeExtras=[];
    function pTag(make){
      const labels=[make('0 V'),make('−0.3 V')];
      biasLabels.push(labels);
      return labels;
    }
    {
      batch(0,3,cut?'cut':'whole',()=>{
        const lit=crystalGlass(api,{extent:[X,H/2,(Z+limit)/2],origin:[0,-H/2,(limit-Z)/2],cut:.083,
          uniforms:{config,band:depl,wellColor,deepColor},
          declarations:'uniform float config,wellColor,deepColor;',
          region:`
            vec3 world=p+origin;
            float x=world.x,h=-world.y;
            vec2 pos=abs(world.xz-vec2(2.2,0.));
            float outer=max(pos.x-5.4,pos.y-5.2);
            float inner=min(3.4-pos.x,3.2-pos.y);
            float wellDist=max(outer,max(inner,h-2.4));
            if(config>2.5&&deepColor>.5){
              // One continuous N region. No junction at the N/N seam.
              float bottom=max(max(pos.x-4.6,pos.y-4.4),h-3.6);
              wellDist=max(min(max(outer,h-2.4),bottom),min(inner,2.4-h));
            }
            float nw=step(1.5,config)*(1.-smoothstep(-.025,.025,wellDist));
            float contact=max(abs(pos.x-1.2)-.6,pos.y-1.5);
            float contactDist=max(contact,h-.6);
            float collect=max(0.,1.-smoothstep(.025,.32,abs(contactDist)));
            float bandWell=(1.-smoothstep(.03,.31,abs(wellDist)))*step(1.5,config);
            float depletion=band*max(collect,bandWell);
            float side=.10+.85*nw*(h>2.4?deepColor:wellColor);
          `,
          finish:`
            color=mix(color,vec3(.70,.69,.93),.22*(1.-nw));
            color=mix(color,vec3(.48,.32,.92),depletion*.72);
            opacity=clamp(opacity+.29*depletion+.10*nw,0.,.97);
            if(rear>.5)opacity*=.72;
          `});
        cuts.push(lit);
      });
    }


    function strips([rx,rz,w],f){
      f(cx-rx-w/2,cx-rx+w/2,-rz-w/2,rz+w/2);
      f(cx+rx-w/2,cx+rx+w/2,-rz-w/2,rz+w/2);
      for(const sign of [-1,1])f(cx-rx+w/2,cx+rx-w/2,sign*rz-w/2,sign*rz+w/2);
    }
    function points([rx,rz],f){
      const nz=Math.round(rz/.62),nx=Math.round(rx/.62);
      for(const sign of [-1,1]){
        for(let k=-nz;k<=nz;k++)f(cx+sign*rx,k*rz/nz);
        for(let k=1-nx;k<nx;k++)f(cx+k*rx/nx,sign*rz);
      }
    }
    const M0=.86,MT=1.32;
    const rails=[
      {x:-6.6,w:1.42,title:'IN',ws:1.5},
      {x:1,w:.94,title:'S',ws:.68},
      {x:3.4,w:.94,title:'D',ws:.68},
      {x:8.4,w:.68,title:'B',ws:.68}
    ];
    batch(0,3,'any',()=>{
      for(const [x0,x1] of [g.injector,g.remote,[.4,4]])footprint('sd',x0,x1,-1.5,1.5,.03);
      footprint('gate',1.6,2.8,-1.96,1.78,.30);
      for(const {x,w,title,ws} of rails){
        footprint('metal',x-w/2,x+w/2,-1.46,1.46,MT);
        for(const a of x===-6.6?[-.33,.33]:[0])
          for(let k=-2;k<=2;k++)footprint('via',x+a-.15,x+a+.15,k*.6-.15,k*.6+.15,.84);
        stamp(title,x,0,ws,.57);
      }
      footprint('metal',1.68,2.72,-1.95,-1.51,MT);
      for(const x of [1.94,2.46])footprint('via',x-.135,x+.135,-1.865,-1.595,.84);
      stamp('G',cx,-1.73,.50,.46);
    });
    batch(3,3,'any',()=>{
      footprint('deep',cx-g.deep[0],cx+g.deep[0],-g.deep[1],g.deep[1],-.16);
      stamp('DNW',cx,3.40,1.30,.43);
    });
    for(const [level,band] of [[1,g.p],[2,g.n]]){
      batch(level,3,'any',()=>{
        if(level===2)strips(g.well,(a,b,c,d)=>footprint('well',a,b,c,d,-.1));
        strips(band,(a,b,c,d)=>footprint('sd',a,b,c,d,0));
        strips([band[0],band[1],.68],(a,b,c,d)=>footprint('metal',a,b,c,d,MT));
        points(band,(x,z)=>footprint('via',x-.15,x+.15,z-.15,z+.15,.84));
        if(level===1)pTag(v=>stamp('P⁺   ·   '+v,cx,band[1],2.95,.47));
        else stamp('N-well   ·   +1.8 V',cx,band[1],4.3,.47);
      });
    }
    {
      const face=cut?'cut':'whole';
      function slab(layer,mat,x0,x1,y0,y1,z0,z1){
        const mesh=box(layer,mat,x0,x1,y0,y1,z0,Math.min(z1,limit));
        if(mesh&&central&&z1<= -1.99&&z1+z0< -3.9)rearBars.push(mesh);
        return mesh;
      }
      function block(layer,mat,x0,x1,y0,y1,z0,z1,r=.026){
        const mesh=pad(layer,mat,x0,x1,y0,y1,z0,Math.min(z1,limit),r);
        if(mesh&&central&&z1<=-1.99)rearBars.push(mesh);
        return mesh;
      }
      function metal(a,b,c,d){
        block('metal',m.liner,a,b,M0,M0+.035,c,d,.012);
        block('metal',m.metal,a,b,M0+.035,MT,c,d);
      }
      function plug(x,z,h=0,r=.15){
        block('via',m.plug,x-r,x+r,h,M0,z-r,z+r,.022);
      }
      batch(3,3,face,()=>{
        slab('deep',deepGlass,cx-g.deep[0],cx+g.deep[0],-g.deep[2],-g.wellDepth,-g.deep[1],g.deep[1]);
        const w=g.well[0]-g.well[2]/2,d=g.well[1]-g.well[2]/2;
        slab('body',pinkWell,cx-w,cx+w,-g.wellDepth,0,-d,d);
      });
      batch(0,3,face,()=>{
        for(const [a,b] of [g.injector,g.source,g.drain,g.remote])
          slab('sd',a===8?pplus:nplus,a,b,-.6,0,-1.5,1.5);
        slab('oxide',m.gateOx,1.60,2.80,0,.058,-1.97,1.78);
        block('gate',layerGate,1.6,2.8,.058,.40,-1.96,1.78);
        for(const x of [1.56,2.84])block('oxide',m.spacer,x-.04,x+.04,.01,.33,-1.96,1.78,.036);
        for(const {x,w} of rails){
          metal(x-w/2,x+w/2,-1.46,1.46);
          for(const a of x===-6.6?[-.33,.33]:[0])
            for(let k=-2;k<=2;k++)plug(x+a,k*.6);
        }
        metal(1.68,2.72,-1.95,-1.51);
        for(const x of [1.94,2.46])plug(x,-1.73,.40,.135);
        for(const [a,b] of [[-9.2,-7.4],[-5.8,-2.6],[-1.8,-.8],[0,.4],[4,4.4],[5.2,6.2],[7,8],[8.8,9.2]])
          slab('oxide',isolation,a,b,-.8,0,-1.5,1.5);
      });
      for(const [level,band] of [[1,g.p],[2,g.n]]){
        batch(0,level-1,face,()=>{
          for(const [a,b] of guardBands(band))slab('oxide',isolation,a,b,-.8,0,-1.5,1.5);
        });
        batch(level,3,face,()=>{
          if(level===2)strips(g.well,(a,b,c,d)=>slab('well',nwell,a,b,-g.wellDepth,0,c,d));
          strips(band,(a,b,c,d)=>slab('sd',level===1?pplus:nplus,a,b,-g.junction,0,c,d));
          strips([band[0],band[1],.68],metal);
          points(band,plug);
        });
      }
    }
    let substrateLabel,pocketLabels;
    batch(3,3,'cut',()=>{
      caption('labels','Deep N-well   ·   +1.8 V',3.76,-3.02,.05,4.95,.45,'#103f72');
      pocketLabels=pTag(v=>caption('labels','Isolated P-well   ·   '+v,cx,-1.80,.054,4.86,.43,'#853f46'));
    });
    batch(0,3,'cut',()=>{
      for(const {x,title,w} of rails){
        markFace(title,x,1.09,w-.04,.38);
        markFace(x===8.4?'P⁺':'N⁺',x,-.28,.58,.32,x===8.4?'#8c3440':'#124f8d');
      }
      markFace('G',cx,.23,.53,.34);
      markFace('STI',-4.27,-.39,.83,.32,'#476378');
      substrateLabel=caption('labels','P-type substrate',cx,-5.24,.028,3.94,.405,'#754157');
    });
    for(const [level,band] of [[1,g.p],[2,g.n]])batch(level,3,'cut',()=>{
      ringSpan=band[1]-.4;
      for(const [a,b] of guardBands(band)){
        const x=(a+b)/2;
        if(level===1)pTag(v=>markFace(v,x,1.09,.65,.30));
        else markFace('1.8 V',x,1.09,.62,.30);
        markFace(level===1?'P⁺':'N⁺',x,-.28,.55,.32,level===1?'#862534':'#124f8d');
        if(level===2)markFace('N-well',x,-1.87,1.54,.34,'#1a497a');
      }
    });
    // Labels on the tops of the closed loops are only needed at 0%.
    if(!cut)batch(0,3,'whole',()=>{
      for(const {x,title} of rails)mark('labels',title,'#fff',x,MT+.015,0,.64,.48);
      mark('labels','G','#fff',cx,MT+.015,-1.73,.48,.41);
    });
    if(!cut)for(const [level,band] of [[1,g.p],[2,g.n]])batch(level,3,'whole',()=>{
      if(level===1)pTag(v=>mark('labels','P⁺   ·   '+v,'#fff',cx,MT+.016,band[1],3.1,.46));
      else mark('labels','N-well   ·   +1.8 V','#fff',cx,MT+.016,band[1],4.1,.46);
    });


    function caption(layer,text,x,y,z,w,h,color){
      const map=texture(Math.round(140*w/h),140,(c,width,height)=>{
        c.font='600 91px "Helvetica Neue", Arial, sans-serif';c.textAlign='center';
        c.textBaseline='middle';c.lineWidth=18;c.lineJoin='round';
        c.strokeStyle='rgba(255,255,255,.93)';c.strokeText(text,width/2,height*.53,width*.95);
        c.fillStyle=color;c.fillText(text,width/2,height*.53,width*.95);
      });
      const sprite=new T.Sprite(new T.SpriteMaterial({map,depthTest:false,depthWrite:false,toneMapped:false}));
      sprite.scale.set(w,h,1);sprite.renderOrder=8;sprite.userData.passThrough=true;
      sprite.userData.text=text;
      return add(layer,sprite,x,y,z);
    }
    function stem(layer,x,y,y2,z,color){
      const mat=new T.LineBasicMaterial({color,transparent:true,opacity:.65,depthTest:false,depthWrite:false});
      const geo=new T.BufferGeometry().setFromPoints([new T.Vector3(0,y,0),new T.Vector3(0,y2,0)]);
      const line=add(layer,new T.Line(geo,mat),x,0,z);line.userData.passThrough=true;line.renderOrder=7;
      return line;
    }
    const indicators=[];
    batch(0,2,'any',()=>caption('labels','Body tap',8.4,2.57,-.68,2.5,.50,'#214663'));
    batch(3,3,'any',()=>caption('labels','Substrate tap  ·  0 V',8.07,2.57,-.68,4.03,.46,'#214663'));
    batch(0,3,'any',()=>{
      for(const [x,txt,w] of [[-6.6,'N⁺ injector',3.3],[cx,'Sensitive NMOS',4.6]]){
        const z=x===cx?-1.72:-.68;
        stem('labels',x,1.34,2.28,z,0x6790aa);
        caption('labels',txt,x,2.57,z,w,.5,'#214663');
      }
      stem('labels',8.4,1.34,2.28,-.68,0x6790aa);
    });

    batch(0,3,'cut',()=>{
      const x=g.probe[0],y=-g.probe[1];
      for(const [r1,r2,tone] of [[.078,.19,0xffffff],[.104,.16,0x234e92]]){
        const dot=add('probe',new T.Mesh(new T.RingGeometry(r1,r2,48),
          new T.MeshBasicMaterial({color:tone,depthTest:false,depthWrite:false,transparent:true,toneMapped:false})),x,y,.04);
        dot.userData.passThrough=true;dot.renderOrder=r2>.18?7:8;
      }
      probeExtras.push(stem('probe',x,y-.18,y-.78,.043,0x375e9b));
      const display=caption('probe','Body',x,y-1.06,.044,3.26,.41,'#214677');
      probeExtras.push(display);
      const map=display.material.map;
      indicators.push(()=>{
        const ctx=map.image.getContext('2d'),w=map.image.width,h=map.image.height;
        ctx.clearRect(0,0,w,h);
        const label='ΔV  '+volts(sim.section.sample(sim.drive));
        ctx.strokeText(label,w/2,h*.53,w*.95);ctx.fillText(label,w/2,h*.53,w*.95);
        map.needsUpdate=true;
      });
    });
    // Δψ is a steady-state field. Only the current markers move.
    const colors=[[54,60,134],[80,110,195],[97,175,209],[148,226,223],[237,248,245]];
    const map=texture(368,96,()=>{});
    const voltageMat=new T.MeshBasicMaterial({map,transparent:true,opacity:.865,
      depthWrite:false,depthTest:false,toneMapped:false,side:T.DoubleSide});
    const voltage=add('potential',new T.Mesh(new T.PlaneGeometry(2*X,H-g.depth),voltageMat),
      0,-(H+g.depth)/2,.016);
    voltage.userData.passThrough=true;voltage.renderOrder=5.5;
    let mapKey='';
    function updateVoltage(){
      const key=sim.mode+'/'+sim.drive;
      if(mapKey===key)return;
      mapKey=key;
      const ctx=map.image.getContext('2d'),w=map.image.width,h=map.image.height;
      const image=ctx.createImageData(w,h);
      for(let j=0;j<h;j++)for(let i=0;i<w;i++){
        const v=sim.section.sampleAt((i+.5)*2*X/w-X,g.depth+(j+.5)*(H-g.depth)/h,sim.drive);
        if(v===null)continue;
        const u=4*Math.max(0,Math.min(1,1+v/9)),l=Math.min(3,Math.floor(u)),f=u-l;
        const offset=(j*w+i)*4;
        for(let k=0;k<3;k++)image.data[offset+k]=colors[l][k]*(1-f)+colors[l+1][k]*f;
        image.data[offset+3]=255;
      }
      ctx.putImageData(image,0,0);map.needsUpdate=true;
    }
    // Arrows run along flux lines in the solved section. Each arrow
    // points in the local direction of the conventional hole current.
    const arrowShape=new T.Shape();
    arrowShape.moveTo(-.15,.10);arrowShape.lineTo(.14,0);arrowShape.lineTo(-.15,-.10);
    arrowShape.lineTo(-.086,0);arrowShape.closePath();
    const chevron=new T.ShapeGeometry(arrowShape),pivot=new T.Object3D();
    function arrows(tone,order){
      const material=new T.MeshBasicMaterial({color:tone,transparent:true,depthTest:false,
        depthWrite:false,toneMapped:false,side:T.DoubleSide});
      const mesh=add('current',new T.InstancedMesh(chevron,material,128),0,0,.026);
      mesh.frustumCulled=false;mesh.userData.passThrough=true;mesh.renderOrder=order;mesh.count=0;
      return mesh;
    }
    const edge=arrows(0xfffafa,5.8),flow=arrows(0xdc4529,5.9);
    function drawFlow(){
      edge.count=flow.count=0;
      if(!sim.drive)return;
      const speed=154,spacing=148;
      const labelDepth=ui.depth+(ui.depth>4.55?-.51:.51);
      const away=(t,a,b)=>Math.min(1,Math.max(0,(t-a)/(b-a)));
      for(const [i,line] of sim.section.lines.entries()){
        for(let u=(i*91.47+sim.time*speed)%spacing;u<line.length-1;u+=spacing){
          const k=Math.floor(u),p=line[k],q=line[k+1],t=u-k;
          let scale=Math.min(1,u/11,(line.length-u)/15,Math.sqrt(sim.drive*p.speed/.0035),
            away(X-Math.abs(p.x),.14,.64),away(H-p.h,.09,.36));
          for(const x of [-6.6,cx,8.4]){
            const dot=Math.hypot(p.x-x,p.h-ui.depth);
            const label=Math.max(Math.abs(p.x-Math.min(x,7.94))-.75,Math.abs(p.h-labelDepth));
            scale*=away(dot,.24,.49)*away(label,.18,.36);
          }
          if(scale<.07)continue;
          pivot.position.set(p.x+t*(q.x-p.x),-p.h-t*(q.h-p.h),0);
          pivot.rotation.z=Math.atan2(-p.vh,p.vx);
          for(const mesh of [edge,flow]){
            pivot.scale.setScalar(scale*(mesh===edge?1.35:1));pivot.updateMatrix();
            mesh.setMatrixAt(mesh.count++,pivot.matrix);
          }
        }
      }
      edge.instanceMatrix.needsUpdate=flow.instanceMatrix.needsUpdate=true;
    }
    const gauges=[-6.6,cx,8.4].map(x=>{
      const points=[];
      for(const [a,b,color] of [[.06,.178,0xffffff],[.088,.146,0x1a4669]]){
        const dot=add('potential',new T.Mesh(new T.RingGeometry(a,b,48),
          new T.MeshBasicMaterial({color,depthTest:false,depthWrite:false,transparent:true,toneMapped:false})),
          x,0,.046);
        dot.userData.passThrough=true;dot.renderOrder=a<.08?6:7;points.push(dot);
      }
      const readout=caption('potential','',Math.min(x,7.94),0,.06,2.65,.43,'#173558');
      const canvas=readout.material.map.image,ctx=canvas.getContext('2d');
      return ()=>{
        for(const dot of points)dot.position.y=-ui.depth;
        const value=sim.section.sampleAt(x,ui.depth,sim.drive);
        for(const obj of [...points,readout])obj.visible=value!==null;
        if(value===null)return;
        const above=ui.depth>4.55||(sim.mode===3&&x===cx&&ui.depth>1.64&&ui.depth<2.3);
        readout.position.y=-ui.depth+(above?.51:-.51);
        const text=volts(value);
        const w=canvas.width,h=canvas.height;
        ctx.clearRect(0,0,w,h);ctx.lineWidth=25;
        ctx.strokeText(text,w/2,h*.53,w*.95);ctx.fillText(text,w/2,h*.53,w*.95);
        readout.material.map.needsUpdate=true;
      };
    });
    const sampleLine=add('potential',new T.Line(
      new T.BufferGeometry().setFromPoints([new T.Vector3(-X,0,0),new T.Vector3(X,0,0)]),
      new T.LineBasicMaterial({color:0x214867,transparent:true,opacity:.42,depthTest:false,depthWrite:false})),
      0,0,.044);
    sampleLine.renderOrder=6;sampleLine.userData.passThrough=true;
    caption('potential','0 V',8.4,.47,.065,1,.39,'#1a4567');
    const network=sim.network;
    const particles=carrierRenderer(api,{...network,holes:[]},
      {extent:[X,H,Z],radius:.084,latticeDepth:4.5,capacity:512,size:.79,latticeFade:true,separateBonds:true,waveLayer:'events'});
    ui.refresh=()=>{
      const which=cut?'cut':'whole';
      config.value=sim.mode;
      for(const draw of indicators)draw();
      for(const a of network.dopants)a.dopant=network.inWell(a,sim.mode)?'P':'B';
      for(const {min,max,side,meshes} of masks){
        const on=sim.mode>=min&&sim.mode<=max&&(side==='any'||side===which);
        for(const mesh of meshes)mesh.layers.set(on&&!mesh.userData.absent?0:1);
      }
      for(const [zero,negative] of biasLabels)(sim.bodyBias<0?zero:negative).layers.set(1);
      if(sim.mode===3)for(const obj of probeExtras)obj.layers.set(1);
      const mapping=sim.lesson==='voltage';
      if(mapping){
        updateVoltage();sampleLine.position.y=-ui.depth;
        for(const obj of pocketLabels)obj.layers.set(1);
        for(const draw of gauges)draw();
        substrateLabel.layers.set(1);
        for(const child of groups.probe.children)child.layers.set(1);
      }
      for(const key of ['potential','current'])
        for(const child of groups[key].children)child.layers.set(mapping?0:1);
      for(const group of [groups.current,groups.potential,groups.probe])group.position.z=front;
      if(!central)for(const child of groups.probe.children)child.layers.set(1);
    };
    ui.refresh();
    return {
      advance(dt){sim.advance(sim.lesson==='stream'?dt*.46:dt);},
      present(camera,state,view,active){
        // At normal incidence the far crossbars would appear to short
        // every terminal in the section. Keep only the intersected sides.
        const normal=central&&Math.abs(Math.sin(state.az))<.08&&state.el<.135;
        for(const mesh of rearBars)mesh.visible=!normal;
        for(const lit of cuts)lit.value=active==='body'?1:0;
        depl.value=Number(groups.depletion.visible);wellColor.value=Number(groups.well.visible);
        deepColor.value=Number(groups.deep.visible);
        if(sim.lesson==='voltage')drawFlow();
        const {electrons,holes,waves,fills,stage}=sim.frame(true);
        for(const b of network.bonds)b.missing=-1;
        for(const h of holes){
          h.b.missing=h.side;if(h.next)h.next.to.missing=h.next.side;
        }
        ui.report(stage);
        particles.begin(camera,state,active,waves);
        for(const h of holes){
          if(h.next){particles.showHole(h,h.tracked);continue;}
          const point=h.entry||h.b.points[h.side];
          particles.hole(point,1,h.radius??1);
          if(h.tracked)particles.track(point,true,h.mark??1);
        }
        for(const e of electrons){
          let p=e.p;
          if(e.target){
            // Use the same live, vibrating slot as the red outline.
            const q=e.target.b.points[e.target.side],anchor=e.target.b.slots[e.target.side];
            p={x:p.x+e.lock*(q.x-anchor.x),y:p.y+e.lock*(q.y-anchor.y),z:p.z+e.lock*(q.z-anchor.z)};
          }
          particles.mobile(p,e.size);
          if(e.tracked)particles.track(p,false,e.mark??1);
        }
        // The vacancy is now occupied. Show the electron settling even
        // with the static population hidden, without drawing it twice.
        if(!groups.valence.visible)for(const e of fills)
          particles.mobile(e.b.points[e.side],e.size);
        particles.end();
      }
    };
  }
});
})();
