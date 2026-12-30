'use strict';
// One measured DC solution per terminal bias. Signed values are essential at
// small VCE, even with a positive VBE. Both currents use the same axes.
function bjtDC(table){
  const {ic,ib,vce}=table;
  const sign=table.polarity,n=ic.length/vce.length;
  // Rows use the more forward of the two junction drives. The kink at
  // zero collector voltage needs one-sided stencils, even very near zero.
  const vbe=Array.from({length:n},(_,i)=>(i-table.offset)/200);
  const zero=vce.indexOf(0);
  const left=vce.slice(0,zero+1),right=vce.slice(zero);
  const clamp=(x,lo,hi)=>Math.min(hi,Math.max(x,lo));
  function stencil(axis,x){
    x=clamp(x,axis[0],axis.at(-1));
    let lo=0,hi=axis.length-1;
    while(hi-lo>1){
      const m=(lo+hi)>>1;
      if(axis[m]>x)hi=m;else lo=m;
    }
    if(x===axis[lo])return [lo,[1],0];
    if(x===axis[hi])return [hi,[1],0];
    const count=axis!==vbe&&Math.abs(x)<=.18?8:6;
    const start=clamp(lo-count/2+1,0,axis.length-count);
    const weights=[];
    for(let i=start;i<start+count;i++){
      let w=1;
      for(let j=start;j<start+count;j++)if(i!==j)w*=(x-axis[j])/(axis[i]-axis[j]);
      weights.push(w);
    }
    return [start,weights,lo-start];
  }
  function interpolate([start,w,j],val){
    if(w.length===1)return val(start);
    const y=w.map((_,i)=>val(i+start)),a=y[j],b=y[j+1];
    // Log interpolation for steep exponential branches. Interpolate signed
    // current near a zero, then bound between the adjacent samples.
    const sign=Math.sign(a);
    const log=w.length===6 && sign!==0 && y.every(v=>v*sign>0);
    let result=0;
    for(let i=0;i<w.length;i++)result+=w[i]*(log?Math.log(sign*y[i]):y[i]);
    return clamp(log?sign*Math.exp(result):result,Math.min(a,b),Math.max(a,b));
  }
  return function measure(be,ce){
    const c0=sign*ce,reverse=c0<0;
    const u=stencil(vbe,+(sign*be-Math.min(0,c0)).toFixed(9)),v=stencil(reverse?left:right,c0);
    if(!reverse)v[0]+=zero;
    const read=field=>interpolate(v,r=>interpolate(u,c=>field[r*n+c]));
    const c=read(ic),b=read(ib);
    return {be,ce,bc:+(be-ce).toFixed(6),ic:c,ib:b,ie:c+b};
  };
}

const npnSecondsPerUnit=16;
const npnClip=(n,lo=0,hi=1)=>Math.max(lo,Math.min(hi,n));
function bjtBias(measure,be,ce,sign=1){
  const raw=measure(be,ce),ref=measure(be,sign);
  const point={};
  for(const k of ['be','ce','bc','ic','ib'])point[k]=sign*raw[k];
  // Relative widths of two abrupt junctions. Forward injection limits the
  // range where the depletion approximation is useful.
  const width=(junction,v0,scale)=>scale*Math.sqrt(Math.max(.06,1-junction/v0));
  const beWidth=width(point.be,.91,.80),bcWidth=width(point.bc,.84,.92);
  // Resolve the terminal currents into an illustrative two-way exchange.
  // The DC table constrains the net current. Several paths may contribute to IB.
  const ib=Math.max(0,point.ib),beLoss=Math.min(ib,Math.max(0,sign*ref.ib));
  const bcLoss=ib-beLoss;
  const net=point.ic+bcLoss;
  const common=Math.max(0,sign*ref.ic)*Math.exp(-Math.max(0,point.ce)/.02569258);
  const forward=common+Math.max(0,net),reverse=common+Math.max(0,-net);
  const scale=i=>i<1e-12?0:npnClip(Math.log1p(i/1e-9)/Math.log1p(160e-6/1e-9));
  return {...raw,beWidth,bcWidth,forward,reverse,beLoss,bcLoss,
    plus:scale(forward),minus:scale(reverse),replenish:scale(beLoss),back:scale(bcLoss)};
}


function bjtRegion({be,bc,ce},s){
  if(be===0&&ce===0)return 'Equilibrium';
  if(be*s<=0&&bc*s<=0)return 'Cutoff';
  if(be===0)return 'B–E at zero bias';
  if(bc===0)return 'B–C at zero bias';
  if(be*s<0)return 'Reverse active';
  if(bc*s<0)return 'Forward active';
  return 'Saturation';
}
// The last dragged terminal is honored within the measured junction envelope.
function bjtLimit(b,c,sign){
  const collector=npnClip(c*sign,-800,1800);
  const base=npnClip(b*sign,-800,800+Math.min(0,collector));
  return [sign*base,sign*collector];
}

function bjtDomain(point,sign,output){
  // The non-swept terminal stays fixed. Stop before either forward junction exceeds 0.8 V.
  const a=output?Math.max(-.8,sign*point.be-.8):-.8;
  const b=output?1.8:.8+Math.min(0,sign*point.ce);
  return sign===1?{lo:a,hi:b}:{lo:-b,hi:-a};
}
