'use strict';
let lab;
function generatorPanel(api){
  lab=experimentInputs(api,{omega:20,by:-1,phase:0,field:true,carriers:true,forces:false},(key,s)=>{
    if(key==='phase')api.setPlaying(false);
  });
  lab.el('coilLine').setAttribute('d',traceGenerator('emf'));
  lab.el('brushLine').setAttribute('d',traceGenerator('volts'));
  return lab;
}
function generatorScene(api){
  const machine=rotaryGenerator(api,{layer:'machine'});
  const force=f=>Math.abs(f)<.0005e-18?'0.000 aN':(f>0?'→ ':'← ')+(Math.abs(f)*1e18).toFixed(3)+' aN';
  return {
    advance(dt){
      const s=lab.s;
      s.phase=advanceRotor(s.phase,s.omega,dt);lab.show.phase(s.phase);
    },
    present(camera){
      camera.updateMatrixWorld();
      const {omega,phase,by}=lab.s,s=rotaryState(omega,phase,by);
      machine.draw(camera,s,lab.s);
      lab.put('coilV',signedReading(s.emf)+' V');
      lab.put('brushV',signedReading(s.volts)+' V');
      lab.put('touch',s.contact===0?'Switching':s.contact>0?'A → OUT':'B → OUT');
      lab.el('forcesNow').hidden=!lab.s.forces;
      lab.put('magnetic',force(s.magneticX));lab.put('electric',force(s.electricX));
      lab.el('cursor').setAttribute('x1',phase*.64+4);lab.el('cursor').setAttribute('x2',phase*.64+4);
      lab.el('coilLine').setAttribute('transform','translate(0 33) scale(1 '+omega*by/20+')');
      lab.el('brushLine').setAttribute('transform','translate(0 33) scale(1 '+omega*by/20+')');
    }
  };
}
createViewer({title:'One Typical Way to Generate Voltage',subtitle:'',animation:true,orbitOnly:true,cut:0,
  width:11.85,depth:4.6,base:-3.23,top:3.3,gridStep:.8,baseLayer:'machine',
  layers:[['machine','Generator','#f1a866']],home:{az:.52,el:.245,lens:.62,zoom:1.13},
  controls:generatorPanel,build:generatorScene});
