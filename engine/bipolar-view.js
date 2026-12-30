'use strict';
const npnEl=id=>document.getElementById(id);
const npnVolts=n=>(n<0?'−':'')+Math.abs(n).toFixed(3)+' V';
function npnCurrent(i){
  if(!i)return '0 A';
  const n=Math.abs(i),index=npnClip(Math.floor(Math.log10(n)/3)+6,0,6);
  const unit=['aA','fA','pA','nA','µA','mA','A'][index];
  return (i<0?'−':'')+Number((n/10**(3*(index-6))).toPrecision(4))+' '+unit;
}

// The chart always reads the same interpolation as the voltage controls.
// Only its horizontal axis is interactive, so a drag changes one drive.
function npnPlot(transport,sign){
  const canvas=document.createElement('canvas');
  canvas.id='npn-plot';canvas.setAttribute('role','img');
  document.body.insertBefore(canvas,npnEl('panel'));
  const ctx=canvas.getContext('2d');
  let cached='',bounds=null,trace,series='',revision=0,chart;
  const outputAxis=()=>npnEl('quantity').value==='output';
  function refresh(){
    const d=transport.bias,output=outputAxis();
    const key=output?'out'+d.be:'in'+d.ce;
    if(series!==key){
      series=key;
      const {lo,hi}=bjtDomain(d,sign,output);
      const fixed=output?d.be:d.ce;
      const fields=output?['ic']:['ic','ib'];
      const points=Object.fromEntries(fields.map(f=>[f,[]]));
      for(let i=0;i<=500;i++){
        const v=lo+(hi-lo)*i/500;
        const q=output?transport.measure(d.be,v):transport.measure(v,d.ce);
        for(const f of fields)points[f].push([v,q[f]]);
      }
      trace={lo,hi,fields,fixed,points};
    }
    return chart.select(output?'output':'gummel',trace,{allowLog:true});
  }
  function bind(setPlaying,commit,redraw){
    chart=characteristicControls({cycle:npnEl('cycle'),scale:npnEl('log'),pin:npnEl('pin'),
      defaultLog:['gummel'],setPlaying,read:()=>outputAxis()?transport.bias.ce:transport.bias.be,
      write:v=>{
        const id=outputAxis()?'vce':'vbe',r=npnEl(id);
        if(Math.abs(v-r.valueAsNumber)<.000499)return;
        r.value=v.toFixed(3);commit();
      },
      changed(){revision++;refresh();redraw();}
    });
    return {refresh,advance:dt=>chart.advance(dt),hold:chart.hold,
      reset(){chart.reset();revision++;},switchAxis(){chart.hold();refresh();redraw();}};
  }
  function slide(e){
    if(!bounds)return;
    const {left}=canvas.getBoundingClientRect(),{a,w}=bounds;
    chart.seek(((bounds.min+(e.clientX-left-a)*bounds.range/w)-trace.lo)/(trace.hi-trace.lo));
  }
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);slide(e);};
  canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))slide(e);};
  const blue='#87bfff',orange='#ff9980',ink='#f3f3f3',gray='#babdc5';
  function draw(left,top,width,height,show){
    const d=transport.bias,output=npnEl('quantity').value==='output';
    canvas.hidden=!show||height<68||width<228;
    if(canvas.hidden)return;
    const {ref,log}=refresh();
    const key=[left,top,width,height,d.be,d.ce,output,revision,log,devicePixelRatio].join('/');
    if(cached===key)return;
    cached=key;
    const ratio=Math.min(3,devicePixelRatio||1);
    canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);
    Object.assign(canvas.style,{width:width+'px',height:height+'px',left:left+'px',top:top+'px'});
    ctx.scale(ratio,ratio);
    canvas.setAttribute('aria-label',(output?'Collector current versus VCE':'Collector and base currents versus VBE')+(log?', log magnitude':'')+(ref?', reference pinned':''));
    const small=width<410,fs=small?10:12,a=small?46:62,b=width-14,h=height-23,y0=small?21:28;
    const min=Math.min(trace.lo,ref?.lo??trace.lo),max=Math.max(trace.hi,ref?.hi??trace.hi);
    const range=max-min,w=b-a;
    bounds={a,w,min,range};
    const text=(str,x,y,color=gray,align='left',sz=fs,weight=500)=>{
      ctx.font=weight+' '+sz+'px -apple-system,BlinkMacSystemFont,Arial,sans-serif';
      ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(str,x,y);
    };
    function stroke(x1,y1,x2,y2,tone,line=1){
      ctx.strokeStyle=tone;ctx.lineWidth=line;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
    }
    const all=[trace,ref].filter(Boolean).flatMap(t=>t.fields.flatMap(f=>t.points[f].map(p=>p[1])));
    const scale=characteristicScale(all,log,log?1e-15:0);
    const x=u=>a+w*(u-min)/range;
    const y=v=>h-(h-y0)*npnClip(scale.normalized(v));
    const ticks=log?Array.from({length:scale.hi-scale.lo+1},(_,i)=>10**(scale.hi-i)):[scale.hi,scale.lo,0];
    const drawn=[];
    for(const value of ticks){
      const yy=y(value);
      if(drawn.some(i=>Math.abs(yy-i)<fs+1))continue;
      drawn.push(yy);
      const label=npnCurrent(+value.toPrecision(2));
      text(label,a-7,yy,gray,'right',fs-1);
      stroke(a,yy,b,yy,value===0?'#7a7e86':'#414349');
    }
    for(let i=0;i<=4;i++){
      const val=min+i*range/4;
      text(+val.toFixed(2)+'',x(val),h+12,gray,'center',fs-1);
    }
    const gold='#eac586';
    const label=field=>log?'|'+field+'|':field;
    text(label('IC'),a,10,blue,'left',fs,650);
    if(!output)text(label('IB'),a+fs*2.3,10,orange,'left',fs,650);
    if(ref){
      const key=(output?'VBE ':'VCE ')+npnVolts(ref.fixed);
      text(key,a+w*.53,10,gold,'center',fs-1,560);
    }
    text(output?'VCE (V)':'VBE (V)',b,10,ink,'right',fs,600);
    if(min<0&&max>0)stroke(x(0),y0,x(0),h,'#5e6269');
    const operating=x(output?d.ce:d.be);
    stroke(operating,y0,operating,h,'#9599a2',1);
    for(const [data,pinned] of [[ref,true],[trace,false]]){
      if(!data)continue;
      for(const field of data.fields){
        const tone=pinned?(field==='ic'?gold:'#d69f59'):(field==='ic'?blue:orange);
        ctx.save();ctx.lineJoin='round';ctx.strokeStyle=tone;ctx.lineWidth=pinned?1.7:2.2;
        if(pinned)ctx.setLineDash(field==='ic'?[6,4]:[2,3]);
        characteristicPath(ctx,data.points[field],x,y,log);
        if(!pinned&&Number.isFinite(y(d[field]))){
          ctx.beginPath();ctx.arc(operating,y(d[field]),small?3.4:4.3,0,2*Math.PI);
          ctx.fillStyle='#17181b';ctx.fill();ctx.lineWidth=2.3;ctx.stroke();
        }
        ctx.restore();
      }
    }
  }
  return {bind,draw,hide(){canvas.hidden=true;}};
}

