# Vertical NPN

[Open the interactive NPN](https://3d-silicon.linearili.com/npn/) · [Controls](../models/npn/controls.html)

<!-- walkthrough -->
## Follow an electron through the base

1. Select **Front** with **Cutaway depth** at **50%**. Set **VBE** to **0.750 V** and **VCE** to **1.000 V**. The emitter stays at **0 V**. Read **C, B, E, B, C** across **Metal 1**. Both B contacts show **0.750 V** and both C contacts follow **VCE**.
2. Click **Track an electron**. Follow the blue ring from the central N⁺ emitter into the pink P-well. Use **Pause** or the space bar to stop the motion.
3. Look below the emitter. The electron diffuses through the neutral base and crosses the violet base–collector depletion region. It enters the deep N-well, moves sideways and rises to one of the two C contacts in the section.
4. Compare **IC** and **IE** in the current readout. The emitter current equals the collector current plus the base current. The two C contacts connect to the same collector.

## Find the base current

1. Keep the same voltages. Set **Speed** to **0.5×** and watch the red holes near the P⁺ base contacts.
2. A blue bond electron fills an adjacent vacancy. The red hole moves the other way. Some holes enter the emitter. Others replace holes lost to recombination in the base.
3. Watch below the emitter. A blue electron and a red hole meet and overlap before the gold ring expands. A shrinking cyan ring marks a thermally generated pair.
4. Under **Layers**, switch **Moving bond electrons** off and back on to distinguish them from **Free electrons**. Turn on **Bound electrons** after zooming in to see the occupied bonds.

## Change the injection rate

1. Select **Gummel plot**. Set **VCE** to **1.000 V**. Drag the curve from **0.600 V** to **0.750 V**.
2. Read the blue collector and orange base current magnitudes on the logarithmic scale. The panel shows their signed values. At **0.750 V** the collector current is about **26.26 µA** and the base current is about **1.212 µA**.
3. Lower **VBE** to **0 V**. Let the last injected carriers leave. Thermal motion continues with the emitter junction at zero bias.

## Move into saturation

1. Return **VBE** to **0.750 V**. Choose **Output characteristic** and drag left to decrease **VCE**.
2. At **0.750 V**, B–C reaches zero bias. Lower **VCE** to **0.100 V**. Both junctions are now forward biased. The collector current remains positive.
3. At **0.025 V**, check the sign of the collector current. Injection from the collector competes with injection from the emitter. Compare the two directions in the P-well.

## Match the section to the layout

1. Select **3D** and press **Pause**. Drag **Cutaway depth** from **50%** to **0%**. Watch the front contacts and carriers come into view. Rotate the complete device to see how the two sides of each electrode join.
2. Choose **Top**. Under **Layers**, hide **METAL1** to reveal the red **DIFF** rings. Hide **CONT** to remove the green contacts. The emitter is the central square.
3. Turn **METAL1** back on. The base and collector conductors are open on one side. Both diffusion rings are closed. Return to **Front**. Move **Cutaway depth** from **0%** through the middle at **50%** and on to **90%**. The emitter disappears before the outer collector. Return to **50%** and press **Play**.

## Reverse the collector voltage

1. Set **VBE** to **−0.050 V** and **VCE** to **−0.800 V**. Read B–E and B–C. Only B–C is forward biased. Look for electrons crossing from the collector toward the emitter.
2. Return **VCE** to **−0.400 V**. Set **VBE** to **0.340 V**. The collector junction now has **0.740 V** forward bias. Watch the sign of **VCE** current and the direction of electron injection.
3. Each forward junction stops at **0.800 V**. Dragging C beyond the current B–C limit also moves B. The output plot spans the measured interval at fixed B.

## What the measurements cover

The top view shows the device footprint. The terminal currents are tabulated at 25 °C. Junction depths, depletion widths and individual carrier paths illustrate the vertical structure. The particle count compresses the current range.

## Compare two output curves

1. Press **Reset**. Select **Output characteristic**. Click the **VBE** number, enter **0.700 V** and press Enter. At **VCE 1.000 V**, read **IC 3.96 µA**.
2. Choose **Pin** and change **VBE** to **0.750 V**. The gold dashed line keeps the original curve. The blue curve now reaches **26.26 µA** at the same VCE.
3. Click **Sweep** or drag the curve to change only VCE. The sweep stops at the junction limit and reverses direction. Touch either voltage slider to stop it. Select **Unpin** to clear the comparison.
4. Switch to **Gummel plot**. Dragging now changes VBE. **Log** displays current magnitudes. Turn it off to see signs and zero crossings. The panel always reports signed currents.

<!-- /walkthrough -->

## Measurement and sign convention

The emitter reference is zero. VBC = VBE − VCE. Conventional IC and IB are positive into the collector and base. IE is positive out of the emitter, so IE = IC + IB. The panel shows IC/IB in forward active operation when IB exceeds 1 pA. Regions follow the external junction polarities. A weakly forward-biased junction can carry very little current. The signs alone do not quantify injection.

The [viewer data](../models/npn/device.json) describe one transistor at 25 °C with an area factor of one. Each current array holds 191 rows of VCE from −0.80 to +1.80 V. Each row sweeps max(VBE, VBC) from −0.80 to +0.80 V in 5 mV steps. The [interpolator](../engine/bipolar.js) uses separate stencils on each side of zero collector bias, signed current near zero and logarithms on smooth single-sign branches. The Gummel plot omits values below 1 fA. The output characteristic uses signed linear current and rescales with VBE. The sweep excludes reverse breakdown and permanent damage.

## From masks to motion

[The scene](../models/npn/scene.js) places the 5 × 5 µm emitter, two diffusion rings, three Metal 1 conductors and 237 contacts on the measured 20 × 20 µm footprint. The base has 51 contacts, the emitter 100 and the collector 86. The drawn junction contours use an expanded vertical scale. The violet widths vary approximately with the square root of the remaining barrier, with a lower visual limit in strong injection.

The N⁺ emitter injects electrons into the P-type base. Excess electrons diffuse toward the collector junction in forward active operation. Its field collects electrons into the N-type collector. Some carriers recombine in the base. Holes injected into the emitter also contribute to base current. The particle animation illustrates these separate contributions. The terminal sweep does not determine their individual rates or a transit time. When a bias changes, the electrical readings update immediately while previously injected carriers finish their paths.

The [validation checks](../tests/npn.cjs) cover every current sample, all contact rectangles, bond exchanges and the order of recombination events. Two additional local checks compare the model with the layout polygons and a separate set of 56 intermediate bias points.
