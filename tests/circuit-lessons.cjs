'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.resolve(__dirname,'..',f),'utf8');
const slugs=['capacitor-self-resonance','inductor-self-resonance','lc-resonance','transmission-line',
  'buffer-stability','transit-frequency','ring-oscillator'];
function lesson(i){
  const dir='models/'+slugs[i]+'/';
  const modules=JSON.parse(read(dir+'modules.json')).map(m=>read('engine/'+m+'.js'));
  const impl=modules.join('\n;\n')+'\n;let spec; circuitLab=s=>{spec=s};\n'+read(dir+'scene.js')+'\nreturn spec;';
  const model=vm.compileFunction(impl)();
  const params=Object.fromEntries(model.params.map(([k,,,value])=>[k,value]));
  return {model,params,at:extras=>model.solve({...params,...extras})};
}
const close=(a,b,tol=1e-8)=>assert(Math.abs(a-b)<tol,'Got '+a+', expected '+b);
test('The PN lesson binds its adjustable source to its bias control',()=>{
  for(const name of ['pn-junction']){
    const dir='models/'+name+'/';
    assert(JSON.parse(read(dir+'modules.json')).includes('dc-source'));
    assert.equal(read(dir+'scene.js').match(/adjustableSource\(/g)?.length,1);
    assert.match(read(dir+'controls.html'),/id="bias"/);
    assert.match(read('docs/'+name+'.md'),/gold crown/);
  }
});
test('The same physical generator supplies the wire in the next lesson',()=>{
  for(const name of ['generating-voltage','visualizing-voltage']){
    const dir='models/'+name+'/';
    assert(JSON.parse(read(dir+'modules.json')).includes('rotary-generator'));
    assert.equal(read(dir+'scene.js').match(/rotaryGenerator\(/g)?.length,1);
    assert.doesNotMatch(read(dir+'scene.js'),/adjustableSource\(/);
    assert.match(read(dir+'controls.html'),/id="omega"/);
    assert.match(read('docs/'+name+'.md'),/Shaft speed/);
  }
});
test('Thin lead keeps a single centered row. Charge removed and restored traverses the same row',()=>{
  const folder='models/visualizing-voltage/';
  const code=JSON.parse(read(folder+'modules.json')).map(m=>read('engine/'+m+'.js')).join('\n;\n');
  const {view,length}=vm.compileFunction(code+'\n;'+read(folder+'motion.js')+'\nreturn {view:leadView,length:contactLength}')();
  const before=view([],0),after=view([],.05),back=view([],-.05);
  assert.equal(before.length,10);
  for(let i=0;i<10;i++){
    assert(after[i].x<before[i].x&&before[i].x<back[i].x);
    close(after[i].x+back[i].x,before[i].x*2);
  }
  for(let j=-100;j<=100;j++){
    const row=view([],j*.05).sort((a,b)=>a.x-b.x);
    for(const [i,p] of row.entries()){
      assert(p.x>=-6-length&&p.x<=-6&&p.y===0&&p.z===0);
      if(i)close(p.x-row[i-1].x,length/10);
    }
  }
});
test('All guided presets and slider corners keep the plots, actions and readouts finite',()=>{
  for(const i of slugs.keys()){
    const {model,params}=lesson(i),start=model.solve(params);
    const cases=[params,...model.actions.map(([name,f])=>({...params,...f(params,start)}))];
    for(let bits=0;bits<(1<<model.params.length);bits++)
      cases.push(Object.fromEntries(model.params.map((row,j)=>[row[0],row[4+((bits>>j)&1)]])));
    for(const p of cases){
      const m=model.solve(p);
      assert(model.duration(p,m)>0&&Number.isFinite(model.duration(p,m)));
      for(const u of [0,.25,.51,1]){
        assert(!/NaN|Infinity/.test(JSON.stringify(model.read(p,m,u))));
        for(let k=0;k<(model.views?.length||1);k++){
          const plot=model.plot(p,m,u,k);
          assert(plot.x[1]>plot.x[0]&&plot.y[1]>plot.y[0]);
          assert(plot.cursor>=plot.x[0]-1e-9&&plot.cursor<=plot.x[1]+1e-9);
          for(const x of [plot.x[0],plot.cursor,plot.ref??plot.x[1],plot.x[1]]){
            const values=plot.sample(x);
            assert.equal(values.length,plot.keys.length);
            for(const v of values){
              assert(Number.isFinite(v));
              assert(v>=plot.y[0]-1e-6&&v<=plot.y[1]+1e-6,slugs[i]+' value '+v+' vs '+plot.y);
            }
          }
        }
      }
    }
  }
});
test('Series minimum and parallel zero phase occur at the documented frequencies',()=>{
  const a=lesson(0),b=lesson(1),c=a.at(),l=b.at();
  close(c.srf,318.30988618,1e-6);close(l.srf,318.29397029,1e-6);
  close(c.sample(c.srf).z,.25);close(l.sample(l.srf).z,20000,1e-6);
  for(const [m,s] of [[c,1],[l,-1]]){
    close(m.sample(m.srf).phase,0);
    assert(m.sample(m.srf*.5).im*s<0&&m.sample(m.srf*2).im*s>0);
  }
  close(a.at({l:10}).srf,c.srf/2);
  close(b.at({c:10}).srf,159.12,.01);
  const w=2*Math.PI*l.srf*1e6,den=4+(w*100e-9)**2;
  close(w*2.5e-12-w*100e-9/den,0,1e-12);
  close(2/den,1/l.sample(l.srf).z,1e-12);
});
test('Free LC returns every period. Resistance dissipates the integral of I²R across all damping regimes',()=>{
  const {at}=lesson(2),ideal=at();
  close(ideal.sample(ideal.stop/12).v,0);close(ideal.sample(ideal.stop/12).i,.01);
  close(ideal.sample(ideal.stop/6).v,-1);
  for(const r of [0,10,199.5,200,200.5,900]){
    const m=at({r}),dt=m.stop/5000;
    let heat=0;
    for(let j=0;j<5000;j++){
      const t=j*dt,s=m.sample(t);
      close(s.cap+s.coil+heat,1,2e-5);
      heat+=r*m.sample(t+dt/2).i**2*dt*1e-9/(.5*100e-12);
      if(r>=200)assert(s.v>=0);
    }
  }
  close(at({r:10}).sample(62.832).lost,.467,.001);
});
test('Load boundary satisfies Ohm’s law, characteristic impedance, energy ratio, delay and reflection polarity',()=>{
  const {at}=lesson(3),m=at();
  close(m.gamma,.5);close(m.gamma**2,.25);
  close(m.scope(4.3).v,1);close(m.scope(4.3).i,.02);close(m.scope(7.3).v,.5);close(m.scope(7.3).i,-.01);
  for(const z of [20,50,120])for(const r of [0,z,150,300]){
    const s=at({z,r,probe:100}).scope(5.8);
    close(s.v,r*s.i);close(s.v*s.i,(1-s.ref**2)/z);
  }
  const end=at({open:true,probe:100}).scope(5.8);close(end.i,0);close(end.v,2);
  close(at({r:0,probe:100}).scope(5.8).i,.04);close(at({len:2}).td*1e9,10);
});
test('Buffer agrees with a three-state RK4 integration and the analytic stability boundary',()=>{
  const {at}=lesson(4);
  for(const [gbw,c,expected] of [[5,20,67.1],[5,500,39.3],[20,500,-2.3],[2,1500],[25,10],[25,1500]]){
    const m=at({gbw,c}),{w,q,p}=m,omega=m.crossover*2*Math.PI;
    close(w/omega/Math.hypot(1,omega/p)/Math.hypot(1,omega/q),1);
    if(expected!==undefined)close(m.margin,expected,.05);
    assert.equal(m.d>0,w<p+q);assert.equal(m.margin>0,w<p+q);
    const step=m.stop/5000;
    const fun=([a,b,v])=>[w*(1-v),p*(a-b),q*(b-v)];
    let state=[0,0,0];
    const shift=(d,k)=>state.map((x,i)=>x+step*d[i]*k);
    for(let j=0;j<5000;j++){
      if(j%100===0)close(m.sample(j*step),state[2],1e-6);
      const a=fun(state),b=fun(shift(a,.5)),c=fun(shift(b,.5)),d=fun(shift(c,1));
      state=shift(a.map((_,i)=>(a[i]+2*b[i]+2*c[i]+d[i])/6),1);
    }
  }
  close(at({gbw:12+1e6/(2*Math.PI*50*500),c:500}).margin,0);
});
test('MOS fT gives equal peak current at the AC short, including capacitive feedthrough',()=>{
  const {at}=lesson(5);
  for(const gd of [5,20,100]){
    const m=at({gd}),s=m.sample(m.ft);
    close(s.ig,s.id);close(s.db,0);
    close(s.ig,2*Math.PI*m.ft*1e9*(80+gd)*1e-15*.001*1e6);
    assert(m.sample(m.ft/2).gain>1&&m.sample(2*m.ft).gain<1);
  }
  close(at().ft,16.24,.005);close(at({gs:160}).ft,8.90,.005);
});
test('Each odd ring inverts after one delay, including the return edge',()=>{
  const {at}=lesson(6);
  for(const n of [3,5,7,9])for(const td of [20,100,200]){
    const m=at({n,td});
    for(let j=0;j<n;j++)for(let i=0;i<4*n;i++){
      const t=i*td/2;
      assert.notEqual(m.high(j,t),m.high((j+1)%n,t+td));
      assert.notEqual(m.high(j,t),m.high(j,t+m.period/2));
      assert.equal(m.high(j,t),m.high(j,t+m.period));
    }
    close(m.ghz,500/n/td);
  }
  assert.throws(()=>at({n:4}));
});
test('Every circuit belongs to its assigned public section and links its own guide',()=>{
  const {sections,files}=require('../website/catalog.cjs');
  for(const [i,name] of slugs.entries()){
    const expected=name==='lc-resonance'?'circuit-fundamentals':i<4?'rf-effects':['feedback-and-stability','characterization','clock-circuits'][i-4];
    assert.deepEqual(sections.filter(s=>s.entries.some(([id])=>id===name)).map(s=>s.route),[expected]);
    assert(files.includes('docs/'+name+'.md'));
    assert(files.includes(name+'/index.html'));
  }
});
