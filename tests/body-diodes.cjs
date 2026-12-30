'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{test}=require('node:test');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
function specimen(p){
  const base='models/'+(p?'p':'n')+'mos-switch/';
  const files=['engine/thermal.js',...JSON.parse(read(base+'modules.json')).map(k=>'engine/'+k+'.js'),base+'motion.js'];
  return Function(files.map(read).join('\n;\n')+';const m='+(p?'pmos':'mos')+'Transport(switchingDevice,{automaticPairs:true});'+
    'return {m,j:mosBodyDiodes(m,switchingDevice),format:bodyDiodeLabel}')();
}
const near=(actual,expected,tol)=>assert(Math.abs(actual-expected)<=tol,actual+' vs '+expected);
for(const p of [false,true]){
  const name=p?'PMOS':'NMOS';
  test(name+' body junction polarity, zero crossing and DC operating points',()=>{
    const {m,j,format}=specimen(p);
    const [s,d]=j.branches;
    m.setManual(0);
    assert.deepEqual([s.label,d.label],p?['S–B','D–B']:['B–S','B–D']);
    for(const vd of [-.2,0,.2])for(const vb of [-.60,-.10,0,.10,.15]){
      m.setBias(vd,p?-vb:vb);j.bias();
      const V=p?m.terminals:{B:m.bulk,S:0,D:m.drain};
      for(const b of j.branches){
        near(b.volts,(V.B-V[b.terminal])*(p?-1:1),1e-12);
        assert.equal(Math.sign(b.volts),Math.sign(b.amps));
        if(!b.volts)assert.equal(format(b.amps),'0 A');
      }
      if(!vd)assert.equal(s.amps,d.amps);
    }
    // Resolve the small reverse currents in the isolated sweep.
    m.setBias(0,p?.01:-.01);j.bias();
    near(d.amps,p?-4.580e-18:-5.571e-18,6e-21);
    m.setBias(0,p?.03:-.03);j.bias();
    near(d.amps,p?-1.184e-17:-1.440e-17,1.1e-20);
    m.setBias(.20,p?.60:-.60);j.bias();
    near(d.amps,p?-1.184e-17:-1.440e-17,3e-20);
    m.setBias(-.2,p?-.15:.15);j.bias();
    near(d.amps,p?8.980e-12:10.921e-12,1.1e-14);
    // Independent four-terminal sweep, |Vgate − Vs| = 1.2 V.
    m.setManual(1.2);j.bias();
    near(s.amps,p?3.910e-15:4.765e-15,2e-17);
    near(d.amps,p?8.975e-12:10.895e-12,4e-14);
    assert(d.amps>2000*s.amps);
    assert.equal(format(d.amps),p?'+8.98 pA':'+10.9 pA');
    j.select(d);assert.equal(j.selected,d);
    m.setBias(.2,p?-.15:.15);j.bias();
    assert(!j.selected&&s.amps>0&&d.amps<0);
  });
  test(name+' forward injections use real shared bonds and both carriers meet before recombination',()=>{
    const {m,j}=specimen(p);
    m.setBias(-.2,p?-.15:.15);m.setManual(0);
    const sites=[new Set(),new Set()];
    for(let i=0;i<1800;i++){
      if(i===160)m.generatePair(true);
      m.advance(.01);
      const prior=j.branches.map(b=>b.event);
      j.advance(.01);
      for(const [k,b] of j.branches.entries()){
        const q=b.event;
        if(!q){
          if(prior[k]){
            const last=prior[k];
            assert(m.waves.some(w=>w.heat&&w.origin===last.goal&&w.t===0));
            assert(!last.start.diode&&!last.end.diode);
          }
          continue;
        }
        assert(q.h.b.diode&&q.h.b.missing===q.h.side);
        if(q.h.next)assert(q.h.b.nb.includes(q.h.next));
        assert(q.e&&m.inSi(q.e));
        if(q.age===q.duration){
          assert(!q.h.next&&q.h.b===q.end&&q.h.b.slots[q.h.side]===q.goal);
          near(Math.hypot(...['x','y','z'].map(dim=>q.goal[dim]-q.e[dim])),0,1e-12);
          sites[k].add(m.inDiffusion(q.goal));
        }
      }
      assert(!m.holes.some(h=>h.b.diode||h.next?.to.diode));
    }
    for(const set of sites)assert.equal(set.size,2);
    const ages=()=>j.branches.map(b=>b.event?.age);
    const paused=ages();j.advance(0);assert.deepEqual(ages(),paused);
    m.setBias(.1,p?.1:-.1);j.bias();
    for(let i=0;i<400;i++){m.advance(.01);j.advance(.01);}
    assert(j.branches.every(b=>!b.event)&&!m.bonds.some(b=>b.diode));
    m.setBias(-.2,p?-.15:.15);j.advance(.01);
    j.reset();m.reset();j.bias();
    assert(!m.bonds.some(b=>b.diode));
    assert(j.branches.every(b=>!b.event&&b.count===0&&b.amps<=0));
  });
}
