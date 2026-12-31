'use strict';
let lab,dcDistance=0;
function configureCurrent(api){
  lab=experimentInputs(api,{mode:'dc',bias:1,amp:1,khz:100,phase:0,radial:.6},(k,s)=>{
    const ac=s.mode==='ac';
    for(const id of ['dcBlock','atDC'])document.getElementById(id).hidden=ac;
    for(const id of ['acBlock','atAC','jPeak'])document.getElementById(id).hidden=!ac;
    if(k==='reset')dcDistance=0;
    if(k==='mode'){s.phase=0;dcDistance=0;}
  });
  return lab;
}
function buildCurrent(api){
  const {T}=api,layer='parts',marks=experimentMarks(api,layer);
  const optics=openCopperWire(api,{length:12,radius:.6,y:0,layer,faces:[-1,1]});
  const silver=api.paint('end-contact',0xefdfc6,.86,.13,1.07,.67,.04);
  for(const sign of [-1,1]){
    const m=marks.place(new T.CylinderGeometry(.635,.635,.17,96),silver,sign*6.06,0,0);
    m.rotation.z=Math.PI/2;
    const rim=marks.place(new T.TorusGeometry(.568,.032,12,80),api.materials.plug,sign*5.965,0,0);
    rim.rotation.y=Math.PI/2;
  }
  const carrierAPI={...api,add:(_,mesh,x,y,z)=>{
    optics(mesh);mesh.userData.passThrough=true;return api.add(layer,mesh,x,y,z);}};
  const points=[];
  for(let b=0;b<5;b++){
    const n=3*(2*b+1),r=(b+.5)*.12;
    for(let j=0;j<n;j++){
      const a=Math.PI*2*(j+(b%2)*.5)/n;
      for(let k=0;k<5;k++)points.push({r,y:r*Math.cos(a),z:r*Math.sin(a),x:2.4*(k+(j%5)*.2+b*.07)});
    }
  }
  const cloud=carrierRenderer(carrierAPI,{atoms:[],bonds:[],holes:[]},{radius:.052,capacity:points.length,extent:[6.2,1,1]});
  const pos=new T.Vector3(),currentArrow=marks.arrow(0xffd280,.044),driftArrow=marks.arrow(0x72baff,.035);
  const flow=marks.label('#ffdc9b'),motion=marks.label('#8dc6ff'),caption=marks.label('#efd9b4',13);
  const tex=api.texture(512,512,()=>{}),c=tex.image.getContext('2d');
  const dial=api.add(layer,new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,depthWrite:false,toneMapped:false})),8.86,0,0);
  dial.scale.setScalar(4.47);
  let hz,solution,profile,lastKey;
  function drawSection(s,amp){
    const cacheKey=[hz,amp,s.radial].join('/');
    if(lastKey===cacheKey)return;
    lastKey=cacheKey;
    c.clearRect(0,0,512,512);
    const g=c.createRadialGradient(256,256,0,256,256,224);
    for(let k=0;k<profile.length;k++){
      const j=profile[k],power=Math.abs(amp)*Math.hypot(j.re,j.im)*1e-6;
      const l=1-Math.exp(-power*.66);
      const rgb=[19+236*l,24+182*l*l,34+46*l*l*l];
      g.addColorStop(k/(profile.length-1),'rgb('+rgb.map(Math.round).join(',')+')');
    }
    function circle(r,w,color){
      c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.arc(256,256,r,0,2*Math.PI);c.stroke();
    }
    c.fillStyle=g;c.beginPath();c.arc(256,256,224,0,2*Math.PI);c.fill();
    circle(226,5,'#bb8056');circle(230,1,'#ffc39a');
    const r=s.radial/.6*224;
    if(r>9){c.setLineDash([6,6]);circle(r,2.2,'#fff8');c.setLineDash([]);}
    c.lineWidth=2;c.strokeStyle='#ffffff82';c.beginPath();c.moveTo(256,256);c.lineTo(480,256);c.stroke();
    c.save();c.translate(r,0);circle(10,8,'#16181b');circle(10,4,'white');c.restore();
    tex.needsUpdate=true;
  }
  return {
    advance(dt){
      const s=lab.s;
      if(s.mode==='dc')dcDistance=(dcDistance-dt*3.3*s.bias)%12;
      else {s.phase=(s.phase+dt*180)%360;lab.show.phase(s.phase);}
    },
    present(camera,state,view,active){
      camera.updateMatrixWorld();
      const s=lab.s,ac=s.mode==='ac',newHz=ac?s.khz*1000:0;
      if(newHz!==hz){
        hz=newHz;solution=roundCurrentProfile(radiusCu,hz);
        for(const p of points)p.j=solution.perAmpere(p.r*.001);
        profile=Array.from({length:161},(_,i)=>solution.perAmpere(radiusCu*(i/160)));
      }
      const j=solution.perAmpere(s.radial/1000),now=currentAt(j,s);
      cloud.begin(camera,state,active);
      for(const p of points){
        const x=((p.x+electronOffset(p.j,s,dcDistance))%12+12)%12-6;
        cloud.mobile(pos.set(x,p.y,p.z),1);
      }
      cloud.end();
      drawSection(s,ac?s.amp:s.bias);
      caption(camera,8.86,2.13,0,ac?'Peak |J|':'Current density',-8);
      const dx=now.current*1.85;
      currentArrow(-dx/2,1.29,0,dx,0,0);
      flow(camera,0,1.29,0,'I   '+signedReading(now.current)+' A',-18);
      const dv=1.8*Math.tanh(now.drift*1.5e4);
      driftArrow(-dv/2,-1.3,0,dv,0,0);
      motion(camera,0,-1.3,0,'Electron drift',18);
      lab.put('instant',signedReading(now.current)+' A');
      lab.put('drop',signedReading(now.drop*1e3,3)+' mV');
      lab.put('delta',ac?(solution.delta*1e6).toFixed(1)+' µm':'—');
      lab.put('density',signedReading(now.density*1e-6,3)+' A/mm²');
      lab.put('peak',(now.peak*1e-6).toFixed(3)+' A/mm²');
      lab.put('drift',signedReading(now.drift*1e3,4)+' mm/s');
    }
  };
}
createViewer({title:'Visualizing Current',subtitle:'',animation:true,orbitOnly:true,cut:0,
  width:18.45,depth:4.3,base:-2.5,top:2.8,gridStep:.6,baseLayer:'parts',
  layers:[['parts','Copper','#f6a167']],home:{az:.24,el:.29,lens:.62,zoom:1.16,focusX:2.30},
  controls:configureCurrent,build:buildCurrent});
