'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.resolve(__dirname,'..',f),'utf8');
function model(p){
  const dir='models/'+(p?'p':'n')+'mos-switch/';
  const m=p?'pmosTransport':'mosTransport';
  return vm.compileFunction([read('engine/thermal.js'),
    ...JSON.parse(read(dir+'modules.json')).map(id=>read('engine/'+id+'.js')),read(dir+'motion.js'),
    'return {m:'+m+'(switchingDevice,{automaticPairs:true}),d:switchingDevice,mosDC,mosTrace,mosBodyDiodes,mosBodyPath,inversionProfile,probeVector}'].join('\n;\n'))();
}
test('One voltage panel per device, independent of the phenomenon',()=>{
  for(const id of ['nmos-switch','pmos-switch','npn','pnp','pn-junction']){
    const html=read('models/'+id+'/controls.html');
    assert.doesNotMatch(html,/role="tab|pinch-off|formation-tab|bulk leak current/i);
    if(id.includes('mos')){
      assert.match(html,/type="range" min="-0.20" max="1.80"/);
      assert.match(html,/id="terminal-more"/);
      assert.equal((html.match(/class="adjust"/g)||[]).length,5);
      assert.doesNotMatch(html,/class="meter"|id="reference"|id="iv"|class="needle"|Surface condition/);
      assert.match(html,/id="pin"/);
      assert.match(html,/id="log"/);
    }
  }
  const crystal=read('models/pn-junction/controls.html');
  assert.doesNotMatch(crystal,/data-cutaway|id="origins?"/);
  assert.match(crystal,/id="timeline"/);
  assert.equal((read('models/guard-ring/controls.html').match(/data-mode=/g)||[]).length,4);
  for(const action of ['above','below','far','near'])
    assert.ok(read('models/latch-up/controls.html').includes('id="'+action+'"'));
  assert.match(read('engine/page.html'),/for="cut">Cutaway depth<\/label>/);
});
const near=(a,b,tol)=>assert(Math.abs(a-b)<=tol,a+' vs '+b);
for(const p of [false,true]){
  const name=p?'PMOS':'NMOS';
  test(name+' · signed current, output and transfer curves at the same bias',()=>{
    const {m,d,mosDC,mosTrace,inversionProfile,probeVector}=model(p);
    const s=m.section;
    const dc=mosDC(require('../models/'+(p?'p':'n')+'mos-switch/device.json'),d.W,d.L);
    function point(g,v,b,axis='drain'){
      m.setManual(g);m.setBias(v,b);
      const {flux,residual}=s.stats;
      assert(residual<3e-7);
      near(flux.byDepth.reduce((a,b)=>a+b),flux.total,Math.abs(flux.total)*1e-6+1e-28);
      for(const [j,f] of flux.profile.entries())if(Math.abs(s.grid[j])<.73)
        near(f,flux.total,Math.abs(flux.total)*1e-6+1e-28);
      const currents=dc(g,v,b);
      near(currents.d+currents.b+currents.s+currents.g,0,2e-18);
      const x=axis==='drain'?v:g;
      const value=mosTrace(dc,axis,g,v,b).points.find(row=>row[0]===x)[1];
      near(value,currents.d,Math.max(1e-19,Math.abs(currents.d)*6e-5));
      const {gaps,depths}=inversionProfile(s);
      return {i:currents.d*1e9,gaps,depth:depths[72],status:m.status(.45),
        center:s.sample(0,0).v,speed:probeVector(s.sample(.45,0),'net').magnitude};
    }
    near(point(.60,0,0).i,0,0);
    const a=point(.6,.10,0),b=point(.6,.15,0),c=point(.6,.20,0),e=point(.6,.8,0);
    assert.equal(a.gaps.length,0);assert.equal(b.status,'Strong inversion');
    assert.equal(c.status,'Weak inversion');assert(c.speed>b.speed);
    assert(c.gaps[0].left<.45&&c.gaps[0].right>.45);
    assert(e.gaps[0].left<c.gaps[0].left&&e.depth>0&&e.depth<a.depth);
    near(e.center,c.center,.003);
    // Signed terminal currents against the independent DC sweep in nA.
    near(c.i,p?-1998:10149,5);near(e.i,p?-2099:10763,5);
    m.advance(6);assert(m.tally.through>0);
    const sign=p?-1:1;
    for(const v of [-.2,.80,1.20,1.8]){
      for(const body of [-.6,0,.15]){
        const strong=point(1.8,v,sign*body,'gate');
        assert.equal(Math.sign(strong.i),sign*Math.sign(v));
        assert.equal(point(-.60,v,sign*body).gaps.length,0);
      }
    }
    assert.equal(point(.6,0,sign*-.6).depth,0);
  });
  test(name+' · forward injection crosses the body to the reverse-biased terminal',()=>{
    const {m,d,mosBodyDiodes,mosBodyPath}=model(p);
    const j=mosBodyDiodes(m,d),path=mosBodyPath(m,j,d);
    m.setManual(-.60);
    const step=dt=>{m.advance(dt);j.advance(dt);path.advance(dt);};
    m.setBias(.4,0);step(.03);assert(!path.flight);
    for(const sign of [1,-1]){
      m.setBias(sign>0?.4:-.2,(p?-1:1)*(sign>0?.15:-.05));
      let start=false,deep=false,end=false;
      for(let i=0;i<900&&!path.count;i++){
        step(.01);
        const q=path.flight;if(!q)continue;
        const pos=p?q.h.b:q.e;
        assert(m.inSi(pos));
        if(p){
          assert(pos.diode&&pos.missing===q.h.side);
          if(q.h.next)assert(pos.nb.includes(q.h.next));
          assert(!m.holes.some(h=>h.b.diode||h.next?.to.diode));
        }
        if(!start)start=sign*pos.x<-m.gate;
        if(Math.abs(pos.x)<.4&&pos.y<-.4)deep=true;
        if(deep&&sign*pos.x>m.gate)end=true;
        const age=q.time;path.advance(0);assert.equal(age,q.time);
      }
      assert(start&&deep&&end&&path.count);
      path.reset();j.reset();assert(!m.bonds.some(b=>b.diode));
    }
  });
}
