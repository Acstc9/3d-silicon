# PMOS switching

## Start with zero drain bias

Select **Front** and set **Drain VSD** to 0 V. Move **Gate VSG** from 0 to 1.80 V. The source stays at 1.80 V, so the gate falls from 1.80 V to 0 V. The well loses electrons near the gate. Holes enter from both P⁺ regions and form a surface channel. Choose **Net hole velocity**. The mean velocity is zero while individual carriers still move.

## Watch a hole move

Use **Pause** or the space bar, then try **0.25×**. A red ring marks a vacancy. A neighboring valence electron travels along two bonds through their shared atom to fill it. The ring moves the other way. Toggle **Bond transfers**, **Bond electrons** and **Free electrons** separately. Blue spheres in the N-well are conduction electrons.

## Turn the current on and off

Keep VSG at 1.80 V and raise **Drain VSD** to 0.10 V. The drain is now at 1.70 V. Holes travel on average from source to drain. Return VSG to zero while playback runs. Watch the remaining channel holes move back to the P⁺ regions. **Cycle** repeats the gate sweep.

**Well VBS** is the well voltage minus the source voltage. More positive VBS increases the magnitude of the threshold voltage. The N⁺ tap connects B to the N-well. The view ends inside this well.

## Read the probe

Drag the ring in silicon or use **X · Position** and **Y · Depth**. Depth increases downward. The vertical arrow component is positive upward. The curve follows the selected depth. **Surface condition** always describes the surface above the probe.

**Electrostatic potential** uses 1.80 V at the source contact. **Hole potential energy** uses that contact as its zero, so a 0.1 V drop lowers hole energy by 0.1 eV. **Hole concentration** is in cm⁻³. The D reference is the value beneath the drain contact.

**Force on hole** points with the **Electric field**. **Hole drift velocity** follows that force. **Hole diffusion velocity** points down the local concentration gradient. Their sum gives the mean velocity. At the oxide boundary the two vertical components cancel.

## Try the drain edge

Set VSG to 1.80 V, VSD to 0.10 V and VBS to 0 V. At the surface, compare +590 and +610 nm. At +610 nm the concentration falls to the right. Horizontal drift points left at about 4,210 m/s. Diffusion points right at about 4,345 m/s. The net speed to the right is about 135 m/s.

## Follow a thermal pair

Choose **Track a thermally generated pair** to hold the gate voltage and follow a new pair from birth. A cyan pulse marks generation. A hole can reach the channel or a P⁺ region while the electron moves through the well to B. A gold pulse marks recombination. The animation shows selected events separately from the steady transport calculation.

## Model and units

The teaching model reuses the NMOS footprint (W = 3.00 µm, L = 1.20 µm). In this PMOS view, the P⁺ source and drain and the N⁺ tap share a schematic N-well. The first few nanometers of depth are enlarged.

The 300 K calculation uses a 107 × 56 silicon mesh, a capacitive gate boundary and a fixed electron quasi-Fermi potential in the well. The effective donor density is 3 × 10¹⁶ cm⁻³ and the effective acceptor density in the P⁺ diffusions is 10¹⁸ cm⁻³. The threshold magnitude parameter is 0.49 V at zero body bias. The reference hole mobility is 150 cm²/(V·s) and the saturation speed is 80,000 m/s.

The solver exchanges electrons and holes and reverses signed voltages and doping to reuse the Poisson and continuity equations. It converts the fields back to PMOS polarity before sampling. With q positive, E = −∇ψ and F = qE. Drift is μE. Diffusion is −μVₜ ∇ln p. With p = nᵢ exp[(Vₚ − ψ)/Vₜ], their sum is −μ∇Vₚ. Here Vₜ is the thermal voltage. The hole quasi-Fermi potential Vₚ and electrostatic potential ψ share the same internal reference. The displayed curve shifts ψ by a constant so that the source contact reads 1.80 V.

The visible vacancy count samples charge integrated through the surface layer. The computed flux biases the direction of bond transfers. Individual paths and playback time are illustrative. Read the probe for physical values.

## Reproduce the measurements

Run **node --test tests/pmos-switch.cjs** for the bias and motion checks. Rebuild the standalone page with **node engine/build.cjs pmos-switch**.

## Source

[Open the four-terminal model](https://silicon-3d.pages.dev/pmos/) · [Hole motion](../models/pmos-switch/motion.js) · [Section solver](../engine/mos-section.js) · [Transport](../engine/continuity.js) · [Probe](../engine/field-view.js) · [Tests](../tests/pmos-switch.cjs)

[PMOS bias convention, UC San Diego](https://web.eng.ucsd.edu/ece/groups/electromagnetics/Classes/ECE65Fall2010/FN-Notes/main/transistor-1.pdf#page=23) · [Drift and diffusion, University of Illinois](https://courses.physics.illinois.edu/phys525/sp2024/units/Semiconductors.pdf#page=10)
