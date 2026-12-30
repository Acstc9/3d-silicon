'use strict';
// Both currents point into the device. Drain and source are at AC ground.
// With a 1 mV peak gate signal, mS × mV gives µA.
function shortedMOS({gm,gs,gd,f}){
  const ft=gm*1e3/(2*Math.PI*Math.sqrt(gs*gs+2*gs*gd));
  function sample(ghz){
    const w=2*Math.PI*ghz/1000,ig=w*(gs+gd),feed=w*gd;
    const id=Math.hypot(gm,feed),gain=id/ig;
    return {ig,id,gain,db:20*Math.log10(gain),feed};
  }
  return {ft,sample,...sample(f)};
}
circuitLab({
  title:'MOSFET Transit Frequency',
  params:[['f','Frequency','GHz',5,.1,1000,.01,2,true],['gm','gₘ','mS',10,1,20,.5,1],
    ['gs','Cgs','fF',80,20,300,5],['gd','Cgd','fF',20,5,100,5]],
  solve:shortedMOS,sweep:'f',duration:()=>1.2,
  actions:[['½ fT',(p,m)=>({f:m.ft/2})],['At fT',(p,m)=>({f:m.ft})],['2 fT',(p,m)=>({f:m.ft*2})]],
  views:['Current gain','Amplitudes'],
  read:(p,m)=>[['fT',labNumber(m.ft)+' GHz'],['|Iᴅ / Iɢ|',labNumber(m.gain,3)],
    ['Gate',labNumber(m.ig)+' µA'],['Drain',labNumber(m.id)+' µA']],
  plot:(p,m,u,k)=>({
    title:k?'Peak (µA)':'Gain (dB)',keys:k?['Gate','Drain']:['|h₂₁|'],
    x:[.1,1000,true],y:k?[.01,1e4,true]:[-40,80],yt:k?[.01,.1,1,10,100,1000,10000]:[-40,-20,0,20,40,60,80],
    ref:m.ft,cursor:p.f,xlabel:'Frequency (GHz)',
    sample:f=>{const s=m.sample(f);return k?[s.ig,s.id]:[s.db];}
  }),
  home:{az:.18,el:.315,zoom:1.13,focusY:.76},
  scene(g){
    const {bevel,box,rod,gold,glass,lead,current,socket,nickel,light}=g;
    const body=glass(0xa18aba,.52),oxide=glass(0x9fddff,.52);
    const metal=g.api.paint('metal1',0x49ccde,.71,.13,1.17);
    const poly=g.api.paint('poly',0x4163c6,.43,.14,.96);
    const active=g.api.paint('active',0xe85749,.45,.19,.91);
    bevel([0,.57,0],[5.67,1.10,2.58],body);
    for(const s of [-1,1]){
      bevel([s*1.78,.995,0],[1.44,.29,2.61],active,.023);
      bevel([s*2.67,1.01,0],[.34,.24,2.6],oxide,.025);
      for(let i=0;i<5;i++)for(const k of [-1,1]){
        const x=s*1.77+k*.28,z=(i-2)*.45;
        rod([x,1.14,z],[x,1.86,z],.108,gold,16);
      }
      bevel([s*1.78,1.91,0],[1.17,.25,2.31],metal);
    }
    box([0,1.148,0],[2.13,.06,2.57],oxide);bevel([0,1.32,-.13],[2.11,.27,2.92],poly,.034);
    for(const x of [-.43,0,.43])rod([x,1.45,-1.39],[x,2.09,-1.39],.116,gold);
    bevel([0,2.14,-1.28],[1.47,.21,.74],metal);
    const inversion=light(0x55cfff,.6);
    box([0,1.073,0],[2.12,.073,2.61],inversion);
    const gate=lead([socket(-4.72,1.62,-1.27),[-3.33,1.62,-1.27],[-3.33,2.56,-1.27],[0,2.56,-1.27],[0,2.19,-1.27]],.064,gold);
    const source=lead([[-1.78,2,.35],[-1.78,2.34,.35],[-3.8,2.34,.35],socket(-3.8,.8,.35)],.07,nickel);
    const drain=lead([socket(4.54,.8,.35),[4.54,2.34,.35],[1.78,2.34,.35],[1.78,2,.35]],.07,nickel);
    const ig=current(gate,8,0x72c4ff),id=current(drain,6,0xffbd76),is=current(source,5,0xaad9c4);
    for(const x of [-3.8,4.54])for(let i=0;i<3;i++)box([x,.45-.116*i,.35],[1.01-.25*i,.053,.58],nickel);
    return (p,m,u,tag)=>{
      const a=u*2*Math.PI,scale=Math.max(m.ig,m.id);
      const g=-m.ig*Math.sin(a),d=p.gm*Math.cos(a)+m.feed*Math.sin(a);
      ig(g/scale);id(d/scale);is((g+d)/scale);
      inversion.opacity=.65+.17*Math.cos(a);
      tag('G   '+labNumber(m.ig)+' µA',[-1.65,2.72,-1.32],'#95d5ff',-12);
      tag('D   '+labNumber(m.id)+' µA',[3.56,2.56,.35],'#ffcb90',-10);
      tag('S   AC ground',[-3.76,.40,.87],undefined,13);
      tag('AC short',[4.5,.40,.87],undefined,13);
      tag('NMOS',[0,.54,1.41]);
      tag('1 mV AC',[-4.72,1.92,-1.27],'#a8ddff',-14);
    };
  }
});
