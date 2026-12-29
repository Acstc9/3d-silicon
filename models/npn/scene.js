'use strict';
const npnEl=id=>document.getElementById(id);
const npnVolts=n=>(n<0?'−':'')+Math.abs(n).toFixed(3)+' V';
function npnCurrent(i){
  if(!i)return '0 A';
  const n=Math.abs(i),index=npnClip(Math.floor(Math.log10(n)/3)+6,0,6);
  const unit=['aA','fA','pA','nA','µA','mA','A'][index];
  return (i<0?'−':'')+Number((n/10**(3*(index-6))).toPrecision(4))+' '+unit;
}

// A square diffusion ring remains closed. Each metal ring has an opening
// at positive layout Y (negative world Z). Do not mirror the contacts.
function npnMask(contacts){
  function ring(a,b,open=false){
    return [[-b,-a,-b,b],[a,b,-b,b],[-a,a,a,b],...open?[]:[[-a,a,-b,-a]]];
  }
  const e=[-2.5,2.5,-2.5,2.5];
  return {
    metal:[e,...ring(3.5,4.5,true),...ring(6.5,8.5,true)],
    via:contacts.map(([x,z])=>[x-.11,x+.11,z-.11,z+.11]),
    active:[e,...ring(3.5,4.5),...ring(6.5,8.5)],
    oxide:[...ring(2.5,3.5),...ring(4.5,6.5),...ring(8.5,10)],
    nwell:[5.5,10],dnw:[7.5],pimp:[3,5],nimp:[3,6,9]
  };
}
function npnCrystal(api,front){
  const half=(10+front)/2,origin=[0,-npnSection.floor/2,front-half];
  const u={eb:{value:0},bc:{value:0},showActive:{value:1},showField:{value:1},showWells:{value:1}};
  const activeBody=crystalGlass(api,{
    extent:[10,npnSection.floor/2,half],origin,cut:.073,uniforms:u,
    declarations:'uniform float eb,bc,showActive,showField,showWells;\n'+
      'float corner(vec2 v,float r){vec2 h=v+vec2(r);return min(max(h.x,h.y),0.)+length(max(h,vec2(0.)))-r;}',
    // Signed distances to the N+ emitter and the P-well floor wrap the
    // junctions around the sidewalls. The cut extends through the same
    // geometry at every azimuth. Only the drawn depths are exaggerated.
    region:[
      'vec3 world=origin+p;',
      'float depth=-world.y;',
      'float radius=max(abs(world.x),abs(world.z));',
      'float E=corner(vec2(radius-2.5,depth-.92),.22);',
      'float B=corner(vec2(radius-5.5,depth-3.14),.46);',
      'float C=corner(vec2(radius-7.5,depth-6.26),.48);',
      'float S=corner(vec2(5.5-radius,depth-4.62),.25);',
      'float SUB=min(C,S);',
      'float emit=(1.-smoothstep(-.04,.04,E))*showActive;',
      'float base=(1.-smoothstep(-.05,.05,B))*showWells;',
      'float trough=(1.-smoothstep(-.05,.05,SUB))*showWells;',
      'float side=max((1.-base)*trough,emit);',
      'float rBE=E/max(.01,eb);',
      'float rBC=B/max(.01,bc);',
      'float D1=smoothstep(-.18,-.05,rBE)*(1.-smoothstep(.60,.95,rBE))*showActive;',
      'float D2=smoothstep(-.34,-.12,rBC)*(1.-smoothstep(.46,.83,rBC))*showWells;',
      'float depletion=max(D1,D2)*showField;',
      'float junction=max(stripe(E,.022)*showActive,stripe(B,.022)*showWells);',
      'float SUBedge=stripe(SUB,.025)*showWells;',
      'float substrate=(1.-trough);'
    ].join('\n'),
    finish:[
      'color=mix(color,vec3(.55,.48,.84),substrate*.84);',
      'float section=step(.9,k.z)*(1.-rear);',
      'float w=section*(.37+.18*depletion);',
      'color=mix(color,mix(vec3(1.,.50,.42),vec3(.13,.65,1.),side),w*(1.-depletion)*(1.-substrate));',
      'color=mix(color,vec3(.56,.32,.99),section*depletion*.73);',
      'color=mix(color,vec3(.98,1.,1.),max(junction,SUBedge)*.82);',
      'opacity+=section*(.25+.12*base+.18*depletion+.37*max(junction,SUBedge));',
      'opacity+=.05*emit;'
    ].join('\n')
  });
  return (bias,active)=>{
    activeBody.value=active==='body'?1:0;
    u.eb.value=bias.beWidth;u.bc.value=bias.bcWidth;
    u.showActive.value=+api.groups.active.visible;
    u.showWells.value=+api.groups.wells.visible;
    u.showField.value=+api.groups.depletion.visible;
  };
}

