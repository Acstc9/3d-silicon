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
const traceSteps=16;
// Choose rulers for the whole record. Bandwidth, Solo, the selected bin
// and the position of a trace in depth never change the gain.
function psdScales(source,record,traces){
  const noise=source==='white'||source==='flicker';
  // Power in any one bin is unchanged by grouping. Its upper bound keeps
  // noise densities legible even when the time-domain peaks are large.
  const fit=(limit,value)=>{
    while(value>limit*(1+1e-12))limit*=2;
    return limit;
  };
  let current=noise?48:12, squared=64, density=noise?8:64;
  for(const v of traces.ac)current=fit(current,Math.abs(v));
  for(const c of record.coefficients)density=fit(density,c.power/record.df);
  if(source==='square')squared=density=128;
  if(noise||source==='draw'){
    // The sum of component amplitudes bounds every sub-band peak for
    // every supported grouping, including samples between the dots.
    const bins=record.coefficients;
    for(let start=0;start<bins.length;start+=8){
      let bound=0;
      for(let k=start;k<start+8;k++){
        bound+=Math.sqrt(bins[k].power*(k===bins.length-1?1:2));
      }
      current=fit(current,bound);
      squared=fit(squared,bound*bound);
    }
  }
  return {current,squared,density};
}
function psdRecord(source,seed,drawn,width){
  const record=spectralBands(psdSamples(source,seed,drawn),sampleCount,width);
  const traces=spectralTraces(record,traceSteps);
  // The input editor connects its knots directly. The ideal square has
  // instantaneous transitions, not the overshoot of a truncated series.
  if(source==='square'||source==='draw'){
    for(let j=0;j<traces.ac.length;j++){
      const i=Math.floor(j/traceSteps),v=record.ac[i];
      traces.ac[j]=source==='square'?v:v+(record.ac[(i+1)%sampleCount]-v)*(j%traceSteps)/traceSteps;
    }
  }
  const peak=values=>values.reduce((m,v)=>Math.max(m,Math.abs(v)),0);
  return {...record,traces,floor:record.rms**2*1e-22,scale:psdScales(source,record,traces),
    signalPeak:peak(traces.ac),peaks:traces.bands.map(peak)};
}
// Fit Y is opt-in. Every visible band shares one ruler, and averaging
// always uses the same scale as squaring, even in a fitted view.
function psdRulers(record,fitY,solo,index){
  const {scale,signalPeak,peaks,bands,floor}=record;
  const fixed={signal:scale.current,...scale};
  if(!fitY)return fixed;
  const peak=solo?peaks[index]:Math.max(...peaks);
  const density=solo?bands[index].density:Math.max(...bands.map(b=>b.density));
  if(peak*peak<=floor)return {...fixed,signal:signalPeak||fixed.signal};
  return {signal:signalPeak||fixed.signal,current:peak,squared:peak*peak,density};
}
// Keep a frequency of interest when regrouping. Prefer the first bin for
// equal powers so roundoff never moves the selection on a flat spectrum.
function psdFocus(record,band){
  const start=band?band.start:1,end=band?band.end:record.coefficients.length;
  let f=start;
  for(let k=start+1;k<=end;k++){
    if(record.coefficients[k-1].power>Math.max(record.floor,record.coefficients[f-1].power*(1+1e-10)))f=k;
  }
  return f;
}
