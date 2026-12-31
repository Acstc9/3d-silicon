# Visualizing Voltage

[Open the model](https://3d-silicon.linearili.com/visualizing-voltage/) · [RF Effects](https://3d-silicon.linearili.com/rf-effects/)

<!-- walkthrough -->
## Follow electrons through the contact

1. Start at **Stop** (0 V) in **3D** with **Random thermal motion** off. Press **Play** if paused.
2. Select **+5 m/s** under **Rod velocity**. The generator drives the wire to +5 V. Watch a single row of blue dots travel from the silver end plate to the upper rail on the left. The far end is open.
3. Wait for **Wire voltage** to settle. The drift stops. Red plus signs stay on the wire, marking an electron deficit at its surface.
4. Change **Rod velocity** from +5.00 to +3.00 m/s. The wire settles at +3.00 V. The wire is still positive, yet electrons now enter it. The direction follows the change in voltage.
5. Choose **−5 m/s**. The blue minus signs mark an electron excess. Turn on **Random thermal motion** at a fixed voltage to see motion without sustained drift. Click **Pause** to hold one frame.

## Does inward motion crowd the center?

1. Turn off **Random thermal motion**, press **Play** if paused, and choose **Stop**. Choose **Cross section** at **Section x** = 6.00 mm. The four rings mark positions sampled in the copper. The movement is magnified.
2. Click **+5 m/s**. Follow one ring inward. Switch to **3D** and repeat the same voltage change. Along the wire the markers move toward the source and their spacing increases.
3. Choose **Net charge density**. Click **Center**. The copper bulk reads 0 C/m³. Click **Ground** and then **Surface** to read +59.20 nC/m² on the underside of the wire.
4. In **Cross section**, click **−5 m/s**. The rings expand and the surface charge reverses. At **Center**, the bulk still reads 0 C/m³. Inward flow through the side of a small cylinder can balance outward flow through its end.

## Where does the voltage drop?

1. Set **+5 m/s** and wait for +5.00 V. Select **Cross section** and **Electrostatic potential**. Click **Ground** to aim the probe straight down.
2. Compare **Center** with **Surface**. Both read 5.00 V. Set **Radius r** to 1.20 mm. Halfway across the vacuum gap the reading is 2.10 V. At **Ground** it is 0.00 V.
3. Set **Radius r** back to 1.20 mm. Choose **Electric field**. The field points down and reads 3.82 kV/m. Switch to **Force on electron**. The force is 0.612 fN upward.
4. Click **Center** and compare all three quantities there. The potential is 5.00 V while the field and force are zero. Move **Section x** and repeat. The steady voltage is the same along the open wire.

## When does the far end respond?

1. Select **+5 m/s**, then **Switch on**. This experiment connects an already moving generator to a discharged wire. The connection closes at time zero. The graph now runs along the wire. The white ring selects a section.
2. Choose **20** under **Time**. Move **Section x** to 4.00 mm, then 8.00 mm. The first point reads 2.50 V and 23.65 mA. The second still reads zero. The change has traveled about 6 mm.
3. Keep the probe at 8.00 mm. Compare **40** and **60**. The voltage changes from 2.50 to 5.00 V and the current falls to zero. The open end reflects the arriving change.
4. Choose **82**. Every section now reads 5.00 V and 0.00 mA. **Replay** repeats the connection. Return to **3D** or **Cross section** to look at the settled charge.
<!-- /walkthrough -->

## Two clocks

The default view follows slow adjustments. **Switch on** resolves a single fast connection on a separate clock. The model places a matched series resistance inside the generator. Initially the source resistance and line share the open-circuit voltage equally. The wave travels in vacuum at c, reaching the 12 mm end in 40.03 ps. The reflected voltage adds and the reflected current cancels. The generator absorbs the return after 80.06 ps. At this scale its displacement is less than a nanometer.

The upper graph in Switch on shows line voltage between conductor and plane at each section. The blue tracers on the outer layer shift in proportion to the signed charge that has passed their starting section. The gain makes that drift visible. The arrow follows the front. The line model treats the thin contact as electrically short and uses a lossless wire for this time interval. [Step response](../engine/step-line.js) · [Transmission lines](https://3d-silicon.linearili.com/transmission-line/)

## What the blue markers show

The metal contact covers the left end of the copper. The thin lead displays a representative row of markers. Its diameter and spacing make the direction of transfer visible. Actual electrons occupy many paths through the lead. Raising the wire voltage relative to GND removes electrons through that contact. As the wire settles, the net charge is confined to its surface. The resulting charge distribution on the wire and its surroundings determines the voltage relative to GND. Copying the same marker positions into a different environment would not tell you the voltage. [MIT, electric potential and images](https://web.mit.edu/6.013_book/www/chapter4/4.html) · [Georgia Tech, surface charge](https://physicsbook.gatech.edu/Surface_Charge_Distributions)

The blue spheres trace an enlarged average displacement. The rings are evenly spaced tracking marks, with more points on the longer circumferences. Actual conduction electrons have no fixed rings. The surface signs show polarity and their brightness follows the magnitude of the voltage. For this geometry at +5 V, the wire has lost about one conduction electron in 10¹⁴. The number of spheres on the screen is a sampling choice.

The section projects the closest marker along each of 48 paths. A projection hides the changing axial spacing. The three-dimensional volume of a small group stays constant as its transverse area shrinks and its length increases. Charge density comes from the field solution. At steady voltage the ordered markers hold their positions, even though microscopic motion continues.

## Controls and scale

- **Rod velocity** drives the same [sliding generator](https://3d-silicon.linearili.com/generating-voltage/) with a 1 m rod and a fixed −1 T field along Z. Its upper rail contacts the wire. The lower rail connects to GND. The drawing enlarges the wire relative to the rod. The probe and curve follow the instantaneous wire voltage. The animation pauses at the end of a stroke. **Play** starts another pass. Adjusting velocity while paused shows the new equilibrium.
- **Section x** measures distance from the contact. Drag in the disk to set the probe direction, or drag along the curve to set its radius. **Surface** keeps the current direction. **Ground** restores the downward path.
- The disk enlarges the copper relative to the air gap. Use the linear plot or the **Radius r** reading for distances. The flat part of the potential curve spans the 0.60 mm radius.
- The ground plate remains the 0 V reference. Symbols on the wire show the average polarity around it. For the actual angular variation, select **Net charge density** and compare opposite points on the rim. Surface values use the vacuum-side field. Field and force readouts show magnitudes, with arrows for direction.
- **Random thermal motion** adds scattering. This view samples a thin slab around the chosen section. Turning it off restores the ordered sampling pattern. **Speed** changes playback only.

## Calculation

The [electrostatic solution](../engine/cylinder-plane.js) treats the wire as a long circular cylinder above an infinite conducting plane in vacuum. It neglects fringing at the ends, the generator and the edges of the drawn plane. Each frame uses electrostatic equilibrium at the displayed voltage. The charge estimate scales with the length shown.

For radius $a=0.60$ mm, axis height $h=1.80$ mm and length $L=12$ mm, set $b=\sqrt{h^2-a^2}$ and $\alpha=\operatorname{acosh}(h/a)$. The capacitance per length is $C'=2\pi\epsilon_0/\alpha$, about 31.56 pF/m. The wire charge is $Q=C'LV$. The number of electrons added relative to the neutral wire is $-Q/e$.

At height $y$ above the plane and lateral offset $z$ from the axis, the potential in air is

$$
\phi(y,z)=\frac{V}{2\alpha}\ln\!\left(\frac{(y+b)^2+z^2}{(y-b)^2+z^2}\right).
$$

The field is $\mathbf E=-\nabla\phi$, the force is $-e\mathbf E$ and the sheet charge is $\sigma=\epsilon_0\mathbf E_{\rm air}\cdot\hat{\mathbf n}$ with the normal directed out of the metal. Integrating around the wire gives $C'V$ per unit length.

## Motion and charge conservation

The [motion model](../models/visualizing-voltage/motion.js) follows the circumferential average during slow charging. For uniform conductivity and a full-face contact, each length of wire accepts the same charge increment in this approximation. The axial current decreases linearly from the contact to zero at the open end. Flow through the cylindrical side of any interior volume balances the difference in current through its ends.

Let $x$ run from the contact to $L$, let $r$ denote the distance from the axis, and let $N$ be the number of conduction electrons in the neutral segment. For a change $dQ$, define $du=dQ/(2eN)$. In the metal the mean electron displacement satisfies

$$
dx=-2(L-x)\,du,\qquad dr=-r\,du.
$$

The [tracer map](../engine/round-wire.js) uses the same magnification for both components. For a displayed increment $u$, transverse area scales by $\exp(-2u)$ and axial spacing by $\exp(2u)$. Their product is one. The plate takes current over the full end face. The single row in the lead samples the same signed charge change on a separate spatial scale. The simulation slows the transition between equilibrium solutions. The plotted field omits the very small internal driving field during charging.

Random thermal motion samples semiclassical free flights near the Fermi surface, with isotropic scattering and reflecting copper boundaries. The illustrative speed and path length are rescaled for viewing. The [copper values at room temperature](https://www.copper.org/publications/pub_list/pdf/7014.pdf#page=71) and [Fermi speed and electron density](https://hyperphysics.phy-astr.gsu.edu/hbase/Tables/semgap2.html) give a relaxation time of about 24.3 fs and a mean free path near 38 nm.

[Rendering and controls](../models/visualizing-voltage/scene.js) · [Numerical and motion checks](../tests/visualizing-voltage.cjs)

[Next · Visualizing Current](https://3d-silicon.linearili.com/visualizing-current/)
