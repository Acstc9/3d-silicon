'use strict';
// Shape-preserving interpolation of nonuniform samples. No extrapolation.
// The inner axes use log conductance, so the interpolated channel current
// is continuous across zero drain bias and vanishes there by construction.
function mosInterpolate(grid,x,at){
  const n=grid.length;
  if(x<=grid[0])return at(0);
  if(x>=grid[n-1])return at(n-1);
  let i=0;
  while(grid[i+1]<x)i++;
  if(grid[i+1]===x)return at(i+1);
  const h=grid[i+1]-grid[i],t=(x-grid[i])/h;
  const v=at(i),w=at(i+1),s=(w-v)/h;
  if(!s)return v;
  function slope(j){
    const a=grid[j]-grid[j-1],b=grid[j+1]-grid[j];
    const before=(at(j)-at(j-1))/a,after=(at(j+1)-at(j))/b;
    if(before*after<=0)return 0;
    return 3*(a+b)/((a+2*b)/before+(2*a+b)/after);
  }
  const left=i?slope(i):s,right=i+2<n?slope(i+1):s;
  return v+(w-v)*t*t*(3-2*t)+h*t*(1-t)*((1-t)*left-t*right);
}
function mosDC(data,width,length){
  const {w,l,g,d,b,skip,type}=data;
  const wi=w.indexOf(width),li=l.indexOf(length);
  if(wi<0||li<0)throw RangeError('Uncharacterized geometry');
  const [channel,bulk]=data.table[wi*l.length+li].map(str=>{
    const raw=atob(str),values=new Uint16Array(raw.length/2);
    for(let i=0;i<values.length;i++)values[i]=raw.charCodeAt(2*i)+256*raw.charCodeAt(2*i+1);
    return values;
  });
  const reverse=d.slice(skip),p=type==='p',k=p?-1:1;
  if(channel.length!==g.length*d.length*b.length||bulk.length!==g.length*reverse.length*b.length)
    throw Error('Incomplete MOS fit');
  return (gate,drain,body)=>{
    function lookup(table,axis){
      return mosInterpolate(b,k*body,i=>mosInterpolate(axis,drain,j=>
        mosInterpolate(g,gate,h=>table[(i*axis.length+j)*g.length+h])));
    }
    const mobile=drain?drain*10**(lookup(channel,d)/2600-24):0;
    const bs=bodyDiodeCurrent(k*body,p,width);
    let bd=bodyDiodeCurrent(k*body-drain,p,width);
    // A reversed drain can collect more substrate current at high field.
    if(drain>=reverse[0])bd=Math.min(bd,-(10**(lookup(bulk,reverse)/4200-18)));
    return {d:k*(mobile-bd),s:-k*(mobile+bs),b:k*(bs+bd),g:0};
  };
}
