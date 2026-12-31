'use strict';
let lab,position=-.54,volts=0;
function generatorPanel(api){
  lab=experimentInputs(api,{rodV:3,bz:-1,field:true,forces:true},(k,s)=>{
    if(k==='reset'){position=-.54;volts=0;}
    if((k==='rodV'||k==='bz')&&document.getElementById('play').classList.contains('still'))
      volts=rodState(s.rodV,s.bz).emf;
  });
  lab.el('again').onclick=()=>{
    position=-Math.sign(lab.s.rodV)*.72;volts=0;api.setPlaying(true);api.redraw();
  };
  return lab;
}
function generatorScene(api){
  const rod=movingRod(api,{layer:'rod',width:10,height:5.2});
  const force=q=>Math.abs(q)<.0005e-18?'0.000 aN':(q>0?'↑ ':'↓ ')+(Math.abs(q)*1e18).toFixed(3)+' aN';
  return {
    advance(dt){
      const {rodV,bz}=lab.s;
      const stroke=rodStroke(position,rodV,dt);
      position=stroke.x;
      volts=settleRod(volts,rodState(rodV,bz).emf,dt);
      if(stroke.end)lab.setPlaying(false);
    },
    present(camera){
      camera.updateMatrixWorld();
      const s=rodState(lab.s.rodV,lab.s.bz,1,volts);
      rod(camera,s,position,lab.s);
      lab.put('topV',signedReading(volts)+' V');
      lab.put('electric',force(s.electricY));lab.put('magnetic',force(s.magneticY));
    }
  };
}
createViewer({title:'One Typical Way to Generate Voltage',subtitle:'',animation:true,orbitOnly:true,cut:0,
  width:11.6,depth:3.6,base:-3.58,top:4.1,gridStep:1,baseLayer:'rod',
  layers:[['rod','Sliding rod','#f1a866']],home:{az:.26,el:.19,lens:.66,zoom:1.09},
  controls:generatorPanel,build:generatorScene});