function npnSolid(api,front,layout,plan){
  const {T,materials:m,groups,add,box,pad,mark,footprint,paint}=api;
  const clear=(key,tone,opacity)=>{
    const mat=paint(key,tone,.04,.12,.48,.57);
    mat.transparent=true;mat.opacity=opacity;mat.depthWrite=false;
    return mat;
  };
  const n=clear('npn-n',0x188dff,.42),p=clear('npn-p',0xff4135,.63);
  const oxide=clear('npn-sti',0xe2eaf2,.74);
  for(const [x1,x2,z1,z2] of layout.oxide){
    const g=box('oxide',oxide,x1,x2,-npnSection.sti,.005,z1,z2);
    if(g)g.renderOrder=1.3;
  }
  for(const [x1,x2,z1,z2] of layout.active){
    const base=Math.max(Math.abs(x2),Math.abs(x1),Math.abs(z1),Math.abs(z2))===4.5;
    const g=pad('active',base?p:n,x1,x2,-npnSection.emitter,.012,z1,z2,.06);
    if(g)g.renderOrder=1.2;
    footprint('active',x1,x2,z1,z2,1.40);
  }
  // Interior junction surfaces connect the cut face back into the sample.
  // Rounded corners continue along all four sides of the P-well.
  function well(radius,top,bottom,round,mat){
    const depth=Math.min(radius,front);
    const path=s=>{
      s.moveTo(-radius,top);s.lineTo(radius,top);s.lineTo(radius,bottom+round);
      s.quadraticCurveTo(radius,bottom,radius-round,bottom);s.lineTo(-radius+round,bottom);
      s.quadraticCurveTo(-radius,bottom,-radius,bottom+round);s.lineTo(-radius,top);
    };
    const mesh=api.profile('wells',mat,path,-radius,depth);
    if(mesh)mesh.renderOrder=.7;
  }
  well(7.5,-3.14,-npnSection.deep,.44,clear('npn-dnw',0x168cff,.16));
  well(5.5,-.015,-npnSection.base,.46,clear('npn-pwell',0xff674c,.19));
  function conductor(a,b,mat,lo,hi,bevel){
    // Extrude the complete U once. There is no physical seam between the
    // sidewalls and crossbar, including at the two boundary-straddling cuts.
    const r=b-bevel,s=a+bevel,h=b-bevel;
    const pts=[[-r,h],[-s,h],[-s,-s],[s,-s],[s,h],[r,h],[r,-r],[-r,-r]];
    const shape=new T.Shape(pts.map(([x,y])=>new T.Vector2(x,y)));
    const geom=new T.ExtrudeGeometry(shape,{depth:hi-lo-2*bevel,bevelSize:bevel,
      bevelThickness:bevel,bevelSegments:3,curveSegments:3});
    add('metal',new T.Mesh(geom,mat),0,lo+bevel,0).rotation.x=-Math.PI/2;
  }
  for(const [x1,x2,z1,z2] of layout.metal){
    if(front<=0||x1===-2.5){
      pad('metal',m.liner,x1,x2,.75,.786,z1,z2,.012);
      pad('metal',m.metal,x1,x2,.786,1.28,z1,z2,.028);
    }
    footprint('metal',x1,x2,z1,z2,1.43);
  }
  if(front>0)for(const [a,b] of [[3.5,4.5],[6.5,8.5]]){
    conductor(a,b,m.liner,.75,.786,.006);
    conductor(a,b,m.metal,.786,1.28,.014);
  }
  for(const [x1,x2,z1,z2] of layout.via){
    pad('via',m.plug,x1,x2,0,.754,z1,z2,.019);
    footprint('via',x1,x2,z1,z2,1.46);
  }
  for(const key of ['nwell','dnw','nimp','pimp']){
    const color=plan[key][1];
    const ink=new T.LineBasicMaterial({color,transparent:true,toneMapped:false,depthWrite:false});
    for(const r of layout[key]){
      const geometry=new T.BufferGeometry().setFromPoints([[-r,-r],[r,-r],[r,r],[-r,r]].map(([x,z])=>new T.Vector3(x,0,z)));
      const outline=add(key,new T.LineLoop(geometry,ink),0,1.48,0);
      outline.userData.plan=true;outline.visible=false;outline.renderOrder=4.2;
    }
  }
  const mask=add('mask',new T.Mesh(new T.PlaneGeometry(20.2,20.2),new T.MeshBasicMaterial({color:0x263348,toneMapped:false})),0,0,0);
  mask.rotation.x=-Math.PI/2;mask.visible=false;mask.userData.plan=true;
  for(const [name,x] of [['C',-7.5],['B',-4],['E',0],['B',4],['C',7.5]]){
    const text=mark('metal',name,'#ffffff',x,1.52,0,.71,.82,'plan');
    text.renderOrder=8;
  }
  return npnCrystal(api,front);
}

