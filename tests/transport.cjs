'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const read=file=>fs.readFileSync(path.join(__dirname,'../models/nmos-switch',file),'utf8');
const {mosTransport,switchingDevice,electronContinuity,probeVector,densityLabel}=vm.compileFunction([
  read('../../engine/thermal.js'),...JSON.parse(read('modules.json')).map(id=>read('../../engine/'+id+'.js')),
  read('motion.js'),'return {mosTransport,switchingDevice,electronContinuity,probeVector,densityLabel}'
].join('\n;\n'))();
function near(x,y,tol){
  assert(Math.abs(x-y)<=tol, x+' vs '+y+' (tolerance '+tol+')');
}
// Exact two-by-two test. The top face is in parallel with a series
// path down the left side, across the bottom, then up the right side.
const vt=.02585,dx=.025,h=.009;
const test=electronContinuity({columns:2,depth:[0,h],dx,vt,top:()=>({contact:true}),offset:0});
for(const v of [0,1e-7,.1,.2])for(const a of [-.3,0,.18]){
  const f=new Float64Array(4);
  const {profile,total}=test.solve([0,0,a,a],v,f);
  const horizontal=.5*h/dx*(a?(a/vt)/(1-Math.exp(-a/vt)):1);
  const down=.5*dx/h,up=down*Math.exp(a/vt);
  const parallel=horizontal+1/(1/down+1/horizontal+1/up);
  near(f[0],0,1e-15);near(f[2],v,1e-15);
  near(total,vt*(1-Math.exp(-v/vt))*parallel,1e-14);
  near(profile[0],total,1e-14);
}
console.log('Exact two-path Scharfetter–Gummel flux and reservoir voltages passed.');
const m=mosTransport(switchingDevice,{automaticPairs:true}),s=m.section;
const {sample,grid,nd,contact}=s;
let spread=0,rounds=0;
for(let i=0;i<165;i++){
  const vd=[0,.1,.2,.2,.2,.2,.1,.01][i%8],vb=i%3?0:-.60;
  const vg=[0,1.8,.86,.63,.25,.55,.40,.92,1.7,.5,.62,1.5,.17][i%13];
  const {flux,residual,rounds:it}=s.solve(vg,vd,vb)||s.stats;
  rounds=Math.max(rounds,it);assert(residual<3e-7);
  near(sample(-contact,0).n/nd,1,1e-7);near(sample(contact,0).n/nd,1,1e-7);
  near(sample(-contact,0).vn,0,1e-12);near(sample(contact,0).vn,vd,1e-12);
  if(!vd)assert.equal(flux.total,0);else assert(flux.total>0);
  for(let k=0;k<grid.length-1;k++){
    if(grid[k]<-.76||grid[k+1]>.76)continue;
    if(vd)spread=Math.max(spread,Math.abs(flux.profile[k]/flux.total-1));
    else assert.equal(flux.profile[k],0);
  }
  for(const x of [-.813,-.603,-.588,.001,.451,.592,.61,.903])for(const y of [0,.00173,.0261,.163,.39,.725]){
    const p=sample(x,y),a=probeVector(p,'drift'),b=probeVector(p,'diffusion'),c=probeVector(p,'net');
    assert(p.vn>=-1e-7&&p.vn<=vd+1e-7&&p.n>0&&p.p>0);
    assert(a.magnitude<=s.saturation&&p.mobility>0&&p.mobility<=s.mobility);
    near(a.x+b.x,c.x,1e-8);near(a.y+b.y,c.y,1e-8);
    if(!vd)near(c.magnitude,0,1e-12);
    if(!y&&Math.abs(x)<.75)near(c.y,0,1e-9);
    if(i%11)continue;
    // Differentiate the displayed density directly, independent of the
    // analytic derivatives used by the vector. Y points up, depth down.
    const ln=(x,y)=>Math.log(sample(x,y).n),d=1e-7;
    const dx=h=>(ln(x+h,y)-ln(x-h,y))/(2*h);
    const dy=h=>(ln(x,y-h)-ln(x,y+h))/(2*h);
    const scale=-100*vt*p.mobility;
    near(b.x,scale*(2*dx(d/2)-dx(d)),.005);
    if(y)near(b.y,scale*(2*dy(d/2)-dy(d)),.005);
  }
}
assert(spread<1e-8);
console.log('165 bias changes, max iterations',rounds,'relative spread in integrated flux',spread.toExponential(2));
console.log('Checked diffusion against numerical derivatives of log density, zero bias cancellation and no transport into the oxide.');
s.solve(1.8,.1,0);
const point=sample(.61,0),drift=probeVector(point,'drift'),diffusion=probeVector(point,'diffusion'),net=probeVector(point,'net');
assert(sample(.59,0).n>point.n&&point.n>nd&&sample(.59,.01).n<sample(.59,0).n);
assert(drift.x<0&&diffusion.x>-drift.x&&net.x>0);
assert.equal(drift.horizontal.direction,'←');assert.equal(diffusion.horizontal.direction,'→');
assert.equal(net.horizontal.direction,'→');assert.equal(net.vertical.direction,'');
console.log('At +610 nm',densityLabel(point.n,nd),'horizontal speeds in m/s',...[drift,diffusion,net].map(p=>Math.round(p.x)));
s.restart();s.solve(1.8,.1,0);
near(sample(.61,0).n/point.n,1,1e-4);
m.reset();m.setManual(1.8);
let cyan=new Set(),gold=new Set(),surface=0,deep=0;
// Generation is counted when the pair separates, after the cyan pulse.
// Stop between events so neither the pulse nor its later fate is truncated.
for(let i=0;i<40*20;i++){
  if(i>=24*20&&cyan.size===m.tally.generated&&m.tally.generated===m.tally.recombined+m.tally.tap)break;
  m.advance(.05);
  for(const w of m.waves)(w.heat?gold:cyan).add(w);
  if(i<120)continue;
  for(const e of m.electrons)if(e.mode==='sheet'&&Math.abs(e.x)<m.gate){
    if(e.depth<.001)surface++;else if(e.depth>=.002&&e.depth<.003)deep++;
  }
  assert(m.electrons.length<m.capacity);
}
assert(surface>deep&&deep>0&&m.tally.through>m.tally.reverse);
assert(m.tally.surface&&m.tally.recombined&&[...gold].some(w=>w.origin.y< -2));
assert.equal(gold.size,m.tally.recombined);assert.equal(cyan.size,m.tally.generated);
assert.equal(m.tally.generated,m.tally.recombined+m.tally.tap);
console.log('Checked the inversion layer, through-flow, one cyan ring per generation and one gold ring per recombination, including deep events at high VGS.');
