'use strict';
// A single scope shares a cursor with the model. Axes carry physical units.
// The drawing clock is deliberately slow. The cursor stays in SI-derived units.
const scopeColors=['#72c4ff','#ffbd76','#8be5bd','#d8aeff'];
function scopeFraction(value,[lo,hi,log]){
  return log?Math.log(value/lo)/Math.log(hi/lo):(value-lo)/(hi-lo);
}
function scopeValue(fraction,[lo,hi,log]){
  return log?lo*Math.pow(hi/lo,fraction):lo+fraction*(hi-lo);
}
function labNumber(n,d=2){
  return (Math.abs(n)<.5*10**(-d)?0:n).toFixed(d).replace('-','−');
}
function circuitScope(panel,seek){
  const canvas=document.createElement('canvas'),pad=document.createElement('div');
  canvas.id='scope';pad.id='scrub';pad.title='Drag to inspect the trace';
  document.body.insertBefore(canvas,panel);document.body.insertBefore(pad,panel);
  const c=canvas.getContext('2d'),compact=matchMedia('(max-width:760px) and (orientation:portrait)');
  let box;
  function drag(e){
    if(box)seek(Math.max(0,Math.min(1,(e.clientX-box.l)/box.w)));
  }
  pad.onpointerdown=e=>{if(e.button===0){pad.setPointerCapture(e.pointerId);drag(e);}};
  pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId))drag(e);};
  const text=(s,x,y,col='#c4c7cf',align='center',size=12,weight=500)=>{
    c.fillStyle=col;c.font=weight+' '+size+'px -apple-system,BlinkMacSystemFont,Arial,sans-serif';
    c.textAlign=align;c.textBaseline='middle';c.fillText(s,x,y);
  };
  const line=(x,y,u,v,col='#ffffff23',w=1)=>{
    c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
  };
  function draw(chart,camera,T){
    const r=panel.getBoundingClientRect(),l=compact.matches?0:r.right,a=compact.matches?r.bottom:0;
    const W=innerWidth,H=innerHeight,w=W-l,h=H-a,small=w<550||h<490;
    const d=Math.min(2,devicePixelRatio||1);
    if(canvas.width!==Math.round(W*d)||canvas.height!==Math.round(H*d)){
      canvas.width=Math.round(W*d);canvas.height=Math.round(H*d);
    }
    c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,W,H);
    const width=Math.max(110,Math.min(740,w-(small?80:128),w*(small?.8:.72)));
    const x0=l+(w-width)/2+12,x1=x0+width;
    const y0=a+Math.max(32,h*.078),y1=a+Math.max(85,Math.min(277,h*.295));
    const fs=small?10.5:12.5;
    box={l:x0,w:width};
    const px=n=>n+'px';
    Object.assign(pad.style,{left:px(x0),top:px(y0-5),width:px(width),height:px(y1-y0+13)});
    const X=x=>x0+width*scopeFraction(x,chart.x),Y=y=>y1-(y1-y0)*scopeFraction(y,chart.y);
    const fmt=n=>Math.abs(n)>=1e6?n/1e6+'M':Math.abs(n)>=1e4?Number((n/1000).toPrecision(3))+'k':Number(n.toPrecision(3)).toString().replace('-','−');
    const head=y0-(small?16:22);
    text(chart.title,x0,head,'#f5f3ef','left',fs+1,600);
    let right=x1;
    for(let j=chart.keys.length-1;j>=0;j--){
      const label=chart.keys[j],color=scopeColors[j];
      text(label,right,head,color,'right',fs,600);
      const end=right-c.measureText(label).width-5;
      if(j===1)c.setLineDash([4,3]);
      line(end-(small?11:17),head,end,head,color,2);c.setLineDash([]);
      right=end-(small?22:36);
    }
    const ticks=axis=>axis[2]?Array.from({length:15},(_,i)=>10**(Math.ceil(Math.log10(axis[0])-1e-9)+i)).filter(v=>v<=axis[1]*(1+1e-8))
      :Array.from({length:5},(_,i)=>scopeValue(i/4,axis));
    const xt=chart.xt||ticks(chart.x),yt=chart.yt||ticks(chart.y);
    for(const [i,y] of yt.entries()){
      line(x0,Y(y),x1,Y(y),y===0?'#ffffff4c':'#ffffff1e');
      if(yt.length<=(small?5:9)||i%2===0)text(fmt(y),x0-7,Y(y),'#adb0b8','right',fs-1);
    }
    for(const x of xt){
      line(X(x),y0,X(x),y1,'#ffffff14');
      text(fmt(x),X(x),y1+13,'#b7bac1','center',fs-1);
    }
    text(chart.xlabel,(x0+x1)/2,y1+(small?27:31),'#cbccd0','center',fs);
    c.save();c.beginPath();c.rect(x0-2,y0-2,width+4,y1-y0+4);c.clip();
    const xs=Array.from({length:481},(_,i)=>scopeValue(i/480,chart.x));
    if(chart.ref!==undefined){
      xs.push(chart.ref);c.setLineDash([4,4]);
      line(X(chart.ref),y0,X(chart.ref),y1,'#f3cf87b0',1.4);c.setLineDash([]);
    }
    if(chart.extra)xs.push(...chart.extra);
    xs.push(chart.cursor);xs.sort((a,b)=>a-b);
    const curves=xs.map(x=>[X(x),chart.sample(x)]);
    for(const [j] of chart.keys.entries()){
      c.beginPath();c.lineJoin='round';
      for(const [x,vs] of curves)c.lineTo(x,Y(vs[j]));
      c.strokeStyle=scopeColors[j];c.lineWidth=j===0?2.35:1.9;
      if(j===1)c.setLineDash([6,4]);
      c.stroke();c.setLineDash([]);
    }
    c.restore();
    const k=X(chart.cursor);
    line(k,y0,k,y1,'#ffffff73');
    chart.sample(chart.cursor).forEach((v,j)=>{
      if(Y(v)<y0-1||Y(v)>y1+1)return;
      c.beginPath();c.arc(k,Y(v),small?3.5:4.5,0,Math.PI*2);
      c.fillStyle='#15181d';c.fill();c.strokeStyle=scopeColors[j];c.lineWidth=2;c.stroke();
    });
    const tags=[],v=new T.Vector3();
    return (label,xyz,color='#f2eade',off=0)=>{
      if(!label)return;
      v.set(...xyz).project(camera);
      const x=(v.x+1)*W/2,y=(1-v.y)*H/2+off;
      const font=small?11:13.5;
      c.font='580 '+font+'px -apple-system,BlinkMacSystemFont,Arial,sans-serif';
      const half=c.measureText(label).width/2+6;
      if(x<l+half||x>W-half||y<y1+40||y>H-10||v.z>1)return;
      if(tags.some(t=>Math.abs(x-t.x)<half+t.half&&Math.abs(y-t.y)<font+9))return;
      tags.push({x,y,half});
      c.beginPath();c.roundRect(x-half,y-font*.5-4,half*2,font+8,5);
      c.fillStyle='rgba(13,14,17,.78)';c.fill();
      text(label,x,y+.5,color,'center',font,580);
    };
  }
  return draw;
}