function npnLabels(pnp,half){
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
    tag('active',(name==='B')!==pnp?'P⁺':'N⁺',x,-.45,.09,12);
  }
  for(const x of [-5.5,5.5])tag('oxide','STI',x,-.17,.07,10,true);
  if(pnp){
    tag('wells','N-well',-3.86,-2.16,.07,13);
    tag('body','P substrate  ·  C',0,-6.25,.07,14);
  }else{
  tag('wells','P-well',-3.95,-2.19,.07,13);
  tag('wells','N-well',8.43,-2.71,.07,13);
  tag('wells','Deep N-well',0,-5.50,.07,14);
  tag('body','P-type substrate',0,-7.08,.07,13);
  }
  const p=new THREE.Vector3();
  const point=(x,y,z,camera)=>{
    p.set(x,y,z).project(camera);
    return [(1+p.x)*innerWidth/2,(1-p.y)*innerHeight/2];
  };
  return {
    hide(){tags.hidden=true;},
    present(camera,state,view,groups,plane,plot){
      const whole=plane>=half;
      camera.updateMatrixWorld();tags.hidden=false;
      const front=Math.cos(state.az)*Math.cos(state.el)>.42;
      const size=Math.abs(point(0,0,0,camera)[1]-point(0,-1,0,camera)[1]);
      const small=innerWidth<760;
      for(const entry of items){
        const {label,el,x,y,z,layer}=entry;
        const r=Math.abs(plane);
        const edge=x===0?2.5:Math.abs(x)===4?4.5:8.5;
        const absent=layer==='active'?r>edge:
          label==='STI'?r>=6.5:label==='P-well'||(pnp&&label==='N-well')?r>=5.5:label==='Deep N-well'?r>7.5:false;
        el.hidden=absent||!groups[layer].visible||!groups.labels.visible||
          whole||!front||size<13;
        if(el.hidden)continue;
        const [px,py]=point(x,y,plane+z,camera);
        const font=npnClip(entry.size*Math.min(size/36,1.24),small?8:9.5,17);
        el.style.left=px+'px';el.style.top=py+'px';
        el.style.fontSize=font+'px';
      }
      let ceiling=innerHeight;
      for(const x of [-half,half])for(const z of [-half,plane]){
        ceiling=Math.min(ceiling,point(x,pnp?(view==='front'?2.84:2.30):1.36,z,camera)[1]);
      }
      const rect=npnEl('panel').getBoundingClientRect();
      const stacked=matchMedia('(max-width:760px) and (orientation:portrait)').matches;
      const left=stacked?0:rect.right,top=stacked?rect.bottom:0;
      const w=Math.round(Math.min(560,(innerWidth-left)*(small?.94:.70)));
      const h=Math.floor(Math.min(157,ceiling-top-(stacked?13:view==='front'?(pnp?35:57):28)));
      plot.draw(Math.round((innerWidth+left-w)/2),Math.round(top+Math.max(7,(ceiling-top-h)*.38)),w,h,
        groups.plot.visible&&!whole);
    }
  };
}

