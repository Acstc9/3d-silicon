'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {test}=require('node:test');
const {models,site,project,files,published,sections}=require('../website/catalog.cjs');
const read=name=>fs.readFileSync(path.resolve(__dirname,'..',name),'utf8');
const js=['engine/thermal.js','engine/silicon.js','engine/bipolar.js','models/npn/motion.js'].map(read).join('\n');
const mask=read('models/npn/scene.js').split('function npnCrystal')[0];
const {bjtDC,npnRegion,npnMask,npnTransport,npnRoute}=Function(js+'\n'+mask+'\nreturn {bjtDC,npnRegion,npnMask,npnTransport,npnRoute}')();
const table=require('../models/npn/device.json');
const localFile=name=>fs.existsSync(path.join(__dirname,'../models/npn/local',name));
const region=p=>npnRegion(p.x,-p.y,p.z);

test('NPN is available under Basic Semiconductor Devices and links both guides',()=>{
  assert(!models.npn.local&&models.npn.deviceData);assert(published.includes('npn'));
  assert(sections.find(s=>s.route==='devices').entries.some(([id])=>id==='npn'));
  assert(files.includes('npn/index.html')&&files.includes('docs/npn.md'));
  const guide=require('../engine/guide.cjs').guideMarkup(models.npn,read('docs/npn.md'));
  assert(guide.dialog.includes(project+'/blob/main/docs/npn.md'));
  assert(guide.dialog.includes('https://raw.githubusercontent.com/Acstc9/3d-silicon/main/docs/npn.md'));
  for(const name of ['Track an electron','Cutaway depth','Front','Top','Output characteristic','Gummel plot'])assert(guide.dialog.includes(name));
  assert(read('docs/npn.md').includes(site+'npn/'));
});

test('Closed diffusion and U-shaped metal have the measured bounds',()=>{
  const {active,metal,oxide,nwell,dnw,pimp,nimp}=npnMask([]);
  const area=arr=>arr.reduce((total,[a,b,c,d])=>total+(b-a)*(d-c),0);
  assert.equal(area(active),25+32+120);
  assert.equal(area(metal),25+25+94);
  assert.equal(area(active)+area(oxide),400);
  assert.deepEqual(nwell,[5.5,10]);assert.deepEqual(dnw,[7.5]);
  assert.deepEqual(pimp,[3,5]);assert.deepEqual(nimp,[3,6,9]);
  const inside=(regions,x,z)=>regions.some(([a,b,c,d])=>x>a&&x<b&&z>c&&z<d);
  for(const r of [4,7.5]){
    assert(inside(active,0,-r)&&inside(active,0,r));
    assert(inside(metal,0,r)&&!inside(metal,0,-r));
  }
  assert.deepEqual([.2,1.8,4,7].map(y=>npnRegion(0,y)),['emitter','base','collector','substrate']);
  assert.deepEqual([.2,1.8,4].map(y=>npnRegion(7.5,y)),['collectorTap','collector','collector']);
});

test('Every Virtuoso contact has the correct enclosure and terminal',()=>{
  const {via,metal}=npnMask(table.contacts);
  assert.equal(via.length,237);
  assert.equal(new Set(table.contacts.map(String)).size,237);
  const count=[0,0,0];
  for(const [x1,x2,z1,z2] of via){
    // The two corner contacts at x = ±3.5 straddle a decomposition
    // boundary within a single U-shaped metal polygon.
    const coverage=[metal.slice(0,1),metal.slice(1,4),metal.slice(4)].map(group=>
      group.reduce((area,[a,b,c,d])=>area+Math.max(0,Math.min(x2,b)-Math.max(x1,a))*
        Math.max(0,Math.min(z2,d)-Math.max(z1,c)),0));
    const term=coverage.findIndex(area=>Math.abs(area-.22**2)<1e-12);
    assert(term>=0&&coverage.filter(v=>v>0).length===1);
    count[term]++;
    for(const x of [x1,x2])for(const z of [z1,z2])assert.equal(npnRegion(x,0,z),['emitter','baseTap','collectorTap'][term]);
  }
  assert.deepEqual(count,[100,51,86]);
});

test('DC interpolation reproduces every knot and preserves the current signs',()=>{
  const dc=bjtDC(table);
  assert.equal(table.vce.length,191);
  for(let i=0;i<191;i++)for(let j=0;j<321;j++){
    const p=dc((j-160)/200+Math.min(0,table.vce[i]),table.vce[i]);
    assert.equal(p.ic,table.ic[i*321+j]);assert.equal(p.ib,table.ib[i*321+j]);
    assert.equal(p.ie,p.ic+p.ib);
  }
  assert(dc(.75,1).ic>26e-6&&dc(.75,1).ic<26.4e-6);
  assert(dc(.75,.1).ic>0&&dc(.75,.025).ic<0);
  for(let j=0;j<801;j+=13)for(let k=0;k<1801;k+=7){
    const p=dc(j/1000,k/1000);
    assert(Number.isFinite(p.ie)&&Number.isFinite(p.ib)&&Number.isFinite(p.ic));
  }
});

test('Both directions cross the base, stay in silicon and end on a real contact',()=>{
  let seed=9;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
  for(let i=0;i<96;i++){
    const reverse=i%2>0,route=npnRoute(reverse,random,(i%4)<2?1:-1);
    const visited=new Set();
    for(let j=0;j<=500;j++)visited.add(region(route(j/500)));
    const path=['emitter','base','collector','collectorTap'];
    assert.deepEqual([...visited],reverse?path.reverse():path);
    for(const t of [0,1]){
      const {x,y,z}=route(t);assert.equal(y,0);
      assert(table.contacts.some(([a,b])=>x===a&&z===b));
    }
  }
});

