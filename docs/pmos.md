# Four-terminal PMOS

[Open the four-terminal model](https://3d-silicon.linearili.com/pmos/) · [Controls](../models/pmos-switch/controls.html)

<!-- walkthrough -->
The source stays at **1.80 V**. Raising **Gate VSG** lowers the gate voltage. Choose **Front** and set **Gate VSG** to **1.20 V**. Read **0.60 V** on the G strip of **Metal 1**.

## Set the operating point

1. Set the three terminal voltages. Read B, S, G and D on **Metal 1**. **Surface condition at probe X** describes the surface directly above the probe.
2. Choose **ID vs VSD** or **ID vs VSG** to set the horizontal axis. Drag the gold circle or press **Sweep**. The other two voltages stay fixed. Move the drain slider below zero to inspect the negative drain range.
3. Drag any voltage slider to stop the sweep. Carriers keep moving until you press **Pause**. Expand **Terminal currents** to read the other currents.

## Watch pinch-off and current saturation

1. Set **Cutaway depth** to **50%**. Choose **ID vs VSD**. Set **Gate VSG** to **0.60 V**, **Well VBS** to **0.00 V** and **Drain VSD** to **0.10 V**. Follow the cyan edge under the gate. The drain current is about **−142 nA**.
2. Set **X · Position** to **+450 nm** and **Y · Depth** to **Surface**. Raise **Drain VSD** to **0.20 V**. The gold segment marks the surface where the hole concentration falls below the donor density. Look for **Weak inversion** and a rightward **Net hole velocity**.
3. Drag the gold circle on the plot to **0.80 V**. Watch holes cross the widening segment. The current changes from about **−157 nA** at 0.20 V to **−171 nA** at 0.80 V. Conventional current leaves D, so its sign is negative.

## Move the cut

1. Select **3D** and press **Pause**. Move **Cutaway depth** to **0%** to see the whole device. Slide to **50%** to expose the channel and its probe.
2. Choose **Top** to see all the contacts. Return to **Front**. The cut stays at **50%**. Move past the far end of the channel to see the isolation, then return to **50%** and press **Play**.

## Start with zero drain bias

1. Choose **Front**. Set **Gate VSG**, **Drain VSD** and **Well VBS** to **0.00 V**. Set **X · Position** to **Gate center** and **Y · Depth** to **Surface**. Choose **Hole concentration**.
2. Raise **Gate VSG** to **1.80 V**. Watch G fall to 0 V. Electrons retreat from the surface and holes enter from both P⁺ regions. **Surface condition** reaches **Strong inversion**.
3. Choose **Net hole velocity** above the arrow. The mean velocity is zero while individual carriers still move. Raise **Drain VSD** to **0.10 V**. D now reads **1.70 V**. The net hole motion points right toward D.
4. With playback running, return **Gate VSG** to zero. Watch holes leave the channel. Choose **ID vs VSG** and press **Sweep** to repeat the gate sweep.

## Watch a hole move

1. Set **Gate VSG** to **1.80 V**, **Drain VSD** to **0.10 V**, **Well VBS** to **0.00 V** and **Speed** to **0.25×**. Press **Play** if paused.
2. Open **Layers**. Leave **Holes** and **Bond transfers** visible. Look for a red vacancy near the gate. A neighboring valence electron moves through the shared silicon atom to fill it. The vacancy moves the other way.
3. Use **Pause** to inspect the bond. Toggle **Bond electrons** and **Free electrons** separately to distinguish the occupied bonds from the mobile blue electrons in the well.

## Compare drift and diffusion

1. In **Front**, set **Gate VSG** to **1.80 V**, **Drain VSD** to **0.10 V** and **Well VBS** to **0.00 V**. Select **Hole concentration** and **Surface**. Move **X · Position** from **+590 nm** to **+610 nm** using the arrow keys for fine steps. The concentration falls to the right.
2. At **+610 nm**, compare **Horizontal** in the arrow menu. **Hole drift velocity** points left at about 4,210 m/s. **Hole diffusion velocity** points right at about 4,345 m/s. **Net hole velocity** points right at about 135 m/s.
3. Compare **Electric field** with **Force on hole** at that point. They point the same way. **Electrostatic potential** reads 1.80 V at the source contact. **Hole potential energy** uses that contact as its zero. A 0.1 V drop lowers the energy by 0.1 eV.
4. Drag **Y · Depth** downward. The profile follows the chosen depth. **Surface condition** stays at the surface above the probe. Positive vertical arrows point up.

## Change the well bias

1. Return to **Gate center** and **Surface**. Set **Gate VSG** to **0.60 V**, **Drain VSD** and **Well VBS** to **0.00 V**. Check for **Strong inversion**.
2. Raise **Well VBS** to **+0.60 V**. Check for **Weak inversion** at the same gate setting. VBS is the well voltage minus the source voltage. More positive VBS increases the threshold magnitude.
3. Choose **Top**. Find B, then return to **3D** to see how the N⁺ contact connects to the N-well.

## Follow a thermal pair

1. Choose **Front**. Expand **Terminal currents** and press **Track a thermally generated pair**. The gate holds its voltage and the cyan pulse marks generation.
2. Follow the red vacancy and blue electron. A hole can reach the channel or a P⁺ region while the electron moves through the well toward B. A gold pulse marks recombination. These selected events are separate from the steady transport calculation.

## Reverse the drain bias

1. In **Front**, set **Gate VSG** to **1.20 V**, **Well VBS** to **0 V** and **Drain VSD** to **+0.10 V**. Read **Net hole velocity** at the center of the channel.
2. Move **Drain VSD** through zero to **−0.10 V**. Check the direction at the same point. The physical terminal names stay fixed.
3. Set **Drain VSD** to **0 V** and **Well VBS** to **−0.10 V**. Move **Gate VSG** down to **−0.60 V**. Inspect **Surface condition** and the terminal voltages.

The gate sweep covers −0.60 to +1.80 V and the drain sweep covers −0.20 to +1.80 V. The body control spans −0.15 to +0.60 V.

## Follow a forward-biased body diode

1. Choose **Front** and set **Cutaway depth** to **50%**. Set **Gate VSG** and **Well VBS** to **0.00 V**. Move **Drain VSD** to **−0.20 V**. The drain is now at **2.00 V**. Expand **Terminal currents**. Under **Body diodes**, **S–B** reads zero and **D–B** reads **+0.20 V**.
2. Set **Well VBS** to **−0.15 V**. The drain junction now has **+0.35 V** across it and carries about **8.98 pA**. The source junction sees only **+0.15 V**.
3. Press **Play** if paused. Select **D–B** under **Track**. The red vacancy travels from the P⁺ drain. A blue electron arrives through the N-well from the well tap. Watch the two markers meet near the right junction before the gold pulse appears.
4. Move **Drain VSD** to **+0.20 V**. The drain junction is now reverse biased at **−0.05 V**. New forward injections there stop. Select **S–B** to follow the source junction instead.

## Follow injection through the body

1. In **Front**, set **Cutaway depth** to **50%**, **Gate VSG** to **−0.60 V**, **Drain VSD** to **0.40 V** and **Well VBS** to **−0.15 V**. Press **Play** if paused.
2. Expand **Terminal currents**. Select **S–B** under **Track**. Watch for holes moving from the P⁺ source through the N-well to the reverse-biased drain junction. These three regions form a lateral PNP.
3. Return **Well VBS** to **0.00 V**. Let any carrier already crossing finish. The forward injection from the source stops.
<!-- /walkthrough -->

## Terminal currents and transport through the body

The [current plot](../engine/mos-output.js) takes the marked point from the live section and samples the curve with a second copy of the same steady-state solver. Positive terminal current enters the device. Each terminal reading includes its share of the junction currents below. Gate DC current is zero and the four signed currents sum to zero.

The [body path](../engine/mos-body-path.js) samples the depth of a crossing from the computed carrier flux below the shallow extensions at mid-channel. The animation shows representative paths. The integrated flux already includes this transport. There is no separate fitted PNP gain.

## Body diode current

The two rows use VSB = −VBS and VDB = −VSD − VBS. Positive voltage and conventional current run from the P⁺ terminal to the N-well. The two junctions have equal areas. At zero bias the net branch current vanishes. A negative reading represents reverse leakage. One aA is 10⁻¹⁸ A.

For each junction the [DC model](../engine/body-diodes.js) uses Vₜ = kT/q at 300 K. The reference current I₀.₃ is 1.298 pA per 0.48 × 3 µm² diffusion, based on a nominal DC sweep with source, drain and gate tied together.

With Iₛ = I₀.₃ / expm1(0.30 V / Vₜ), the forward branch uses I = Iₛ × expm1(V / Vₜ). For reverse bias the readout fits the linear segment and leakage plateau of that sweep with I = Iₛ × max(−1, V / Vₜ). The change in slope near −26 mV comes from this approximation. The [tests](../tests/body-diodes.cjs) also compare the two branch currents with the gate driven and the drain reversed.

The probe reports channel transport separately. The branch estimate uses terminal voltages and neglects series drops, avalanche, self-heating and permanent damage. Event timing compresses the current range for visibility. Vacancies move by bond exchanges. Existing carriers can finish recombining after the bias changes.

## Read the probe

**Hole concentration** uses a logarithmic scale at the surface. Drag the ring in silicon or use **X · Position** and **Y · Depth**. Depth increases downward. The vertical arrow component is positive upward. The curve follows the selected depth. **Surface condition** always describes the surface above the probe.

**Electrostatic potential** uses 1.80 V at the source contact. **Hole potential energy** uses that contact as its zero, so a 0.1 V drop lowers hole energy by 0.1 eV. **Hole concentration** is in cm⁻³. The D reference is the value beneath the drain contact.

**Force on hole** points with the **Electric field**. **Hole drift velocity** follows that force. **Hole diffusion velocity** points down the local concentration gradient. Their sum gives the mean velocity. At the oxide boundary the two vertical components cancel.

## Model and units

The teaching model reuses the NMOS footprint (W = 3.00 µm, L = 1.20 µm). In this PMOS view, the P⁺ source and drain and the N⁺ tap share a schematic N-well. The first few nanometers of depth are enlarged.

The 300 K calculation uses a 107 × 56 silicon mesh, a capacitive gate boundary and a fixed electron quasi-Fermi potential in the well. The effective donor density is 3 × 10¹⁶ cm⁻³ and the effective acceptor density in the P⁺ diffusions is 10¹⁸ cm⁻³. The threshold magnitude parameter is 0.49 V at zero body bias. The reference hole mobility is 150 cm²/(V·s) and the saturation speed is 80,000 m/s.

The solver exchanges electrons and holes and reverses signed voltages and doping to reuse the Poisson and continuity equations. It converts the fields back to PMOS polarity before sampling. With q positive, E = −∇ψ and F = qE. Drift is μE. Diffusion is −μVₜ ∇ln p. With p = nᵢ exp[(Vₚ − ψ)/Vₜ], their sum is −μ∇Vₚ. Here Vₜ is the thermal voltage. The hole quasi-Fermi potential Vₚ and electrostatic potential ψ share the same internal reference. The displayed curve shifts ψ by a constant so that the source contact reads 1.80 V.

The visible vacancy count samples charge integrated through the surface layer. The computed flux biases the direction of bond transfers. Individual paths and playback time are illustrative. Read the probe for physical values.

## Reproduce the measurements

Run **node --test tests/pmos-switch.cjs tests/mos-output.cjs** for the bias and motion checks. Rebuild the standalone page with **node engine/build.cjs pmos-switch**.

## Source

[Hole motion](../models/pmos-switch/motion.js) · [Section solver](../engine/mos-section.js) · [Transport](../engine/continuity.js) · [Probe](../engine/field-view.js) · [Tests](../tests/pmos-switch.cjs)

[PMOS bias convention, UC San Diego](https://web.eng.ucsd.edu/ece/groups/electromagnetics/Classes/ECE65Fall2010/FN-Notes/main/transistor-1.pdf#page=23) · [Drift and diffusion, University of Illinois](https://courses.physics.illinois.edu/phys525/sp2024/units/Semiconductors.pdf#page=10)