function bipolarViewer(table,tr,layout,solid){
  const sign=table.polarity,pnp=sign<0,width=pnp?19:20,half=width/2,title=pnp?'PNP':'NPN';
  const labels=npnLabels(pnp,half),plot=npnPlot(tr,sign);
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
  if(pnp){
    delete plan.dnw;
    plan.via12=['VIA12','#ffff00',2,8,'Metal 1 to Metal 2'];
    plan.metal2=['METAL2','#e09afe',1,5,'Second metal straps'];
  }
  const outlines=['dnw','nwell','nimp','pimp','mask'].filter(k=>plan[k]);
  const layers=[
    ...pnp?[
      ['metal2','Metal 2','#a68ce9','Collector and base bridges'],
      ['via12','Vias','#edb944','VIA12']
    ]:[],
    ['metal','Metal 1','#00cddd','E, B and C conductors'],
    ['via','Contacts','#ffcb12','Contact plugs between active silicon and Metal 1'],
    ['active','Doped regions','#4f9cff',pnp?'P⁺ emitter and collector taps, N⁺ base taps':'N⁺ emitter and collector taps, P⁺ base taps'],
    ['oxide','STI','#d2dde7','Shallow trench isolation'],
    ['wells','Wells','#89cafe',pnp?'N-well base':'P-well, outer N-well and deep N-well'],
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
    ...outlines.map(k=>[k,plan[k][0],plan[k][1],plan[k][4]])
  ];
  let planMode=false,detailsWasOpen=false,curve;
  createViewer({
    title,subtitle:'Vertical '+title,technology:'',
    device:'5 × 5 µm emitter',animation:true,secondsPerUnit:npnSecondsPerUnit,
    width,depth:width,base:-7.64,top:pnp?2.29:1.28,baseLayer:'body',gridStep:1,
    home:{az:.125,el:.258,zoom:1.002,lens:.62,focusY:1.30},
    front:{zoom:1.065,focusY:pnp?1.05:1.68},topView:{zoom:1.02,focusY:0},cut:50,fullPlan:true,plan,layers,
    controls({panel,rows,redraw,setPlaying,setSubtitle}){
      const el=npnEl,be=el('vbe'),ce=el('vce'),cut=el('cut'),details=panel.querySelector('details');
      const txt=(id,s)=>el(id).textContent=s;
      details.open=false;
      el('reset').title='Reset view, layers and voltages';
      panel.querySelector('.timing span').textContent='Playback';
      for(const key of outlines)rows[key].classList.add('plan-only');
      for(const k of ['electrons','holes','dopants'])rows[k].classList.add(k);
      rows.dopants.querySelector('span').insertAdjacentHTML('afterend','<small><b>−</b><b>+</b></small>');
      const hold=()=>curve.hold();
      function bind(input){
        return editableRange(input,el(input.id+'-value'),{unit:'V',digits:3,hold,
          commit:v=>{input.value=v;refresh();redraw();}});
      }
      const showBE=bind(be),showCE=bind(ce);
      curve=plot.bind(setPlaying,refresh,redraw);
      function refresh(){
        const [b,c]=bjtLimit(Math.round(+be.value*1000),Math.round(+ce.value*1000),sign);
        showBE(b/1000);showCE(c/1000);
        el('limit').hidden=sign*(b-c)<800;
        const p=tr.setBias(b/1000,c/1000);
        curve.refresh();
        for(const key of ['be','bc']){
          const value=p[key];
          el(key+'-kind').dataset.polarity=Math.sign(sign*value);
          txt(key+'-kind',sign*value>0?'Forward':sign*value<0?'Reverse':'Zero bias');
          txt(key+'-value',npnVolts(value));
        }
        for(const k of ['ic','ib','ie'])txt(k,npnCurrent(p[k]));
        const active=sign*p.bc<0&&sign*p.be>0;
        txt('gain',active&&sign*p.ib>1e-12&&sign*p.ic>0?(p.ic/p.ib).toFixed(2):'—');
        const region=bjtRegion(p,sign);
        panel.style.setProperty('--phase',p.be===0?'#77899f':active?'#19917d':'#c77a25');
        setSubtitle(planMode?width+' × '+width+' µm  ·  Layout':region);
      }
      el('quantity').onchange=curve.switchAxis;
      el('follow').onclick=()=>{
        curve.hold();
        if(!tr.track(cutPlane(width,+cut.value)))return;
        const carriers=pnp?rows.holes:rows.electrons;
        if(carriers.getAttribute('aria-pressed')!=='true')carriers.click();
        setPlaying(true);redraw();
      };
      refresh();
      return {
        reset(){
          curve.reset();be.value=sign*.750;ce.value=sign;el('quantity').value='gummel';
          el('rate').value=1;el('rate').oninput();tr.untrack();refresh();
        },
        view(enabled){
          if(enabled!==planMode){
            if(enabled){detailsWasOpen=details.open;details.open=true;}
            else details.open=detailsWasOpen;
          }
          planMode=enabled;
          if(enabled){curve.hold();labels.hide();plot.hide();}
          refresh();
        }
      };
    },
    build(api,front){
      const crystal=solid(api,front,layout,plan);
      const terminals=metalTerminals(api,front,3);
      // The two base bars share B. Both outside bars are C. The PNP
      // emitter extends beyond the active area to the upper-metal crossing.
      terminals.block('E',0,5,.75,1.28,-2.5,pnp?8.5:2.5);
      for(const side of [-1,1]){
        terminals.block('B',side*4,1,.75,1.28,-4.5,4.5);
        terminals.block('C',side*7.5,2,.75,1.28,-8.5,8.5);
      }
      if(pnp&&front<=-4.5)terminals.block('B',0,7,.75,1.28,-8.5,-3.5);
      const gfx=carrierRenderer(api,tr,{extent:[half,4,half],latticeDepth:1.78,radius:.103,capacity:480,
          size:.94,latticeFade:true,separateBonds:true,waveLayer:'events'});
      return {
        advance(dt){curve.advance(dt*npnSecondsPerUnit/4);tr.advance(dt);},
        present(camera,state,view,active){
          crystal(tr.bias,active);
          const status=tr.status(),phase=npnEl('phase');
          phase.hidden=!status;
          if(phase.textContent!==status)phase.textContent=status;
          npnEl('follow').disabled=!tr.canTrack(front);
          tr.draw(gfx,camera,state,active);
          terminals.update({E:0,B:tr.bias.be,C:tr.bias.ce},view);
          labels.present(camera,state,view,api.groups,front,plot);
        }
      };
    }
  });
}