// The chart always reads the same interpolation as the voltage controls.
// Only its horizontal axis is interactive, so a drag changes one drive.
function npnPlot(transport){
  const canvas=document.createElement('canvas');
  canvas.id='npn-plot';canvas.setAttribute('role','img');
  document.body.insertBefore(canvas,npnEl('panel'));
  const ctx=canvas.getContext('2d');
  let cached='',bounds=null,samples=[],series='';
  function slide(e){
    if(!bounds)return;
    const {left}=canvas.getBoundingClientRect(),{a,w,output}=bounds;
    const input=npnEl(output?'vce':'vbe');
    input.value=Math.round(npnClip((e.clientX-left-a)/w)*input.max);
    input.dispatchEvent(new Event('input'));
  }
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);slide(e);};
  canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))slide(e);};
  const blue='#255fb6',orange='#b84a2e',dark='#203f66',gray='#526779';
  function draw(left,top,width,height,show){
    const d=transport.bias,output=npnEl('quantity').value==='output';
    canvas.hidden=!show||height<88||width<236;
    if(canvas.hidden)return;
    const key=[left,top,width,height,d.be,d.ce,output,devicePixelRatio].join('/');
    if(cached===key)return;
    cached=key;
    const ratio=Math.min(3,devicePixelRatio||1);
    canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);
    Object.assign(canvas.style,{width:width+'px',height:height+'px',left:left+'px',top:top+'px'});
    ctx.scale(ratio,ratio);
    canvas.setAttribute('aria-label',output?'Collector current versus collector voltage':'Magnitudes of collector and base currents versus base voltage, log scale');
    const small=width<410,fs=small?10:12,a=small?46:62,b=width-14,h=height-23,y0=small?21:28;
    const w=b-a,range=output?1.8:.8;
    bounds={a,w,output};
    const seriesKey=output?'out'+d.be:'in'+d.ce;
    if(series!==seriesKey){
      series=seriesKey;
      samples=[];
      const xs=output?[...Array.from({length:101},(_,i)=>i*.002),...Array.from({length:160},(_,i)=>.21+i*.01)]:Array.from({length:161},(_,i)=>i/200);
      for(const x of xs)samples.push(output?transport.measure(d.be,x):transport.measure(x,d.ce));
    }
    const text=(str,x,y,color=gray,align='left',sz=fs,weight=500)=>{
      ctx.font=weight+' '+sz+'px -apple-system,BlinkMacSystemFont,Arial,sans-serif';
      ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(str,x,y);
    };
    function stroke(x1,y1,x2,y2,tone,line=1){
      ctx.strokeStyle=tone;ctx.lineWidth=line;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
    }
    const abs=Math.abs;
    const values=samples.map(p=>p.ic);
    const low=output?Math.min(0,...values):-15,high=output?Math.max(0,...values): -3;
    const x=u=>a+w*u/range;
    const y=v=>h-(h-y0)*npnClip(((output?v:Math.log10(abs(v)||1e-20))-low)/(high-low||1));
    const ticks=output?[low,0,high]:[1e-15,1e-12,1e-9,1e-6,1e-3];
    const drawn=[];
    for(const value of ticks){
      const yy=y(value);
      if(drawn.some(i=>Math.abs(yy-i)<fs+1))continue;
      drawn.push(yy);
      const label=output?npnCurrent(+value.toPrecision(2)):npnCurrent(value);
      text(label,a-7,yy,gray,'right',fs-1);
      stroke(a,yy,b,yy,value===0?'#a5b5c4':'#dbe3ec');
    }
    for(let i=0;i<=4;i++){
      const val=i*range/4;
      text(+val.toFixed(2)+'',x(val),h+12,gray,'center',fs-1);
    }
    const title=output?'Collector current':small?'Magnitude':'Current magnitude';
    text(title,a,10,dark,'left',fs+1,650);
    text(output?'VCE (V)':'VBE (V)',b,10,dark,'right',fs,600);
    if(!output){
      text('|IC|',a+w*.53,10,blue,'center',fs+1,650);
      text('|IB|',a+w*.67,10,orange,'center',fs+1,650);
    }
    const operating=x(output?d.ce:d.be);
    stroke(operating,y0,operating,h,'#aabccd',1);
    for(const field of output?['ic']:['ic','ib']){
      const tone=field==='ic'?blue:orange;
      ctx.beginPath();let pen=false;
      for(const p of samples){
        const v=p[field];
        if(!output&&abs(v)<1e-15){pen=false;continue;}
        const xx=x(output?p.ce:p.be),yy=y(v);
        if(pen)ctx.lineTo(xx,yy);else ctx.moveTo(xx,yy);
        pen=true;
      }
      ctx.lineJoin='round';ctx.strokeStyle=tone;ctx.lineWidth=2.2;ctx.stroke();
      if(output||abs(d[field])>=1e-15){
        ctx.beginPath();ctx.arc(operating,y(d[field]),small?3.4:4.3,0,2*Math.PI);
        ctx.fillStyle='white';ctx.fill();ctx.lineWidth=2.3;ctx.stroke();
      }
    }
  }
  return {draw,hide(){canvas.hidden=true;}};
}

