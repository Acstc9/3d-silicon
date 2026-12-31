'use strict';
let lab;
function pairPanel(api){
  function switchRun(s){
    document.getElementById('shortTime').hidden=s.mode==='free';
    document.getElementById('longTime').hidden=s.mode!=='free';
  }
  lab=experimentInputs(api,{mode:'signal',sign:-1,ps:0,us:0,volume:true},(k,s,a)=>{
    if(k==='mode'||k==='reset'){
      s.ps=s.us=0;switchRun(s);
      if(k==='mode')a.setPlaying(true);
    }
    if(k==='ps'||k==='us')a.setPlaying(false);
  });
  lab.el('replay').onclick=()=>{lab.s.ps=lab.s.us=0;lab.sync();api.setPlaying(true);api.redraw();};
  return lab;
}
function buildPair(api){
  const layer='pair',box=fieldWindowBounds([6.1,3.45,3.45]);
  fieldWindowFrame(api,{layer,windowBox:box,axisSize:.84});
  const volume=electricFieldVolume(api,{layer,windowBox:box,cutoff:.000072,octaves:9,axial:true,resolution:58,scale:.93});
  const marks=experimentMarks(api,layer),a=marks.bead(.207),neg=marks.bead(.207),pos=marks.bead(.207,1);
  const la=marks.label('#a0cdff',15),lb=marks.label('#faf8f5',15);
  const left=marks.arrow(0xffdc80,.037),right=marks.arrow(0xffdc80,.037);
  const sites=[];
  for(let i=-5;i<=5;i++)for(const j of [-2.4,-1.3,0,1.3,2.4])for(const k of [-1.65,.25,1.95])
    if(Math.abs(j)+Math.abs(k)>.7)sites.push([i,j,k]);
  return {
    advance(dt){
      const s=lab.s,key=s.mode==='signal'?'ps':'us',stop=key==='ps'?30:7.5;
      if(s[key]>=stop)s[key]=0;
      s[key]=Math.min(stop,s[key]+dt*stop/3);lab.show[key](s[key]);
      if(s[key]===stop)lab.setPlaying(false);
    },
    present(camera){
      camera.updateMatrixWorld();
      const s=lab.s,t=s.mode==='signal'?s.ps:s.us,p=pairFrame(s.mode,t,s.sign);
      const b=s.sign<0?neg:pos;
      pos.visible=s.sign>0;neg.visible=!pos.visible;a.position.x=p.a;b.position.x=p.b;
      la(camera,p.a,.33,0,'A   −e',-12);lb(camera,p.b,.33,0,s.sign<0?'B   −e':'B   +e',-12);
      function show(f,x,draw){
        const scale=Math.min(2.12,.83*Math.sqrt(Math.abs(f)*1e24/20));
        const len=Math.sign(f)*Math.min(scale,Math.max(.14,.45*(p.b-p.a)-.26));
        draw(x+Math.sign(f)*.23,0,0,len,0,0);
      }
      show(p.fa,p.a,left);show(p.fb,p.b,right);
      volume(camera,{visible:s.volume,key:[s.mode,s.sign,t].join('/'),span:6.1,
        sample:p.sample,points:sites});
      const force=v=>(v>0?'→ ':'← ')+(Math.abs(v)*1e24).toFixed(2)+' yN';
      lab.put('distance',(p.b-p.a).toFixed(2)+' mm');
      lab.put('fieldB',signedReading(p.atB*1e6,1)+' µV/m');
      lab.put('fa',force(p.fa));lab.put('fb',force(p.fb));
    }
  };
}
createViewer({title:'How Charges Interact Through Fields',subtitle:'',animation:true,orbitOnly:true,cut:0,
  width:13.3,depth:7.2,base:-3.7,top:3.8,gridStep:1,baseLayer:'pair',
  layers:[['pair','Charges','#76baff']],home:{az:.35,el:.23,lens:.6,zoom:1.14},
  controls:pairPanel,build:buildPair});
