'use strict';
// Angular frequencies in rad/µs, time in µs. A(s) = k / [s(s+p)(s+q)].
// For the largest negative real pole −a, a(a−p)(a−q)=k. Factoring out
// (s+a) leaves a quadratic. No sample-rate approximation at the stability edge.
function follower({gbw,c}){
  const tau=2*Math.PI,p=tau*12,q=1e6/(50*c),w=tau*gbw,k=w*p*q;
  function root(lo,hi,above){
    for(let i=0;i<70;i++){const mid=(lo+hi)/2;if(above(mid))hi=mid;else lo=mid;}
    return (lo+hi)/2;
  }
  const a=root(Math.max(p,q),p+q+w,b=>b*(b-p)*(b-q)>k);
  const wc=root(0,w,b=>b*Math.hypot(p,b)*Math.hypot(q,b)>k);
  const margin=90-(Math.atan(wc/p)+Math.atan(wc/q))*180/Math.PI;
  const d=(p+q-a)/2,n2=k/a,D=n2-d*d,omega=Math.sqrt(Math.abs(D));
  const A=n2/(a*a-2*d*a+n2),B=1-A,H=d*B+a*A;
  function sample(t){
    let e;
    if(omega<1e-6)e=Math.exp(-d*t)*(B+H*t);
    else if(D>0)e=Math.exp(-d*t)*(B*Math.cos(omega*t)+H/omega*Math.sin(omega*t));
    else e=.5*((B+H/omega)*Math.exp((-d+omega)*t)+(B-H/omega)*Math.exp((-d-omega)*t));
    return 1-A*Math.exp(-a*t)-e;
  }
  const stop=Math.min(1.6,Math.max(.24,3.5*tau/Math.sqrt(n2)),d<0?Math.log(3)/(-d):Infinity);
  const samples=Array.from({length:641},(_,j)=>sample(j*stop/640));
  const lo=Math.min(0,Math.floor(Math.min(...samples)*2)/2),hi=Math.max(1.5,Math.ceil(Math.max(...samples)*2)/2);
  return {p,q,w,margin,crossover:wc/tau,pole:q/tau,d,sample,stop,lo,hi};
}
circuitLab({
  title:'Buffer Stability',
  params:[['gbw','Gain bandwidth','MHz',5,2,25,.1,1],['c','Load C','pF',20,10,1500,5]],
  solve:follower,duration:()=>2.38,replayOnChange:true,
  actions:[['Light load',()=>({gbw:5,c:20})],['Ringing',()=>({gbw:5,c:500})],['Unstable',()=>({gbw:20,c:500})]],
  read:(p,m,u)=>[['Phase margin',labNumber(m.margin,1)+'°'],['Crossover',labNumber(m.crossover)+' MHz'],
    ['Load pole',labNumber(m.pole)+' MHz'],['Output',labNumber(10*m.sample(u*m.stop))+' mV']],
  plot:(p,m,u)=>({title:'Step (mV)',keys:['Output','Input'],x:[-.05*m.stop*1000,m.stop*1000],
    xt:[0,.25,.5,.75,1].map(f=>f*m.stop*1000),y:[m.lo*10,m.hi*10],xlabel:'Time (ns)',
    fraction:ns=>Math.max(0,ns/(m.stop*1000)),cursor:u*m.stop*1000,extra:[-.00001,0],sample:ns=>ns<0?[0,0]:[10*m.sample(ns*.001),10]}),
  home:{az:-.21,el:.62,zoom:1.105,focusY:.84},
  scene(g){
    const {triangle,lead,socket,rod,box,ball,hoop,nickel,gold,copper,light,glass,rubber}=g;
    const y=1.17,amp=triangle([-.85,y,0],3.25,3.62);
    const plus=amp.plus[2],minus=amp.minus[2],source=socket(-4.92,y,plus),output=socket(4.8,y);
    lead([source,amp.plus],.071,gold);
    lead([amp.output,output],.072,copper);
    const branch=[1.98,y,0];
    ball(branch,.122,gold);
    lead([branch,[1.98,y,2.14],[-3.39,y,2.14],[-3.39,y,minus],amp.minus],.068,nickel);
    const cx=3.47;ball([cx,y,0],.126,gold);
    rod([cx,y,0],[cx,.84,0],.065,copper);
    rod([cx,.84,0],[cx,.755,0],.498,gold);
    rod([cx,.755,0],[cx,.50,0],.456,glass(0x58bdff,.55));
    rod([cx,.50,0],[cx,.414,0],.498,gold);
    rod([cx,.414,0],[cx,.21,0],.065,nickel);
    for(let j=0;j<3;j++)box([cx,.2-j*.078,0],[.72-j*.19,.034,.42],nickel);
    // Voltage probes measure deviations about the same DC operating point.
    function probe(x,z,color){
      const mat=light(color);
      rod([x,y+.11,z],[x,y+1.86,z],.022,rubber);
      const stem=rod([x,y+.11,z],[x,y+1.11,z],.038,mat),point=ball([x,y,z],.107,mat);
      const ring=hoop([x,y,z],.148,.027,mat,'y');
      return (v,m)=>{
        const base=y+.14-(m.lo*1.72)/(m.hi-m.lo),h=v*1.72/(m.hi-m.lo);
        ring.position.y=base;stem.position.y=base+h/2;stem.scale.y=Math.abs(h);
        point.position.y=base+h;return point.position.toArray();
      };
    }
    const vi=probe(-4.92,plus,0xffbd76),vo=probe(4.8,0,0x72c4ff),fb=probe(-3.39,minus,0x72c4ff);
    return (p,m,u,tag)=>{
      const v=m.sample(u*m.stop);
      tag('IN   10 mV',vi(1,m),'#ffca92',-18);
      tag('OUT   '+labNumber(10*v,1)+' mV',vo(v,m),'#88d2ff',-18);
      fb(v,m);
      tag('Feedback   '+labNumber(10*v,1)+' mV',[-.66,y,2.21],'#a5d7ff',21);
      tag('Load   '+p.c+' pF',[cx,.35,.42],'#ffda91',17);
      tag('A',[-1.25,y+.38,0]);
    };
  }
});
