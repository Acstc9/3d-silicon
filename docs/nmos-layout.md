# NMOS layout

[Layout geometry](../engine/nmos2v.js) · [Viewer](../models/nmos/scene.js) · [Footprint checks](../tests/nmos-layout.cjs) · [Four-terminal switching guide](nmos.md)

<!-- walkthrough -->
Open **Exports/nmos.html** for the one-finger NMOS layout. The gate crosses a single active strip. The two rows of contacts land on the source and drain.

## Find all fourteen contacts

1. Select **Top** and expand **Layers**. Keep **DIFF**, **POLY1**, **CONT** and **METAL1** visible. Find the blue gate between the two cyan source and drain conductors.
2. Hide **METAL1**. Count the green **CONT** squares. There are six on each side of the gate and two on the gate extension outside the red active region.
3. Toggle **POLY1**. The red **DIFF** strip continues underneath it. Restore both layers. The crossing sets the gate length of **1.20 µm** across a channel **3.00 µm** wide.

## Follow a connection down to silicon

1. Choose **3D** and set **Cutaway depth** to **0%**. Rotate slightly to see the three cyan conductors. The contact plugs are gold in 3D.
2. Toggle **Metal 1** and **Contacts** separately. Look at the base of each gold plug. The source and drain plugs land on doped silicon. The two gate plugs land on the extension of the polysilicon.
3. Choose **Front**. Move **Cutaway depth** to **50%**. Find N⁺ on each side under the two conductors. The gate contacts sit outside this center section. Return to **Top** to find them again.

## Expose the gate oxide

1. Choose **Front**. Under **Layers**, hide **Polysilicon** and **Sidewall spacers**. Zoom into the center. Toggle **Gate oxide** and watch the thin layer directly above the silicon surface.
2. Toggle **STI** to identify the deeper isolation outside the active region. Use **Reset view and layers** to restore the original view.
<!-- /walkthrough -->

## Geometry

This is the static TSMC 180 nm layout reference. The plan uses the measured nmos2v contact centers, gate and active outlines and three Metal 1 runs. The viewer enlarges the gate oxide for visibility. The junction profile and spacers illustrate a cross section. The [switching model](https://3d-silicon.linearili.com/nmos/) adds a body tap and voltage controls.

## Verify the implementation

Run `node tests/nmos-layout.cjs` to compare the footprints, then `node engine/build.cjs nmos` to generate the standalone file.
