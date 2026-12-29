'use strict';
// Compare the viewer's geometry with the independently read tsmc18rf/nmos2v
// PCell rectangles in Virtuoso coordinates. One finger, 3/1.2, upper gate strap.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
let spec;
const src=['../../engine/nmos2v.js','scene.js'].map(file=>fs.readFileSync(path.join(__dirname,'../models/nmos',file),'utf8')).join('\n');
const {scale}=vm.runInNewContext(src+'\n;({scale})',{createViewer(s){spec=s}});
const sections=[],parts=[],plan=[];
const realX=x=>x/scale+.6,realY=z=>1.5-z/scale;
function rect(layer,material,x0,x1,h0,h1,z0,z1){
  assert(x1>x0 && z1>z0 && h1>h0,layer);
  parts.push({layer,material,xy:[realX(x0),realY(z1),realX(x1),realY(z0)],lo:h0/scale,hi:h1/scale});
}
const model={footprint(layer,x0,x1,z0,z1,y){
  plan.push({layer,xy:[realX(x0),realY(z1),realX(x1),realY(z0)],y});
},box:rect,pad:rect,mark(){},materials:new Proxy({},{get:(_,k)=>k}),
  profile(id,mat,shape,z0,z1){
    const xs=[],ys=[];
    function point(x,y){xs.push(realX(x));ys.push(y/scale)}
    if(Array.isArray(shape))shape.forEach(a=>point(...a));
    else shape({moveTo:point,lineTo:point,bezierCurveTo:(...p)=>point(...p.slice(-2)),quadraticCurveTo:(...p)=>point(...p.slice(-2))});
    sections.push({id,left:Math.min(...xs),right:Math.max(...xs),bot:realY(z1),top:realY(z0),depth:-Math.min(...ys)});
  }
};
spec.build(model,spec.depth/2);
const eq=(a,b,key)=>assert(Math.abs(a-b)<1e-8,key+' expected '+b+' got '+a);
const checkRect=(a,b,key)=>b.forEach((v,i)=>eq(a[i],v,key+' xy'+i));
const select=id=>parts.filter(p=>p.material===id);
const sd=sections.filter(p=>p.id==='sd').sort((a,b)=>a.left-b.left);
assert.equal(sd.length,2);
checkRect([sd[0].left,sd[0].bot,sd[1].right,sd[1].top],[-.48,0,1.68,3],'DIFF');
for(const region of sd)assert(region.depth>0 && region.depth<.35);
const [gate]=select('gate'), [ox]=select('gateOx');
checkRect(gate.xy,[0,-.22,1.2,3.52],'POLY1');
checkRect(ox.xy,[0,0,1.2,3],'channel');
eq(ox.hi,gate.lo,'oxide/gate');eq(gate.hi-gate.lo,.20,'poly thickness');
const source=[-.385,.04,-.155,2.96],drain=[1.355,.04,1.585,2.96],strap=[0,3.195,1.2,3.425];
const byX=(a,b)=>a.xy[0]-b.xy[0];
const pads=select('metal').sort(byX),liners=select('liner').sort(byX);
assert.equal(pads.length,3);assert.equal(liners.length,3);
[source,strap,drain].forEach((xy,i)=>{
  checkRect(pads[i].xy,xy,'METAL1');checkRect(liners[i].xy,xy,'contact to M1');
  eq(liners[i].lo,.75,'metal base');eq(liners[i].hi,pads[i].lo,'metal join');
  eq(pads[i].hi-liners[i].lo,.53,'metal thickness');
});
const expected=[];
for(const x of [-.38,1.36])for(const y of [.10,.62,1.135,1.65,2.165,2.68])expected.push([x,y,x+.22,y+.22]);
expected.push([.1,3.2,.32,3.42],[.88,3.2,1.1,3.42]);
const plugs=select('plug'),counts=[0,0,0];
assert.equal(plugs.length,expected.length);
for(const xy of expected){
  const matches=plugs.filter(p=>xy.every((n,i)=>Math.abs(p.xy[i]-n)<1e-8));
  assert.equal(matches.length,1,'Expected one CONT at '+xy);
  const plug=matches[0];
  const covers=[source,strap,drain].map(([l,b,r,t])=>Math.min(xy[0]-l,xy[1]-b,r-xy[2],t-xy[3]));
  const i=covers.findIndex(x=>x>0);
  assert.equal(covers.filter(x=>x>0).length,1,'Conductor overlap');
  eq(covers[i],.005,'narrow-side enclosure');
  eq(plug.hi,liners[i].lo,'top of contact');eq(plug.lo,i===1?gate.hi:0,'bottom of contact');
  counts[i]++;
}
assert.deepEqual(counts,[6,2,6]);
assert.equal(spec.gridStep/scale,.5);
assert.equal(plan.length,19);
for(const [layer,shapes] of Object.entries({metal:pads,via:plugs,gate:[gate]})){
  const actual=plan.filter(v=>v.layer===layer).sort(byX);
  const physical=shapes.slice().sort(byX);
  assert.equal(actual.length,physical.length);
  actual.forEach((p,i)=>checkRect(p.xy,physical[i].xy,layer+' plan'));
}
checkRect(plan.find(p=>p.layer==='sd').xy,[-.48,0,1.68,3],'DIFF plan');
assert.equal(Object.values(spec.plan).map(p=>p[1]).join('/'),'#00e6e6/#00cc66/#0000ff/#ff0000');
console.log('tsmc18rf/nmos2v · 3.00/1.20 µm · 1 finger · top gate contacts');
console.log('Verified DIFF, POLY1, 3 METAL1 footprints and 14 CONT locations (S/G/D = '+counts.join('/')+').');
console.log('Nominal POLY1 and METAL1 heights, cut joins and grid scale verified.');
