'use strict';
let lab;
function wavePanel(api){
  lab=experimentInputs(api,{wave:'right',time:0,px:0,showE:true,showB:true,fog:false},(k,s,a)=>{
    if(k==='time')a.setPlaying(false);
  });
  return lab;
}
function buildWave(api){
  const {T}=api,layer='fields',box=fieldWindowBounds([6.1,3.4,3.4]);
  fieldWindowFrame(api,{layer,windowBox:box,axisSize:.88});
  const {arrow,place,flat,label}=experimentMarks(api,layer);
  const axis=place(new T.CylinderGeometry(.009,.009,12.2,10),flat(0x8b919b));
  axis.rotation.z=Math.PI/2;
  const handle=place(new T.TorusGeometry(.135,.025,10,50),flat(0xffffff));
  const mark=label('#eeeef4',13);
  const columns=Array.from({length:33},(_,i)=>({x:(i-16)*.375,e:arrow(0xffc45d,.016),b:arrow(0x47e5c6,.016)}));
  const probeE=arrow(0xffe3a3,.038),probeB=arrow(0x98ffe4,.038);
  const trace=color=>fieldLineLayer(api,{layer,color,width:2.75,order:3,capacity:280});
  const eTrace=trace([1,.78,.40]),bTrace=trace([.32,1,.85]);
  const volume=electricFieldVolume(api,{layer,windowBox:box,cutoff:38,magneticCutoff:38/299792458,octaves:11,resolution:32});
  return {
    advance(dt){lab.s.time=(lab.s.time+dt*10)%40;lab.show.time(lab.s.time);},
    present(camera){
      camera.updateMatrixWorld();
      const s=lab.s,at=x=>vacuumWave(x,s.time,s.wave),c=299792458;
      const size=2.46/300;
      const v=at(s.px);
      const key=s.time+'/'+s.wave;
      volume(camera,{visible:s.fog,key,span:6.1,electric:s.showE,magnetic:s.showB,
        sample:x=>({x:0,y:at(x).E,z:0}),sampleB:x=>({x:0,y:0,z:at(x).B})});
      for(const [electric,path] of [[true,eTrace],[false,bTrace]]){
        path({key,visible:electric?s.showE:s.showB,draw:pen=>{
          for(let i=0;i<=240;i++){
            const x=i*.05-6,w=at(x),z=electric?0:w.B*c*size,y=electric?w.E*size:0;
            const a=at(x-.001),b=at(x+.001);
            pen.point(x,y,z,.002,electric?(b.E-a.E)*size:0,electric?0:(b.B-a.B)*c*size,.96);
          }
        }});
      }
      for(const {x,e,b} of columns){
        const w=at(x),skip=Math.abs(x-s.px)<.13;
        e(x,0,0,0,!skip&&s.showE?w.E*size:0,0);
        b(x,0,0,0,0,!skip&&s.showB?w.B*c*size:0);
      }
      handle.position.x=s.px;handle.quaternion.copy(camera.quaternion);
      probeE(s.px,0,0,0,s.showE?v.E*size:0,0);
      probeB(s.px,0,0,0,0,s.showB?v.B*c*size:0);
      mark(camera,s.px,-3.39,0,'X   '+signedReading(s.px)+' mm',15);
      lab.put('ey',signedReading(v.E,1)+' V/m');
      lab.put('bz',signedReading(v.B*1e6,3)+' µT');
    }
  };
}
createViewer({title:'How Electric and Magnetic Fields Evolve Together',subtitle:'',animation:true,orbitOnly:true,cut:0,
  width:13.3,depth:7,base:-3.75,top:3.75,gridStep:1,baseLayer:'fields',
  layers:[['fields','Fields','#f4c47d']],home:{az:.53,el:.30,lens:.58,zoom:1.12},
  controls:wavePanel,build:buildWave});