test('Tracking uses existing electrons and carrier exchange precedes every gold wave',()=>{
  const tr=npnTransport(table);
  const oldCount=tr.packets.length;
  assert(tr.track());assert.equal(oldCount,tr.packets.length);
  let eventCount=0,generated=0,opposed=false;
  const recent=new Map(),stages=new Set();
  for(let i=0;i<3700;i++){
    if(i===1150)tr.setBias(.75,.005);
    if(i===2450)tr.setBias(0,0);
    if(i<1100)stages.add(tr.status());
    if(tr.packets.some(p=>p.reverse)&&tr.packets.some(p=>!p.reverse))opposed=true;
    for(const l of tr.lanes){
      const e=tr.eventElectron(l);
      if(e)assert(!['sti','substrate','outside'].includes(region(e)));
      if(l.h&&l.phase==='overlap'&&l.kind!=='generation'){
        assert.deepEqual(e,l.h.b.slots[l.h.side]);recent.set(l.h.b,i);
      }
    }
    tr.advance(1/240);
    for(const w of tr.waves)if(w.t===0){
      if(w.heat){assert.equal(recent.get(w.b),i);assert.equal(w.b.missing,-1);eventCount++;}
      else generated++;
    }
    if(i%12===0){
      const vacancies=new Set();
      for(const h of [...tr.holes,...tr.lanes.map(l=>l.h)].filter(Boolean)){
        assert.equal(h.b.missing,h.side);assert(!vacancies.has(h.b));vacancies.add(h.b);
        if(h.next){
          assert(h.b.nb.includes(h.next));assert.equal(h.next.to.missing,h.next.side);
          assert(!vacancies.has(h.next.to));vacancies.add(h.next.to);
        }
      }
      assert.equal(tr.bonds.filter(b=>b.missing>=0).length,vacancies.size);
    }
  }
  for(const phase of ['Emitter injection','Base diffusion','Deep N-well','Collector contact'])assert(stages.has(phase),phase);
  assert(opposed&&generated&&eventCount>3);
  assert.equal(tr.packets.length,0);
  const frozen=tr.time;
  tr.setBias(.75,1.8);
  assert.equal(tr.time,frozen);
  const wide=tr.bias.bcWidth;
  tr.setBias(.75,.2);
  assert(tr.bias.bcWidth<wide);
});

if(localFile('check.json'))test('Independent Spectre measurements validate intermediate biases',()=>{
  const dc=bjtDC(table),check=require('../models/npn/local/check.json');
  assert.equal(check.length,56);
  const original=require('../models/npn/local/device.json');
  assert.deepEqual(table.contacts,original.contacts);
  for(const [i,vc] of original.vce.entries())for(let j=0;j<161;j++){
    const p=dc(j/200,vc);
    for(const k of ['ic','ib'])assert(Math.abs(p[k]-original[k][i*161+j])<1e-16+Math.abs(p[k])*1e-5);
  }
  let worst=0,tiny=0;
  for(const [be,ce,ic,ib,ie] of check){
    const p=dc(be,ce);
    for(const [a,b] of [[p.ic,ic],[p.ib,ib],[p.ie,ie]]){
      if(Math.abs(b)>1e-12)worst=Math.max(worst,Math.abs((a-b)/b));
      else tiny=Math.max(tiny,Math.abs(a-b));
    }
  }
  console.log('Held-out max relative error above 1 pA',worst,'absolute below',tiny,'A');
  assert(worst<3e-6);assert(tiny<3e-18);
});

if(localFile('masks.json'))test('All displayed mask footprints agree with the source polygons in layout coordinates',()=>{
  const layout=npnMask(table.contacts),masks=require('../models/npn/local/masks.json');
  const boundaries=new Set([0,20]);
  for(const [layer,net,box,poly] of masks)for(const [x,y] of poly||box){
    boundaries.add(x);boundaries.add(y);
  }
  for(const [x1,x2,z1,z2] of [...layout.metal,...layout.active]){
    for(const u of [10+x1,10+x2,10-z1,10-z2])boundaries.add(u);
  }
  const sorted=[...boundaries].sort((a,b)=>a-b);
  const mid=sorted.slice(1).map((u,i)=>(u+sorted[i])/2);
  function inShape([,,[[x0,y0],[x1,y1]],poly],x,y){
    if(x<x0||y<y0||x>x1||y>y1)return false;
    if(!poly)return true;
    let inside=false;
    for(let i=0;i<poly.length;i++){
      const [a,b]=poly[i],[c,d]=poly[(i+1)%poly.length];
      if((b>y)!==(d>y)&&x<a+(c-a)*(y-b)/(d-b))inside=!inside;
    }
    return inside;
  }
  for(const x of mid)for(const y of mid){
    const X=x-10,Z=10-y,r=Math.max(Math.abs(X),Math.abs(Z));
    const contains=regions=>regions.some(([a,b,c,d])=>X>a&&X<b&&Z>c&&Z<d);
    for(const [layer,member] of [['DIFF',contains(layout.active)],['METAL1',contains(layout.metal)],
      ['PIMP',r>3&&r<5],['NIMP',r<3||r>6&&r<9],['DNW',r<7.5],['NWELL',r>5.5]]){
      assert.equal(masks.some(m=>m[0]===layer&&inShape(m,x,y)),member,layer+' '+x+','+y);
    }
    for(const [id,tiles] of [['E',layout.metal.slice(0,1)],['B',layout.metal.slice(1,4)],['C',layout.metal.slice(4)]]){
      assert.equal(masks.some(m=>m[0]==='METAL1'&&m[1]===id&&inShape(m,x,y)),contains(tiles));
    }
  }
});
