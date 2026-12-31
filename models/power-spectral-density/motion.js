'use strict';
const sampleCount=64;
function psdSamples(source,seed,drawn){
  // Equal power per bin (white) or per octave in the continuum limit (1/f).
  // Fix the magnitudes and randomize phases so the example is repeatable.
  let state=seed;
  const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  const phases=Array.from({length:32},()=>random()*Math.PI*2);
  return Float64Array.from({length:sampleCount},(_,j)=>{
    const w=j*Math.PI/32;
    switch(source){
      case 'sine':return 8*Math.sin(3*w);
      case 'tones':return 6*Math.sin(3*w)+4*Math.cos(10*w+.8)+2*Math.sin(18*w-.6);
      case 'square':return j%32<16?8:-8;
      case 'draw':return drawn[j];
      case 'white':case 'flicker':{
        let v=0;
        for(let k=1;k<=32;k++){
          const p=source==='white'?4:24/k;
          v+=k<32?Math.sqrt(2*p)*Math.cos(k*w+phases[k-1]):
            Math.sqrt(p)*(phases[31]<Math.PI?1:-1)*Math.cos(Math.PI*j);
        }
        return v;
      }
    }
    throw Error('Unknown signal');
  });
}
function spectrumStage(t){
  const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
  // Linger at each measured state. Dragging the control is reversible.
  return Array.from({length:4},(_,i)=>smooth((t-i-.13)/.74));
}
function psdRecord(source,seed,drawn,width){
  const record=spectralBands(psdSamples(source,seed,drawn),64,width);
  const peak=values=>values.reduce((m,v)=>Math.max(m,Math.abs(v)),0);
  const best=Math.max(1e-6,...record.bands.map(b=>b.meanSquare));
  return {...record, peak:Math.max(1,peak(record.ac)),
    bandPeak:Math.max(1,...record.bands.map(b=>peak(b.series))),
    meanPeak:Math.max(best,1),densityPeak:Math.max(1,...record.coefficients.map(b=>b.power))};
}
