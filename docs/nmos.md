# Four-terminal NMOS

[Open the four-terminal model](https://3d-silicon.linearili.com/nmos/) · [Device physics](../models/nmos-switch/motion.js) · [Controls](../models/nmos-switch/controls.html) · [Transport test](../tests/transport.cjs)

[MOS physics, temperature and noise](mos-physics.md) · [Experiments checked against the model](../tests/mos-size.cjs)

<!-- walkthrough -->
## Set the operating point

Start each comparison at the stated bias. Use the probe for a point in silicon and **ID** for current through the whole terminal. For temperature and noise, follow **MOS physics** in the full guide.

1. Press **Reset**. Start with **W 3.00 µm**, **L 1.20 µm**, **VGS 0.60 V**, **VDS 0.10 V** and **VBS 0.00 V**. The source stays at **0.00 V**. Read the four terminal voltages on **Metal 1**. With S grounded, the gate voltage equals VGS.
2. Drag a slider or click the number and press Enter. Select **Electron concentration**. Drag the hollow ring along the profile to move **X**. Use **Y** to move below the surface. Click **ID** to see the other terminal currents.
3. Choose **ID vs VDS** or **ID vs VGS** in the same menu. Dragging this curve changes just its horizontal voltage. **Sweep** runs that voltage back and forth. Touch a slider to stop the sweep. Use a negative VDS to see the negative drain range.

## Read the force at one point

1. Press **Reset**. Select **Front**, **Cutaway depth 50%** and **Electrostatic potential**. Set **VDS 0.80 V**. Keep **VGS 0.60 V**, **VBS 0.00 V** and **Y Surface**.
2. Compare **X +440 nm** with **+460 nm**. The potential rises from **0.115 V** to **0.144 V** toward D. An electron feels a force toward higher potential.
3. Return to **+450 nm**. Choose **Force on electron** above the arrow. **Horizontal** points right. The vertical component comes from the change with depth. To check it, compare the surface with a point just below it at the same X.

## Watch pinch-off and current saturation

1. Press **Reset**. Choose **Front**, **Cutaway depth 50%**, **Electron concentration**, **X +450 nm** and **Y Surface**. At **VDS 0.10 V**, the cyan contour reaches past the probe. The surface density here is about **9.2 × 10¹⁶ cm⁻³**.
2. Raise only **VDS** to **0.20 V**. The surface density falls to about **1.5 × 10¹⁶ cm⁻³**. Gold marks the part below the **3 × 10¹⁶ cm⁻³** body acceptor density at this length. **Net electron velocity** still points right.
3. The drain end now has less gate drive available to hold electrons at the surface. Set **VDS 0.80 V**, keep it fixed and raise **VGS** from **0.60** to **0.80 V**. The probe returns to strong inversion. Watch the gold segment shrink.

## Locate the extra drain voltage

1. Press **Reset**. Choose **Front** and **Electrostatic potential**. Keep **VGS 0.60 V**, **VBS 0.00 V** and **Y Surface**. At **X 0 nm**, change **VDS** from **0.20** to **0.80 V**. The potential rises by only **2 mV**.
2. Repeat the same voltage change at **X +580 nm**. The potential rises from **0.186 V** to **0.621 V**. Most of the extra 0.60 V appears near the drain. The sparsely populated region needs a steeper potential slope to carry the current.
3. Choose **ID vs VDS**. At **0.10**, **0.20** and **0.80 V**, read about **8.02**, **10.15** and **10.76 µA**. The curve flattens. The start of the gold segment shifts toward S, shortening the strongly inverted channel. This is channel-length modulation. Electrons flow toward D, so conventional current enters D.

## Compare gate control at two depths

1. Press **Reset**. Choose **Front** and **Electrostatic potential**. Set **VDS 0.05 V** and keep **X 0 nm**, **VBS 0.00 V**. Raise **VGS** from **0.20** to **0.28 V**. At **Y Surface** the potential rises by about **62 mV**.
2. Repeat at **Y 100 nm** and **300 nm**. The change shrinks to **22 mV**, then to less than **1 mV**. Charge in the silicon screens the gate. Return to **Y Surface**.
3. Choose **ID vs VGS** and turn on **Log**. Compare those same two gate settings. ID goes from **1.75 nA** to **16.9 nA**. An 80 mV gate change gives roughly a tenfold change in current magnitude here. The gate change per factor of ten is the subthreshold swing.

## Compare W and L

1. Press **Reset** and choose **Top**. Increase **W** from **3.00** to **4.00 µm**. Count the contacts on one diffusion. The count goes from six to eight. Return to **W 3.00 µm**.
2. Choose **Front**. Set **X +300 nm** and choose **ID vs VDS**. Press **Pin** and change **L** from **1.20** to **0.18 µm**. The dashed gold curve holds the first result. The live current at **0.10 V** changes from **8.02** to **37.75 µA**. The probe moves to **+45 nm**, halfway from the center to the gate edge.
3. Press **Unpin**. Look at the gate contact in **Top**. On the short device, the polysilicon widens just beyond the active region to accommodate a contact.

## Measure drain-induced barrier lowering

1. Press **Reset**, choose **Front** and set **L 0.18 µm**, **VGS 0.40 V** and **VDS 0.05 V**. Leave **VBS** at zero. Select **Electrostatic potential** at **X 0 nm**, **Y Surface**.
2. Raise **VDS** to **1.80 V**. The center moves from about **−0.137 V** to **−0.084 V**. Higher potential reduces the energy barrier for electrons. Repeat at **L 1.20 µm**. The center changes by less than 1 mV.
3. Return to **L 0.18 µm** and **VDS 0.05 V**. Select **ID vs VGS**, enable **Log**, then press **Pin**. Raise **VDS** to **1.80 V**. The blue curve reaches the same current magnitude at a lower gate drive. Divide this horizontal shift by the 1.75 V drain step to estimate DIBL.
4. At **1.67 µA** in magnitude, the short device needs about **0.429 V** and **0.379 V**. Press **Unpin** and repeat at **L 1.20 µm**, using **0.25 µA**. The gate readings are about **0.393 V** and **0.378 V**. These crossings use interpolation between the slider steps.
5. Now compare just the **0.05 V** readings. Shortening L raises the required gate drive from **0.393 V** to **0.429 V** in this device. DIBL compares two drain voltages at one length.

## Check the drift speed

1. Press **Reset**. Choose **Front**, **L 0.18 µm**, **VGS 0.60 V**, **VDS 0.80 V** and **VBS 0 V**. Set **X +80 nm** and **Y Surface**.
2. Select **Electric field** above the arrow. Raise **VDS** from **0.80** to **1.80 V**. The magnitude increases from about **17** to **43 V/µm**.
3. Repeat with **Electron drift velocity**. Its magnitude rises from **98.2** to **99.7 km/s**, approaching the model limit of **100 km/s**. The **Net electron velocity** also includes diffusion. The arrow measures motion at this point. Check the slope of the output curve separately for current saturation.

## Move the cut

1. Press **Reset**. Select **3D** and press **Pause**. Move **Cutaway depth** to **0%** to see the whole device. Slide to **50%** to expose the channel and its probe.
2. Choose **Top** to see all the contacts. Return to **Front**. The cut stays at **50%**. Move past the far end of the channel to see the isolation, then return to **50%** and press **Play**.

## Form a channel before applying drain bias

1. Set **VGS**, **VDS** and **VBS** to **0.00 V**. Set **X** to **Gate center** and **Y** to **Surface**. Choose **Electron concentration** above the position sliders.
2. Raise **VGS** slowly to **1.80 V**. Watch the red holes retreat and blue electrons enter from both N⁺ regions. Watch the cyan contour extend under the gate.
3. Choose **Net electron velocity** above the arrow. At zero drain bias the average velocity is zero, even with a populated channel. Raise **VDS** to **0.10 V**. The horizontal net velocity now points right toward D.

## Reproduce the drain-edge peak

1. Choose **Front**, set **VGS** to **1.80 V**, **VDS** to **0.10 V** and **VBS** to **0.00 V**. Press **Pause**. The probe still responds.
2. Set **Y** to **Surface**. Select **Electron concentration** and move **X** from **+590 nm** to **+610 nm**. The gate edge lies at +600 nm. Use the arrow keys on the slider for fine steps. The electron density falls to the right. Compare neighboring samples at the same depth, even inside the N⁺ region.
3. Leave X at **+610 nm**. Use the menu above the arrow. Compare **Horizontal** for **Electron drift velocity** (left), **Electron diffusion velocity** (right) and **Net electron velocity** (right). Diffusion slightly exceeds drift here.
4. Change **VDS** to **0.00 V**. The two contributions cancel. Press **Play** to see that thermal motion continues.

## Change the body bias

1. In **Front**, set X to **Gate center**, Y to **Surface**, **VDS** and **VBS** to **0.00 V** and **VGS** to **0.60 V**. Read **Electron concentration** at X = 0.
2. Keep the gate fixed. Set **VBS** to **−0.60 V**. The surface density drops below the acceptor density. More gate voltage is now needed to restore the same electron density.

## Read the profile and arrow together

1. Set **VGS** to **1.80 V**, **VDS** to **0.10 V** and **VBS** to **0.00 V**. At the gate center, switch from **Electrostatic potential** to **Electron potential energy**. The sign reverses because an electron has negative charge.
2. Use the arrow menu to compare **Electric field** and **Force on electron** at the same point. They point in opposite directions. The graph samples horizontally. The arrow also includes the vertical component.
3. Move **Y** down from **Surface**. Watch the curve change.

## Trace a thermal pair and locate the body tap

1. Choose **Front**. Expand **ID** and press **Track a thermally generated pair**. The gate holds its voltage. Follow the two marks from the cyan pulse to collection or recombination. A gold pulse marks recombination.
2. Choose **Top** to find B beside the source. In **3D**, rotate the device to connect this P⁺ tap to the P-type body. Return to **Front** for the probe.

## Reverse the drain bias

1. In **Front**, set **VGS** to **1.20 V**, **VBS** to **0 V** and **VDS** to **+0.10 V**. Read **Net electron velocity** at the center of the channel.
2. Move **VDS** through zero to **−0.10 V**. Check the direction at the same point. The physical terminal names stay fixed.
3. Set **VDS** to **0 V** and **VBS** to **+0.10 V**. Move **VGS** down to **−0.60 V**. Inspect **Electron concentration** and the terminal voltages.

The gate sweep covers −0.60 to +1.80 V and the drain sweep covers −0.20 to +1.80 V. The body control spans −0.60 to +0.15 V.

## Follow a forward-biased body diode

1. Choose **Front** and set **Cutaway depth** to **50%**. Set **VGS** and **VBS** to **0.00 V**. Move **VDS** to **−0.20 V**. The drain is now at **−0.20 V**. Expand **ID**. Under **Body diodes**, **B–S** reads zero and **B–D** reads **+0.20 V**.
2. Set **VBS** to **+0.15 V**. The drain junction now has **+0.35 V** across it and carries about **10.9 pA**. The source junction sees only **+0.15 V**.
3. Press **Play** if paused. Select **B–D** under **Track**. The blue electron comes from the N⁺ drain. The red vacancy travels from the body tap through the P-type substrate. Watch the two markers meet near the right junction before the gold pulse appears.
4. Move **VDS** to **+0.20 V**. The drain junction is now reverse biased at **−0.05 V**. New forward injections there stop. Select **B–S** to follow the source junction instead.

## Follow injection through the body

1. In **Front**, set **Cutaway depth** to **50%**, **VGS** to **−0.60 V**, **VDS** to **0.40 V** and **VBS** to **+0.15 V**. Press **Play** if paused.
2. Expand **ID**. Select **B–S** under **Track**. Watch for electrons moving from the N⁺ source through the P body to the reverse-biased drain junction. These three regions form a lateral NPN.
3. Return **VBS** to **0.00 V**. Let any carrier already crossing finish. The forward injection from the source stops.
<!-- /walkthrough -->

## Terminal currents and transport through the body

The [current plot](../engine/mos-output.js) and the ID row use one [DC interpolation](../engine/mos-dc.js) for one finger at 300 K. The fit covers three widths, five lengths, 81 gate settings, 51 drain settings and eight body settings. The VGS and VDS axes are referenced to S. VBS means VB − VS. Positive current enters a terminal.

The table stores quantized log conductance after subtracting the junction contribution. Interpolation uses neighboring samples on each voltage axis. Multiplying by the signed drain bias restores the channel current through zero. The terminal calculation includes the fitted junction branches and high-field substrate current. The gate DC current is zero, and the four currents sum to zero. The two branch rows report the isolated diode estimates.

Across 7,020 independent validation points, the relative interpolation error stayed below 1.17% for ID and 2.05% for IB for current magnitudes of at least 1 pA. The [size tests](../tests/mos-size.cjs) check signed currents and threshold crossings.

## Extract a threshold consistently

Use |ID| = 100 nA × W/L with W and L in the same units. At W = 3 µm the target is 1.67 µA for L = 0.18 µm and 0.25 µA for L = 1.20 µm. Divide the drop in gate drive at that current by the drain step of 1.75 V. The apparent DIBL is about 28 mV/V for the short device and 8 mV/V for the long one. At low drain bias these data show a reverse short-channel trend. A simple uniformly doped device can show the opposite trend. The current curves alone do not identify the implant profile.

## What the probe measures

The probe samples a separate two-dimensional teaching model driven by the same geometry and voltages. Its internal density, velocity and potential come from a coupled field and transport calculation. The visible tracer count and the probe flux do not set the calibrated terminal current. At fixed L, changing W scales the conducting width and the contacts. The central section assumes uniform behavior along W.

The section uses an effective body density of 3 × 10¹⁶ × (1.20/L)^1.25 cm⁻³ with L in micrometers. The zero-body-bias threshold parameter is 0.49 + 0.11 × (1 − L/1.20) V. These are illustrative length-dependent inputs. The effective density also sets the cyan and gold contour criterion. The current-based thresholds above come from the terminal curves.

The [body path](../engine/mos-body-path.js) samples the depth of a crossing from the computed carrier flux below the shallow extensions at mid-channel. The animation shows representative paths. The section flux includes this transport. There is no separate fitted NPN gain.

## Why current continues after pinch-off

The gate attracts negative charge. With the gate fixed, the rising channel voltage near the drain leaves less gate-to-channel voltage there. The gate supports less inversion charge at that end. The density can fall even though electrons feel a force toward higher electrostatic potential. The slope gives the force. The population also depends on how many carriers enter and leave.

For the same steady current, a less conductive segment needs more voltage drop. That is why the probe shows a large change near the drain and little change near the source. At a fixed device size a larger gate overdrive typically delivers more current and needs more drain voltage for saturation.

At the default length, the cyan contour follows the first depth where electron concentration falls to the body acceptor density, $N_A=3\times10^{16}$ cm⁻³. The gold surface marker and the shaded part of the profile share the same lateral limits. They mark $n<N_A$ in the channel. Electrons still occupy and cross this region.

The horizontal electron flux density is $n v_{\mathrm{net},x}$. At +450 nm, increasing $V_{DS}$ from 0.15 to 0.20 V lowers $n$ from about $3.35\times10^{16}$ to $1.50\times10^{16}$ cm⁻³ while the mean horizontal velocity rises from 3.46 to 7.80 km/s. A section current requires integrating the flux over the full cross section. Most of the additional voltage falls near the drain, so the source end supplies electrons at nearly the same rate. This is current saturation. A small positive slope remains in this model.

The long-channel estimate $V_{DS,\mathrm{sat}}\approx V_{GS}-V_{\mathrm{th}}$ gives 0.11 V here. The numerical model solves for the concentration profile continuously. The curve bends gradually and the gold marker follows the density criterion, so the two observations need not occur at exactly 0.11 V.

## Body diode current

The two rows use VBS and VBD = VBS − VDS. Positive voltage and conventional current run from the P-type body to the N⁺ terminal. The two junctions have equal areas. At zero bias the net branch current vanishes. A negative reading represents reverse leakage. One aA is 10⁻¹⁸ A.

For each junction the [DC model](../engine/body-diodes.js) uses Vₜ = kT/q at 300 K. The reference current I₀.₃ is 1.579 pA per 0.48 × 3 µm² diffusion, with source, drain and gate tied together. The branch scale follows the change in diffusion area and perimeter at each width.

With Iₛ = I₀.₃ / expm1(0.30 V / Vₜ), the forward branch uses I = Iₛ × expm1(V / Vₜ). For reverse bias the readout approximates the linear segment and leakage plateau with I = Iₛ × max(−1, V / Vₜ). The change in slope near −26 mV comes from this approximation. The [tests](../tests/body-diodes.cjs) also compare the two branch currents with the gate driven and the drain reversed.

The probe reports channel transport separately. The branch estimate uses terminal voltages and neglects series drops, avalanche, self-heating and permanent damage. Event timing compresses the current range for visibility. Vacancies move by bond exchanges. Existing carriers can finish recombining after the bias changes.

## Horizontal velocity at the drain edge

| Horizontal component at +610 nm, $V_{DS}=0.10$ V | Direction | Approximate speed |
| --- | --- | ---: |
| Electron drift velocity | Left, toward S | 8,517 m/s |
| Electron diffusion velocity | Right, toward D | 8,686 m/s |
| Net electron velocity | Right, toward D | 168 m/s |

The [output test](../tests/mos-output.cjs) checks terminal currents, curve samples, the inversion contour and transport through the body. The [transport test](../tests/transport.cjs) computes the three readings before rounding. At +610 nm the density is about $1.05\times10^{18}$ cm⁻³, or 1.05 times the density under the drain contact. Immediately to the left, the gate has drawn even more electrons to the surface. The local density therefore falls to the right. Comparing the average channel density with the bulk drain density would miss that slope.

This peak depends on the modeled gate edge, junction profile and carrier statistics. Moving the probe a few nanometers into silicon changes the curve. The location and height are predictions of this example.

## Read the channel at a point

Compare the electron concentration at the selected X with the acceptor reference on the surface graph. Two positions can differ by orders of magnitude at the same gate voltage. Violet shading follows the fraction of holes missing relative to neutral P silicon.

## Read the probe

X increases toward the drain. Y measures depth **down** from the silicon surface. The vector readout takes **up** as positive vertically. The first few nanometers are enlarged on screen. Calculations use physical distances.

- **Electrostatic potential** is in volts, referenced to the silicon under the source contact. An electron feels an electric force toward increasing potential.
- **Electron potential energy** is $-qV$ in joules for $q>0$. Its numerical value in eV equals the negative of the displayed voltage.
- **Electron concentration** is in cm⁻³. The surface profile uses a logarithmic scale to show the low-density segment. Other slices use a linear scale with D as the density under the drain contact.
- The spatial profile plots a horizontal slice at the selected depth. Its slope gives the horizontal contribution only. **Probe arrow** includes the vertical contribution too. Arrow lengths use a compressed scale. The numeric values retain physical units.

Switch between **Electric field** and **Force on electron** at a fixed point. The arrows reverse because $\mathbf E=-\nabla\psi$ and $\mathbf F_e=-q\mathbf E$. A field of 1 V/µm produces a force magnitude of about 0.1602 pN on one electron.

## Where the numbers come from

[`mosSection`](../engine/mos-section.js) couples the [Poisson solver](../engine/poisson.js) to the [steady electron continuity solver](../engine/continuity.js) at each bias. The default mesh has 107 horizontal positions and 56 depths. The lateral mesh follows the selected L. It resolves the gate edges with 4 nm spacing and the first vertical interval with 0.25 nm.

| Input | Value |
| --- | --- |
| Default width and length | 3.00 µm and 1.20 µm |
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

This integral is a conservation check for the section solver. Blue tracers use an enlarged population at low charge and a speed limit for visibility. Read velocities from the probe.

## Geometry and thermal events

**Top** shows the [single-finger layout](../engine/mos-layout.js). At the default size it has six contacts on each diffusion and two on the gate extension. At L below 0.42 µm the landing widens to 0.42 µm. The four-terminal illustration adds a separate P⁺ body tap. **3D** and **Front** enlarge shallow regions. The junction contours, doping and transport parameters are teaching inputs. The layout dimensions alone do not determine them.

Expand **ID** and select **Track a thermally generated pair**. The gate holds its current voltage. Follow the electron and hole from the cyan pulse to collection or recombination. A gold pulse marks recombination. The animation samples these events separately from the steady electron continuity equation. It does not calculate a leakage current in amperes.

## Verify the implementation

Run `node --test tests/nmos-layout.cjs tests/nmos-switch.cjs tests/mos-output.cjs tests/mos-size.cjs tests/transport.cjs`. The [layout test](../tests/nmos-layout.cjs) checks the original contacts and conductor footprints. The [switching test](../tests/nmos-switch.cjs) checks gate sweeps, charge exchange and thermal events. The [transport test](../tests/transport.cjs) exercises an exact two-path example and 165 bias changes, checks integrated flux conservation and prints the +610 nm experiment.

For the carrier symbols and the origin of the junction field, see the [PN junction guide](pn-junction.md).
