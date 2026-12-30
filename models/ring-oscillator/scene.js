'use strict';
function delayedRing({n,td}){
  if(!Number.isInteger(n)||n<3||n%2===0||!(td>0))throw RangeError('Odd ring required');
  const period=2*n*td;
  function high(j,ps){
    const t=((ps-j*td)%period+period)%period;
    return (t<period/2)!==Boolean(j%2);
  }
  return {period,ghz:1000/period,high};
}
circuitLab({
  title:'Ring Oscillator',
  params:[['n','Inverters','',5,3,9,2,0,false,[3,5,7,9]],['td','Stage delay','ps',100,20,200,5]],
  solve:delayedRing,duration:(p,m)=>m.period/480,
  actions:[['Restart',()=>null]],replayOnChange:true,
  read:(p,m,u)=>[['Frequency',labNumber(m.ghz,3)+' GHz'],['Period',m.period+' ps'],
    ['One lap',m.period/2+' ps'],['Next edge','Y'+((Math.floor(u*2*p.n)+1)%p.n+1)]],
  plot:(p,m,u)=>({
    title:'Output (V)',keys:['Y1','Y2'],x:[0,m.period],y:[-.10,1.10],yt:[0,.5,1],
    xlabel:'Time (ps)',cursor:u*m.period,extra:[p.td,m.period/2,m.period/2+p.td,m.period].flatMap(t=>[t-1e-5,t]),
    sample:t=>[+m.high(0,t),+m.high(1,t)]
  }),
  home:{az:.035,el:.672,zoom:1.065,focusY:.58},
  scene(g){
    const {T,vec,make,triangle,ball,rod,light,nickel,rubber}=g;
    let active=null;
    const y=1.04,R=3.39;
    const dot=ball([0,0,0],.118,light(0xffedb2));
    const sets=new Map();
    function build(n){
      const all=g.api.groups.parts.children,start=all.length;
      const delta=2*Math.PI/n,L=n<7?1.77:n===7?1.46:1.13;
      const stages=Array.from({length:n},(_,j)=>{
        const a=Math.PI/2+j*delta,x=R*Math.cos(a),z=R*Math.sin(a);
        rod([x,.02,z],[x,y-.18,z],.21,rubber);
        rod([x,.02,z],[x,.10,z],.39,nickel);
        const a1=triangle([x,y,z],L,L*.96,-a-Math.PI/2,true);
        const mat=light(0x83ccff);ball(a1.pt(-.095,0,.326),.097,mat);
        return {...a1,mat,a};
      });
      for(let j=0;j<n;j++){
        const s=stages[j],b=stages[(j+1)%n],a=vec(s.output),e=vec(b.input);
        const distance=a.distanceTo(e)*.42;
        const tangent=t=>new T.Vector3(-Math.sin(t),0,Math.cos(t)).multiplyScalar(distance);
        const line=new T.CubicBezierCurve3(a,a.clone().add(tangent(s.a)),e.clone().sub(tangent(b.a)),e);
        make(new T.TubeGeometry(line,54,.078,14,false),s.mat,[0,0,0]);
        s.path=line;
      }
      return {stages,objs:all.slice(start)};
    }
    return (p,m,u,tag)=>{
      if(active!==p.n){
        if(!sets.has(p.n))sets.set(p.n,build(p.n));
        for(const [k,{objs}] of sets)for(const o of objs)o.visible=k===p.n;
        active=p.n;
      }
      const rows=sets.get(p.n).stages,phase=u*2*p.n,ps=m.period*u;
      for(const [j,b] of rows.entries()){
        const on=m.high(j,ps),col=j===1?0xffbd76:0x72c4ff;
        b.mat.color.set(on?col:0x49505e);
        const anchor=vec(b.pt(0,0,.45));
        tag('Y'+(j+1)+'   '+(+on)+' V',anchor.toArray(),j===1?'#ffc078':on?'#97d6ff':'#c8cbd0',-13);
      }
      const last=Math.floor(phase)%p.n;
      dot.position.copy(rows[last].path.getPointAt(phase%1));
      tag(labNumber(m.ghz,3)+' GHz',[0,.6,0],'#ffe4ae');
    };
  }
});
