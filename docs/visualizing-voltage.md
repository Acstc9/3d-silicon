# Visualizing Voltage

[Open the model](https://3d-electronics.linearili.com/visualizing-voltage/) · [Circuit Fundamentals](https://3d-electronics.linearili.com/circuit-fundamentals/)

<!-- walkthrough -->
## Follow the external connection

1. In **3D**, choose **Stop** and turn off **Random thermal motion**. Follow the top brush through the gold socket, thin lead and silver end plate into the wire. The lower brush connects to the ground plane. The far end of the wire is open.
2. Start playback and select **+20** under **Shaft speed**. As the voltage rises, the blue markers in the thin lead move left toward the upper brush. When it falls they move right. Watch the arrow over the lead change direction.
3. Drag **Rotor angle** to 0° to hold the peak. **Wire voltage** reads +5.00 V. At 90° it reads 0 V. At 180° it reads +5.00 V again. The two copper segments have exchanged brushes.
4. Hold 180° and set **Shaft speed** to +12.0 rad/s. The wire now reads +3.00 V. Set −20 rad/s. The surface signs reverse as electrons are added.

## Does inward motion crowd the center?

1. Choose **Cross section**. Keep **Random thermal motion** off. Set **Section x** to 6.00 mm. Set **Shaft speed** to +20 rad/s and **Rotor angle** to 90°.
2. Drag **Rotor angle** from 90° to 180°. Follow one ring inward. The voltage rises from 0 to +5 V. Switch to **3D** and repeat. The spacing along the wire increases.
3. Select **Net charge density**. Compare **Center** and **Surface** at 180°. The bulk reads 0 C/m³. The underside of the wire reads +59.20 nC/m². Click **Ground** then **Surface** if the probe points elsewhere.
4. Return to **Cross section** and choose **−20**. The rings expand and the surface charge reverses. **Center** still reads 0 C/m³. Inward motion through the side of a small cylinder can balance outward flow through its end.

## Where does the voltage drop?

1. In **Cross section** set **Shaft speed** to +20 rad/s and **Rotor angle** to 180°. Choose **Electrostatic potential** and click **Ground** to aim the probe straight down.
2. Compare **Center** with **Surface**. Both read 5.00 V. At **Radius r** = 1.20 mm, halfway across the vacuum gap, the reading is 2.10 V. At **Ground** it is 0.00 V.
3. Set **Radius r** back to 1.20 mm. Choose **Electric field**. The field points down and reads 3.82 kV/m. Switch to **Force on electron**. The force is 0.612 fN upward.
4. At **Center**, the voltage is 5.00 V while field and force are zero. Change **Section x**. At this fixed angle the voltage is the same along the open wire.

## When does the far end respond?

1. Set **Shaft speed** to +20 rad/s and select **Switch on**. The switch connects the running generator at its 0° peak to an initially discharged wire. Time zero shows the open contact.
2. Choose **20** under **Time**. Compare **Section x** at 4.00 mm and 8.00 mm. The first point reads 2.50 V and 23.65 mA. The second still reads zero. The change has traveled about 6 mm.
3. Keep the probe at 8.00 mm. Compare **40** and **60**. The voltage changes from 2.50 to 5.00 V and the current falls to zero. The open end reflects the arriving change.
4. Choose **82**. Every section now reads 5.00 V and 0.00 mA. **Replay** repeats the connection. Return to **3D** for the much slower shaft rotation.
<!-- /walkthrough -->

## Two clocks

The default view follows the instantaneous pulsating brush voltage as the crank turns. The time it takes a change to propagate down this short wire is negligible on the mechanical clock. **Switch on** resolves a single fast connection on a separate clock. The model places a matched series resistance inside the generator. Initially the source resistance and line share the open-circuit voltage equally. The wave travels in vacuum at c, reaching the 12 mm end in 40.03 ps. The reflected voltage adds and the reflected current cancels. The generator absorbs the return after 80.06 ps. At 20 rad/s the shaft turns less than two billionths of a radian in that interval.

The upper graph in Switch on shows line voltage between conductor and plane at each section. The blue tracers on the outer layer shift in proportion to the signed charge that has passed their starting section. The gain makes that drift visible. The arrow follows the front. The line model treats the thin contact as electrically short and uses a lossless wire for this time interval. [Step response](../engine/step-line.js) · [Transmission lines](https://3d-electronics.linearili.com/transmission-line/)

## What the blue markers show

The metal contact covers the left end of the copper. The thin lead displays a representative row of markers. Its diameter and spacing make the direction of transfer visible. Actual electrons occupy many paths through the lead. Raising the wire voltage relative to GND removes electrons through that contact. As the wire settles, the net charge is confined to its surface. The resulting charge distribution on the wire and its surroundings determines the voltage relative to GND. Copying the same marker positions into a different environment would not tell you the voltage. [MIT, electric potential and images](https://web.mit.edu/6.013_book/www/chapter4/4.html) · [Georgia Tech, surface charge](https://physicsbook.gatech.edu/Surface_Charge_Distributions)

The blue spheres trace an enlarged average displacement. The rings are evenly spaced tracking marks, with more points on the longer circumferences. Actual conduction electrons have no fixed rings. The surface signs show polarity and their brightness follows the magnitude of the voltage. For this geometry at +5 V, the wire has lost about one conduction electron in 10¹⁴. The number of spheres on the screen is a sampling choice.

The section projects the closest marker along each of 48 paths. A projection hides the changing axial spacing. The three-dimensional volume of a small group stays constant as its transverse area shrinks and its length increases. Charge density comes from the field solution. At steady voltage the ordered markers hold their positions, even though microscopic motion continues.

## Controls and scale

- **Shaft speed** drives the same [hand-cranked generator](https://3d-electronics.linearili.com/generating-voltage/) in a fixed −1 T field along Y. The wire is enlarged relative to the machine. The top brush supplies the wire through a stationary socket. The bottom brush is the reference.
- **Rotor angle** pauses the mechanical clock. Changing speed on a paused frame compares the voltage at the same angular position. During playback the shaft accelerates toward a new speed. **Switch on** always triggers at 0°.
- **Section x** measures distance from the contact. Drag in the disk to set the probe direction, or drag along the curve to set its radius. **Surface** keeps the current direction. **Ground** restores the downward path.
- The disk enlarges the copper relative to the air gap. Use the linear plot or the **Radius r** reading for distances. The flat part of the potential curve spans the 0.60 mm radius.
- The ground plate remains the 0 V reference. Symbols on the wire show the average polarity around it. For the actual angular variation, select **Net charge density** and compare opposite points on the rim. Surface values use the vacuum-side field. Field and force readouts show magnitudes, with arrows for direction.
- **Random thermal motion** adds scattering. This view samples a thin slab around the chosen section. Turning it off restores the ordered sampling pattern. **Speed** changes playback only.

## Calculation

The [electrostatic solution](../engine/cylinder-plane.js) treats the wire as a long circular cylinder above an infinite conducting plane in vacuum. It neglects fringing at the ends, the generator and the edges of the drawn plane. Each frame uses electrostatic equilibrium at the displayed voltage. The charge estimate scales with the length shown.

For radius $a=0.60$ mm, axis height $h=1.80$ mm and length $L=12$ mm, set $b=\sqrt{h^2-a^2}$ and $\alpha=\operatorname{acosh}(h/a)$. The capacitance per length is $C'=2\pi\epsilon_0/\alpha$, about 31.56 pF/m. The wire charge is $Q=C'LV$. The number of electrons added relative to the neutral wire is $-Q/e$.

At height $y$ above the plane and lateral offset $z$ from the axis, the potential in vacuum is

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

[Next · Visualizing Current](https://3d-electronics.linearili.com/visualizing-current/)
