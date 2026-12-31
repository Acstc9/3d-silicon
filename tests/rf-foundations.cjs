'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const read=f=>fs.readFileSync(__dirname+'/../'+f,'utf8');
const near=(x,y,tol=1e-8)=>assert.ok(Math.abs(x-y)<=tol,x+' vs '+y);
function take(id,names){
  const dir='models/'+id+'/';
  const src=JSON.parse(read(dir+'modules.json')).map(k=>read('engine/'+k+'.js')).join('\n;\n');
  return vm.compileFunction(src+'\n;'+read(dir+'motion.js')+'\nreturn {'+names+'}')();
}
test('RF opening order, title, scope note and standalone guides',()=>{
  const groups=require('../website/catalog.cjs').libraries.electronics.sections;
  const ids=groups.slice(0,2).flatMap(section=>section.entries).slice(0,7).map(e=>e[0]);
  assert.deepEqual(ids,['uniform-fields','electron-fields','electromagnetic-waves','interacting-charges',
    'generating-voltage','visualizing-voltage','visualizing-current']);
  for(const id of ids){
    const dir='models/'+id+'/',title=require('../engine/models.json')[id].title;
    assert(read(dir+'scene.js').includes("title:'"+title+"'"));
    assert(read('docs/'+id+'.md').startsWith('# '+title+'\n'));
    assert.equal(read(dir+'controls.html').includes('Assume test charges produce no field.'),id==='uniform-fields');
  }
});
test('Wave travel time, field direction, nodes and both Maxwell curl equations',()=>{
  const {vacuumWave:w}=take('electromagnetic-waves','vacuumWave'),c=299792458;
  near(w(0,0,'right').E,300);near(w(5*c*1e-9,5,'right').E,300);
  near(w(0,0,'left').B*c,-300);near(w(0,5,'standing').E,0);
  near(w(5*c*1e-9,5,'standing').B*c,300);
  for(const mode of ['right','left','standing'])for(const x of [-4,0,1.5,3.48])for(const t of [0,4,7.5,12,19]){
    const h=1e-5;
    const dx=k=>(w(x+h,t,mode)[k]-w(x-h,t,mode)[k])/(2*h*1e-3);
    const dt=k=>(w(x,t+h,mode)[k]-w(x,t-h,mode)[k])/(2*h*1e-12);
    near(dx('E'),-dt('B'),.003);near(dx('B')*c,-dt('E')/c,.003);
  }
});
test('Signal reaches the other charge at d/c and uses only the field of its partner',()=>{
  const {pairFrame,driveA}=take('interacting-charges','pairFrame,driveA');
  const when=.0045/299792458*1e12,frame=t=>pairFrame('signal',t,-1);
  near(frame(when-.001).fb*1e24,11.39297557,.00001);
  assert(frame(when+.1).fb>frame(0).fb);
  near(frame(26).fb*1e24,25.634195,.00001);
  for(let i=0;i<=120;i++){
    const t=i*.25,s=frame(t),other=pairFrame('signal',t,1);
    assert(Math.abs(driveA(t*1e-12).v)<299792458);
    near(s.fb*1e24,-other.fb*1e24);
    for(let j=-24;j<25;j++){
      const e=s.sample(j*.25,.2,.7);assert(Number.isFinite(e.x+e.y+e.z));
    }
  }
});
test('At release both forces are opposite and the midpoint stays fixed',()=>{
  const {pairFrame}=take('interacting-charges','pairFrame');
  for(const q of [-1,1])for(const t of [0.2,3,5,7.49]){
    const at=t=>pairFrame('free',t,q),p=at(t);
    near(p.fa*1e24,-p.fb*1e24);near(p.a+p.b,1.5);
    const h=.001,acc=(at(t+h).a-2*p.a+at(t-h).a)*1e9/h**2;
    near(acc*9.1093837139e-31/p.fa,1,.000005);
    assert(q*(3-p.b+p.a)>0);
  }
});
test('Parallel transverse fields, force signs and the collinear zero',()=>{
  const {pairFrame:p}=take('interacting-charges','pairFrame');
  for(const q of [-1,1])for(const t of [0,6,15,26,30]){
    const f=p('parallel',t,q);
    near(f.atB*1e6,184.747538,1e-6);
    near(f.bz*1e12,.3081257,1e-6);
    near(f.fb*1e24,29.59982*q,.00001);
    near(f.mb/f.fb,-.25);near(f.ma/f.fa,-.25);
    near((f.fa+f.fb)*1e24,0);
    const e=f.sample(f.a+1,.3,.2),b=f.sampleB(f.a+1,.3,.2);
    near(b.y*299792458,-.5*e.z,1e-11);near(b.z*299792458,.5*e.y,1e-11);
    const line=p('signal',t,q);
    assert.equal(line.bz,0);assert.equal(line.mb,0);
    near(line.sampleB(.6,0,0).z,0);
  }
  assert(Math.abs(p('signal',10,-1).sampleB(0,1,.3).z)>1e-13);
  assert.equal(p('signal',0,-1).sampleB(0,1,.3).z,0);
});
test('One turn, two output peaks, opposite longitudinal forces',()=>{
  const {rotaryState:state,traceGenerator:trace}=take('generating-voltage','rotaryState,traceGenerator');
  for(const w of [20,-20,12,0])for(const b of [-1,.5,1,0]){
    for(const [phase,pol] of [[0,1],[60,.5],[90,0],[180,-1],[270,0],[360,1]]){
      const s=state(w,phase,b);
      near(s.emf,-w*b*.25*pol);near(s.volts,-w*b*.25*Math.abs(pol));
      near((s.magneticX+s.electricX)*1e18,0);
      assert.equal(s.contact,Math.sign(pol));
    }
  }
  assert.equal(trace('emf').split('L').length,121);
  assert.match(trace('emf'),/L119.20 -25.00/);
  assert.match(trace('volts'),/L119.20 25.00/);
});
test('Shaft, brush and wire stay synchronized through a turn and a reversal',()=>{
  const {updateDrive,rotaryState,wireRotor}=take('visualizing-voltage','updateDrive,rotaryState,wireRotor');
  const d={omega:20,actualSpeed:0,V:0,phase:0,pulse:false};
  for(const speed of [20,-20,0]){
    d.omega=speed;
    for(let i=0;i<650;i++){
      d.V=updateDrive(d,.01);
      near(d.V,rotaryState(d.actualSpeed,d.phase).volts);
      assert(Math.abs(d.V)<=5.000001);
    }
    near(d.actualSpeed,d.omega);d.pulse=true;near(wireRotor(d).volts,speed/4);
    d.pulse=false;
  }
});
test('Current direction, resistive voltage drop, center versus surface and AC displacement',()=>{
  const {roundCurrentProfile,currentAt,electronOffset}=take('visualizing-current','roundCurrentProfile,currentAt,electronOffset');
  const a=.0006,dc=roundCurrentProfile(a,0).perAmpere(0);
  const p=currentAt(dc,{mode:'dc',bias:1});
  near(p.drop*1e3,.183,.0005);near(p.drift*1e3,-.0652,.00005);
  for(const f of [1e3,1e5,1e6])for(const r of [0,a]){
    const j=roundCurrentProfile(a,f).perAmpere(r);
    const s={mode:'ac',amp:1,phase:0};
    if(f===1e6)near(currentAt(j,s).peak*1e-6,r?5.834:.006,.0005);
    for(const phase of [0,32,90,127,180,225,270]){
      const off=d=>electronOffset(j,{...s,phase:phase+d},0);
      near((off(.001)-off(-.001))*90/(Math.PI*.001),-currentAt(j,{...s,phase}).density*.135e-6,1e-8);
    }
  }
});
test('A running generator connects to a matched line before the far end sees any change',()=>{
  const {switchingWire,cableCharge,surfaceSteps}=take('visualizing-voltage','switchingWire,cableCharge,surfaceSteps');
  for(const sign of [-1,1]){
    const pulse=ps=>switchingWire(sign*5,ps);
    near(pulse(0).sample(0).v,0);
    near(pulse(20).sample(4).v,sign*2.5);near(pulse(20).sample(4).i,sign*.02365371);
    near(pulse(20).sample(8).v,0);near(pulse(40).sample(8).v,sign*2.5);
    near(pulse(60).sample(8).v,sign*5);near(pulse(60).sample(8).i,0);
    near(pulse(82).sample(0).transferred,cableCharge(sign*5),1e-24);
    for(const t of [0,5,20,30,40,55,60,80,82]){
      const p=pulse(t);near(p.sample(12).i,0);
      assert(surfaceSteps(p).every(q=>q.x<=6&&q.x>=-8.36));
    }
    const initial=surfaceSteps(pulse(0)),now=surfaceSteps(pulse(20));
    for(let i=0;i<135;i++){
      if(initial[i].x>0)near(now[i].x,initial[i].x);
      else assert(sign*(initial[i].x-now[i].x)>0);
    }
  }
});

test('Timeline controls directly precede the shared playback area',()=>{
  for(const [model,clock] of Object.entries({
    'electron-fields':'clock','electromagnetic-waves':'time','visualizing-voltage':'elapsed',
    'uniform-fields':'u_time','interacting-charges':'ps','latch-up':'timeline','guard-ring':'timeline'
  })){
    const html=read('models/'+model+'/controls.html');
    const at=html.indexOf('id="'+clock+'"');
    assert(at>=0,model);
    const subsequent=html.slice(at).split('>').slice(1).join('>');
    assert(!/<input[^>]*type="(?:range|checkbox)"(?![^>]*id="us")/.test(subsequent),model);
  }
  assert(read('models/pn-junction/scene.js').includes("get('playback').before(get('history'))"));
});
