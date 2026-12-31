'use strict';
// Slow the approach to the open-circuit value to expose the two forces.
function settleRod(volts,emf,dt){
  const residual=(volts-emf)*Math.exp(-dt/.145);
  return Math.abs(residual)<.0005?emf:emf+residual;
}
