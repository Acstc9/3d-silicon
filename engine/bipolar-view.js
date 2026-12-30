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
  let cached='',bounds=null,samples=[],series='';
  function slide(e){
    if(!bounds)return;
    const {left}=canvas.getBoundingClientRect(),{a,w,output}=bounds;
    const input=npnEl(output?'vce':'vbe');
    input.value=Math.round(1000*(bounds.min+npnClip((e.clientX-left-a)/w)*bounds.range));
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
    const start=output?Math.max(-.8,sign*d.be-.8):-.8;
    const end=output?1.8:.8+Math.min(0,sign*d.ce);
    const min=sign===1?start:-end,range=end-start,w=b-a;
    bounds={a,w,output,min,range};
    const seriesKey=output?'out'+d.be:'in'+d.ce;
    if(series!==seriesKey){
      series=seriesKey;
      samples=[];
      const xs=Array.from({length:501},(_,i)=>min+i*range/500);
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
    const low=output?Math.min(0,...values):-15,high=output?Math.max(0,...values):Math.max(-3,Math.ceil(Math.log10(Math.max(...samples.flatMap(p=>[abs(p.ic),abs(p.ib)])))));
    const x=u=>a+w*(u-min)/range;
    const y=v=>h-(h-y0)*npnClip(((output?v:Math.log10(abs(v)||1e-20))-low)/(high-low||1));
    const ticks=output?[low,0,high]:[1e-15,1e-12,1e-9,1e-6,1e-3,...high> -3?[10**high]:[]];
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
      const val=min+i*range/4;
      text(+val.toFixed(2)+'',x(val),h+12,gray,'center',fs-1);
    }
    const title=output?'Collector current':small?'Magnitude':'Current magnitude';
    text(title,a,10,dark,'left',fs+1,650);
    text(output?'VCE (V)':'VBE (V)',b,10,dark,'right',fs,600);
    if(!output){
      text('|IC|',a+w*.53,10,blue,'center',fs+1,650);
      text('|IB|',a+w*.67,10,orange,'center',fs+1,650);
    }
    if(min<0&&min+range>0)stroke(x(0),y0,x(0),h,"#c1ccd7");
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
    tag('metal',name,x,pnp?2.78:1.66,-.10,12,true);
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
    present(camera,state,view,groups,plane,bias,plot){
      const whole=plane>=half;
      camera.updateMatrixWorld();tags.hidden=false;
      const front=Math.cos(state.az)*Math.cos(state.el)>.42;
      const size=Math.abs(point(0,0,0,camera)[1]-point(0,-1,0,camera)[1]);
      const small=innerWidth<760;
      const table={E:0,B:bias.be,C:bias.ce};
      for(const entry of items){
        const {label,el,x,y,z,layer}=entry;
        const terminal=layer==='metal';
        const r=Math.abs(plane),end=label==='C'?8.5:label==='B'?4.5:2.5;
        const edge=x===0?2.5:Math.abs(x)===4?4.5:8.5;
        const absent=terminal?plane<=-end:layer==='active'?r>edge:
          label==='STI'?r>=6.5:label==='P-well'||(pnp&&label==='N-well')?r>=5.5:label==='Deep N-well'?r>7.5:false;
        el.hidden=absent||!groups[layer].visible||!groups.labels.visible||
          (!terminal&&(whole||!front||size<13))||(terminal&&Math.abs(Math.cos(state.az))<.57);
        if(el.hidden)continue;
        // In Front keep the terminals above Metal 2. In 3D attach them to Metal 1.
        const terminalY=pnp&&view!=='front'?1.66:y;
        const [px,py]=point(x,terminal?terminalY:y,terminal?Math.min(0,plane+.02):plane+z,camera);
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
      for(const x of [-half,half])for(const z of [-half,plane]){
        ceiling=Math.min(ceiling,point(x,pnp?(view==='front'?2.84:2.30):1.36,z,camera)[1]);
      }
      const rect=npnEl('panel').getBoundingClientRect();
      const stacked=matchMedia('(max-width:760px) and (orientation:portrait)').matches;
      const left=stacked?0:rect.right,top=stacked?rect.bottom:0;
      const w=Math.round(Math.min(560,(innerWidth-left)*(small?.94:.70)));
      const h=Math.floor(Math.min(157,ceiling-top-(view==='front'?(pnp?35:57):28)));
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
  let planMode=false,detailsWasOpen=false;
  createViewer({
    title,subtitle:'Vertical '+title,technology:'TSMC 180 nm  ·  '+(pnp?'vpnp5':'npn5'),
    device:'tsmc18rf / '+(pnp?'vpnp5':'npn5')+' · 5 × 5 µm emitter',animation:true,secondsPerUnit:npnSecondsPerUnit,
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
      function refresh(){
        const [b,c]=bjtLimit(+be.value,+ce.value,sign);
        be.value=b;ce.value=c;
        el('limit').hidden=sign*(b-c)<800;
        for(const input of [be,ce]){
          input.style.setProperty('--progress',100*(input.valueAsNumber-input.min)/(input.max-input.min)+'%');
          input.setAttribute('aria-valuetext',npnVolts(input.valueAsNumber/1000));
        }
        const p=tr.setBias(be.valueAsNumber/1000,ce.valueAsNumber/1000);
        txt('b-read',npnVolts(p.be));txt('c-read',npnVolts(p.ce));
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
      be.oninput=ce.oninput=()=>{refresh();redraw();};
      el('quantity').onchange=()=>redraw();
      el('follow').onclick=()=>{
        if(!tr.track(cutPlane(width,+cut.value)))return;
        const carriers=pnp?rows.holes:rows.electrons;
        if(carriers.getAttribute('aria-pressed')!=='true')carriers.click();
        setPlaying(true);redraw();
      };
      refresh();
      return {
        reset(){
          be.value=sign*750;ce.value=sign*1000;el('quantity').value='gummel';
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
      const crystal=solid(api,front,layout,plan);
      const gfx=carrierRenderer(api,tr,{extent:[half,4,half],latticeDepth:1.78,radius:.103,capacity:480,
          size:.94,latticeFade:true,separateBonds:true,waveLayer:'events'});
      return {
        advance:dt=>tr.advance(dt),
        present(camera,state,view,active){
          crystal(tr.bias,active);
          const status=tr.status(),phase=npnEl('phase');
          phase.hidden=!status;
          if(phase.textContent!==status)phase.textContent=status;
          npnEl('follow').disabled=!tr.canTrack(front);
          tr.draw(gfx,camera,state,active);
          labels.present(camera,state,view,api.groups,front,tr.bias,plot);
        }
      };
    }
  });
}
