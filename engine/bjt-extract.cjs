'use strict';
// Convert a Spectre PSF ASCII sweep and the Virtuoso contact boxes to the
// self-contained local data used in the viewer. No model cards are required.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const [root,kind]=process.argv.slice(2);
if(!['npn','pnp'].includes(kind))throw Error('Supply the input folder and npn or pnp');
if(!root)throw Error('Supply a PSF ASCII sweep directory and layout.sexp');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const dir=path.join(__dirname,'../models',kind,'local');
fs.mkdirSync(dir,{recursive:true});
function records(f){
  return read(kind+'.raw/'+f).split('\nVALUE\n')[1].split('\nEND')[0].trim().split('\n')
    .map(r=>{const [,key,v]=r.match(/^"([^"]+)"\s+(\S+)/);assert(Number.isFinite(+v));return [key,+v];});
}
function scan(name,type){
  const vce=records(name+'_'+type+'.sweep').map(([k,v])=>{assert.equal(k,'vc');return v;});
  const out=[];
  vce.forEach((vc,i)=>{
    let row;
    for(const [key,v] of records(name+'-'+String(i).padStart(3,'0')+'_'+type+'.dc')){
      if(key==='vb'){row={vc};out.push(row);}
      row[key]=v;
    }
  });
  for(const row of out){
    const slack=1e-16+1e-5*Math.max(Math.abs(row['Q0:ic']),Math.abs(row['Q0:ib']));
    assert(Math.abs(row['Q0:ic']+row['VC:p'])<slack);
    assert(Math.abs(row['Q0:ib']+row['VB:p'])<slack);
    assert(Math.abs(row['Q0:ic']+row['Q0:ib']-row['VE:p'])<slack);
  }
  return {vce,out};
}
const {vce,out}=scan('family','transfer');
assert.equal(vce.length,191);assert.equal(out.length,321*vce.length);
out.forEach((row,i)=>assert(Math.abs(row.vb-((i%321)-160)/200)<1e-9));
// Read the original Virtuoso bounding boxes and vertices independently
// from the renderer. Keep polygons in layout X/Y for the geometry tests.
function readLayout(source){
  const tokens=source.match(/"[^"]*"|\(|\)|[^()\s]+/g);
  let i=0;
  function readOne(){
    const token=tokens[i++];
    if(token==='('){
      const items=[];
      while(i<tokens.length&&tokens[i]!==')')items.push(readOne());
      assert.equal(tokens[i++],')');
      return items;
    }
    if(token==='nil')return null;
    if(token.startsWith('"'))return JSON.parse(token);
    assert(Number.isFinite(+token));return +token;
  }
  const result=readOne();
  assert.equal(i,tokens.length);
  return result;
}
const polarity=kind==='pnp'?-1:1,half=polarity<0?9.5:10;
const layout=readLayout(read('layout.sexp'));
const [bounds,masks,boxes]=polarity>0?layout:[layout[0][0],layout[0][3],layout[1]];
assert.deepEqual(bounds,[[0,0],[2*half,2*half]]);
function centers(cuts,d){
  return cuts.map(([[a,b],[c,h]])=>{
    assert(Math.abs(c-a-d)<1e-8 && Math.abs(h-b-d)<1e-8);
    return [+((a+c)/2-half).toFixed(5),+(half-(b+h)/2).toFixed(5)];
  });
}
const contacts=centers(boxes,.22);
assert.equal(contacts.length,polarity<0?81:237);
const keep=x=>Number(x.toPrecision(9));
const table={contacts};
if(polarity<0)table.via12=centers(masks.filter(shape=>shape[0]==='VIA12').map(shape=>shape[2]),.26);
Object.assign(table,{vce:vce.map(keep),offset:160,polarity,
   ic:out.map(r=>keep(r['Q0:ic'])),ib:out.map(r=>keep(r['Q0:ib']))});
const check=scan('checks','between').out.map(r=>[keep(polarity*(r.vb+Math.min(r.vc,0))),
  keep(polarity*r.vc),r['Q0:ic'],r['Q0:ib'],r['VE:p']]);
for(const [name,data] of Object.entries({'signed':table,'signed-check':check,'signed-masks':masks})){
  fs.writeFileSync(path.join(dir,name+'.json'),JSON.stringify(data)+'\n');
}
console.log(out.length+' DC points, '+check.length+' off-grid checks, '+contacts.length+' contacts');
