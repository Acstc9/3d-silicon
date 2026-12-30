# Vertical PNP

[Open the interactive PNP](https://3d-silicon.linearili.com/pnp/) · [Layout](../models/pnp/scene.js) · [Carrier motion](../models/pnp/motion.js)

<!-- walkthrough -->
## Follow a hole into the substrate

1. Choose **Front** and set **Cutaway depth** to **50%**. Set **VBE** to **−0.750 V** and **VCE** to **−1.000 V**. The emitter is at **0 V**. Read **C, B, E, B, C** across **Metal 1**. Both B contacts show **−0.750 V** and both C contacts follow **VCE**.
2. Click **Track a hole**. Follow the red ring from the central P⁺ emitter down through the blue N-well. Pause in the well and look for a blue bond electron moving opposite the vacancy.
3. Continue through the violet base–collector boundary into the P substrate. The hole travels toward a P⁺ collector tap. The two outer contacts in the section share one collector.
4. To see recombination, watch the shorter paths below the emitter. An electron arrives from the base contact, overlaps a hole and fills it. A gold ring follows the overlap. A cyan ring at the well floor marks a thermally generated pair.

## Compare the currents

1. Choose **Gummel plot**. Keep **VCE** at **−1.000 V**. Move **VBE** from **−0.600 V** to **−0.750 V**. The chart shows magnitudes. Read the signed currents in the panel.
2. At **−0.750 V**, look for about **−10.92 µA** at C and **−4.14 µA** at B. Compare their sum with the emitter current.
3. Select **Output characteristic**. Drag the operating point toward **0 V**. Watch the B–C junction change from reverse to forward bias and the collector current change sign.

## Exchange the injecting terminal

1. Set **VBE** to **+0.050 V** and **VCE** to **+0.800 V**. B–E is reverse biased and B–C is forward biased. Look for holes crossing from the collector toward the emitter.
2. Return **VCE** to **+0.400 V**. Move **VBE** to **−0.340 V**. Both junctions now have forward bias. The collector junction has the stronger drive. Compare the signs of the two terminal currents and follow the holes from the outer P⁺ contacts.
3. Both forward junction voltages stop at **0.800 V**. Moving C can move B to stay inside the measured range.

## Inspect the two metal levels

1. Select **Top**. Turn **METAL2** and **VIA12** off under **Layers**. Locate the emitter rectangle and the two separate collector rails.
2. Restore both layers. The second metal bridges the collector rails and crosses the emitter lead. Only a via connects the two metal levels.
3. Return to **3D** and drag **Cutaway depth** from **0%** to **50%**. The N-well forms the base. The surrounding P substrate serves as collector.

## Compare two output curves

1. Press **Reset**. Select **Output characteristic**. Click the **VBE** number, enter **−0.700 V** and press Enter. At **VCE −1.000 V**, read **IC −1.63 µA**.
2. Choose **Pin** and change **VBE** to **−0.750 V**. The gold dashed line keeps the original curve. The blue curve now reaches **−10.92 µA** at the same VCE.
3. Click **Sweep** or drag the curve to change only VCE. The sweep stops at the junction limit and reverses direction. Touch either voltage slider to stop it. Select **Unpin** to clear the comparison.
4. Switch to **Gummel plot**. Dragging now changes VBE. **Log** displays current magnitudes. Turn it off to see signs and zero crossings. The panel always reports signed currents.

<!-- /walkthrough -->

## Geometry and measured currents

The top view shows the 19 × 19 µm footprint. Its central P⁺ emitter is 5 × 5 µm. The layout has 81 contacts and 18 vias. The vertical scale and junction depth are illustrative. In the physical device the collector is shared with the P substrate. The voltage controls describe a single device referenced to its emitter.

The [table](../models/pnp/device.json) describes one transistor at 25 °C with an area factor of one. VBE = VB − VE and VCE = VC − VE. Conventional IC and IB are positive into C and B. IE is positive out of E, so IE = IC + IB. The forward active PNP therefore shows negative IC, IB and IE. The plotted magnitudes use a logarithmic scale down to 1 fA. The output plot uses signed collector current.

The [interpolator](../engine/bipolar.js) uses 191 collector rows and 321 base points per row. The two coordinates are −VCE and max(−VBE, −VBC). Each bias point uses the same table for both the curve and panel. The animation samples representative paths on the silicon lattice. Their number and timing compress the current range. Reverse breakdown and damage are outside the sweep.
