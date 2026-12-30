'use strict';
function pnpRegion(x,h,z=0){
  const r=Math.max(Math.abs(x),Math.abs(z));
  if(r>9.5||h<0||h>7.64)return 'outside';
  if(h<.92){
    if(r<=2.5)return 'emitter';
    if(r>=3.5&&r<=4.5)return 'baseTap';
    if(r>=6.5&&r<=8.5)return 'collectorTap';
    if(h<.35)return 'sti';
  }
  return r<5.5&&h<3.14?'base':'collector';
}
function pnpTransport(table){
  const measure=bjtDC(table);
  let bias,time=0,tag=null,hold=0,last='';
  function setBias(be,ce){return bias=bjtBias(measure,be,ce,-1);}
  setBias(-.75,-1);
  const {atoms,bonds}=diamondLattice({pitch:.238,ix:[-39,39],iy:[-31,0],iz:[-39,40],
    offset:[0,-.135,-.135],inside:a=>!['sti','outside'].includes(pnpRegion(a.x,-a.y,a.z))});
  const paths=bondRoutes(bonds),lanes=[],ions=new Map();
  const region=b=>pnpRegion(b.x,-b.y,b.z);
  for(const a of atoms){
    if(a.links.length<4)continue;
    const kind=region(a),pitch=kind==='base'?2.38:kind==='collector'?3.21:1.01;
    const coords=[a.x,a.y,a.z],cell=coords.map(v=>Math.floor(v/pitch));
    const d=coords.reduce((n,v,i)=>n+(v-(cell[i]+.5)*pitch)**2,0),key=kind+cell.join('/');
    if(!ions.has(key)||d<ions.get(key).d)ions.set(key,{a,kind,d});
  }
  for(const {a,kind} of ions.values())a.dopant=kind.startsWith('base')?'P':'B';
  // Series of disjoint paths, left and right. Separate loss paths end
  // in the base and meet an electron arriving from a real N+ contact.
  for(const s of [-1,1]){
    for(const z of [-1.5,-.5,.5,1.5]){
      const start=s*(Math.abs(z)===1.5?.5:1.5);
      const path=paths.path([[start,-.18,z],[start,-1.12,z],[s*1.04,-2.7,z],
        [s*1.85,-4.17,z],[s*4.8,-4.85,z],[s*6.6,-3.7,z],[s*7.5,-1.65,z],[s*7.5,-.20,z]]);
      lanes.push({path,reverse:path.slice().reverse(),offset:lanes.length/8,kind:'through'});
    }
    for(const [kind,x,z] of [['base',.5,-.5],['base',.5,.5],['collector',7.5,-2.5]]){
      const from=kind==='base'?x:7.5,goal=kind==='base'?1.77:4.85;
      const path=paths.path([[s*from,-.25,z],[s*from,-1.25,z],[s*goal,-2.02,z]]);
      const contact=[s*4,0,Math.round(z)];
      lanes.push({kind,path,contact,phase:lanes.length*.37});
    }
  }
  // Generation at the reverse-biased well floor leaves a hole in the
  // substrate. Its partner exits by the N+ base contact.
  const genRoute=paths.path([[-3.96,-3.15,-.49],[-5.7,-4.55,-.48],[-7.54,-2.68,-.52],[-7.50,-.22,-.5]]);
  let generated=-.52;
  const bath=[];
  let seed=738;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  for(const [kind,n] of [['emitter',34],['collector',159],['collectorTap',45]]){
    const pool=bonds.filter(b=>region(b)===kind&&!paths.used.has(b)&&
      (kind!=='collector'||Math.max(Math.abs(b.x),Math.abs(b.z))>6.3||b.y< -4.4));
    for(let i=0;i<n;i++){
      const b=pool[Math.floor((i+rand())*pool.length/n)];
      const e=b.nb.find(({to})=>region(to)===kind&&!paths.used.has(to));
      if(!e||paths.used.has(b))continue;
      paths.used.add(b);paths.used.add(e.to);
      bath.push({path:[b,e.to],offset:rand()*6.28,speed:1.45+rand()*2.9});
    }
  }
  const gas=thermalEnsemble({count:54,bounds:[4.72,.44,4.72],sigma:1.5,correlation:.08,seed:7399,energy:()=>0,force:()=>0});
  const packets=[],electrons=[],waves=[];
  function frame(){
    paths.clear();packets.length=0;electrons.length=0;waves.length=0;
    for(const b of bath){
      const progress=npnClip(.5+1.95*Math.cos(b.offset+time*b.speed));
      paths.vacancy(b.path,progress);
    }
    if(generated>=0){
      const start=genRoute[0].slots[0];
      if(generated<.29)waves.push({heat:false,t:generated*2.95,origin:start});
      if(generated>=.14){
        const u=(generated-.14)/1.41;
        paths.vacancy(genRoute,u);
        if(u<.72)electrons.push(chargeCurve([[start.x,start.y,start.z],[-4.3,-1.96,-.69],[-4,0,-1]],u/.72));
      }
    }
    for(const l of lanes){
      if(l.kind==='through'){
        for(const p of l.stream){
          if(p.f>=1)continue;
          const h=paths.vacancy(p.reverse?l.reverse:l.path,p.f,p===tag);
          if(h){p.h=h;packets.push(p);}
        }
        continue;
      }
      if(!l.active)continue;
      const t=l.elapsed/.86;
      if(t<1.13){
        const h=paths.vacancy(l.path,t);
        if(t>.25&&h){
          const end=l.path.at(-1),side=l.path.at(-2).nb.find(e=>e.to===end).side;
          const e=end.slots[side];
          electrons.push(t>=1?e:chargeCurve([l.contact,[l.contact[0],-1.45,l.contact[2]],[e.x,e.y,e.z]],(t-.25)/.75));
          l.meet=e;
        }
      }else if(l.meet)waves.push({origin:l.meet,t:(t-1.13)*3,heat:true});
    }
  }
  for(const l of lanes){
    if(l.kind==='through'){
      l.stream=[{f:l.offset%1,reverse:false}];l.wait=(1-l.offset%1)*.85;
    }else{l.elapsed=0;l.active=false;l.wait=l.phase%1;}
  }
  function advance(dt){
    hold-=dt;time+=dt;gas.advance(dt);
    if(generated>=0||bias.bc>.03)generated+=dt;
    if(generated>=1.55)generated=-1.37;
    for(const l of lanes){
      if(l.kind==='through'){
        for(const p of l.stream){
          // Let existing vacancies drift back along the same bonds when
          // a new bias strongly favors injection from the opposite end.
          if((p.reverse?bias.plus:bias.minus)>.12&&(p.reverse?bias.minus:bias.plus)<.012){
            p.f=1-p.f;p.reverse=!p.reverse;
          }
          p.f+=dt/1.87;
          if(p.f>=1&&tag===p){last=p.reverse?'Emitter contact':'Collector contact';hold=.42;tag=null;}
        }
        l.stream=l.stream.filter(p=>p.f<1);
        const drive=bias.plus+bias.minus;
        if(drive>0&&(l.wait-=dt*drive)<=0){
          const reverse=rand()*drive<bias.minus;
          // Keep simultaneous vacancies on a chain separated.
          if(l.stream.every(p=>p.reverse===reverse&&p.f>.23)){
            l.stream.push({f:0,reverse});l.wait=.69+.16*rand();
          }
        }
      }else if(l.active){
        l.elapsed+=dt;if(l.elapsed>=1.27){l.active=false;l.wait=.53+.37*rand();}
      }else if((l.wait-=dt*(l.kind==='base'?bias.replenish:bias.back))<=0){
        l.active=true;l.elapsed=0;l.meet=null;
      }
    }
    frame();
  }
  function available(plane){return packets.filter(p=>p.h.b.z<=plane).sort((a,b)=>a.f-b.f);}
  function track(plane=Infinity){
    const candidates=available(plane);
    tag=candidates.find(p=>p.h.b.z<plane-.6)||candidates[0]||null;
    return !!tag;
  }
  function status(){
    if(!tag)return hold>0?last:'';
    const b=tag.h.b;
    if(region(b)==='emitter')return tag.reverse?'Emitter collection':'Emitter injection';
    if(region(b)==='base')return 'Diffusion in the N-well';
    if(region(b)==='collectorTap')return tag.reverse?'Collector injection':'Collector contact';
    return 'P-type substrate';
  }
  function draw(gfx,camera,state,active){
    gfx.begin(camera,state,active,waves);
    for(const h of paths.holes)gfx.showHole(h,h.mark);
    const pos=gas.display;
    for(let i=0;i<pos.length;i+=3)gfx.mobile({x:pos[i],y:pos[i+1]-2.04,z:pos[i+2]});
    for(const e of electrons)gfx.mobile(e);
    gfx.end();
  }
  frame();
  return {measure,setBias,get bias(){return bias;},atoms,bonds,holes:paths.holes,lanes,packets,advance,draw,track,
    canTrack:z=>available(z).length>0,status,untrack(){tag=null;hold=0;},waves,electrons};
}
