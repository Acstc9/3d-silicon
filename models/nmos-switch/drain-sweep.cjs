'use strict';
// Generate the plot in advance. The 3D model still solves the selected bias live.
// Run from a source checkout with Node.js 24. No PDK or simulator input is used.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {Worker,isMainThread,parentPort,workerData}=require('node:worker_threads');
const {availableParallelism}=require('node:os');
const bounds={firstGateCV:55,lastGateCV:100,lastDrainCV:80,bodyV:0};
const {firstGateCV:first,lastGateCV:last,lastDrainCV:stop}=bounds;
function generate({index,count}){
  const read=f=>fs.readFileSync(path.resolve(__dirname,f),'utf8');
  const {mosTransport,switchingDevice,nmosCurrent}=vm.compileFunction([
    read('../../engine/thermal.js'),...require('./modules.json').map(k=>read('../../engine/'+k+'.js')),
    read('motion.js'),'return {mosTransport,switchingDevice,nmosCurrent}'
  ].join('\n;\n'))();
  const {section:s}=mosTransport(switchingDevice);
  for(let g=first+index;g<=last;g+=count){
    s.restart();
    const values=[];
    for(let d=0;d<=stop;d++){
      const {flux,residual}=s.solve(g/100,d/100,bounds.bodyV);
      const ua=nmosCurrent(s,switchingDevice.W)*1e6;
      if(!Number.isFinite(ua)||ua<0||!(residual<3e-7))throw Error('Invalid point '+[g,d]);
      for(let j=0;j<flux.profile.length;j++)
        if(d&&Math.abs(s.grid[j])<.73&&Math.abs(flux.profile[j]/flux.total-1)>1e-6)
          throw Error('Nonconserved current '+[g,d,j]);
      values.push(+ua.toPrecision(7));
    }
    parentPort.postMessage({gate:g,values});
  }
}
if(!isMainThread)generate(workerData);
else{
  const rows=[],count=Math.min(4,availableParallelism());
  Promise.all(Array.from({length:count},(_,index)=>new Promise((resolve,reject)=>{
    const w=new Worker(__filename,{workerData:{index,count}});
    w.on('message',({gate,values})=>{rows[gate-first]=values;});
    w.on('error',reject);
    w.on('exit',code=>code?reject(Error('Worker exit '+code)):resolve());
  }))).then(()=>{
    if(rows.filter(r=>r.length===stop+1).length!==last-first+1)throw Error('Incomplete sweep');
    const out=JSON.stringify(bounds).slice(0,-1)+',\n"microamps":[\n'+rows.map(r=>JSON.stringify(r)).join(',\n')+'\n]}\n';
    fs.writeFileSync(path.join(__dirname,'device.json'),out);
    console.log('Computed '+rows.length*(stop+1)+' DC points.');
  }).catch(e=>{console.error(e);process.exitCode=1;});
}
