'use strict';
// A 2 V Thevenin pulse with Rs = Z0 launches 1 V. The wave travels 20 cm/ns.
function pulseExperiment({z,r,len,open,probe}){
  const v=2e8,width=1.6e-9;
  const pulse=t=>t>0&&t<width?Math.sin(Math.PI*t/width)**2:0;
  const line=matchedSourceLine({z0:z,load:open?Infinity:r,length:len,speed:v},pulse);
  const end=2*line.td+width+.4e-9;
  return {...line,end,at:(x,u)=>line.sample(x,u*end),
    scope:ns=>line.sample(len*probe/100,ns*1e-9)};
}
circuitLab({
  title:'Transmission Lines & Matching',
  params:[['z','Line Z₀','Ω',50,20,120,1],['r','Load R','Ω',150,0,300,1],['len','Length','m',1,.5,2,.1,1],
    ['probe','Probe','%',70,0,100,1]],
  onChange(p,key){if(key==='r')p.open=false;},
  reflect(p,get){
    const v=get('v-r');
    if(p.open)v.value='∞';
    get('p-r').setAttribute('aria-valuetext',p.open?'Open circuit':p.r+' Ω');
  },
  solve:pulseExperiment,duration:(p,m)=>m.end/5e-9,
  actions:[['Match',p=>({r:p.z,open:false})],['Short',()=>({r:0,open:false})],['Open',()=>({open:true})]],
  views:['Voltage','Current'],
  read:(p,m,u)=>[['Reflection Γ',labNumber(m.gamma,3)],['Reflected',labNumber(m.gamma**2*100,1)+'%'],
    ['Delay',labNumber(1e9*m.td,1)+' ns'],['Time',labNumber(1e9*m.end*u,2)+' ns']],
  plot:(p,m,u,k)=>{
    const amp=k?2000/p.z:2;
    return {title:k?'Current (mA)':'Voltage (V)',keys:['Total','In','Back'],x:[0,m.end*1e9],y:[-amp/2,amp],
      yt:[-.5,0,.5,1].map(f=>amp*f),xlabel:'Time at probe (ns)',cursor:m.end*u*1e9,
      sample:t=>{const a=m.scope(t);return k?[1e3*a.i,1e3*a.inc/p.z,-1e3*a.ref/p.z]:[a.v,a.inc,a.ref];}};
  },
  home:{az:.16,el:.36,zoom:1.1},
  scene(g){
    const {socket,bevel,rod,box,copper,gold,ink,cream,nickel,rubber,light,wave,hoop,ball}=g;
    const y=1.23,x=4.84,d=1.06;
    const blue=light(0x72c4ff),orange=light(0xffbd76);
    for(const z of [-d,d]){
      rod(socket(-x,y,z),socket(x,y,z),.077,copper,40);
      for(let i=0;i<=10;i++)hoop([-x*.88+x*.176*i,y,z],.091,.015,nickel);
    }
    // A floating matched pulse source and the terminating load bridge the pair.
    bevel([-x,y,0],[.83,.61,1.9],rubber);
    bevel([-x,y+.311,0],[.73,.035,1.78],gold);
    bevel([-x,y+.344,0],[.65,.034,1.67],ink);
    g.lead([[-x,1.61,.67],[-x,1.61,.19],[-x+.2,1.61,.19],[-x+.2,1.61,-.2],[-x,1.61,-.2],[-x,1.61,-.65]],.023,orange,.018);
    const start=g.api.groups.parts.children.length;
    for(const s of [-1,1])rod([x,y,s*d],[x,y,s*.72],.071,nickel);
    rod([x,y,-.74],[x,y,.74],.305,cream,56);
    for(const [i,t] of [-.55,-.24,.08,.52].entries())
      rod([x,y,t-.046],[x,y,t+.046],.312,[rubber,copper,rubber,gold][i]);
    const termination=g.api.groups.parts.children.slice(start);
    const short=rod([x,y,-d],[x,y,d],.102,copper);
    const total=wave(150,0x72c4ff,.043),inc=wave(150,0xffbd76,.034),ref=wave(150,0x8be5bd,.034);
    const cursor=hoop([0,y,d],.183,.028,blue),probe=ball([0,y,d],.087,blue);
    const rows=Array.from({length:37},(_,j)=>{
      const k=j/38+1/38;
      const band=box([2*x*k-x,y,0],[.049,.044,d*1.92],light(0x72c4ff,.31));
      return [k,band];
    });
    return (p,m,u,tag,mode)=>{
      for(const o of termination)o.visible=!p.open&&p.r>0;
      short.visible=!p.open&&p.r===0;
      const pos=t=>x*(2*t-1);
      // Heights use one incident amplitude as one unit in either mode.
      const signal=t=>{
        const a=m.at(t*p.len,u);
        return mode?{inc:a.inc,ref:-a.ref,v:a.i*p.z}:a;
      };
      const at=(f,z,signal)=>[pos(f),y+.125+signal*.93,z];
      total(f=>at(f,d,signal(f).v));inc(f=>at(f,-d,signal(f).inc));
      ref(f=>at(f,0,signal(f).ref),Math.abs(m.gamma)>1e-8);
      for(const [k,b] of rows){
        const v=signal(k).v;b.material.color.set(v<0?0xf58f88:0x78cfff);
        b.material.opacity=Math.min(.85,Math.abs(v)*.6);
      }
      const t=p.probe/100,v=signal(t).v;cursor.position.x=pos(t);probe.position.set(...at(t,d,v));
      tag(mode?'I   '+labNumber(1e3*v/p.z)+' mA':'V   '+labNumber(v)+' V',at(t,d,v),'#9cdaff',-21);
      tag('Rₛ   '+p.z+' Ω',[-x,.52,0],'#ffca82',20);
      tag(p.open?'Open':p.r===0?'Short':'Load   '+p.r+' Ω',[x,.52,0],'#ffdfac',20);
      tag('Z₀   '+p.z+' Ω',[0,.48,d],undefined,14);
    };
  }
});