function npnLabels(){
  const tags=document.createElement('div');
  tags.id='npn-tags';tags.setAttribute('aria-hidden','true');
  document.body.insertBefore(tags,npnEl('panel'));
  const items=[];
  function tag(layer,label,x,y,z,size=12,dark=false,top=false){
    const el=document.createElement('span');
    if(dark)el.className='dark';
    el.textContent=label;tags.append(el);
    items.push({layer,label,x,y,z,el,size,top});
  }
  for(const [name,x] of [['C',-7.5],['B',-4],['E',0],['B',4],['C',7.5]]){
    tag('metal',name,x,1.66,-.10,12,true);
    tag('active',name==='B'?'P⁺':'N⁺',x,-.45,.09,12);
  }
  for(const x of [-5.5,5.5])tag('oxide','STI',x,-.17,.07,10,true);
  tag('wells','P-well',-3.95,-2.19,.07,13);
  tag('wells','N-well',8.43,-2.71,.07,13);
  tag('wells','Deep N-well',0,-5.50,.07,14);
  tag('body','P-type substrate',0,-7.08,.07,13);
  const p=new THREE.Vector3();
  const point=(x,y,z,camera)=>{
    p.set(x,y,z).project(camera);
    return [(1+p.x)*innerWidth/2,(1-p.y)*innerHeight/2];
  };
  return {
    hide(){tags.hidden=true;},
    present(camera,state,view,groups,whole,bias,plot){
      camera.updateMatrixWorld();tags.hidden=false;
      const front=Math.cos(state.az)*Math.cos(state.el)>.42;
      const size=Math.abs(point(0,0,0,camera)[1]-point(0,-1,0,camera)[1]);
      const small=innerWidth<760;
      const table={E:0,B:bias.be,C:bias.ce};
      for(const entry of items){
        const {label,el,x,y,z,layer}=entry;
        const terminal=layer==='metal';
        el.hidden=!groups[layer].visible||!groups.labels.visible||
          (!terminal&&(whole||!front||size<13))||(terminal&&Math.abs(Math.cos(state.az))<.57);
        if(el.hidden)continue;
        const [px,py]=point(x,y,whole&&terminal?-1:z,camera);
        const font=npnClip(entry.size*Math.min(size/36,1.24),small?8:9.5,17);
        el.style.left=px+'px';el.style.top=(py-(terminal?font*.67:0))+'px';
        el.style.fontSize=font+'px';
        if(terminal){
          const value=table[label];
          if(entry.voltage!==value||entry.small!==small){
            entry.voltage=value;entry.small=small;
            el.innerHTML='<b>'+label+'</b>'+(small?'':npnVolts(value));
          }
        }
      }
      let ceiling=innerHeight;
      for(const x of [-10,10])for(const z of [-10,whole?10:0]){
        ceiling=Math.min(ceiling,point(x,1.36,z,camera)[1]);
      }
      const rect=npnEl('panel').getBoundingClientRect();
      const stacked=matchMedia('(max-width:760px) and (orientation:portrait)').matches;
      const left=stacked?0:rect.right,top=stacked?rect.bottom:0;
      const w=Math.round(Math.min(560,(innerWidth-left)*(small?.94:.70)));
      const h=Math.floor(Math.min(157,ceiling-top-(view==='front'?57:28)));
      plot.draw(Math.round((innerWidth+left-w)/2),Math.round(top+Math.max(7,(ceiling-top-h)*.38)),w,h,
        groups.plot.visible&&!whole);
    }
  };
}

