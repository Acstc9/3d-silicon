'use strict';
function meterReading(bias){
  const volts=Math.round(bias*100)/100||0;
  const left=Math.sign(volts);
  return {volts,left,right:left?-left:0};
}
(()=>{
  const {width,height,depth,radius,contactTime}=pnPhysics;
  const X=width/2,Y=height/2,Z=depth/2;
  const sourceY=4.47,sourceZ=0,caseRadius=1.59,reach=X+1.31;
  const read=v=>(v>0?'+':v<0?'−':'')+Math.abs(v).toFixed(2)+' V';
  const population=pnPhysics.population(),lesson=pnPhysics.formation(population);
  let sweep,forming=false,elapsed=0,film=null,circuitOn=true,sync;
  createViewer({
    title:'PN junction',technology:'',subtitle:'Zero bias',
    device:'Symmetrically doped silicon junction',
    width:2*(reach+.12),depth,base:-Y,
    top:sourceY+caseRadius+.18,baseLayer:'body',cut:0,animation:true,orbitOnly:true,
    home:{az:.205,el:.195,zoom:1.085,lens:.56},
    layers:[
      ['electrons','Free electrons','#0876f4','Mobile electrons · Negative charge'],
      ['holes','Holes','#fb573c','A missing bond electron · Positive charge'],
      ['valence','Bond electrons','#578dcf','Valence electrons · Watch one fill a neighboring vacancy'],
      ['lattice','Crystal lattice','#a1a7c3','Silicon sites and covalent bonds'],
      ['dopants','Dopants','#eca52e','Fixed ions · Boron (B⁻) on P side · Phosphorus (P⁺) on N side'],
      ['depletion','Depletion region','#b3a6de','Violet shows the local depletion of majority carriers'],
      ['body','Crystal surface','linear-gradient(90deg,#ffaaa0 50%,#95c4ff 50%)','P-type and N-type silicon'],
      ['circuit','External circuit','linear-gradient(120deg,#687c90,#dce6ed 54%,#eaa417 55%,#ffda49)','Ohmic contacts and DC source · Lead motion follows charge transfer on a compressed scale']
    ],
    controls({panel,reduced,redraw,setSubtitle,setPlaying}){
      const get=id=>panel.querySelector('#'+id);
      const slider=get('bias'),voltage=get('voltage'),barrier=get('barrier');
      // The normalized diffusion current spans ten decades
      // without assuming a junction area or a value for saturation current.
      const current=document.createElement('span');
      current.id='current';
      current.title='Ideal diffusion current in units of Iₛ. Depletion-region generation is shown separately in the animation.';
      current.innerHTML='I/I<sub>S</sub> <b></b>';
      get('bias-panel').append(current);
      const number=current.querySelector('b');
      function showCurrent(v){
        const j=pnPhysics.relativeCurrent(v),mag=Math.abs(j);
        const sign=j<0?'−':j>0?'+':'';
        let label='0';
        if(mag>0&&mag<1000)label=mag.toFixed(mag<10?2:mag<100?1:0);
        else if(mag>=1000){
          const [coefficient,power]=mag.toExponential(2).split('e+');
          label=coefficient+'×10'+Array.from(power,digit=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[digit]).join('');
        }
        number.textContent=sign+label;
        current.setAttribute('aria-label','Ideal current in units of reverse saturation current, '+Number(j.toPrecision(3)));
      }
      const band=get('potential-band'),edges=get('potential-edges'),line=get('potential-line');
      const layers=get('layers');
      this.layers.forEach(([key],i)=>layers.children[i].classList.add(key));
      const dopants=layers.querySelector('.dopants');
      dopants.querySelector('svg').insertAdjacentHTML('beforebegin','<small><b>B⁻</b><b>P⁺</b></small>');
      const reset=get('reset');
      reset.title='Reset view, layers and bias';reset.setAttribute('aria-label',reset.title);
      slider.min=-pnPhysics.limit;slider.max=pnPhysics.limit;
      const mode=v=>v>0?'Forward bias':v<0?'Reverse bias':'Zero bias';
      const quantity=get('quantity'),canvas=get('iv'),ctx=canvas.getContext('2d');
      const trace={lo:-pnPhysics.limit,hi:pnPhysics.limit,points:Array.from({length:241},(_,i)=>{
        const v=(i-120)*pnPhysics.limit/120;
        return [v,pnPhysics.relativeCurrent(v)];
      })};
      const scales=[false,true].map(log=>characteristicScale(trace.points.map(p=>p[1]),log));
      let chartKey='';
      function draw(v){
        const iv=!forming&&quantity.value==='current';
        get('profile-title').hidden=!forming;
        quantity.hidden=forming;
        get('diode-plot').hidden=!iv;
        get('potential').style.display=iv?'none':'';
        barrier.hidden=iv;
        const {log}=sweep.select('bias',iv?trace:null,{allowLog:true,allowPin:false});
        if(!iv)return;
        const key=v+'/'+log;
        if(chartKey===key)return;
        chartKey=key;
        const sy=scales[+log],x=u=>50+478*(u-trace.lo)/(trace.hi-trace.lo),y=i=>180-132*sy.normalized(i);
        const line=(a,b,c,d)=>{ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(c,d);ctx.stroke();};
        ctx.clearRect(0,0,560,226);ctx.font='500 27px -apple-system,Arial';ctx.textAlign='center';
        ctx.fillStyle='#c0c4ce';ctx.strokeStyle='#62656e';ctx.lineWidth=2;
        for(const u of [trace.lo,0,trace.hi])ctx.fillText(u===0?'Bias (V)':u.toFixed(2).replace('-','−'),x(u),215);
        line(50,180,528,180);line(x(0),48,x(0),180);line(50,48,528,48);
        ctx.textAlign='left';ctx.fillText(log?'|I/IS| · log':'I/IS',50,32);
        ctx.textAlign='right';ctx.fillText(log?'10^'+sy.lo+' to 10^'+sy.hi:'−1 to '+sy.hi.toExponential(1),529,32);
        ctx.lineWidth=5;ctx.strokeStyle='#91c6fc';
        characteristicPath(ctx,trace.points,x,y,log);
        const px=x(v),py=y(pnPhysics.relativeCurrent(v));
        ctx.strokeStyle='#e6c68f';ctx.lineWidth=3;line(px,48,px,180);
        if(Number.isFinite(py)){
          ctx.beginPath();ctx.arc(px,py,9,0,2*Math.PI);ctx.fillStyle='#121316';ctx.fill();ctx.stroke();
        }
      }
      sweep=characteristicControls({scale:get('log'),cycle:get('cycle'),read:()=>slider.valueAsNumber,
        write:v=>{transition=null;const value=+v.toFixed(2);show(value);apply(value);},
        changed:()=>{draw(slider.valueAsNumber);redraw();},setPlaying,defaultLog:['bias']});
      const drag=e=>{const r=canvas.getBoundingClientRect();sweep.seek(((e.clientX-r.left)*560/r.width-50)/478);};
      canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag(e);};
      canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))drag(e);};
      quantity.onchange=()=>{sweep.hold();draw(slider.valueAsNumber);redraw();};
      const display=editableRange(slider,voltage,{unit:'V',hold:sweep.hold,commit:value=>{
        if(forming)finish();
        show(value);
        transition={start:performance.now(),from:pnPhysics.bias,to:value};
        redraw();
      }});
      function show(v){
        display(v);
        slider.setAttribute('aria-valuetext',read(v)+', '+mode(v));
        const pct=50+50*v/pnPhysics.limit;
        slider.style.setProperty('--lo',Math.min(pct,50)+'%');
        slider.style.setProperty('--hi',Math.max(pct,50)+'%');
      }
      // Plot electrostatic potential with the same X scale as the full sample.
      // Two quadratic arcs integrate the triangular field. Hold the vertical
      // scale and midpoint fixed so lowering the barrier flattens the curve.
      function plot(edge,drop){
        const {limit,builtIn}=pnPhysics;
        const half=200*edge/width,xp=100-half,xn=100+half;
        const dy=18*drop/(builtIn+limit),yp=23+dy,yn=23-dy;
        edges.style.opacity=drop>0?'.67':'0';
        line.style.stroke=drop>0?'':'#bac3df';
        barrier.textContent=drop.toFixed(2)+' V';
        band.setAttribute('x',xp);band.setAttribute('width',2*half);
        edges.setAttribute('d',`M${xp} 0v46M${xn} 0v46`);
        line.setAttribute('d',`M5 ${yp}H${xp} Q${100-half/2} ${yp} 100 23 Q${100+half/2} ${yn} ${xn} ${yn}H195`);
      }
      const timeline=get('timeline');
      get('playback').before(get('history'));
      const timing=panel.querySelector('.timing > span');
      const circuitRow=layers.querySelector('.circuit');
      const setText=(element,label)=>{if(element.textContent!==label)element.textContent=label;};
      let transition=null,drawn=-1;
      function apply(v){
        pnPhysics.setBias(v);
        const shown=Math.round(v*100)/100;
        draw(shown);
        setSubtitle(mode(shown));showCurrent(shown);
        panel.classList.toggle('reverse',shown<0);
        plot(pnPhysics.edge,pnPhysics.drop);
      }
      sync=()=>{
        if(forming&&elapsed>=lesson.duration)finish();
        circuitOn=!forming&&circuitRow.getAttribute('aria-pressed')==='true';
        if(!forming){setText(timing,population.event());return;}
        if(drawn===elapsed)return;
        drawn=elapsed;film=lesson.sample(elapsed);
        const {title,description,stage,doping,half,drop}=film;
        setText(get('step-name'),title);setText(timing,description);
        timeline.value=Math.min(elapsed,lesson.duration);
        timeline.style.setProperty('--progress',100*timeline.valueAsNumber/lesson.duration+'%');
        timeline.setAttribute('aria-valuetext',title+', stage '+(stage+1)+' of '+lesson.stages.length);
        panel.style.setProperty('--doping',doping);
        plot(half,drop);
      };
      timeline.max=lesson.duration;
      function finish(){
        forming=false;drawn=-1;elapsed=lesson.duration;
        panel.classList.remove('forming');
        timeline.value=elapsed;timeline.style.setProperty('--progress','100%');
        timeline.setAttribute('aria-valuetext','Junction ready');
        get('step-name').textContent='Time';
        current.hidden=false;
        apply(slider.valueAsNumber);
      }
      function seek(time){
        // A junction is formed with open contacts. Bias is applied only to
        // the finished device, and moving that slider returns to it directly.
        sweep.hold();transition=null;elapsed=time;
        if(time<lesson.duration){
          if(!forming){
            slider.value=0;show(0);apply(0);
            forming=true;drawn=-1;current.hidden=true;
            panel.classList.add('forming');setSubtitle('No applied voltage');
            draw(0);
          }
        }else finish();
        sync();redraw();
      }
      timeline.oninput=()=>{setPlaying(false);seek(timeline.valueAsNumber);};
      get('restart').onclick=()=>{seek(0);setPlaying(true);};
      slider.value=0;show(0);finish();
      return {
        update(now){
          if(!transition)return false;
          const {start,from,to}=transition;
          const t=reduced.matches?1:Math.max(0,Math.min(1,(now-start+8)/65));
          apply(t===1?to:from+(to-from)*(1-(1-t)**2));
          if(t===1)transition=null;
          return !!transition;
        },
        reset(){
          sweep.reset();quantity.value='potential';transition=null;slider.value=0;show(0);finish();sync();
        }
      };
    },
    build(api){
      const {T,add,groups,texture,paint,captionColors}=api;
      const circuit=externalCircuit(api);
      const edge=pnPhysics.edge,showBand={value:1};
      // Both halves share the same mirrored concentration profile. Sampling
      // it once per bias update keeps the glass and the physics in sync.
      const samples=new Uint8Array(1024);
      const tint=new T.DataTexture(samples,samples.length,1,T.RedFormat);
      tint.minFilter=tint.magFilter=T.LinearFilter;
      let shadedDrop;const tintAmount={value:1};
      function updateTint(){
        tintAmount.value=forming?film.doping:1;
        const drop=forming?film.drop:pnPhysics.drop;
        if(shadedDrop===drop)return;
        if(forming)pnPhysics.depletionProfile(samples,film.half,24*film.growth**2);
        else pnPhysics.depletionProfile(samples);
        tint.needsUpdate=true;shadedDrop=drop;
      }

      const activeBody=crystalGlass(api,{
        extent:[X,Y,Z],uniforms:{band:showBand,doping:tintAmount,profile:{value:tint}},
        declarations:'uniform sampler2D profile;',
        region:`
          const float count=${samples.length}.0;
          float u=(abs(p.x)/extent.x*(count-1.)+.5)/count;
          float depletion=band*texture2D(profile,vec2(u,.5)).r;
          float blend=mix(.034,.195,band);
          float side=smoothstep(-blend,blend,p.x);`
      });

      // Screen-facing labels stay below the volume, including in plan view.
      const labels=[];
      function label(layer,text,ink,x,w,h){
        const map=texture(Math.round(176*w/h),176,(ctx,u,v)=>{
          ctx.font='600 116px "Helvetica Neue",Arial,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
          ctx.lineWidth=14;ctx.strokeStyle=captionColors.outline;ctx.lineJoin='round';
          ctx.strokeText(text,u/2,v*.54,u*.95);ctx.fillStyle=ink;ctx.fillText(text,u/2,v*.54,u*.95);
        });
        const sprite=add(layer,new T.Sprite(new T.SpriteMaterial({
          map,transparent:true,depthTest:false,depthWrite:false,toneMapped:false
        })),x,-Y-.3,Z);
        sprite.renderOrder=8;sprite.userData.passThrough=true;sprite.scale.set(w,h,1);
        labels.push(sprite);
      }
      label('body','P-type',captionColors.p,-(X+edge)/2,1.32,.395);
      label('depletion','Depletion region',captionColors.junction,0,2.37,.326);
      label('body','N-type',captionColors.n,(X+edge)/2,1.32,.395);

      label('body','Intrinsic silicon',captionColors.text,0,2.25,.37);
      label('depletion','Electric field',captionColors.junction,0,1.83,.326);
      const fieldLabel=labels[4];
      // The electric field points toward P. The electron force is opposite.
      const fieldArrow=add('depletion',new T.Group(),0,Y+.59,0);
      const ink=new T.MeshBasicMaterial({color:0xb9a2ff,toneMapped:false,transparent:true,depthWrite:false});
      for(const [shape,x] of [[new T.CylinderGeometry(.022,.022,1.56,16),.09],[new T.ConeGeometry(.105,.24,24),-.795]]){
        const part=new T.Mesh(shape,ink);part.position.x=x;part.rotation.z=Math.PI/2;
        part.userData.passThrough=true;fieldArrow.add(part);
      }
      // One world-space lattice spans both doped regions. The opaque free
      // carriers are depth tested first. Faint, depth-graded bonds leave the
      // moving charge readable even when many unit cells overlap.
      const {holes,free,e,captures}=population;
      const {begin,end,mobile,hole,showHole,track,arc,at,bound,wave,billboard,sat,smooth}=carrierRenderer(api,population,{
        extent:[X,Y,Z],radius,capacity:e.count+2+circuit.capacity
      });
      function drawCrystal(camera,state,active){
        const {sources,collecting}=population;
        begin(camera,state,active,forming?film.waves:population.waves,forming?film:null);
        // Parameterize each short contact crossing from silicon to metal.
        // Run it backwards for a carrier entering the crystal. The vacancy
        // stays on the bond, even as the electron moves into the electrode.
        function pContact(p,t){
          hole(p,smooth(t/.74));
          const fill=smooth(t/.31);
          const r=(.035+(radius-.035)*fill)*(1-smooth((t-.86)/.14));
          at(bound,arc(p,{x:-X,y:p.y,z:p.z},t,.08),r,fill);
        }
        function nContact(p,t){
          mobile(arc(p,{x:X,y:p.y,z:p.z},t,.04),1-smooth((t-.86)/.14));
        }
        if(forming)drawFormation();
        else drawBias();
        function drawFormation(){
          for(const {p,h,a,release,capture,tracked} of film.pairs){
            const target=h.b.points[h.side];
            if(release<1){
              hole(target,release);
              at(bound,arc(target,a.p,release,.07),.035*(1-release),release);
            }else if(capture>0){
              hole(target,1-capture);
              billboard(wave,target,.40-.13*capture,.61*Math.sin(Math.PI*capture),camera);
            }else showHole(h,tracked==='hole');
            mobile(p,release*(1-(1-.035/radius)*capture));
            if(tracked==='electron')track(p,false,1-capture);
            if(tracked==='hole'&&capture>0)track(target,true,1-capture);
          }
        }
        function drawBias(){
          for(const h of holes)if(!h.lock){
            if(h.age<contactTime)pContact(h.b.points[h.b.missing],smooth(h.age/contactTime));
            else showHole(h);
          }
          const position=i=>new T.Vector3().fromArray(e.display,3*i);
          for(const c of free)if(!c.lock){
            const p=position(c.i);
            if(c.age<contactTime)nContact(p,1-smooth(c.age/contactTime));
            else mobile(p);
          }
          for(const job of captures){
            if(job.t>=job.duration)continue;
            const t=smooth(job.t/job.duration),target=job.b.points[job.b.missing];
            const p=arc(job.from,target,t,.13);
            billboard(wave,target,.44-.15*t,.65*Math.sin(Math.PI*t),camera);
            const fill=smooth((t-.46)/.54);
            hole(target,1-fill);
            mobile(p,1-(1-.035/radius)*fill);
            if(job.source?.sweep&&pnPhysics.bias<0)track(p,false,1-fill);
          }
          for(const {pair} of sources)if(pair){
            const t=smooth((pair.t-.52)/(pair.release-.52));
            if(t===0){
              at(bound,pair.origin,.035+.018*sat(pair.t/.52),.85);
            }else if(t<1){
              const p=pair.origin,end=new T.Vector3(p.x+pair.dx,p.y+.22,p.z+.09);
              mobile(arc(p,end,t,.05),.053/radius+(1-.053/radius)*t);
              hole(p,t);
            }else{
              const p=position(pair.c.i),mark=pair.sweep&&pnPhysics.bias<0;
              mobile(p);showHole(pair.h,mark&&pair.route!=='p');
              if(mark&&pair.route!=='n')track(p);
            }
          }
          if(collecting){
            const t=smooth(collecting.t/contactTime),b=collecting.h.b;
            nContact(collecting.from,t);
            pContact(b.points[b.missing],1-t);
          }
          if(groups.circuit.visible)circuit.present(population,groups.electrons.visible?mobile:null);
        }
        end();
      }
      return {
        advance(dt){if(forming)elapsed+=dt;else {sweep.advance(dt);population.advance(dt);}},
        present(camera,state,view,active){
          sync();
          groups.circuit.visible=circuitOn;
          const half=forming?film.half:pnPhysics.edge;
          fieldArrow.visible=forming&&film.growth>.12;
          if(fieldArrow.visible){
            fieldArrow.scale.setScalar(film.growth);
            ink.opacity=smooth((film.growth-.12)/.25);
          }
          updateTint();
          labels[0].position.x=-(X+half)/2;labels[2].position.x=(X+half)/2;
          activeBody.value=active==='body'?1:0;
          showBand.value=groups.depletion.visible?1:0;
          const c=Math.cos(state.az),level=Math.cos(state.el);
          for(const mark of labels){
            mark.visible=Math.abs(c)>.42||level<.5;
            mark.position.z=(c>=0?1:-1)*(Z+.37*Math.sin(state.el));
            mark.position.y=-Y-.37*level;
          }
          labels[3].visible&&=forming&&film.doping<.37;
          fieldLabel.visible&&=fieldArrow.visible&&level>.25;
          if(fieldLabel.visible){
            fieldLabel.position.set(0,Y+.91,0);
            fieldLabel.material.opacity=ink.opacity;
          }
          if(forming){
            labels[0].visible&&=film.doping>=.37;
            labels[2].visible&&=film.doping>=.37;
            labels[1].visible&&=film.growth>.33;
          }
          drawCrystal(camera,state,active);
        }
      };
    }
  });

  // Every part of the external loop is in the junction's coordinate system.
  // The scale, pointer and window share the applied Vp - Vn, not the barrier.
  function externalCircuit({T,add,texture,paint,materials}){
    const steel=paint('satin steel',0xcbd5df,.79,.165,1.02);
    const bright=paint('polished rim',0xe1e9f3,.91,.056,1.22);
    const inner=paint('contact face',0xd2deea,.52,.27,.94);
    inner.emissive.setHex(0x484f5a);
    inner.userData.baseGlow.copy(inner.emissive);
    const wire=paint('lead',0x596a81,.68,.14,.94);
    const graphite=paint('graphite',0x26354b,.43,.21,.82);
    const gold=materials.plug;
    const red=paint('positive terminal',0xd33422,.15,.16,.65);
    const blue=paint('negative terminal',0x1464bc,.15,.17,.63);
    const basic=color=>new T.MeshBasicMaterial({color,toneMapped:false});
    const image=map=>new T.MeshBasicMaterial({map,toneMapped:false});
    const mount=(g,m,x,y,z)=>add('circuit',new T.Mesh(g,m),x,y,z);
    function dial(g,m,z,x=0,y=0){
      return mount(g,m,x,sourceY+y,sourceZ+z);
    }
    function disk(r,z,thickness,material,x=0,y=0){
      const g=new T.CylinderGeometry(r,r,thickness,r>1?128:36).rotateX(Math.PI/2);
      return dial(g,material,z,x,y);
    }
    const rim=(r,d,z,m)=>dial(new T.TorusGeometry(r,d,16,144),m,z);
    disk(caseRadius-.035,-.035,.535,steel);
    rim(caseRadius-.089,.063,-.275,bright);
    disk(caseRadius-.17,-.305,.04,graphite);
    disk(caseRadius-.21,-.33,.026,steel);
    for(let i=0;i<4;i++){
      const a=(i+.5)*Math.PI/2,x=1.22*Math.sin(a),y=1.22*Math.cos(a);
      disk(.067,-.352,.018,bright,x,y);
      dial(new T.BoxGeometry(.084,.014,.008),graphite,-.363,x,y).rotation.z=a;
    }
    rim(1.546,.044,.165,graphite);
    rim(1.493,.096,.245,bright);
    rim(1.405,.032,.257,graphite);
    const faceRadius=1.38,arc=72*Math.PI/180;
    const plate=texture(1024,1024,(c,w)=>{
      const r=w/2;
      c.translate(r,r);
      const ceramic=c.createRadialGradient(0,0,.47*r,0,0,r);
      for(const [at,color] of [[0,'#fffefa'],[.84,'#f7f8f8'],[.96,'#e3e8ec'],[1,'#a6b1ba']])ceramic.addColorStop(at,color);
      c.fillStyle=ceramic;c.fillRect(-r,-r,w,w);
      c.lineCap='round';c.textAlign='center';c.textBaseline='middle';
      for(let i=-30;i<=30;i++){
        const a=i/30*arc,s=Math.sin(a),t=-Math.cos(a);
        const major=i%15===0,medium=i%5===0;
        const start=(major ? .45 : medium ? .494 : .552)*r;
        c.lineWidth=major?10:medium?7:4;
        c.strokeStyle=i===0?'#d84228':'#273b50';
        c.beginPath();c.moveTo(s*start,t*start);c.lineTo(s*.621*r,t*.621*r);c.stroke();
        if(major){
          c.fillStyle='#172e45';c.font='600 71px "Helvetica Neue", Arial, sans-serif';
          const number=i===0?'0':(i<0?'−':'+')+(Math.abs(i)*pnPhysics.limit/30).toFixed(1);
          c.fillText(number,s*.804*r,t*.804*r,161);
        }
      }
      c.font='600 57px "Helvetica Neue", Arial, sans-serif';c.fillStyle='#475d70';
      c.fillText('DC SOURCE',0,.217*r);
      // A recessed, rounded lip around the independent digital window.
      for(const [pad,ink] of [[15,'#c7d0d9'],[9,'#334458'],[0,'#102537']]){
        c.fillStyle=ink;c.beginPath();
        c.roundRect(-.58*r-pad,.323*r-pad,1.16*r+2*pad,.323*r+2*pad,20+pad);
        c.fill();
      }
    });
    dial(new T.CircleGeometry(faceRadius,144),image(plate),.239);
    const readout=texture(512,128,()=>{});
    dial(new T.PlaneGeometry(1.50,.375),image(readout),.243,0,-faceRadius*.4845);
    const tip=new T.Shape();
    tip.moveTo(-.043,-.14);tip.lineTo(.043,-.14);tip.lineTo(.013,.842);
    tip.lineTo(-.013,.842);tip.closePath();
    const needle=dial(new T.ExtrudeGeometry(tip,{depth:.01,bevelSize:.003,bevelThickness:.002,bevelSegments:2}),basic(0xd8391b),.254);
    const spine=dial(new T.BoxGeometry(.023,.53,.006).translate(0,.215,0),bright,.268);
    disk(.129,.265,.032,graphite);disk(.098,.29,.027,bright);
    disk(.061,.309,.016,graphite);disk(.029,.32,.009,gold);
    // A shallow convex lens. Limit reflection to a narrow highlight near
    // the rim so the scale and numbers stay legible at an oblique angle.
    const lensGeometry=new T.SphereGeometry(1,96,24,0,2*Math.PI,0,Math.PI/2)
      .rotateX(Math.PI/2).scale(1.393,1.393,.127);
    const lens=dial(lensGeometry,new T.ShaderMaterial({
      transparent:true,depthWrite:false,toneMapped:false,
      vertexShader:`
        varying vec3 n;varying vec3 v;varying vec2 p;
        void main(){
          vec4 q=modelViewMatrix*vec4(position,1.);
          n=normalMatrix*normal;v=-q.xyz;p=position.xy/1.393;
          gl_Position=projectionMatrix*q;
        }`,
      fragmentShader:`
        varying vec3 n;varying vec3 v;varying vec2 p;
        void main(){
          vec3 N=normalize(n),eye=normalize(v);
          float f=pow(1.-clamp(dot(N,eye),0.,1.),2.);
          float a=dot(p,vec2(-.53,.848))+.18*eye.x;
          float shine=.13*exp(-pow(abs(a-.72)*8.,2.))+.27*exp(-pow(abs(a-.82)*55.,2.));
          gl_FragColor=vec4(.94,.985,1.,.012+.24*f+shine);
        }`
    }),.285);
    lens.renderOrder=6;

    // Silver end electrodes lie flat on the two crystal faces. A stepped
    // binding post joins each contact and each source socket to its lead.
    function plateAt(side,w,h,start,thickness,material){
      const a=w/2,b=h/2,r=.118,fillet=.012;
      const p=new T.Shape();
      p.moveTo(r-a,-b);p.lineTo(a-r,-b);p.quadraticCurveTo(a,-b,a,r-b);
      p.lineTo(a,b-r);p.quadraticCurveTo(a,b,a-r,b);
      p.lineTo(r-a,b);p.quadraticCurveTo(-a,b,-a,b-r);
      p.lineTo(-a,r-b);p.quadraticCurveTo(-a,-b,r-a,-b);
      const g=new T.ExtrudeGeometry(p,{depth:thickness-2*fillet,curveSegments:6,
        bevelSegments:3,bevelThickness:fillet,bevelSize:fillet});
      g.rotateY(side*Math.PI/2);
      mount(g,material,side*(X+start+fillet),0,0);
    }
    function terminal(side,x,y,z,m){
      function barrel(a,b,r,finish,segments=40){
        const g=new T.CylinderGeometry(r,r,b-a,segments).rotateZ(Math.PI/2);
        return mount(g,finish,side*(x+(a+b)/2),y,z);
      }
      barrel(0,.069,.218,graphite);const collar=barrel(.069,.122,.195,m);
      barrel(.122,.241,.173,gold,8);barrel(.241,.349,.117,gold);
      barrel(.349,.377,.122,bright);barrel(.377,.463,.085,graphite);
      return collar;
    }
    const leads=[],count=9;
    const positive=basic(0xd63b25),negative=basic(0x1464bc);
    function polarity(side){
      const post=terminal(side,caseRadius-.06,sourceY,sourceZ,steel);
      const x=side*(caseRadius+.27);
      const bar=dial(new T.BoxGeometry(.285,.055,.047),negative,.04,x,.396);
      const stem=dial(new T.BoxGeometry(.055,.285,.047),positive,.04,x,.396);
      return sign=>{
        post.material=sign>0?red:sign<0?blue:steel;
        bar.material=sign>0?positive:negative;
        bar.visible=sign!==0;stem.visible=sign>0;
      };
    }
    for(const side of [-1,1]){
      plateAt(side,depth-.30,height-.30,0,.044,inner);
      plateAt(side,depth-.32,height-.32,.044,.104,steel);
      terminal(side,X+.148,0,0,gold);
      const mark=polarity(side);
      // Parameterize both paths from contact to source, with the same bend
      // radius. Carriers wrap inside opaque connectors, never in open metal.
      const path=new T.CurvePath(),bend=.38;
      const xy=(x,y)=>new T.Vector3(side*x,y,sourceZ);
      let p=xy(X+.224,0);
      function segment(x,y,via){
        const end=xy(x,y);
        path.add(via?new T.QuadraticBezierCurve3(p,via,end):new T.LineCurve3(p,end));
        p=end;
      }
      segment(reach-bend,0);
      segment(reach,bend,xy(reach,0));
      segment(reach,sourceY-bend);
      segment(reach-bend,sourceY,xy(reach,sourceY));
      segment(caseRadius+.02,sourceY);
      mount(new T.TubeGeometry(path,192,.033,14,false),wire,0,0,0);
      leads.push({path,side,mark,length:path.getLength()});
    }
    let last;
    function present(population,mobile){
      const bias=pnPhysics.bias;
      needle.rotation.z=spine.rotation.z=-arc*bias/pnPhysics.limit;
      const {volts,left,right}=meterReading(bias),label=read(volts);
      for(const {side,mark} of leads)mark(side<0?left:right);
      if(last!==label){
        const c=readout.image.getContext('2d');
        c.fillStyle='#102537';c.fillRect(0,0,512,128);
        c.font='600 102px Menlo, Consolas, monospace';c.textAlign='center';c.textBaseline='middle';
        c.fillStyle='#bbf8f2';c.fillText(label,256,69,488);
        readout.needsUpdate=true;last=label;
      }
      if(!mobile)return;
      const {time,wireTravel}=population;
      for(const {path,side,length} of leads)for(let i=0;i<count;i++){
        const phase=side*2.32+i*6.17;
        // Thermal jitter has zero mean. Both leads use the very same
        // accumulated terminal displacement with opposite path orientation.
        const jitter=.012*Math.sin(time*9+phase*1.7)+.006*Math.sin(time*15+phase);
        const u=(i+.61+.11*Math.sin(i*23.4+side))/count+(jitter-side*wireTravel)/length;
        mobile(path.getPoint(u-Math.floor(u)));
      }
    }
    return {capacity:count*leads.length,present};
  }
})();
