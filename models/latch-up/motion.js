'use strict';
// Potentials in V, currents in mA, resistances in kΩ. The independent
// variable is teaching time. u = Vsub, w = VDD - Vwell at the source pair.
function latchCircuit(){
  const dt=1/480,span=5.8,vt=.02585;
  let trigger='below',near=false,powered=true,clock=0,states=[],windows={};
  // An externally driven output starts at the nearer rail. The excess
  // current collected from the forward-biased drain is a separate path
  // from the two rail-connected BJTs that can sustain conduction.
  const peak=.70,series=.20,imax=.63,is=imax/Math.expm1((peak-imax*series)/vt);
  function collected(v){
    if(v<=0)return 0;
    if(v>=peak)return imax;
    let lo=0,hi=imax;
    for(let k=0;k<32;k++){
      const i=(lo+hi)/2;
      if(vt*Math.log1p(i/is)+i*series<v)lo=i;else hi=i;
    }
    return (lo+hi)/2;
  }
  function evaluate(t,u,w){
    const rail=powered?1.8:0,below=trigger==='below';
    const level=powered?Math.max(0,Math.min(1,(t-.36)/.32,(3.22-t)/.32)):0;
    const excursion=peak*level,vin=below?rail:0;
    const vout=below?0-excursion:rail+excursion;
    const i=collected(excursion);
    // N+ OUT injects electrons collected by the well. P+ OUT injects
    // holes collected by the substrate. The stimulus vanishes on return.
    const outN=below?i:0,outP=below?0:i;
    const rs=near?.43:2.05,rw=rs;
    const base=v=>powered?.1*Math.expm1(Math.max(0,v)/vt)/Math.expm1(.65/vt):0;
    const bn=base(u),bp=base(w);
    const cn=Math.min(1.18,6*bn),cp=Math.min(1.18,5*bp);
    const du=(outP+cp-u/rs-bn)/.61,dw=(outN+cn-w/rw-bp)/.64;
    // Count current drawn from VDD by the SCR, excluding the forced OUT driver.
    const current=cp+bp+w/rw;
    return {t,u,w,rail,vin,vout,well:rail-w,rs,rw,outN,outP,excursion,bn,bp,cn,cp,du,dw,current};
  }
  function rebuild(){
    states=[];windows={};
    let u=0,w=0;
    for(let i=0;i<=Math.round(span/dt);i++){
      const t=i*dt,a=evaluate(t,u,w);
      states.push(a);
      for(const key of ['outN','outP','cn','cp']){
        if(a[key]<.01)continue;
        if(!windows[key])windows[key]={start:t};
        windows[key].end=t>=span-dt/2?Infinity:t+dt;
      }
      const b=evaluate(t+dt/2,u+dt*a.du/2,w+dt*a.dw/2);
      u+=dt*b.du;w+=dt*b.dw;
    }
  }
  function select(next,close=false){
    if(!['below','above'].includes(next))throw Error('Unknown OUT trigger');
    trigger=next;near=close;clock=0;rebuild();
  }
  function power(enabled){
    powered=enabled;clock=0;rebuild();
  }
  const at=t=>states[Math.round(Math.min(span,Math.max(0,t))/dt)];
  function frame(){
    const a=at(clock);
    const loop=a.cn>.1&&a.cp>.1;
    const held=!a.excursion&&loop;
    const phase=!powered?'Power off':a.t<=.36?'Normal':held?'Latched':
      loop?'Positive feedback':a.excursion?'Triggering':'Recovered';
    return {...a,phase,held,clock,trigger,near,powered};
  }
  rebuild();
  return {select,frame,power,span,at,window:key=>windows[key],
    advance(dt){if(powered)clock+=dt;},
    seek(t){if(powered)clock=Math.min(span,Math.max(0,t));},
    get trigger(){return trigger;},get near(){return near;},get powered(){return powered;}};
}

// The two inner diffusions connect to OUT. Outer sources sustain the SCR.
// The paths use the same contacts and current windows as the display.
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
  const paths=bondRoutes(bonds),taps=[9.25,7.02];
  const holesAt=(x,z,tap)=>paths.path([[x,-.20,z],[x,-1.5,z],[x-.35,-3.70,z],
    [x-.72,-4.53,z],[.10,-5.16,z],[-3.37,-4.54,z],[-5.2,-2.51,z],
    [-tap+.23,-1.42,z],[-tap,-.34,z]]);
  // The OUT stream ends after the last pulse carriers reach a tap.
  // Both rail streams keep circulating if the feedback sustains itself.
  const routes=taps.map(tap=>({
    outP:[-1.53,-.51,.53].map(z=>holesAt(2.165,z,tap)),
    cp:[-1.12,-.11,.95,1.63].map(z=>holesAt(5.04,z,tap))
  }));
  const electrons=[];
  function sample(){
    const f=circuit.frame(),t=f.clock,tap=taps[+f.near];
    paths.clear();electrons.length=0;
    if(!f.powered)return f;
    // Schedule by launch time, not by the instantaneous end-of-flight current.
    function train(key,duration,count,emit){
      const window=circuit.window(key);
      if(!window||t<window.start)return;
      const step=duration/count,elapsed=t-window.start;
      const last=Math.floor(elapsed/step);
      for(let i=Math.max(0,last-count+1);i<=last;i++){
        const launch=window.start+i*step;
        if(launch<window.end)emit((t-launch)/duration,i,i%count===0);
      }
    }
    for(const key of ['outN','cn']){
      const drain=key==='outN',x=drain?-2.165:-5.04;
      const way=[[x,0],[x,-1.1],[x+.53,-1.85],[-.65,-2.24],[.81,-2.11],
        [3.93,-2.12],[tap-1.5,-1.89],[tap,-1.25],[tap,0]];
      train(key,drain?1.28:1.56,drain?8:12,(u,i,mark)=>{
        const z=[-.82,-.37,-1.32,.46,1.45][i%5];
        const curve=way.map(([x,y],k)=>[x,y+.16*Math.sin(i*7+k)*Math.sin(k*Math.PI/8),z]);
        electrons.push({p:chargeCurve(curve,u,i),mark,key});
      });
    }
    for(const key of ['outP','cp']){
      const tracks=routes[+f.near][key];
      train(key,key==='outP'?1.65:1.94,tracks.length*3,(u,i,mark)=>{
        const h=paths.vacancy(tracks[i%tracks.length],u,mark);
        if(h)h.key=key;
      });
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
