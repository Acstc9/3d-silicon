'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path'),{test}=require('node:test');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const {terminalReading,metalTerminals}=Function(read('engine/terminals.js')+';return {terminalReading,metalTerminals}')();
const T=require('../engine/vendor/three-r160/three.min.js');
function fixture(front,precision=2){
  const metal=new T.Group(),labels=new T.Group();
  const api={T,groups:{metal,labels},texture(w,h){
    const strings=[];
    const ctx={clearRect(){strings.length=0;},strokeText(){},fillText(t){strings.push(t);}};
    return {image:{getContext:()=>ctx},strings};
  },add(id,mesh,x,y,z){
    mesh.position.set(x,y,z);metal.add(mesh);return mesh;
  }};
  const bank=metalTerminals(api,front,precision);
  function show(values,view='front',face='end'){
    for(const mesh of metal.children)mesh.visible=mesh.userData.label===face;
    bank.update(values,view);
    return metal.children.filter(m=>m.visible).map(m=>m.material.map.strings.join(' '));
  }
  return {bank,metal,labels,show};
}
test('Metal 1 updates both base bars, keeps millivolts, and restores hidden labels',()=>{
  assert.equal(terminalReading(-.0004,3),'0.000 V');
  assert.equal(terminalReading(-.6324,2,true),'≈−0.63 V');
  assert.equal(terminalReading(NaN),'');
  const {bank,show,labels,metal}=fixture(0,3);
  for(const x of [-4,4])bank.block('B',x,1,.75,1.28,-4.5,4.5);
  assert.deepEqual(show({B:-.75}),['B −0.750 V','B −0.750 V']);
  labels.visible=false;assert.deepEqual(show({B:.749}),[]);
  labels.visible=true;assert.deepEqual(show({B:-.749}),['B −0.749 V','B −0.749 V']);
  assert.deepEqual(show({B:.749},'orbit','top'),['B 0.749 V','B 0.749 V']);
  assert.equal(metal.children.length,4);
  assert.deepEqual(show({}),[]);
});
test('Cutaway removes missing conductors and constrains the top and end faces',()=>{
  for(const front of [-7.6,-4.60,-3,-2.49,0,2.47,9.50]){
    const {bank,show,metal}=fixture(front,3);
    for(const [id,x,w,z] of [['C',7.5,2,8.5],['B',4,1,4.5],['E',0,5,2.5]]){
      bank.block(id,x,w,.75,1.28,-z,z);
    }
    const visible=show({B:.75,C:1,E:0});
    assert.equal(visible.length,1+(front> -4.475)+(front> -2.475));
    for(const mesh of metal.children){
      const reach=mesh.userData.label==='top'?mesh.geometry.parameters.height/2:0;
      assert(mesh.position.z+reach<=front+.01);
    }
  }
});
test('The injector estimate follows the imposed current independently of isolated well bias',()=>{
  const sim=Function(read('engine/silicon.js')+'\n'+read('models/guard-ring/motion.js')+';return guardSimulation()')();
  for(const s of sim.sections){
    sim.setMode(s.mode);
    let last=0;
    for(let i=0;i<=60;i++){
      sim.setDrive(i/100);
      const v=sim.terminalVoltages;
      assert.equal(v.B,0);assert.equal(v.D,1.8);assert.equal(v.G,0);assert.equal(v.S,0);
      assert.equal(v['N⁺'],1.8);
      if(!i)assert.equal(v.IN,0);
      else assert(v.IN<last&&v.IN>-.7);
      last=v.IN;
    }
  }
  sim.setDrive(.5);sim.setMode(2);
  assert.equal(terminalReading(sim.terminalVoltages.IN,2,true),'≈−0.63 V');
  sim.setMode(3);
  const before=sim.terminalVoltages;
  sim.setBodyBias(-.30);
  assert.deepEqual(sim.terminalVoltages,{...before,'P⁺':-.30});
  sim.setMode(2);assert.equal(sim.terminalVoltages['P⁺'],0);
});
test('IN, OUT and the rails reflect the same paused frame, supply and replay',()=>{
  const sim=Function(['engine/silicon.js','engine/charge-paths.js','models/latch-up/motion.js'].map(read).join('\n;\n')+';return latchTransport()')();
  const {bank,show}=fixture(0);
  bank.block('IN',0,1.32,.915,1.4,-4.05,-3.25,{frontX:-3.41});
  bank.block('OUT',0,3.19,.915,1.4,-.43,.43);
  const frame=()=>{
    const f=sim.sample();
    return show({IN:f.vin,OUT:f.vout});
  };
  sim.circuit.select('switching');
  sim.circuit.seek(.1*sim.circuit.span);
  assert.deepEqual(frame(),['IN 0.00 V','OUT  0.85 V']);
  assert.deepEqual(frame(),frame());
  sim.circuit.seek(.6*sim.circuit.span);
  assert.deepEqual(frame(),['IN 1.80 V','OUT  0.95 V']);
  sim.circuit.select('loop');sim.circuit.power(false);
  assert.equal(sim.sample().rail,0);assert.deepEqual(frame(),['IN 0.00 V','OUT  0.00 V']);
  sim.circuit.power(true);assert.equal(sim.sample().rail,1.8);
  assert.deepEqual(frame(),['IN 0.00 V','OUT  1.80 V']);
});