function npnViewer(table){
  const tr=npnTransport(table),layout=npnMask(table.contacts);
  const labels=npnLabels(),plot=npnPlot(tr);
  const plan={
    metal:['METAL1','#00e6e6',3,3,'First metal · Cyan dots'],
    active:['DIFF','#ff0000',1,1,'Active silicon · Red diagonal hatch'],
    via:['CONT','#00cc66',2,4,'Contact openings · Green crosshatch'],
    nwell:['NWELL','#ffffcc',0,0,'N-well boundary'],
    dnw:['DNW','#ffe6bf',0,0,'Deep N-well boundary'],
    nimp:['NIMP','#ccccd9',0,0,'N implant'],
    pimp:['PIMP','#ff00ff',0,0,'P implant'],
    mask:['Background','#263348',0,0,'Dark layout background']
  };
  const layers=[
    ['metal','Metal 1','#00cddd','E, B and C conductors'],
    ['via','Contacts','#ffcb12','Contact plugs between active silicon and Metal 1'],
    ['active','Doped regions','#4f9cff','N⁺ emitter and collector taps, P⁺ base taps'],
    ['oxide','STI','#d2dde7','Shallow trench isolation'],
    ['wells','Wells','#89cafe','P-well, outer N-well and deep N-well'],
    ['body','Silicon','#a096e4','Polished silicon cross section'],
    ['depletion','Depletion regions','#9674ee','Emitter–base and base–collector junctions'],
    ['electrons','Free electrons','#2671df','Blue conduction electrons'],
    ['holes','Holes','#eb3928','Vacancies on silicon bonds'],
    ['transfer','Moving bond electrons','#287af3','Valence electrons filling nearby vacancies'],
    ['valence','Bound electrons','#287af3','Electrons at occupied bond sites',false],
    ['events','Carrier events','#eb9e1e','Gold for recombination, cyan for thermal generation'],
    ['lattice','Silicon lattice','#9faec2','Tetrahedral bonds'],
    ['dopants','Fixed ions','#efa92d','Ionized acceptors and donors'],
    ['plot','Current plot','#2159b2','Drag the curve to change the corresponding bias'],
    ['labels','Labels','#53708a','Terminal voltages and semiconductor regions'],
    ...['dnw','nwell','nimp','pimp','mask'].map(k=>[k,plan[k][0],plan[k][1],plan[k][4]])
  ];
  let planMode=false,detailsWasOpen=false;
  createViewer({
    title:'NPN',subtitle:'Vertical NPN',technology:'TSMC 180 nm  ·  npn5',
    device:'tsmc18rf / npn5 · 5 × 5 µm emitter',animation:true,
    width:20,depth:20,base:-npnSection.floor,top:1.28,baseLayer:'body',gridStep:1,
    home:{az:.125,el:.258,zoom:1.002,lens:.62,focusY:1.30},
    front:{zoom:1.065,focusY:1.68},topView:{zoom:1.02,focusY:0},cut:50,fullPlan:true,plan,layers,
    controls({panel,rows,redraw,setPlaying,setSubtitle}){
      const el=npnEl,be=el('vbe'),ce=el('vce'),cut=el('cut'),slice=el('slice'),details=panel.querySelector('details');
      const txt=(id,s)=>el(id).textContent=s;
      details.open=false;
      el('reset').title='Reset view, layers and voltages';
      panel.querySelector('.timing span').textContent='Playback';
      for(const key of ['dnw','nwell','nimp','pimp','mask'])rows[key].classList.add('plan-only');
      for(const k of ['electrons','holes','dopants'])rows[k].classList.add(k);
      rows.dopants.querySelector('span').insertAdjacentHTML('afterend','<small><b>−</b><b>+</b></small>');
      function refresh(){
        for(const input of [be,ce]){
          input.style.setProperty('--progress',100*input.valueAsNumber/input.max+'%');
          input.setAttribute('aria-valuetext',npnVolts(input.valueAsNumber/1000));
        }
        const p=tr.setBias(be.valueAsNumber/1000,ce.valueAsNumber/1000);
        txt('b-read',npnVolts(p.be));txt('c-read',npnVolts(p.ce));
        for(const key of ['be','bc']){
          const value=p[key];
          el(key+'-kind').dataset.polarity=Math.sign(value);
          txt(key+'-kind',value>0?'Forward':value<0?'Reverse':'Zero bias');
          txt(key+'-value',npnVolts(value));
        }
        for(const k of ['ic','ib','ie'])txt(k,npnCurrent(p[k]));
        const active=p.bc<0&&p.be>0;
        txt('gain',active&&p.ib>1e-12&&p.ic>0?(p.ic/p.ib).toFixed(2):'—');
        const region=p.be===0?p.ce===0?'Equilibrium':'Cutoff':active?'Forward active':p.bc===0?'B–C at zero bias':'Saturation';
        panel.style.setProperty('--phase',p.be===0?'#77899f':active?'#19917d':'#c77a25');
        setSubtitle(planMode?'20 × 20 µm  ·  Layout':region);
      }
      be.oninput=ce.oninput=()=>{refresh();redraw();};
      el('quantity').onchange=()=>redraw();
      el('follow').onclick=()=>{
        if(!tr.track())return;
        if(rows.electrons.getAttribute('aria-pressed')!=='true')rows.electrons.click();
        setPlaying(true);redraw();
      };
      function section(cutaway){
        slice.checked=cutaway;
        cut.value=cutaway?50:0;cut.oninput();
      }
      slice.onchange=()=>section(slice.checked);
      panel.querySelector('nav').addEventListener('click',e=>{
        if(e.target.closest('[data-view]')&&!slice.checked)section(true);
      },true);
      el('reset').addEventListener('click',()=>{if(!slice.checked)section(true);},true);
      refresh();
      return {
        reset(){
          be.value=750;ce.value=1000;el('quantity').value='gummel';
          el('rate').value=1;el('rate').oninput();tr.untrack();refresh();
        },
        view(enabled){
          if(enabled!==planMode){
            if(enabled){detailsWasOpen=details.open;details.open=true;}
            else details.open=detailsWasOpen;
          }
          planMode=enabled;
          if(enabled){labels.hide();plot.hide();}
          refresh();
        }
      };
    },
    build(api,front){
      const crystal=npnSolid(api,front,layout,plan);
      const gfx=carrierRenderer(api,tr,{extent:[10,4,1.7],radius:.103,capacity:240,
          size:.94,latticeFade:true,separateBonds:true,waveLayer:'events'});
      const whole=front>0;
      return {
        advance:dt=>tr.advance(dt),
        present(camera,state,view,active){
          crystal(tr.bias,active);
          const status=tr.status(),phase=npnEl('phase');
          phase.hidden=!status;
          if(phase.textContent!==status)phase.textContent=status;
          npnEl('follow').disabled=tr.packets.length===0||whole;
          npnEl('cut-label').hidden=view!=='orbit';
          tr.draw(gfx,camera,state,active);
          labels.present(camera,state,view,api.groups,whole,tr.bias,plot);
        }
      };
    }
  });
}
npnViewer(deviceData);
