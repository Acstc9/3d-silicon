'use strict';
// A reduced two-node model in mA and kΩ. Time is a teaching coordinate.
// u is the local substrate potential, w the drop from VDD into the well.
// Positive collector currents are magnitudes. Both base currents load
// their own node. The other collector supplies the positive feedback.
function latchCircuit(){
  const dt=1/480,span=5.8,vt=.02585;
  let lesson='loop',near=false,powered=true,clock=0,states=[];
  function evaluate(t,u,w){
    const on=powered&&lesson!=='switching';
    const pulse=on&&t>=.28&&t<2.74;
    const inj=pulse&&lesson!=='pnp'?.63:0,sink=pulse&&lesson==='pnp'?.63:0;
    const r=near?.43:2.05;
    const rs=lesson==='pnp'?.04:r,rw=lesson==='npn'?.04:r;
    const base=v=>on?.1*Math.expm1(Math.max(0,v)/vt)/Math.expm1(.65/vt):0;
    const bn=base(u),bp=base(w);
    // Finite collector drive models a current-limited supply. It keeps both
    // junctions within the intended forward-active demonstration.
    const cn=Math.min(1.18,6*bn),cp=Math.min(1.18,5*bp);
    const du=(inj+cp-u/rs-bn)/.61,dw=(sink+cn-w/rw-bp)/.64;
    const rail=powered?1.8:0,vin=powered&&lesson==='switching'&&t%span>=span/2?1.8:0;
    return {t,u,w,rail,vin,vout:rail-vin,well:rail-w,rs,rw,inj,sink,bn,bp,cn,cp,du,dw,
      current:cp+bp+w/rw,held:!pulse&&cn>.2&&cp>.2};
  }
  function rebuild(){
    states=[];
    let u=0,w=0;
    for(let i=0;i<=Math.round(span/dt);i++){
      const t=i*dt,a=evaluate(t,u,w);
      states.push(a);
      const b=evaluate(t,u+dt*a.du/2,w+dt*a.dw/2);
      u+=dt*b.du;w+=dt*b.dw;
    }
  }
  function select(next,close=false){
    lesson=next;near=close;clock=0;powered=true;rebuild();
  }
  function power(enabled){
    powered=enabled;clock=span;
    if(enabled){
      // Reconnecting the supply does not replay the original transient.
      const quiet=evaluate(span,0,0);states=states.map(()=>quiet);
    }else rebuild();
  }
  const at=t=>states[Math.round(Math.min(span,Math.max(0,t))/dt)];
  function frame(){
    const t=lesson==='switching'?clock%span:Math.min(clock,span);
    const a=at(t);
    const phase=!powered?'Supply disconnected':lesson==='switching'?
      (a.vin?'NMOS discharges OUT':'PMOS charges OUT'):
      a.held?'Latched after the pulse':a.inj||a.sink?
      a.cn>.1&&a.cp>.1?'Positive feedback':a.cn>.1?'NPN conducts':a.cp>.1?'PNP conducts':
      a.sink?'Well voltage falls':'Substrate voltage rises':
      t<.28?'Before the pulse':a.cn>.01||a.cp>.01?'Charge drains away':'Pulse off · recovered';
    return {...a,phase,clock,lesson,near,powered};
  }
  rebuild();
  return {select,frame,power,span,at,advance(dt){clock+=dt;},
    seek(t){if(!powered||states[0].t!==0)select(lesson,near);clock=Math.min(span,Math.max(0,t));},
    get lesson(){return lesson;},get near(){return near;},get powered(){return powered;}};
}

