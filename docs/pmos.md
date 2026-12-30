# Four-terminal PMOS

[Open the four-terminal model](https://3d-silicon.linearili.com/pmos/) · [Controls](../models/pmos-switch/controls.html)

[MOS physics, temperature and noise](mos-physics.md) · [Experiments checked against the model](../tests/mos-size.cjs)

<!-- walkthrough -->
## Set the operating point

Start each comparison at the stated bias. Use the probe for a point in silicon and **ID** for current through the whole terminal. For temperature and noise, follow **MOS physics** in the full guide.

1. Press **Reset**. Start with **W 3.00 µm**, **L 1.20 µm**, **VSG 0.60 V**, **VSD 0.10 V** and **VBS 0.00 V**. The source stays at **1.80 V**. Read the four terminal voltages on **Metal 1**. Raising VSG lowers the gate voltage.
2. Drag a slider or click the number and press Enter. Select **Hole concentration**. Drag the hollow ring along the profile to move **X**. Use **Y** to move below the surface. Click **ID** to see the other terminal currents.
3. Choose **ID vs VSD** or **ID vs VSG** in the same menu. Dragging this curve changes just its horizontal voltage. **Sweep** runs that voltage back and forth. Touch a slider to stop the sweep. Use a negative VSD to see the negative drain range.

## Read the force at one point

1. Press **Reset**. Select **Front**, **Cutaway depth 50%** and **Electrostatic potential**. Set **VSD 0.80 V**. Keep **VSG 0.60 V**, **VBS 0.00 V** and **Y Surface**.
2. Compare **X +440 nm** with **+460 nm**. The potential falls from **1.685 V** to **1.656 V** toward D. A hole feels a force toward lower potential.
3. Return to **+450 nm**. Choose **Force on hole** above the arrow. **Horizontal** points right. The vertical component comes from the change with depth. To check it, compare the surface with a point just below it at the same X.

## Watch pinch-off and current saturation

1. Press **Reset**. Choose **Front**, **Cutaway depth 50%**, **Hole concentration**, **X +450 nm** and **Y Surface**. At **VSD 0.10 V**, the cyan contour reaches past the probe. The surface density here is about **9.2 × 10¹⁶ cm⁻³**.
2. Raise only **VSD** to **0.20 V**. The surface density falls to about **1.5 × 10¹⁶ cm⁻³**. Gold marks the part below the **3 × 10¹⁶ cm⁻³** well donor density at this length. **Net hole velocity** still points right.
3. The drain end now has less gate drive available to hold holes at the surface. Set **VSD 0.80 V**, keep it fixed and raise **VSG** from **0.60** to **0.80 V**. The probe returns to strong inversion. Watch the gold segment shrink.

## Locate the extra drain voltage

1. Press **Reset**. Choose **Front** and **Electrostatic potential**. Keep **VSG 0.60 V**, **VBS 0.00 V** and **Y Surface**. At **X 0 nm**, change **VSD** from **0.20** to **0.80 V**. The potential falls by only **2 mV**.
2. Repeat the same voltage change at **X +580 nm**. The potential falls from **1.614 V** to **1.179 V**. Most of the extra 0.60 V appears near the drain. The sparsely populated region needs a steeper potential slope to carry the current.
3. Choose **ID vs VSD**. At **0.10**, **0.20** and **0.80 V**, read about **−1.63**, **−2.00** and **−2.10 µA**. The curve flattens. The start of the gold segment shifts toward S, shortening the strongly inverted channel. This is channel-length modulation. Current leaves D, so ID is negative.

## Compare gate control at two depths

1. Press **Reset**. Choose **Front** and **Electrostatic potential**. Set **VSD 0.05 V** and keep **X 0 nm**, **VBS 0.00 V**. Raise **VSG** from **0.20** to **0.28 V**. At **Y Surface** the potential falls by about **62 mV**.
2. Repeat at **Y 100 nm** and **300 nm**. The change shrinks to **22 mV**, then to less than **1 mV**. Charge in the silicon screens the gate. Return to **Y Surface**.
3. Choose **ID vs VSG** and turn on **Log**. Compare those same two gate settings. ID goes from **−331 pA** to **−3.40 nA**. An 80 mV gate change gives roughly a tenfold change in current magnitude here. The gate change per factor of ten is the subthreshold swing.

## Compare W and L

1. Press **Reset** and choose **Top**. Increase **W** from **3.00** to **4.00 µm**. Count the contacts on one diffusion. The count goes from six to eight. Return to **W 3.00 µm**.
2. Choose **Front**. Set **X +300 nm** and choose **ID vs VSD**. Press **Pin** and change **L** from **1.20** to **0.18 µm**. The dashed gold curve holds the first result. The live current at **0.10 V** changes from **−1.63** to **−8.61 µA**. The probe moves to **+45 nm**, halfway from the center to the gate edge.
3. Press **Unpin**. Look at the gate contact in **Top**. On the short device, the polysilicon widens just beyond the active region to accommodate a contact.

## Measure drain-induced barrier lowering

1. Press **Reset**, choose **Front** and set **L 0.18 µm**, **VSG 0.40 V** and **VSD 0.05 V**. Leave **VBS** at zero. Select **Electrostatic potential** at **X 0 nm**, **Y Surface**.
2. Raise **VSD** to **1.80 V**. The center moves from about **1.958 V** to **1.884 V**. Lower potential reduces the energy barrier for holes. Repeat at **L 1.20 µm**. The center changes by less than 1 mV.
3. Return to **L 0.18 µm** and **VSD 0.05 V**. Select **ID vs VSG**, enable **Log**, then press **Pin**. Raise **VSD** to **1.80 V**. The blue curve reaches the same current magnitude at a lower gate drive. Divide this horizontal shift by the 1.75 V drain step to estimate DIBL.
4. At **1.67 µA** in magnitude, the short device needs about **0.507 V** and **0.459 V**. Press **Unpin** and repeat at **L 1.20 µm**, using **0.25 µA**. The gate readings are about **0.473 V** and **0.453 V**. These crossings use interpolation between the slider steps.
5. Now compare just the **0.05 V** readings. Shortening L raises the required gate drive from **0.473 V** to **0.507 V** in this device. DIBL compares two drain voltages at one length.

## Check the drift speed

1. Press **Reset**. Choose **Front**, **L 0.18 µm**, **VSG 0.60 V**, **VSD 0.80 V** and **VBS 0 V**. Set **X +80 nm** and **Y Surface**.
2. Select **Electric field** above the arrow. Raise **VSD** from **0.80** to **1.80 V**. The magnitude increases from about **17** to **43 V/µm**.
3. Repeat with **Hole drift velocity**. Its magnitude rises from **76.5** to **79.4 km/s**, approaching the model limit of **80 km/s**. The **Net hole velocity** also includes diffusion. The arrow measures motion at this point. Check the slope of the output curve separately for current saturation.

## Move the cut

1. Press **Reset**. Select **3D** and press **Pause**. Move **Cutaway depth** to **0%** to see the whole device. Slide to **50%** to expose the channel and its probe.
2. Choose **Top** to see all the contacts. Return to **Front**. The cut stays at **50%**. Move past the far end of the channel to see the isolation, then return to **50%** and press **Play**.

## Start with zero drain bias

1. Choose **Front**. Set **VSG**, **VSD** and **VBS** to **0.00 V**. Set **X** to **Gate center** and **Y** to **Surface**. Choose **Hole concentration**.
2. Raise **VSG** to **1.80 V**. Watch G fall to 0 V. Electrons retreat from the surface and holes enter from both P⁺ regions. Watch the cyan edge form at the surface.
3. Choose **Net hole velocity** above the arrow. The mean velocity is zero while individual carriers still move. Raise **VSD** to **0.10 V**. D now reads **1.70 V**. The net hole motion points right toward D.
4. With playback running, return **VSG** to zero. Watch holes leave the channel. Choose **ID vs VSG** and press **Sweep** to repeat the gate sweep.

## Watch a hole move

1. Set **VSG** to **1.80 V**, **VSD** to **0.10 V**, **VBS** to **0.00 V** and **Speed** to **0.25×**. Press **Play** if paused.
2. Open **Layers**. Leave **Holes** and **Bond transfers** visible. Look for a red vacancy near the gate. A neighboring valence electron moves through the shared silicon atom to fill it. The vacancy moves the other way.
3. Use **Pause** to inspect the bond. Toggle **Bond electrons** and **Free electrons** separately to distinguish the occupied bonds from the mobile blue electrons in the well.

## Compare drift and diffusion

1. In **Front**, set **VSG** to **1.80 V**, **VSD** to **0.10 V** and **VBS** to **0.00 V**. Select **Hole concentration** and **Surface**. Move **X** from **+590 nm** to **+610 nm** using the arrow keys for fine steps. The concentration falls to the right. Compare neighboring samples at the same depth, even inside the P⁺ region.
2. At **+610 nm**, compare **Horizontal** in the arrow menu. **Hole drift velocity** points left at about 4,210 m/s. **Hole diffusion velocity** points right at about 4,345 m/s. **Net hole velocity** points right at about 135 m/s.
3. Compare **Electric field** with **Force on hole** at that point. They point the same way. **Electrostatic potential** reads 1.80 V at the source contact. **Hole potential energy** uses that contact as its zero. A 0.1 V drop lowers the energy by 0.1 eV.
4. Drag **Y** downward. The profile follows the chosen depth. Positive vertical arrows point up.

## Change the well bias

1. Return to **Gate center** and **Surface**. Set **VSG** to **0.60 V**, **VSD** and **VBS** to **0.00 V**. Read **Hole concentration** at X = 0.
2. Raise **VBS** to **+0.60 V**. The surface density falls below the donor density. VBS is the well voltage minus the source voltage. More positive VBS increases the threshold magnitude.
3. Choose **Top**. Find B, then return to **3D** to see how the N⁺ contact connects to the N-well.

## Follow a thermal pair

1. Choose **Front**. Expand **ID** and press **Track a thermally generated pair**. The gate holds its voltage and the cyan pulse marks generation.
2. Follow the red vacancy and blue electron. A hole can reach the channel or a P⁺ region while the electron moves through the well toward B. A gold pulse marks recombination. These selected events are separate from the steady transport calculation.

## Reverse the drain bias

1. In **Front**, set **VSG** to **1.20 V**, **VBS** to **0 V** and **VSD** to **+0.10 V**. Read **Net hole velocity** at the center of the channel.
2. Move **VSD** through zero to **−0.10 V**. Check the direction at the same point. The physical terminal names stay fixed.
3. Set **VSD** to **0 V** and **VBS** to **−0.10 V**. Move **VSG** down to **−0.60 V**. Inspect **Hole concentration** and the terminal voltages.

The gate sweep covers −0.60 to +1.80 V and the drain sweep covers −0.20 to +1.80 V. The body control spans −0.15 to +0.60 V.

## Follow a forward-biased body diode

1. Choose **Front** and set **Cutaway depth** to **50%**. Set **VSG** and **VBS** to **0.00 V**. Move **VSD** to **−0.20 V**. The drain is now at **2.00 V**. Expand **ID**. Under **Body diodes**, **S–B** reads zero and **D–B** reads **+0.20 V**.
2. Set **VBS** to **−0.15 V**. The drain junction now has **+0.35 V** across it and carries about **8.98 pA**. The source junction sees only **+0.15 V**.
3. Press **Play** if paused. Select **D–B** under **Track**. The red vacancy travels from the P⁺ drain. A blue electron arrives through the N-well from the well tap. Watch the two markers meet near the right junction before the gold pulse appears.
4. Move **VSD** to **+0.20 V**. The drain junction is now reverse biased at **−0.05 V**. New forward injections there stop. Select **S–B** to follow the source junction instead.

## Follow injection through the body

1. In **Front**, set **Cutaway depth** to **50%**, **VSG** to **−0.60 V**, **VSD** to **0.40 V** and **VBS** to **−0.15 V**. Press **Play** if paused.
2. Expand **ID**. Select **S–B** under **Track**. Watch for holes moving from the P⁺ source through the N-well to the reverse-biased drain junction. These three regions form a lateral PNP.
3. Return **VBS** to **0.00 V**. Let any carrier already crossing finish. The forward injection from the source stops.
<!-- /walkthrough -->

## Terminal currents and transport through the body

The [current plot](../engine/mos-output.js) and the ID row use one [DC interpolation](../engine/mos-dc.js) for one finger at 300 K. The fit covers three widths, five lengths, 81 gate settings, 51 drain settings and eight body settings. The VSG and VSD axes are referenced to S. VBS means VB − VS. Positive current enters a terminal.

The table stores quantized log conductance after subtracting the junction contribution. Interpolation uses neighboring samples on each voltage axis. Multiplying by the signed drain bias restores the channel current through zero. The terminal calculation includes the fitted junction branches and high-field substrate current. The gate DC current is zero, and the four currents sum to zero. The two branch rows report the isolated diode estimates.

Across 7,020 independent validation points, the relative interpolation error stayed below 0.99% for both ID and IB for current magnitudes of at least 1 pA. The [size tests](../tests/mos-size.cjs) check signed currents and threshold crossings.

## Extract a threshold consistently

Use |ID| = 100 nA × W/L with W and L in the same units. At W = 3 µm the target is 1.67 µA for L = 0.18 µm and 0.25 µA for L = 1.20 µm. Divide the drop in gate drive at that current by the drain step of 1.75 V. The apparent DIBL is about 27 mV/V for the short device and 12 mV/V for the long one. At low drain bias these data show a reverse short-channel trend. A simple uniformly doped device can show the opposite trend. The current curves alone do not identify the implant profile.

## What the probe measures

The probe samples a separate two-dimensional teaching model driven by the same geometry and voltages. Its internal density, velocity and potential come from a coupled field and transport calculation. The visible tracer count and the probe flux do not set the calibrated terminal current. At fixed L, changing W scales the conducting width and the contacts. The central section assumes uniform behavior along W.

The section uses an effective body density of 3 × 10¹⁶ × (1.20/L)^1.25 cm⁻³ with L in micrometers. The zero-body-bias threshold parameter is 0.49 + 0.11 × (1 − L/1.20) V. These are illustrative length-dependent inputs. The effective density also sets the cyan and gold contour criterion. The current-based thresholds above come from the terminal curves.

The [body path](../engine/mos-body-path.js) samples the depth of a crossing from the computed carrier flux below the shallow extensions at mid-channel. The animation shows representative paths. The section flux includes this transport. There is no separate fitted PNP gain.

## Body diode current

The two rows use VSB = −VBS and VDB = −VSD − VBS. Positive voltage and conventional current run from the P⁺ terminal to the N-well. The two junctions have equal areas. At zero bias the net branch current vanishes. A negative reading represents reverse leakage. One aA is 10⁻¹⁸ A.

For each junction the [DC model](../engine/body-diodes.js) uses Vₜ = kT/q at 300 K. The reference current I₀.₃ is 1.298 pA per 0.48 × 3 µm² diffusion, with source, drain and gate tied together. The branch scale follows the change in diffusion area and perimeter at each width.

With Iₛ = I₀.₃ / expm1(0.30 V / Vₜ), the forward branch uses I = Iₛ × expm1(V / Vₜ). For reverse bias the readout approximates the linear segment and leakage plateau with I = Iₛ × max(−1, V / Vₜ). The change in slope near −26 mV comes from this approximation. The [tests](../tests/body-diodes.cjs) also compare the two branch currents with the gate driven and the drain reversed.

The probe reports channel transport separately. The branch estimate uses terminal voltages and neglects series drops, avalanche, self-heating and permanent damage. Event timing compresses the current range for visibility. Vacancies move by bond exchanges. Existing carriers can finish recombining after the bias changes.

## Read the probe

**Hole concentration** uses a logarithmic scale at the surface. Drag the ring in silicon or use **X** and **Y**. Depth increases downward. The vertical arrow component is positive upward. The curve follows the selected depth.

**Electrostatic potential** uses 1.80 V at the source contact. **Hole potential energy** uses that contact as its zero, so a 0.1 V drop lowers hole energy by 0.1 eV. **Hole concentration** is in cm⁻³. The D reference is the value beneath the drain contact.

**Force on hole** points with the **Electric field**. **Hole drift velocity** follows that force. **Hole diffusion velocity** points down the local concentration gradient. Their sum gives the mean velocity. At the oxide boundary the two vertical components cancel.

## Model and units

**Top** shows the [single-finger layout](../engine/mos-layout.js) for all 15 combinations of W and L. In this PMOS view, the P⁺ source and drain and the N⁺ tap share a schematic N-well. The first few nanometers of depth are enlarged.

At the default length, the 300 K calculation uses a 107 × 56 silicon mesh, a capacitive gate boundary and a fixed electron quasi-Fermi potential in the well. The effective donor density is 3 × 10¹⁶ cm⁻³ and the effective acceptor density in the P⁺ diffusions is 10¹⁸ cm⁻³. The threshold magnitude parameter is 0.49 V at zero body bias. The reference hole mobility is 150 cm²/(V·s) and the saturation speed is 80,000 m/s.

The solver exchanges electrons and holes and reverses signed voltages and doping to reuse the Poisson and continuity equations. It converts the fields back to PMOS polarity before sampling. With q positive, E = −∇ψ and F = qE. Drift is μE. Diffusion is −μVₜ ∇ln p. With p = nᵢ exp[(Vₚ − ψ)/Vₜ], their sum is −μ∇Vₚ. Here Vₜ is the thermal voltage. The hole quasi-Fermi potential Vₚ and electrostatic potential ψ share the same internal reference. The displayed curve shifts ψ by a constant so that the source contact reads 1.80 V.

The visible vacancy count samples charge integrated through the surface layer. The computed flux biases the direction of bond transfers. Individual paths and playback time are illustrative. Read the probe for physical values.

## Reproduce the measurements

Run **node --test tests/pmos-switch.cjs tests/mos-output.cjs tests/mos-size.cjs** for the bias and motion checks. Rebuild the standalone page with **node engine/build.cjs pmos-switch**.

## Source

[Hole motion](../models/pmos-switch/motion.js) · [Section solver](../engine/mos-section.js) · [Transport](../engine/continuity.js) · [Probe](../engine/field-view.js) · [Tests](../tests/pmos-switch.cjs)

[PMOS bias convention, UC San Diego](https://web.eng.ucsd.edu/ece/groups/electromagnetics/Classes/ECE65Fall2010/FN-Notes/main/transistor-1.pdf#page=23) · [Drift and diffusion, University of Illinois](https://courses.physics.illinois.edu/phys525/sp2024/units/Semiconductors.pdf#page=10)