// Parameters are [key, caption, unit, initial, minimum, maximum, step, digits,
// logarithmic]. Frequency controls retain the exact root selected by a jump.
function circuitLab(spec){
  const p={},initial={},editors={},get=id=>document.getElementById(id);
  for(const [id,,,v] of spec.params)initial[id]=v;
  Object.assign(p,initial);
  let m=spec.solve(p),u=0,view=0,draw,chart,schedule,playing,readouts=[];
  function refresh(){
    m=spec.solve(p);
    for(const id in editors)editors[id](p[id]);
    spec.reflect?.(p,get);
    [...get('scopes').children].forEach((b,i)=>b.setAttribute('aria-pressed',i===view?'true':'false'));
    schedule();
  }
  function change(id,v){
    p[id]=v;spec.onChange?.(p,id);
    if(spec.replayOnChange)u=0;
    refresh();
  }
  function controls({panel,redraw,setPlaying}){
    schedule=redraw;playing=setPlaying;
    const container=get('lab');
    container.innerHTML='<div id="params"></div><div id="actions"></div><div id="scopes"></div>'+
      '<div id="meters" role="group" aria-label="Measurements"></div>';
    panel.querySelector('.timing>span').textContent='Playback';
    get('reset').title='Reset view and controls';get('reset').setAttribute('aria-label',get('reset').title);
    for(const [key,name,unit,v,min,max,step,digits=0,log=false,values] of spec.params){
      const row=document.createElement('div');
      row.innerHTML='<div class="row"><label for="p-'+key+'">'+name+'</label><span class="lab-value"><input id="v-'+key+
        '" type="text" inputmode="decimal" autocomplete="off" aria-label="'+name+' '+unit+'"><span>'+unit+
        '</span></span></div><input type="range" id="p-'+key+'">';
      get('params').append(row);
      const slide=get('p-'+key),field=get('v-'+key);
      slide.min=min;slide.max=max;slide.step=step;
      if(!log){
        editors[key]=editableRange(slide,field,{digits,unit,values,commit:n=>change(key,n)});
      }else{
        const axis=[min,max,true];
        slide.min=0;slide.max=10000;slide.step=1;
        editors[key]=n=>{
          const f=scopeFraction(n,axis);
          slide.value=Math.round(f*10000);
          slide.style.setProperty('--progress',100*f+'%');
          slide.setAttribute('aria-valuetext',n.toFixed(digits)+' '+unit);
          if(document.activeElement!==field)field.value=n.toFixed(digits);
        };
        slide.oninput=()=>change(key,scopeValue(+slide.value/10000,axis));
        field.onfocus=()=>field.select();
        field.oninput=()=>field.setCustomValidity('');
        field.onkeydown=e=>{
          if(e.key==='Escape'){field.value=p[key].toFixed(digits);field.blur();}
          if(e.key==='Enter'){
            const n=Number(field.value.trim().replace(',','.'));
            if(n>=min&&n<=max)field.blur();
            else{field.setCustomValidity('Enter '+min+' to '+max+' '+unit);field.reportValidity();}
          }
        };
        field.onblur=()=>{
          const n=Number(field.value.trim().replace(',','.'));
          field.setCustomValidity('');
          if(n>=min&&n<=max)change(key,n);
          field.value=p[key].toFixed(digits);
        };
      }
      editors[key](v);
    }
    function button(id,name,action){
      const b=document.createElement('button');b.type='button';b.textContent=name;b.onclick=action;get(id).append(b);return b;
    }
    for(const [name,f] of spec.actions||[])button('actions',name,()=>{
      const patch=f(p,m);
      if(patch)Object.assign(p,patch);
      if(!patch){u=0;playing(true);}else if(spec.replayOnChange)u=0;
      refresh();
    });
    spec.views?.forEach((name,i)=>button('scopes',name,()=>{view=i;refresh();}).setAttribute('aria-pressed',i===0?'true':'false'));
    for(const [key] of spec.read(p,m,0)){
      const el=document.createElement('div'),v=document.createElement('b');
      el.append(document.createTextNode(key),v);get('meters').append(el);readouts.push(v);
    }
    draw=circuitScope(panel,f=>{
      if(spec.sweep&&!(spec.timeViews||[]).includes(view))change(spec.sweep,scopeValue(f,chart.x));
      else{
        playing(false);
        u=chart.fraction?chart.fraction(scopeValue(f,chart.x)):f;
        redraw();
      }
    });
    return {reset(){view=0;u=0;for(const key in p)delete p[key];Object.assign(p,initial);refresh();}};
  }
  createViewer({
    title:spec.title,subtitle:'',animation:true,orbitOnly:true,cut:0,
    baseLayer:'parts',layers:[['parts','Circuit','#e4bb80']],
    width:12,depth:5,base:0,top:4.4,gridStep:.6,maxZoom:8,
    home:{az:.25,el:.36,zoom:1.12,lens:.68,focusY:.53,...spec.home},
    controls,build(api){
      const animate=spec.scene(circuitParts(api));
      return {
        advance(dt){u=(u+dt/spec.duration(p,m))%1;},
        present(camera){
          camera.updateMatrixWorld();
          chart=spec.plot(p,m,u,view);
          const tag=draw(chart,camera,api.T);
          animate(p,m,u,tag,view);
          spec.read(p,m,u).forEach(([,s],i)=>{
            if(readouts[i].textContent!==s)readouts[i].textContent=s;
          });
        }
      };
    }
  });
}
