'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.resolve(__dirname,'..',f),'utf8');
const dir='models/latch-up/';
const code=[...JSON.parse(read(dir+'modules.json')).map(n=>'engine/'+n+'.js'),dir+'motion.js'];
const {latchCircuit,latchTransport}=Function(code.map(read).join('\n;\n')+'\nreturn {latchCircuit,latchTransport}')();
const both=['below','above'];
test('The only experiment choices are the OUT excursion and tap spacing',()=>{
  const panel=read(dir+'controls.html'),doc=read('docs/latch-up.md'),scene=read(dir+'scene.js');
  for(const word of ['Below GND','Above VDD','Near','Far','P-substrate','N-well','Supply current','Replay','Cut power']){
    assert(panel.includes(word));assert(doc.includes(word));
  }
  for(const word of ['Observe','<select','Local ','Substrate pulse','Trigger and latch','Inverter switching','Tap placement']){
    assert(!panel.includes(word)&&!scene.includes(word)&&!doc.includes(word));
  }
  assert.match(scene,/secondsPerUnit:4/);
  assert.match(scene,/if\(paused\)circuit.seek\(t\)/);
});
test('The two OUT excursions initiate opposite paths and both preserve charge balance',()=>{
  const c=latchCircuit();
  for(const t of both)for(const near of [true,false]){
    c.select(t,near);
    const low=t==='below',events=new Set();
    let last=c.frame(),peak=0;
    for(let i=0;i<=Math.round(480*c.span);i++){
      c.seek(i/480);
      const a=c.frame();events.add(a.phase);
      assert.equal(a.vin,low?1.8:0);
      assert(Math.abs(a.vout-last.vout)<.005);
      assert(a.u>=0&&a.w>=0&&a.u<a.well);
      assert(a.outP>=0&&a.outN>=0&&a.excursion>=0);
      assert.equal(low?a.outP:a.outN,0);
      assert.equal(a.outP+a.outN>0,!!a.excursion);
      assert.equal(a.excursion>0,low?a.vout<0:a.vout>1.8);
      assert(Math.abs(a.current-a.cn-a.bn-a.u/a.rs-.61*a.du+.64*a.dw+a.outP-a.outN)<1e-10);
      peak=Math.max(peak,a.outN+a.outP);last=a;
    }
    const first=c.at(.91),mid=c.at(2.55);
    assert.equal(first.vout,low?-.70:2.50);
    assert(low?first.w>.1&&first.u<.01:first.u>.1&&first.w<.01);
    assert.equal(peak,.63);
    assert.equal(last.outP+last.outN,0);
    assert.equal(last.vout,low?0:1.8);
    assert.equal(last.held,!near);
    if(!near){
      assert.deepEqual([...events],['Normal','Triggering','Positive feedback','Latched']);
      assert(Math.abs(last.current-2.36)<1e-7);
      assert(Math.abs(last.du)+Math.abs(last.dw)<1e-8);
      assert.equal(last.u.toFixed(2),'0.70');assert.equal(last.well.toFixed(2),'1.10');
      assert(c.window(low?'cp':'cn').start<c.window(low?'cn':'cp').start);
    }else{
      assert.deepEqual([...events],['Normal','Triggering','Recovered']);
      assert(mid.u<.3&&mid.w<.3&&last.current<.001);
    }
    c.power(false);c.advance(4);c.seek(2);
    assert.equal(c.frame().current,0);assert.equal(c.frame().phase,'Power off');
    c.power(true);const restored=c.frame();
    assert.equal(restored.phase,'Normal');assert.equal(restored.current,0);
    assert.equal(restored.rail,1.8);assert.equal(restored.trigger,t);assert.equal(restored.near,near);
  }
});
test('Guide checkpoints follow the two triggers and the same-instant tap comparison',()=>{
  const c=latchCircuit(),guide=read('docs/latch-up.md');
  function valueAt(percent){
    c.seek(c.span*percent/100);return c.frame();
  }
  for(const [trigger,at20,at30,at40] of [
    ['below',[0,1.38],[.29,1.12],[.70,1.08]],
    ['above',[.44,1.80],[.68,1.43],[.72,1.10]]
  ]){
    c.select(trigger,false);
    for(const [percent,expected] of [[20,at20],[30,at30],[40,at40]]){
      const f=valueAt(percent);
      assert(guide.includes(percent+'%'));
      assert.deepEqual([f.u,f.well].map(n=>Number(n.toFixed(2))),expected);
      assert.equal(f.phase,percent===40?'Positive feedback':'Triggering');
    }
    assert.equal(valueAt(100).current.toFixed(2),'2.36');
  }
  for(const near of [false,true]){
    c.select('below',near);
    const a=valueAt(40),end=valueAt(100);
    const data=[near?'Near':'Far',a.rw.toFixed(2)+' kΩ',...[a.well,a.w,a.u].map(v=>v.toFixed(2)+' V'),end.current.toFixed(2)+' mA'];
    assert(guide.includes('| '+data.join(' | ')+' |'));
    assert.equal(a.vout,-.70);
    assert.equal(end.phase,near?'Recovered':'Latched');
  }
});
test('Only OUT injects first. After return, only the two rail paths can persist',()=>{
  const m=latchTransport(),c=m.circuit;
  for(const t of both)for(const near of [true,false]){
    c.select(t,near);
    const low=t==='below';
    c.seek(c.window(low?'outN':'outP').start);m.sample();
    if(low){
      assert(m.electrons.some(e=>e.key==='outN'&&Math.abs(e.p.x+2.165)<.25));
      assert(!m.holes.length);
    }else{
      assert(m.holes.some(h=>h.key==='outP'&&Math.abs(h.b.x-2.165)<.42));
      assert(!m.electrons.length);
    }
    for(let i=0;i<350;i++){
      c.seek(i*c.span/350);m.sample();
      for(const h of m.holes){
        if(h.next)assert(h.b.nb.includes(h.next));
        if(low)assert.equal(h.key,'cp');
      }
      if(!low)for(const e of m.electrons)assert.equal(e.key,'cn');
    }
    c.seek(c.span);m.sample();
    assert.equal(!!m.electrons.length,!near);assert.equal(!!m.holes.length,!near);
    assert(m.electrons.every(e=>e.key==='cn'));assert(m.holes.every(h=>h.key==='cp'));
    const pose=()=>JSON.stringify([m.electrons,m.holes.map(h=>[h.b.x,h.b.y,h.b.z,h.f,h.key])]);
    const saved=pose();c.seek(.84);m.sample();c.seek(c.span);m.sample();
    assert.equal(pose(),saved);
    c.power(false);m.sample();assert(!m.holes.length&&!m.electrons.length);
    c.power(true);m.sample();assert(!m.holes.length&&!m.electrons.length);
  }
});
