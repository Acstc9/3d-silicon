# Four-terminal NMOS

[Open the four-terminal model](https://3d-silicon.linearili.com/nmos/) · [Device physics](../models/nmos-switch/motion.js) · [Controls](../models/nmos-switch/controls.html) · [Transport test](../tests/transport.cjs)

**How can the electric force point left while electrons flow right?** The force controls the drift component. A local concentration gradient contributes diffusion. Near the drain the two components can point in opposite directions. The sign of their sum tells you which way the electron population moves on average.

<!-- walkthrough -->
## Set the operating point

1. Set the three terminal voltages. Read B, S, G and D on **Metal 1**. **Surface condition at probe X** describes the surface directly above the probe.
2. Choose **ID vs VDS** or **ID vs VGS** to set the horizontal axis. Drag the gold circle or press **Sweep**. The other two voltages stay fixed. Move the drain slider below zero to inspect the negative drain range.
3. Drag any voltage slider to stop the sweep. Carriers keep moving until you press **Pause**. Expand **Terminal currents** to read the other currents.

## Watch pinch-off and current saturation

1. Choose **Front** and set **Cutaway depth** to **50%**. Choose **ID vs VDS**. Set **Gate VGS** to **0.60 V** and **Bulk VBS** to **0.00 V**. Set **X · Position** to **+450 nm** and **Y · Depth** to **Surface**.
2. Drag **Drain VDS** to **0.10 V**. This holds the voltage while electrons keep moving. Follow the cyan edge under the gate. The surface stays in strong inversion across the channel. **Drain current** is about **195 nA**.
3. Move to **0.20 V**. The gold segment near D marks the part of the surface where electron density falls below Nₐ. At **X · Position +450 nm**, **Y · Depth Surface**, look for **Weak inversion** and a rightward **Net electron velocity** of about **7.8 km/s**. Follow the blue electrons across the gold segment into the drain.
4. Drag the gold circle on the current plot to **0.80 V**. The gold segment grows toward S. Current rises from **215 nA** at 0.20 V to **235 nA** at 0.80 V. The curve is much flatter here. Press **Sweep** to replay at the selected gate voltage.
5. To see where the extra voltage goes, choose **Electrostatic potential** and move X to **Gate center**. Compare **0.20 V** and **0.80 V** at the drain. The center changes by only about **2 mV**. Move X to **+580 nm** and repeat. Here the change is about **435 mV**.

## Move the cut

1. Select **3D** and press **Pause**. Move **Cutaway depth** to **0%** to see the whole device. Slide to **50%** to expose the channel and its probe.
2. Choose **Top** to see all the contacts. Return to **Front**. The cut stays at **50%**. Move past the far end of the channel to see the isolation, then return to **50%** and press **Play**.

## Form a channel before applying drain bias

1. Set **Gate VGS**, **Drain VDS** and **Bulk VBS** to **0.00 V**. Set **X · Position** to **Gate center** and **Y · Depth** to **Surface**. Choose **Electron concentration** above the position sliders.
2. Raise **Gate VGS** slowly to **1.80 V**. Watch the red holes retreat and blue electrons enter from both N⁺ regions. Look for **Strong inversion** under **Surface condition**.
3. Choose **Net electron velocity** above the arrow. At zero drain bias the average velocity is zero, even with a populated channel. Raise **Drain VDS** to **0.10 V**. The horizontal net velocity now points right toward D.

## Reproduce the drain-edge peak

1. Choose **Front**, set **Gate VGS** to **1.80 V**, **Drain VDS** to **0.10 V** and **Bulk VBS** to **0.00 V**. Press **Pause**. The probe still responds.
2. Set **Y · Depth** to **Surface**. Select **Electron concentration** and move **X · Position** from **+590 nm** to **+610 nm**. The gate edge lies at +600 nm. Use the arrow keys on the slider for fine steps. The local electron density falls to the right.
3. Leave X at **+610 nm**. Use the menu above the arrow. Compare **Horizontal** for **Electron drift velocity** (left), **Electron diffusion velocity** (right) and **Net electron velocity** (right). Diffusion slightly exceeds drift here.
4. Change **Drain VDS** to **0.00 V**. The two contributions cancel. Press **Play** to see that thermal motion continues.

## Change the body bias

1. In **Front**, set X to **Gate center**, Y to **Surface**, **Drain VDS** and **Bulk VBS** to **0.00 V** and **Gate VGS** to **0.60 V**. Check **Surface condition** for **Strong inversion**.
2. Keep the gate fixed. Set **Bulk VBS** to **−0.60 V**. The label changes to **Weak inversion**. More gate voltage is now needed to restore the same electron density.

## Read the profile and arrow together

1. Set **Gate VGS** to **1.80 V**, **Drain VDS** to **0.10 V** and **Bulk VBS** to **0.00 V**. At the gate center, switch from **Electrostatic potential** to **Electron potential energy**. The sign reverses because an electron has negative charge.
2. Use the arrow menu to compare **Electric field** and **Force on electron** at the same point. They point in opposite directions. The graph samples horizontally. The arrow also includes the vertical component.
3. Move **Y · Depth** down from **Surface**. Watch the curve change. **Surface condition** still samples the surface directly above the probe.

## Trace a thermal pair and locate the body tap

1. Choose **Front**. Expand **Terminal currents** and press **Track a thermally generated pair**. The gate holds its voltage. Follow the two marks from the cyan pulse to collection or recombination. A gold pulse marks recombination.
2. Choose **Top** to find B beside the source. In **3D**, rotate the device to connect this P⁺ tap to the P-type body. Return to **Front** for the probe.

## Reverse the drain bias

1. In **Front**, set **Gate VGS** to **1.20 V**, **Bulk VBS** to **0 V** and **Drain VDS** to **+0.10 V**. Read **Net electron velocity** at the center of the channel.
2. Move **Drain VDS** through zero to **−0.10 V**. Check the direction at the same point. The physical terminal names stay fixed.
3. Set **Drain VDS** to **0 V** and **Bulk VBS** to **+0.10 V**. Move **Gate VGS** down to **−0.60 V**. Inspect **Surface condition** and the terminal voltages.

The gate sweep covers −0.60 to +1.80 V and the drain sweep covers −0.20 to +1.80 V. The body control spans −0.60 to +0.15 V.

## Follow a forward-biased body diode

1. Choose **Front** and set **Cutaway depth** to **50%**. Set **Gate VGS** and **Bulk VBS** to **0.00 V**. Move **Drain VDS** to **−0.20 V**. The drain is now at **−0.20 V**. Expand **Terminal currents**. Under **Body diodes**, **B–S** reads zero and **B–D** reads **+0.20 V**.
2. Set **Bulk VBS** to **+0.15 V**. The drain junction now has **+0.35 V** across it and carries about **10.9 pA**. The source junction sees only **+0.15 V**.
3. Press **Play** if paused. Select **B–D** under **Track**. The blue electron comes from the N⁺ drain. The red vacancy travels from the body tap through the P-type substrate. Watch the two markers meet near the right junction before the gold pulse appears.
4. Move **Drain VDS** to **+0.20 V**. The drain junction is now reverse biased at **−0.05 V**. New forward injections there stop. Select **B–S** to follow the source junction instead.

## Follow injection through the body

1. In **Front**, set **Cutaway depth** to **50%**, **Gate VGS** to **−0.60 V**, **Drain VDS** to **0.40 V** and **Bulk VBS** to **+0.15 V**. Press **Play** if paused.
2. Expand **Terminal currents**. Select **B–S** under **Track**. Watch for electrons moving from the N⁺ source through the P body to the reverse-biased drain junction. These three regions form a lateral NPN.
3. Return **Bulk VBS** to **0.00 V**. Let any carrier already crossing finish. The forward injection from the source stops.
<!-- /walkthrough -->

## Terminal currents and transport through the body

The [current plot](../engine/mos-output.js) takes the marked point from the live section and samples the curve with a second copy of the same steady-state solver. Positive terminal current enters the device. Each terminal reading includes its share of the junction currents below. Gate DC current is zero and the four signed currents sum to zero.

The [body path](../engine/mos-body-path.js) samples the depth of a crossing from the computed carrier flux below the shallow extensions at mid-channel. The animation shows representative paths. The integrated flux already includes this transport. There is no separate fitted NPN gain.

## Why current continues after pinch-off

At fixed gate voltage, raising the drain voltage reduces inversion charge near the drain. The cyan contour follows the first depth where electron concentration falls to the body acceptor density, $N_A=3\times10^{16}$ cm⁻³. The gold surface marker and the shaded part of the profile share the same lateral limits. They mark $n<N_A$ in the channel. Electrons still occupy and cross this region. **Surface condition** refers to the probe's X position, so the first gold patch can appear beside the probe while its own reading still says **Strong inversion**.

The horizontal electron flux density is $n v_{\mathrm{net},x}$. At +450 nm, increasing $V_{DS}$ from 0.15 to 0.20 V lowers $n$ from about $3.35\times10^{16}$ to $1.50\times10^{16}$ cm⁻³ while the mean horizontal velocity rises from 3.46 to 7.80 km/s. **Drain current** integrates electron flux over the full cross section. Most of the additional voltage falls near the drain, so the source end supplies electrons at nearly the same rate. This is current saturation. A small positive slope remains in this model.

The long-channel estimate $V_{DS,\mathrm{sat}}\approx V_{GS}-V_{\mathrm{th}}$ gives 0.11 V here. The numerical model solves for the concentration profile continuously. The curve bends gradually and the gold marker follows the density criterion, so the two observations need not occur at exactly 0.11 V.

## Body diode current

The two rows use VBS and VBD = VBS − VDS. Positive voltage and conventional current run from the P-type body to the N⁺ terminal. The two junctions have equal areas. At zero bias the net branch current vanishes. A negative reading represents reverse leakage. One aA is 10⁻¹⁸ A.

For each junction the [DC model](../engine/body-diodes.js) uses Vₜ = kT/q at 300 K. The reference current I₀.₃ is 1.579 pA per 0.48 × 3 µm² diffusion, based on a nominal DC sweep with source, drain and gate tied together.

With Iₛ = I₀.₃ / expm1(0.30 V / Vₜ), the forward branch uses I = Iₛ × expm1(V / Vₜ). For reverse bias the readout fits the linear segment and leakage plateau of that sweep with I = Iₛ × max(−1, V / Vₜ). The change in slope near −26 mV comes from this approximation. The [tests](../tests/body-diodes.cjs) also compare the two branch currents with the gate driven and the drain reversed.

The probe reports channel transport separately. The branch estimate uses terminal voltages and neglects series drops, avalanche, self-heating and permanent damage. Event timing compresses the current range for visibility. Vacancies move by bond exchanges. Existing carriers can finish recombining after the bias changes.

## Horizontal velocity at the drain edge

| Horizontal component at +610 nm, $V_{DS}=0.10$ V | Direction | Approximate speed |
| --- | --- | ---: |
| Electron drift velocity | Left, toward S | 8,517 m/s |
| Electron diffusion velocity | Right, toward D | 8,686 m/s |
| Net electron velocity | Right, toward D | 168 m/s |

The [output test](../tests/mos-output.cjs) checks terminal currents, curve samples, the inversion contour and transport through the body. The [transport test](../tests/transport.cjs) computes the three readings before rounding. At +610 nm the density is about $1.05\times10^{18}$ cm⁻³, or 1.05 times the density under the drain contact. Immediately to the left, the gate has drawn even more electrons to the surface. The local density therefore falls to the right. Comparing the average channel density with the bulk drain density would miss that slope.

This peak depends on the modeled gate edge, junction profile and carrier statistics. Moving the probe a few nanometers into silicon changes the curve. The location and height are predictions of this example.

## Surface condition

**Surface condition** samples the silicon surface at the probe's current X, even when the probe is deeper. Over the N⁺ extensions the label identifies source or drain. Elsewhere the model applies the following tests in order, using the local electron density $n$, hole density $p$ and body acceptor density $N_A$.

| First condition met | Label |
| --- | --- |
| $p>N_A$ | Accumulation |
| $n<p$ | Depletion |
| $n<N_A$ | Weak inversion |
| $n\ge N_A$ | Strong inversion |

A surface label describes one position. The carrier concentration varies continuously with depth. Violet shading follows the fraction of holes missing relative to neutral P silicon.

## Read the probe

X increases toward the drain. Y measures depth **down** from the silicon surface. The vector readout takes **up** as positive vertically. The first few nanometers are enlarged on screen. Calculations use physical distances.

- **Electrostatic potential** is in volts, referenced to the silicon under the source contact. An electron feels an electric force toward increasing potential.
- **Electron potential energy** is $-qV$ in joules for $q>0$. Its numerical value in eV equals the negative of the displayed voltage.
- **Electron concentration** is in cm⁻³. The surface profile uses a logarithmic scale to show the low-density segment. Other slices use a linear scale with D as the density under the drain contact.
- **Probe profile** plots a horizontal slice at the selected depth. Its slope gives the horizontal contribution only. **Probe arrow** includes the vertical contribution too. Arrow lengths use a compressed scale. The numeric values retain physical units.

Switch between **Electric field** and **Force on electron** at a fixed point. The arrows reverse because $\mathbf E=-\nabla\psi$ and $\mathbf F_e=-q\mathbf E$. A field of 1 V/µm produces a force magnitude of about 0.1602 pN on one electron.

## Where the numbers come from

[`mosSection`](../engine/mos-section.js) couples the [Poisson solver](../engine/poisson.js) to the [steady electron continuity solver](../engine/continuity.js) at each bias. The mesh has 107 horizontal positions and 56 depths. It resolves the gate edges with 4 nm spacing and the first vertical interval with 0.25 nm.

| Input | Value |
| --- | --- |
| Gate width and length | 3.00 µm and 1.20 µm |
| Temperature and thermal voltage | 300 K and 25.85 mV |
| $n_i$, $N_A$, $N_D$ | $10^{10}$, $3\times10^{16}$, $10^{18}$ cm⁻³ |
| Low-field electron mobility and saturation speed | 300 cm²/(V·s) and $10^5$ m/s |
| Zero-body-bias threshold parameter and body coefficient | 0.49 V and 0.42 V½ |
| $V_{GS}$, $V_{DS}$, $V_{BS}$ | −0.60 to +1.80 V, −0.20 to +1.80 V, −0.60 to +0.15 V |

The unknowns are electrostatic potential $\psi$ and electron quasi-Fermi potential $V_n$. Holes stay in equilibrium with the body at $V_B$. With Boltzmann statistics, the charge and electrostatic potential satisfy

$$
n=n_i\exp[(\psi-V_n)/V_T],\qquad
p=n_i\exp[(V_B-\psi)/V_T],
$$

$$
\nabla\cdot(\epsilon_\mathrm{Si}\nabla\psi)=-q(p-n+N_D-N_A).
$$

The source and drain contacts fix both potentials. The deep body fixes the electrostatic potential. The gate acts through an oxide capacitance boundary. Electron flux through all boundaries except the two electron contacts is zero. The displayed voltage subtracts $V_T\ln(N_D/n_i)$ from the solver's $\psi$ to place the source at zero.

The continuity solver uses Scharfetter–Gummel fluxes and solves for $\exp(-V_n/V_T)$. In consistent units the effective mobility is $\mu=\mu_0/\sqrt{1+(\mu_0|\mathbf E|/v_{sat})^2}$ and $D=\mu V_T$. The [probe](../engine/field-view.js) evaluates the following mean electron velocities.

$$
\mathbf v_\mathrm{drift}=-\mu\mathbf E,\qquad
\mathbf v_\mathrm{diff}=-D\nabla\ln n,\qquad
\mathbf v_\mathrm{net}=\mu\nabla V_n.
$$

The last expression follows by adding the first two and substituting the expression for $n$. The probe uses the gradient of $V_n$ directly so nearly canceling drift and diffusion terms do not lose precision. Electron motion is opposite to conventional electron current.

## Drain current and animation

For the grounded source and body, positive electron flow from S toward D gives a positive conventional current entering D. With $q>0$ and device width $W$, the channel contribution is

$$
I_{D,\mathrm{transport}}=qW\int n(x,h)v_{\mathrm{net},x}(x,h)\,dh.
$$

The [output plot](../engine/mos-output.js) converts normalized flux to amperes by multiplying by $q W N_D \mu_0$ with W in cm. Blue tracers use an enlarged population at low charge and a speed limit for visibility. Read velocities from the probe.

## Geometry and thermal events

**Top** shows the one-finger [nmos2v layout reference](../engine/nmos2v.js) from a TSMC 180 nm layout in Cadence Virtuoso. It has six contacts on each diffusion and two on the gate extension. The four-terminal illustration adds a separate P⁺ body tap. **3D** and **Front** enlarge shallow regions. The junction contours, doping and transport parameters are teaching inputs. The layout dimensions alone do not determine them.

Expand **Terminal currents** and select **Track a thermally generated pair**. The gate holds its current voltage. Follow the electron and hole from the cyan pulse to collection or recombination. A gold pulse marks recombination. The animation samples these events separately from the steady electron continuity equation. It does not calculate a leakage current in amperes.

## Verify the implementation

Run `node --test tests/nmos-layout.cjs tests/nmos-switch.cjs tests/mos-output.cjs tests/transport.cjs`. The [layout test](../tests/nmos-layout.cjs) checks the original contacts and conductor footprints. The [switching test](../tests/nmos-switch.cjs) checks gate sweeps, charge exchange and thermal events. The [transport test](../tests/transport.cjs) exercises an exact two-path example and 165 bias changes, checks integrated flux conservation and prints the +610 nm experiment.

For the carrier symbols and the origin of the junction field, see the [PN junction guide](pn-junction.md).
