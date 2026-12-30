'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {test}=require('node:test'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(path.resolve(__dirname,'..',f),'utf8');
function load(p){
  const folder='models/'+p+'mos-switch/';
  const code=[read('engine/thermal.js'),...JSON.parse(read(folder+'modules.json')).map(id=>read('engine/'+id+'.js')),
    read(folder+'motion.js'),'return {mosDC,mosDevice,mosTrace,probeVector,inversionProfile,make:'+(p==='n'?'mosTransport':'pmosTransport')+'}'];
  return {...vm.compileFunction(code.join('\n;\n'))(),data:JSON.parse(read(folder+'device.json'))};
}
function threshold(dc,d,w,l){
  const target=1e-7*w/l;
  let a=0,b=.8;
  for(let i=0;i<24;i++){
    const g=.5*(a+b);
    if(Math.abs(dc(g,d,0).d)<target)a=g;else b=g;
  }
  return (a+b)/2;
}
for(const p of ['n','p']){
  const {mosDC,mosDevice,mosTrace,make,probeVector,inversionProfile,data}=load(p),sign=p==='n'?1:-1;
  test(p+' · all one-finger plans, terminal signs, zero and curve samples',()=>{
    assert.equal(data.type,p);
    assert.deepEqual(data.l,[.18,.24,.36,.60,1.20]);assert.deepEqual(data.w,[2,3,4]);
    for(const w of data.w)for(const l of data.l){
      const dev=mosDevice(w,l),dc=mosDC(data,w,l),mask=dev.layout;
      assert.equal(mask.sdY.length,2*w);
      assert.equal(mask.gateX.length,l===1.2?2:1);
      assert.deepEqual(mask.gate,[0,0,l,w]);
      for(const x of mask.gateX){
        assert(x-.11>=mask.metal.G[0]&&x+.11<=mask.metal.G[2]);
        assert(x-.11>=mask.landing[0]&&x+.11<=mask.landing[2]);
      }
      for(const x of mask.sdY)assert(x-.11>mask.metal.D[1]&&x+.11<mask.metal.D[3]);
      for(const voltage of [-.2,0,.10,1.8]){
        const curve=mosTrace(dc,'drain',.60,voltage,0);
        const gate=mosTrace(dc,'gate',.60,voltage,0);
        const result=dc(.60,voltage,0);
        assert.equal(curve.points.find(([x])=>x===voltage)[1],result.d);
        assert.equal(gate.points.find(([x])=>x===.60)[1],result.d);
        assert(Math.abs(result.d+result.s+result.b+result.g)<2e-18);
        assert(Math.sign(result.d)===Math.sign(voltage)*sign);
        assert(curve.points.every(pair=>pair.every(Number.isFinite)));
      }
      assert(Math.abs(dc(.6,.8,0).d)>Math.abs(dc(.6,.2,0).d));
      assert(Math.abs(dc(.6,.1,0).d)>Math.abs(dc(.6,.1,-sign*.6).d));
    }
  });
  test(p+' · threshold extraction, signed values and DIBL at the reference widths',()=>{
    const short=mosDC(data,3,.18),long=mosDC(data,3,1.2);
    const drop=(dc,l)=>threshold(dc,.05,3,l)-threshold(dc,1.8,3,l);
    assert(Math.abs(drop(short,.18)-(sign===1?.0494:.0479))<.0003);
    assert(Math.abs(drop(long,1.2)-(sign===1?.0147:.0204))<.0003);
    const measured=[threshold(long,.05,3,1.2),threshold(long,1.8,3,1.2),
      threshold(short,.05,3,.18),threshold(short,1.8,3,.18)].map(v=>Math.round(v*1000));
    assert.deepEqual(measured,sign===1?[393,378,429,379]:[473,453,507,459]);
    assert(measured[2]>measured[0]);
    assert(Math.abs(short(.60,.10,0).d*1e6-(sign===1?37.75:-8.61))<.03);
    assert(Math.abs(long(.60,.10,0).d*1e6-(sign===1?8.018:-1.628))<.005);
  });
  test(p+' · reproduce the surface, pinch-off, screening and swing comparisons in the guide',()=>{
    const holes=p==='p',dc=mosDC(data,3,1.2),m=make(mosDevice(3,1.2)),s=m.section;
    const near=(value,expected,tol)=>assert(Math.abs(value-expected)<tol,value+' vs '+expected);
    const bias=(gate,drain)=>{m.setManual(gate);m.setBias(drain,0);};
    const volts=(x,y=0)=>s.sample(x,y).v;
    const density=x=>s.sample(x,0)[holes?'p':'n'];
    const gold=x=>inversionProfile(s).gaps.some(g=>g.left<x&&x<g.right);
    bias(.6,.10);
    near(density(.45)/1e16,9.2,.06);
    if(!holes){
      near(volts(.45),.033,.0005);
      near(probeVector(s.sample(.45,0),'net').x,1200,50);
    }
    assert(!gold(.45));
    bias(.6,.20);
    near(density(.45)/1e16,1.5,.05);
    if(!holes){
      near(volts(.45),.059,.0005);
      near(probeVector(s.sample(.45,0),'net').x,7800,50);
    }
    assert(gold(.45)&&probeVector(s.sample(.45,0),'net').x>0);
    const center=volts(0),edge=volts(.58);
    bias(.6,.80);
    near(sign*(volts(0)-center),.002,.0005);
    near(sign*(volts(.58)-edge),.435,.0005);
    near(volts(.44),holes?1.685:.115,.0005);
    near(volts(.46),holes?1.656:.144,.0005);
    assert(probeVector(s.sample(.45,0),'force').x>0&&gold(.45));
    bias(.8,.80);
    assert(!gold(.45)&&density(.45)>3e16);
    const depths=[0,.1,.3];
    bias(.20,.05);
    const reference=depths.map(y=>volts(0,y));
    bias(.28,.05);
    depths.forEach((y,i)=>near(sign*(volts(0,y)-reference[i]),[.062,.022,0][i],.0005));
    near(dc(.20,.05,0).d*1e9,holes?-.331:1.75,.005);
    near(dc(.28,.05,0).d*1e9,holes?-3.40:16.9,holes?.005:.05);
    const gateStep=80/Math.log10(dc(.28,.05,0).d/dc(.20,.05,0).d);
    near(gateStep,80,2);
  });
  test(p+' · finite geometry-dependent field, barrier, velocity limit and thermal events',()=>{
    const shifts=[];
    for(const l of data.l){
      const m=make(mosDevice(l===.18?2:4,l)),s=m.section;
      assert(s.grid.every((x,i)=>!i||x>s.grid[i-1]));
      assert(Math.abs(s.grid.at(-1)-s.half)<1e-10);
      const valleys=[];
      m.setManual(.40);
      for(const v of [.05,1.8]){
        m.setBias(v,0);m.advance(.06);
        assert(s.stats.residual<3e-7);
        const values=s.grid.filter(x=>Math.abs(x)<s.edge).map(x=>sign*s.sample(x,0).v);
        valleys.push(Math.min(...values));
        const state=s.sample(.7*s.gate,0);
        assert(probeVector(state,'drift').magnitude<=s.saturation);
      }
      shifts.push(valleys[1]-valleys[0]);
      assert(m.generatePair());
      m.advance(.30);
      assert(m.electrons.every(e=>Number.isFinite(e.x+e.y+e.z)));
    }
    assert(shifts[0]>.02&&shifts.at(-1)<.003);
  });
}
