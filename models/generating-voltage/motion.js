'use strict';
// Horizontal position is rotor angle. Both curves use the physical brush solver.
function traceGenerator(name){
  let d='';
  for(let i=0;i<=120;i++){
    const s=rotaryState(20,3*i);
    d+=(i?'L':'M')+(4+i*1.92).toFixed(2)+' '+(5*s[name]).toFixed(2);
  }
  return d;
}
