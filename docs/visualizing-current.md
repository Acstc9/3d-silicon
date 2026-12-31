# Visualizing Current

[Open the model](https://3d-electronics.linearili.com/visualizing-current/) · [Circuit Fundamentals](https://3d-electronics.linearili.com/circuit-fundamentals/)

<!-- walkthrough -->
## Does DC flow only at the surface?

1. Choose **DC** and **0 A**. The blue markers show the average drift, so they stand still. Select **+1 A**. The gold current arrow points right. The blue electron drift points left. Both contacts now conduct.
2. Compare **Center** with **Surface**. Both give +0.884 A/mm². The entire disk has the same brightness. The drift is about −0.0652 mm/s. Across the 12 mm segment the voltage drop is +0.183 mV.
3. Choose **−1 A**. The brightness stays the same and both arrows reverse. Use the arrows for direction and the disk for magnitude.

## Compare equal peak currents

1. Choose **AC** and keep **Peak current** at 1 A. Select **1 kHz**. Compare **Peak |J|** at **Center** and **Surface**. Both are close to 0.884 A/mm².
2. Change only **Frequency** to **1 MHz**. Skin depth is 66.1 µm in a wire of radius 600 µm. The center reads 0.006 A/mm² and the surface 5.834 A/mm². The brighter rim marks the larger oscillating current density.
3. Set **Phase** to 0°. Read **J now** at both radii. The signs can differ because current at different depths has different phase. Try 90°. The total current is zero at this instant. The current density need not be zero at every radius.
4. Press **Play**. The gold arrow follows total conventional current. The blue arrow samples the drift at **Probe radius**, marked by the white ring on the enlarged cross section. Electrons farther in oscillate less. The distribution of conducting electrons remains nearly uniform.
<!-- /walkthrough -->

The display samples an isolated straight round wire, far from bends, return conductors and end effects. Each current setting is a steady DC or sinusoidal AC solution. The DC resistance is L/(σπa²) with conductivity 58 MS/m. Electron drift is −J/(ne) for n = 8.47 × 10²⁸ m⁻³. Markers show enlarged drift without the random flights shown in [Visualizing Voltage](https://3d-electronics.linearili.com/visualizing-voltage/) with **Random thermal motion** enabled.

A changing magnetic field induces an electric field. At high frequency the combined fields drive more of the current near the surface. For exp(iωt), skin depth δ = 1/√(π f μ₀ σ), k = (1 − i)/δ and J(r) = [I/(πa²)] J₀(kr) / [2 J₁(ka)/(ka)]. Integrating this complex profile across the disk gives total current I. The displayed density is the real part at the selected phase. The disk uses a fixed brightness scale for magnitude, with increasing compression at high current density.

Playback shows each AC cycle over the same interval. A frequency-dependent motion gain keeps drift visible. Compare physical speeds using the numerical readout.

[Round-wire skin effect](https://publica-sbi.if.usp.br/PDFs/pd1740.pdf#page=3) · [Current profile](../engine/skin-effect.js) · [Next · Capacitor Self-Resonance](https://3d-electronics.linearili.com/capacitor-self-resonance/)
