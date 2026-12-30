'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{test}=require('node:test');
const read=f=>fs.readFileSync(path.resolve(__dirname,'..',f),'utf8');
function load(id,api){
  const folder='models/'+id+'/';
  const code=['engine/thermal.js',...JSON.parse(read(folder+'modules.json')).map(m=>'engine/'+m+'.js'),folder+'motion.js'];
  const masks=id==='pnp'?read(folder+'scene.js').split('function pnpSolid')[0]:'';
  return Function(code.map(read).join('\n;\n')+'\n'+masks+'\nreturn {'+api+'}')();
}
const {pnpMask,pnpTransport,pnpRegion,bjtLimit,bjtDC,bjtRegion}=load('pnp','pnpMask,pnpTransport,pnpRegion,bjtLimit,bjtDC,bjtRegion');
const pnp=require('../models/pnp/device.json');
const local=(kind,file)=>path.resolve(__dirname,'..','models',kind,'local',file+'.json');
for(const k of ['npn','pnp']){
  const table=require('../models/'+k+'/device.json'),m=bjtDC(table),s=table.polarity;
  test(k+' signed DC knots, forward limits, active, cutoff and saturation',()=>{
    assert.equal(table.ic.length,61311);assert.equal(table.ib.length,61311);
    for(const [i,c] of table.vce.entries())for(let j=0;j<321;j++){
      const b=(j-160)/200+Math.min(0,c),a=m(s*b,s*c);
      assert.equal(a.ic,table.ic[i*321+j]);assert.equal(a.ib,table.ib[i*321+j]);
      assert.equal(a.ie,a.ic+a.ib);
    }
    for(let i=-800;i<=800;i+=53)for(let j=-1800;j<=1800;j+=37){
      const [b,c]=bjtLimit(i,j,s);
      assert(s*(b-c)<=800&&Math.abs(b)<=800&&s*c>=-800&&s*c<=1800);
      const a=m(b/1000,c/1000);assert(Number.isFinite(a.ie));
    }
    const f=m(.75*s,1*s),r=m(-.05*s,-.8*s);
    assert.equal(bjtRegion(f,s),'Forward active');assert(s*f.ic>0&&s*f.ib>0);
    assert.equal(bjtRegion(r,s),'Reverse active');assert(s*r.ic<0&&s*r.ie<0);
    assert.equal(bjtRegion(m(.7*s,.15*s),s),'Saturation');
    assert.equal(bjtRegion(m(-.4*s,.4*s),s),'Cutoff');
    assert.equal(bjtRegion(m(0,0),s),'Equilibrium');
  });
  if(fs.existsSync(local(k,'signed-check')))test(k+' held-out Spectre measurements at signed biases',()=>{
    const rows=require(local(k,'signed-check'));assert.equal(rows.length,192);
    assert.deepEqual(require(local(k,'signed')),table);
    let worst=0,tiny=0;
    for(const [b,c,ic,ib,ie] of rows){
      const a=m(b,c);
      for(const [measured,interpolated] of [[ic,a.ic],[ib,a.ib],[ie,a.ie]]){
        if(Math.abs(measured)>1e-12)worst=Math.max(worst,Math.abs(interpolated/measured-1));
        else tiny=Math.max(tiny,Math.abs(interpolated-measured));
      }
    }
    console.log(k,'maximum relative error above 1 pA',worst,'absolute below',tiny);
    assert(worst<2e-4&&tiny<2e-17);
  });
}
test('PNP contacts and via cuts land on both adjoining masks',()=>{
  const layout=pnpMask(pnp);
  assert.equal(pnp.contacts.length,81);assert.equal(pnp.via12.length,18);
  const covered=(group,x,z)=>layout[group].some(([a,b,c,d])=>a<=x&&x<=b&&c<=z&&z<=d);
  for(const [cut,below,above] of [['via','active','metal'],['via12','metal','metal2']]){
    for(const [x1,x2,z1,z2] of layout[cut])for(const x of [x1,x2])for(const z of [z1,z2]){
      assert(covered(below,x,z),below+' '+x+' '+z);
      assert(covered(above,x,z),above+' '+x+' '+z);
    }
  }
  assert.deepEqual([.23,1.31,4.17].map(h=>pnpRegion(0,h)),['emitter','base','collector']);
  assert.equal(pnpRegion(7.5,.2),'collectorTap');assert.equal(pnpRegion(-4,.2),'baseTap');
});
if(fs.existsSync(local('pnp','signed-masks')))test('PNP metal and active footprints agree with every Virtuoso polygon',()=>{
  const layout=pnpMask(pnp),masks=require(local('pnp','signed-masks'));
  const edges=new Set([0,19]);
  for(const [layer,,box,poly] of masks)if(['DIFF','METAL1','METAL2'].includes(layer))
    for(const [x,y] of poly||box){edges.add(x);edges.add(y);}
  for(const k of ['active','metal','metal2'])for(const [a,b,c,d] of layout[k])for(const u of [a+9.5,b+9.5,9.5-c,9.5-d])edges.add(+u.toFixed(4));
  const sorted=[...edges].sort((a,b)=>a-b),mid=sorted.slice(1).map((v,i)=>(sorted[i]+v)/2);
  for(const [layer,name] of [['DIFF','active'],['METAL1','metal'],['METAL2','metal2']]){
    for(const x of mid)for(const y of mid){
      const expected=masks.some(([kind,,[[a,b],[c,d]],poly])=>{
        if(kind!==layer||x<a||x>c||y<b||y>d)return false;
        if(!poly)return true;
        let inside=false;
        for(let i=0,j=poly.length-1;i<poly.length;j=i++){
          const [u,v]=poly[i],[U,V]=poly[j];
          if((v>y)!==(V>y)&&x<u+(y-v)*(U-u)/(V-v))inside=!inside;
        }
        return inside;
      });
      const actual=layout[name].some(([a,b,c,d])=>x-9.5>a&&x-9.5<b&&9.5-y>c&&9.5-y<d);
      assert.equal(actual,expected,[name,x,y].join(' '));
    }
  }
});
test('PNP holes traverse adjacent bonds, meet base electrons and reverse under collector drive',()=>{
  const tr=pnpTransport(pnp);assert(tr.track(0));
  const seen=new Set(),meets=new Set();let gold=0,cyan=0;
  for(const lane of tr.lanes){
    for(let i=1;i<lane.path.length;i++)assert(lane.path[i-1].nb.some(e=>e.to===lane.path[i]));
    if(lane.kind==='through'){
      const regions=lane.path.map(b=>pnpRegion(b.x,-b.y,b.z));
      assert.deepEqual([...new Set(regions)],['emitter','base','collector','collectorTap']);
    }
  }
  for(let i=0;i<1700;i++){
    if(i===880)tr.setBias(.05,.8);
    tr.advance(1/240);
    seen.add(tr.status());
    for(const h of tr.holes){
      assert.equal(h.b.missing,h.side);
      if(h.next){assert(h.b.nb.includes(h.next));assert.equal(h.next.to.missing,h.next.side);}
      if(!h.next&&tr.electrons.includes(h.b.slots[h.side]))meets.add(h.b.slots[h.side]);
    }
    for(const w of tr.waves){
      if(w.heat){assert(meets.has(w.origin));gold++;}else cyan++;
    }
  }
  assert(gold&&cyan&&seen.has('Diffusion in the N-well')&&seen.has('Collector contact'));
  assert(tr.packets.some(p=>p.reverse));
});
const {latchCircuit,latchTransport}=load('latch-up','latchCircuit,latchTransport');
test('A finite trigger latches the unprotected pair, short ties and supply interruption clear it',()=>{
  const c=latchCircuit();
  for(const [kind,near] of [['loop',false],['npn',false],['pnp',false],['taps',true],['taps',false]]){
    c.select(kind,near);
    const mid=c.at(2.5),end=c.at(c.span);
    assert.equal(mid.inj+mid.sink,.63);assert.equal(end.inj+end.sink,0);
    const held=kind==='loop'||kind==='taps'&&!near;
    assert.equal(end.held,held);
    if(held)assert(end.current>2&&Math.abs(end.du)+Math.abs(end.dw)<1e-8);
    if(near)assert(mid.u<.3&&end.current<.001);
    if(kind==='npn')assert(mid.cn>1&&mid.cp<.001);
    if(kind==='pnp')assert(mid.cp>1&&mid.cn<.001);
    for(let i=0;i<2800;i++){
      const a=c.at(i/480);
      assert(a.u>=0&&a.w>=0&&a.u<a.well);
      assert(Math.abs(a.current-a.cn-a.bn-a.u/a.rs-.61*a.du+.64*a.dw+a.inj-a.sink)<1e-10);
    }
    c.power(false);assert.equal(c.frame().current,0);c.power(true);assert(!c.frame().held);
  }
});
test('The charge paths follow the selected experiment and timeline',()=>{
  const m=latchTransport(),c=m.circuit;
  for(const [mode,t] of [['loop',5.6],['pnp',2.55],['npn',2.55],['switching',.86],['switching',3.66]]){
    c.select(mode);c.seek(t);const f=m.sample();
    if(mode==='switching'){
      assert(f.vin?m.electrons.length&&!m.holes.length:m.holes.length&&!m.electrons.length);
    }else assert(m.holes.length&&m.electrons.length);
    for(const h of m.holes)if(h.next)assert(h.b.nb.includes(h.next));
    if(mode==='loop'){
      c.power(false);m.sample();assert(!m.holes.length&&!m.electrons.length);
      c.power(true);m.sample();assert(!m.holes.length&&!m.electrons.length);
    }
  }
});
test('Only a view button or Reset may change the camera preset',()=>{
  const viewer=read('engine/viewer.js');
  assert(!viewer.includes('showSection')&&!viewer.includes('motion.start'));
  for(const id of ['latch-up','guard-ring'])assert(!read('models/'+id+'/scene.js').includes('showSection'));
});
