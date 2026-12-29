'use strict';
// Convert a Spectre PSF ASCII sweep and the Virtuoso contact boxes to the
// self-contained local data used in the viewer. No model cards are required.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=process.argv[2];
if(!root)throw Error('Supply the folder containing waves/ and layout.sexp');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const dir=path.join(__dirname,'local');
fs.mkdirSync(dir,{recursive:true});
function records(f){
  return read('waves/'+f).split('\nVALUE\n')[1].split('\nEND')[0].trim().split('\n')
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
assert.equal(out.length,161*91);
out.forEach((row,i)=>assert(Math.abs(row.vb-(i%161)/200)<1e-9));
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
const [bounds,masks,boxes]=readLayout(read('layout.sexp'));
assert.deepEqual(bounds,[[0,0],[20,20]]);
assert.equal(masks.length,12);assert.equal(boxes.length,237);
fs.writeFileSync(path.join(dir,'masks.json'),JSON.stringify(masks)+'\n');
const contacts=boxes.map(([[a,b],[c,d]])=>{
  assert(Math.abs(c-a-.22)<1e-8 && Math.abs(d-b-.22)<1e-8);
  return [+((a+c)/2-10).toFixed(5),+(10-(b+d)/2).toFixed(5)];
});
const keep=x=>Number(x.toPrecision(9));
const table={vce:vce.map(keep),contacts,ic:out.map(r=>keep(r['Q0:ic'])),ib:out.map(r=>keep(r['Q0:ib']))};
fs.writeFileSync(path.join(dir,'device.json'),JSON.stringify(table)+'\n');
const check=scan('checks','between').out.map(r=>[r.vb,r.vc,r['Q0:ic'],r['Q0:ib'],r['VE:p']]);
assert.equal(check.length,56);
fs.writeFileSync(path.join(dir,'check.json'),JSON.stringify(check)+'\n');
console.log(out.length+' DC points, '+check.length+' off-grid checks, '+contacts.length+' contacts');
