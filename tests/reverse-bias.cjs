'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{test}=require('node:test');
const read=f=>fs.readFileSync(path.resolve(__dirname,'..',f),'utf8');
function model(id,method){
  const code=['engine/thermal.js',...JSON.parse(read('models/'+id+'/modules.json')).map(m=>'engine/'+m+'.js'),'models/'+id+'/motion.js'];
  return Function(code.map(read).join('\n;\n')+';return '+method)();
}
for(const p of [false,true])test((p?'P':'N')+'MOS reverses flux between contacts and remains finite at signed bias limits',()=>{
  const m=model((p?'p':'n')+'mos-switch',p?'pmosTransport':'mosTransport')();
  for(const body of [-.6,0,.15])for(const vd of [-.2,0,.2])for(const vg of [-.6,.52,1.8]){
    m.setBias(vd,p?-body:body);m.setManual(vg);
    const s=m.section;
    assert.equal(p?m.vsg:m.vgs,vg);assert.equal(p?m.vsd:m.drain,vd);assert.equal(p?m.vbs:m.bulk,p?-body:body);
    assert(s.stats.residual<3e-7);
    const {profile,total}=s.stats.flux;
    assert.equal(Math.sign(total),Math.sign(vd));
    // Flux enters vertically at the contacts. Check the uninterrupted channel.
    for(const [k,x] of profile.entries())if(s.grid[k]>=-.76&&s.grid[k+1]<=.76)
      assert(Math.abs(x-total)<=Math.abs(total)*1e-6+1e-28);
    assert(Number.isFinite(s.sample(0,0).psi));
  }
});

for(const p of [false,true])test((p?'P':'N')+'MOS carriers move from D to S at negative drain drive',()=>{
  const m=model((p?'p':'n')+'mos-switch',p?'pmosTransport':'mosTransport')();
  m.setBias(-.1,0);m.setManual(1.8);
  for(let i=0;i<600;i++)m.advance(1/60);
  assert(m.tally.reverse>m.tally.through);
});
