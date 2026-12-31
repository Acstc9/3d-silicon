'use strict';
let lab;
function pairPanel(api){
  function switchRun(s){
    document.getElementById('shortTime').hidden=s.mode==='free';
    document.getElementById('longTime').hidden=s.mode!=='free';
    document.getElementById('pathName').textContent=s.mode==='parallel'?'Parallel · 0.50c':s.mode==='signal'?'Move A':'Release both';
  }
  lab=experimentInputs(api,{mode:'parallel',sign:-1,ps:0,us:0,volume:true,magnetic:true},(k,s,a)=>{
    if(k==='mode'||k==='reset'){
      s.ps=s.us=0;switchRun(s);
      if(k==='mode')a.setPlaying(true);
    }
    if(k==='ps'||k==='us')a.setPlaying(false);
  });
  switchRun(lab.s);
  lab.el('replay').onclick=()=>{lab.s.ps=lab.s.us=0;lab.sync();api.setPlaying(true);api.redraw();};
  return lab;
}
function buildPair(api){
  const layer='pair',box=fieldWindowBounds([6.1,3.45,3.45]);
  fieldWindowFrame(api,{layer,windowBox:box,axisSize:.84});
  const fog=axial=>electricFieldVolume(api,{layer,windowBox:box,cutoff:.000072,magneticCutoff:1.04e-13,
    octaves:11,axial,resolution:axial?58:44,capacity:320,scale:.93});
  const lineFog=fog(true),pairFog=fog(false);
  const marks=experimentMarks(api,layer),a=marks.bead(.207),neg=marks.bead(.207),pos=marks.bead(.207,1);
  const la=marks.label('#a0cdff',15),lb=marks.label('#faf8f5',15);
  function forceArrow(color){
    const group=api.groups[layer],n=group.children.length;
    const pen=marks.arrow(color,.036);
    for(const glyph of group.children.slice(n)){
      glyph.material.transparent=true;glyph.material.opacity=1;glyph.renderOrder=7;
      const rim=new api.T.Mesh(glyph.geometry,new api.T.MeshBasicMaterial({
        color:0x16202b,transparent:true,side:api.T.BackSide,depthWrite:false,toneMapped:false}));
      rim.scale.set(1.44,1.04,1.44);rim.userData.passThrough=true;rim.renderOrder=6;glyph.add(rim);
    }
    return pen;
  }
  const left=forceArrow(0xffdc80),right=forceArrow(0xffdc80);
  const ma=forceArrow(0x56f4d2),mb=forceArrow(0x56f4d2);
  const va=marks.arrow(0xf4f6ff,.021),vb=marks.arrow(0xf4f6ff,.021);
  const sites=[],bSites=[];
  for(let i=-5;i<=5;i++)for(const j of [-2.4,-1.3,0,1.3,2.4])for(const k of [-1.65,.25,1.95]){
    if(Math.abs(j)+Math.abs(k)>.7)sites.push([i,j,k]);
    bSites.push([i+.42,j+.18,k-.57]);
  }
  return {
    advance(dt){
      const s=lab.s,key=s.mode==='free'?'us':'ps',stop=key==='ps'?30:7.5;
      if(s[key]>=stop)s[key]=0;
      s[key]=Math.min(stop,s[key]+dt*stop/3);lab.show[key](s[key]);
      if(s[key]===stop)lab.setPlaying(false);
    },
    present(camera){
      camera.updateMatrixWorld();
      const s=lab.s,t=s.mode==='free'?s.us:s.ps,p=pairFrame(s.mode,t,s.sign);
      const side=s.mode==='parallel',h=side?1.5:0,b=s.sign<0?neg:pos;
      pos.visible=s.sign>0;neg.visible=!pos.visible;
      a.position.set(p.a,h,0);b.position.set(p.b,-h,0);
      la(camera,p.a-(side?.72:0),h+(side?0:.33),0,'A   −e',side?0:-12);
      lb(camera,p.b-(side?.72:0),-h+(side?0:.33),0,s.sign<0?'B   −e':'B   +e',side?0:-12);
      function show(f,x,y,draw){
        if(side){
          draw(x,y+Math.sign(f)*.22,0,0,1.16*f/Math.abs(p.fb),0);
        }else{
          const scale=Math.min(2.12,.83*Math.sqrt(Math.abs(f)*1e24/20));
          const len=Math.sign(f)*Math.min(scale,Math.max(.14,.45*(p.b-p.a)-.26));
          draw(x+Math.sign(f)*.23,0,0,len,0,0);
        }
      }
      show(p.fa,p.a,h,left);show(p.fb,p.b,-h,right);
      show(p.ma,p.a,h,ma);show(p.mb,p.b,-h,mb);
      va(p.a+.24,h,0,side?.89:0,0,0);vb(p.b+.24,-h,0,side?.89:0,0,0);
      (side?lineFog:pairFog)(camera,{visible:false});
      // Both particles translate together. One 3D volume in the moving
      // coordinates covers every frame and is clipped to the fixed box.
      (side?pairFog:lineFog)(camera,{electric:s.volume,magnetic:s.magnetic,
        key:side?'parallel/'+s.sign:[s.mode,s.sign,t].join('/'),
        center:side?[p.a,0,0]:[0,0,0],span:side?8.5:6.1,
        sample:p.sample,sampleB:p.sampleB,points:sites,bPoints:bSites});
      const force=v=>{const dir=side?(v>0?'↑ ':'↓ '):(v>0?'→ ':'← ');
        return (v?dir:'')+(Math.abs(v)*1e24).toFixed(2)+' yN';};
      lab.put('distance',(side?3:p.b-p.a).toFixed(2)+' mm');
      lab.put('fieldB',signedReading(p.atB*1e6,1)+' µV/m');
      lab.put('fluxB',signedReading(p.bz*1e12,3)+' pT');
      lab.put('fa',force(p.fa));lab.put('fb',force(p.fb));lab.put('forceMB',force(p.mb));
    }
  };
}
createViewer({title:'How Charges Interact Through Fields',subtitle:'',animation:true,orbitOnly:true,cut:0,
  width:13.3,depth:7.2,base:-3.7,top:3.8,gridStep:1,baseLayer:'pair',
  layers:[['pair','Charges','#76baff']],home:{az:.35,el:.23,lens:.6,zoom:1.14},
  controls:pairPanel,build:buildPair});