// A slice through two active strips. The left N+ and right P+ source
// regions belong to both the MOS devices and the parasitic pair.
function latchTransport(){
  const circuit=latchCircuit(),half=5;
  const {atoms,bonds}=diamondLattice({pitch:.225,ix:[-45,45],iy:[-28,0],iz:[-21,22],offset:[0,-.09,-.13],
    inside:p=>p.y<-.37||(Math.abs(p.z)<2.2&&Math.abs(p.x)>1.2&&Math.abs(p.x)<6)});
  const sites=new Map();
  for(const a of atoms){
    if(a.links.length!==4)continue;
    const x=Math.abs(a.x),sd=x>1.22&&x<6.02&&(x<3.11||x>4.05)&&a.y>-.88&&Math.abs(a.z)<2.2;
    if(x>6.02&&a.y>-.94)continue;
    const donor=sd?a.x<0:a.x>.06&&a.y> -4.08;
    const pitch=sd?.9:2.21;
    const pos=[a.x,a.y,a.z],cell=pos.map(v=>Math.floor(v/pitch));
    const key=[sd,donor,...cell].join('/');
    const d=pos.reduce((e,v,i)=>e+(v-(cell[i]+.5)*pitch)**2,0);
    if(!sites.has(key)||d<sites.get(key).d)sites.set(key,{d,a,donor});
  }
  for(const {a,donor} of sites.values())a.dopant=donor?'P':'B';
  const paths=bondRoutes(bonds);
  const holeRoutes=[],switching=[];
  for(const z of [-1.62,-.83,-.16,.81,1.58]){
    holeRoutes.push(paths.path([[5.2,-.22,z],[5.18,-1.44,z],[4.68,-3.82,z],
      [4.12,-4.51,z],[2.01,-5.13,z],[-.52,-4.65,z],[-3.95,-3.63,z],[-5.2,-1.67,z]]));
    switching.push(paths.path([[5.2,-.21,z],[4.32,-.21,z],[3.45,-.21,z],[2.3,-.22,z]]));
  }
  const taps=[9.25,7.02],supply=taps.map((x,i)=>paths.path([[-5.22,-1.9-i*.43,-1.14],
    [-x+.16,-1.59-i*.53,-1.12],[-x,-.52,-1.03]]));
  const trigger=paths.path([[-.6,-6.28,-.71],[-2.55,-4.96,-.69],[-4.2,-3.8,-.73],[-5.3,-1.51,-.69]]);
  const electronPath=[[-5.2,0],[-5.05,-1.26],[-4.21,-2.05],[-2.7,-2.64],[-.5,-2.52],
    [1.22,-2.16],[3.9,-2.24],[6.18,-2.18],[8.89,-1.54],[9.25,0]];
  const electrons=[];

  function sample(){
    const f=circuit.frame(),t=f.clock,a=+f.near,tap=taps[a];
    const pos=(v)=>v-Math.floor(v);
    paths.clear();electrons.length=0;
    if(!f.powered)return f;
    if(f.lesson==='switching'){
      const u=(f.t%(circuit.span/2))/(circuit.span/2);
      const q=Math.min(1,u*1.36);
      f.vout=1.8*(f.vin?(1-q)**2:1-(1-q)**2);
      for(let i=0;i<5;i++){
        const v=(u-i*.075)/.46;
        if(v<0||v>1)continue;
        if(f.vin)electrons.push({p:chargeCurve([[-5.04,0],[-4.8,-.31],[-3.55,-.18],[-2.32,-.32],[-2.165,0]].map(([x,y])=>[x,y,-1.61+.79*i]),v,i),mark:i===1});
        else paths.vacancy(switching[i],v,i===1);
      }
      return f;
    }
    // A pulse only admits new carriers until its trailing edge.
    // Previously injected carriers finish their transit at either contact.
    function train(route,start,duration,count,mark=false,until=Infinity){
      for(let i=0;i<count;i++){
        const u=(t-start)/duration-i/count;
        if(u>=0&&t-pos(u)*duration<until)paths.vacancy(route,pos(u),mark&&i===0);
      }
    }
    const quiet=f.t>=circuit.span&&!f.held;
    if(!quiet&&f.lesson!=='pnp')train(trigger,.28,.91,3,true,2.74);
    if(f.u>.025)train(supply[a],.76,.83,f.near?3:2);
    if(f.sink)for(let i=0;i<4;i++){
      const s=(t-.28)/.78-i/4;
      if(s>=0)electrons.push({p:chargeCurve([[1,-3.57,-1.04],[4.72,-2.03,-1.04],[8.42,-1.52,-1.01],[tap,0,-1.04]],pos(s)),mark:i===0});
    }
    if(f.cn>.009||f.lesson==='npn'&&t>2.74&&t<4.36){
      const pts=electronPath.map(([x,y])=>[x>6?(6+(x-6)*(tap-6)/3.25):x,y]);
      for(let i=0;i<14;i++){
        const s=(t-1.02)/1.56-i/14;
        if(s<0||f.lesson==='npn'&&t-pos(s)*1.56>=2.8)continue;
        const z=[-.82,-.37,-1.32,.46,1.45][i%5];
        const p=chargeCurve(pts.map(([x,y],k)=>[x,y+.16*Math.sin(i*7+k)*Math.sin(k*Math.PI/9),z]),pos(s),i);
        electrons.push({p,mark:i===0});
      }
    }
    if(f.cp>.009||f.lesson==='pnp'&&t>2.74&&t<4.74){
      for(const [i,route] of holeRoutes.entries()){
        const start=(f.lesson==='pnp'?1.05:1.52)+i*.11;
        train(route,start,1.94,3,i===1,f.lesson==='pnp'?2.8:Infinity);
      }
    }
    return f;
  }
  function draw(gfx,eye,state,active){
    gfx.begin(eye,state,active);
    for(const h of paths.holes)gfx.showHole(h,h.mark);
    for(const {p,mark} of electrons){gfx.mobile(p);if(mark)gfx.track(p);}
    gfx.end();
  }
  return {atoms,bonds,holes:paths.holes,electrons,circuit,sample,draw,half,taps};
}
