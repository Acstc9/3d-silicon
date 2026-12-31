'use strict';
// One-sided rectangular periodogram for short, uniformly sampled real records.
// Keep the complex coefficients so that selecting a band never invents phase.
// k = 0 is reported separately. The real Nyquist component has no mirror.
function spectralBands(samples,sampleRate,binsPerBand=1){
  const x=Float64Array.from(samples), n=x.length, last=n/2, df=sampleRate/n;
  if(n<2||n%2||!Number.isFinite(sampleRate)||sampleRate<=0||!x.every(Number.isFinite)
     ||!Number.isInteger(binsPerBand)||binsPerBand<1||binsPerBand>last)
    throw RangeError('Use a finite, even-length real record, a positive sample rate and a valid band width.');
  const mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
  const dc=mean(x),ac=x.map(v=>v-dc),coefficients=[],bands=[];
  for(let start=1;start<=last;start+=binsPerBand){
    const end=Math.min(last,start+binsPerBand-1),series=new Float64Array(n);
    let meanSquare=0;
    for(let k=start;k<=end;k++){
      const omega=2*Math.PI*k/n;
      let re=0,im=0;
      for(let j=0;j<n;j++){
        re+=ac[j]*Math.cos(omega*j);
        im-=ac[j]*Math.sin(omega*j);
      }
      re/=n; im=k===last?0:im/n;
      const weight=k===last?1:2;
      const power=weight*(re*re+im*im);
      coefficients.push({frequency:k*df,re,im,power});
      meanSquare+=power;
      for(let j=0;j<n;j++)series[j]+=weight*(re*Math.cos(omega*j)-im*Math.sin(omega*j));
    }
    const bandwidth=(end-start+1)*df;
    bands.push({start:start*df,end:end*df,bandwidth,series,meanSquare,
      rms:Math.sqrt(meanSquare),density:meanSquare/bandwidth});
  }
  return {dc,ac,df,coefficients,bands,rms:Math.sqrt(mean(ac.map(v=>v*v)))};
}
