# Visualizing Voltage

[Open the model](https://3d-silicon.linearili.com/visualizing-voltage/) · [RF Effects](https://3d-silicon.linearili.com/rf-effects/)

<!-- walkthrough -->
## Charge a wire with one open end

1. Start in **3D** at **0 V** with **Random motion** off. Press **Play** if motion is paused.
2. Click **+5 V**. Watch the left contact. Electrons leave through that face as the wire charges. The right end stays open.
3. Wait for **Wire charge** to settle at +1.894 pC. The red plus signs mark a deficit of electrons. The directed motion stops while the meter holds +5.00 V.
4. Click **−5 V**. Electrons enter through the same contact. When the meter settles, the wire holds −1.894 pC and the surface signs have reversed.
5. Turn on **Random motion**. Even at a steady voltage, individual electrons move in three dimensions. Click **Pause** to examine one frame.

## Where does the voltage drop?

1. Turn **Random motion** off. Set **+5 V** and let the dial settle. Choose **Cross section** and **Electrostatic potential**. Press **Ground** to point the probe straight down.
2. Click **Center** and then **Surface**. Both read 5.00 V. The copper is 0.60 mm in radius. The flat part of the curve spans the whole radius.
3. Set **Radius r** to 1.20 mm. Halfway across the air gap, the reading is 2.10 V. Click **Ground** to read 0.00 V. The full voltage drop lies in the gap.
4. Move **Section x** from 2.00 to 10.00 mm. The sample of electrons changes. Repeat the center and surface readings. The voltage stays the same along the wire.

## Compare field, force and charge

1. Keep **+5 V**. Click **Ground**, then set **Radius r** to 1.20 mm. Select **Electric field**. The arrow points down toward ground and the reading is 3.82 kV/m.
2. Without moving the probe, switch to **Force on electron**. The arrow reverses. The force on a test electron is 0.612 fN toward the wire. Click **Center** and both magnitudes fall to zero.
3. Select **Net charge density**. Click **Ground**, then **Surface**. The underside of the wire reads +59.20 nC/m². Click the top of the disk, then **Surface** again. The reading there is about +29.60 nC/m².
4. Return to **Ground**. The plane directly below the wire reads −29.60 nC/m². Try **−5 V** at the same locations. Charge signs and arrow directions reverse.
<!-- /walkthrough -->

## What changes when the voltage rises?

The source connects the entire left face of the copper wire to one terminal and the plane to the other. As the source raises the voltage, it removes electrons through that contact. Electrons throughout the copper shift slightly. In equilibrium the tiny electron deficit lies at the surface, with the highest density on the side closest to the plane. The plane carries the opposite charge.

A voltmeter compares two points. Here the plane sets the 0 V reference. The charges on both conductors establish the potential throughout the space between them. In the copper, the potential is uniform. In the gap, the potential changes fastest near the underside of the wire. An electron feels a force toward increasing potential. Compare the slope of the curve and the two arrow directions on the downward path. [MIT, electric potential and images](https://web.mit.edu/6.013_book/www/chapter4/4.html) · [Georgia Tech, surface charge](https://physicsbook.gatech.edu/Surface_Charge_Distributions)

At +5 V the 12 mm segment is short about 11.82 million electrons out of roughly 1.15 × 10²¹ conduction electrons. The meter and charge readout use that physical scale. The animation enlarges the displacements so that you can see the redistribution. The signs on the rim represent net surface charge. The blue spheres sample mobile electrons.

## Reading the controls

- **Source voltage** sets the target. The dial, charge, curve and probe follow the instantaneous wire voltage. With motion paused, changing the target sets the voltage immediately.
- **Section x** measures distance from the source contact. The ring in 3D and the disk seen from the open end share the same particles. The disk samples a thin slice within 0.66 mm of the ring.
- Drag across the plot to move the probe. Drag in the cross section to change its direction. **Surface** keeps this direction. **Ground** restores the path to the plane. On an oblique path the graph ends in air.
- Field and force readings give magnitudes. The arrows show directions. At either metal surface, the probe reports the field just outside the metal. Net charge uses C/m³ in the volume and nC/m² on the surfaces.
- **Random motion** adds free flights and scattering. Leave it off to isolate the small directed shift. **Speed** changes playback only. Reset restores the starting geometry, controls and sample.

## Calculation

The [electrostatic solution](../engine/cylinder-plane.js) treats the wire as a long circular cylinder above an infinite conducting plane in air. It neglects fringing at the ends, the source housing and the edges of the drawn plane. Each frame uses electrostatic equilibrium at the displayed voltage. The charge estimate scales with the length shown.

For radius $a=0.60$ mm, axis height $h=1.80$ mm and length $L=12$ mm, set $b=\sqrt{h^2-a^2}$ and $\alpha=\operatorname{acosh}(h/a)$. The capacitance per length is $C'=2\pi\epsilon_0/\alpha$, about 31.56 pF/m. The wire charge is $Q=C'LV$. The number of electrons added relative to the neutral wire is $-Q/e$.

At height $y$ above the plane and lateral offset $z$ from the axis, the potential in air is

$$
\phi(y,z)=\frac{V}{2\alpha}\ln\!\left(\frac{(y+b)^2+z^2}{(y-b)^2+z^2}\right).
$$

The field is $\mathbf E=-\nabla\phi$, the force is $-e\mathbf E$ and the sheet charge is $\sigma=\epsilon_0\mathbf E_{\rm air}\cdot\hat{\mathbf n}$ with the normal directed out of the metal. Integrating around the wire gives $C'V$ per unit length.

The [motion model](../models/visualizing-voltage/motion.js) spreads the charging flow across the contact. Its axial flux decreases to zero at the open end. The transverse flow supplies the changing surface charge, with zero divergence in the interior. The animation enlarges the resulting first-order displacements and slows the voltage transition. It does not predict the charging time or a transient voltage drop along the wire.

Random motion samples semiclassical free flights near the Fermi surface, with isotropic scattering and reflecting copper boundaries. The illustrative speed and path length are rescaled for viewing. The [copper values at room temperature](https://www.copper.org/publications/pub_list/pdf/7014.pdf#page=71) and [Fermi speed and electron density](https://hyperphysics.phy-astr.gsu.edu/hbase/Tables/semgap2.html) give a relaxation time of about 24.3 fs and a mean free path near 38 nm.

[Rendering and controls](../models/visualizing-voltage/scene.js) · [Numerical and motion checks](../tests/visualizing-voltage.cjs)
