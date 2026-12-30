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
test('Narrow contacts use one line and omit only insignificant trailing zeros',()=>{
  const {bank,show,metal}=fixture(0);
  bank.block('P⁺',-1,.68,.86,1.32,-3,3);
  bank.block('B',1,.68,.86,1.32,-3,3);
  assert.deepEqual(show({'P⁺':-.30,B:0}),['P⁺ −0.3 V','B 0 V']);
  assert.deepEqual(show({'P⁺':-.01,B:1.8}),['P⁺ −0.01 V','B 1.8 V']);
  assert(metal.children.filter(m=>m.visible).every(m=>m.material.map.strings.length===1));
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
test('Both trigger polarities use a horizontal IN and OUT on the same frame',()=>{
  const c=Function(read('models/latch-up/motion.js')+';return latchCircuit()')();
  const {bank,show,metal}=fixture(0);
  bank.block('IN',0,1.34,.915,1.4,-4.05,-3.25,{frontX:-3.41,inline:true});
  bank.bridge('OUT',[-2.735,-1.595],[1.595,2.735],.915,1.40,-2.11,2.11,-.43,.43);
  const frame=(view='front')=>{
    const f=c.frame();
    return show({IN:f.vin,OUT:f.vout},view);
  };
  c.seek(1);
  assert.deepEqual(frame(),['IN  1.80 V','OUT  −0.70 V']);
  assert.equal(metal.children[0].position.x,-3.41);assert.deepEqual(frame(),frame());
  c.select('above');c.seek(1);
  assert.deepEqual(frame('orbit'),['IN  0.00 V','OUT  2.50 V']);
  assert.equal(metal.children[0].position.x,0);
  c.power(false);assert.deepEqual(frame(),['IN  0.00 V','OUT  0.00 V']);
  c.power(true);assert.deepEqual(frame(),['IN  0.00 V','OUT  1.80 V']);
});
test('H terminals centre both rails on the joined metal or use the two visible legs',()=>{
  for(const tap of [9.25,7.02])for(const side of [-1,1]){
    const rail=side===-1?'GND':'VDD';
    const source=[side*5.04-.54,side*5.04+.54],tie=[side*tap-.42,side*tap+.42];
    const [a,b]=side===-1?[tie,source]:[source,tie];
    for(const front of [-4,-2.11,-1,-.45,0,.47,1,5]){
      const {bank,show,metal}=fixture(front);
      bank.bridge(rail,a,b,.915,1.40,-2.11,2.11,-.47,.47);
      const lines=show({[rail]:1.80});
      if(front<=-2.11){assert(!lines.length);continue;}
      if(front<-.44||(front>.47&&tap<8))assert.deepEqual(lines,[rail,'1.80 V']);
      else{
        assert.deepEqual(lines,[rail+'  1.80 V']);
        if(front===0)assert(Math.abs(metal.children[0].position.x-(a[0]+b[1])/2)<1e-10);
      }
      const anchors=metal.children.map(m=>m.position.toArray());
      show({[rail]:-.12});
      assert.deepEqual(metal.children.map(m=>m.position.toArray()),anchors);
      for(const mesh of metal.children.filter(m=>m.visible)){
        assert.equal(mesh.material.map.strings.length,1);
        assert(Math.abs(mesh.position.y-1.1575)<1e-10);
      }
      assert(show({[rail]:0},'orbit','top').join(' ').includes('0.00 V'));
    }
  }
});
