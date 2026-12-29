# NMOS switching

[Open the four-terminal model](https://silicon-3d.pages.dev/nmos/) · [Device physics](../models/nmos-switch/motion.js) · [Controls](../models/nmos-switch/controls.html) · [Transport test](../tests/transport.cjs)

**How can the electric force point left while electrons flow right?** The force controls the drift component. A local concentration gradient contributes diffusion. Near the drain the two components can point in opposite directions. The sign of their sum tells you which way the electron population moves on average.

## Reproduce the drain-edge peak

1. Choose **Front**. Drag **Gate** to **1.80 V** to take manual control. Set **Drain** to **0.10 V** and **Bulk** to **0.00 V**. The source is the 0 V reference.
2. Select **Electron concentration** and set **Y · Depth** to **Surface**. Move **X · Position** from **+590 nm** to **+610 nm**. The gate edge lies between these points, at +600 nm.
3. At +610 nm, switch the menu above the arrow between the three velocity readings. Compare the **Horizontal** components. The arrow shows the full two-dimensional vector.
4. Change **Drain** to **0.00 V**. Drift and diffusion balance even though the individual electrons still move.

| Horizontal component at +610 nm, $V_{DS}=0.10$ V | Direction | Approximate speed |
| --- | --- | ---: |
| Electron drift velocity | Left, toward S | 8,517 m/s |
| Electron diffusion velocity | Right, toward D | 8,686 m/s |
| Net electron velocity | Right, toward D | 168 m/s |

The [transport test](../tests/transport.cjs) computes the three readings before rounding. At +610 nm the density is about $1.05\times10^{18}$ cm⁻³, or 1.05 times the density under the drain contact. Immediately to the left, the gate has drawn even more electrons to the surface. The local density therefore falls to the right. Comparing the average channel density with the bulk drain density would miss that slope.

This peak depends on the modeled gate edge, junction profile and carrier statistics. Moving the probe a few nanometers into silicon changes the curve. The location and height are predictions of this example.

## Watch the channel form

Keep **Front** selected. Set the drain to 0 V and move the probe to the gate center. Raise the gate from 0 V to 1.80 V. Holes retreat, leaving fixed ionized acceptors. Electrons supplied by both N⁺ contacts populate the surface. The inversion layer can form with zero steady net flow between the contacts. Now raise the drain voltage and compare the net velocity at the same position.

Move **Bulk** toward −0.60 V. The body effect raises the gate voltage required to reach the same inversion condition. **Cycle** repeats the gate sweep. **Pause** freezes motion while leaving the bias and probe controls active.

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
- **Electron concentration** uses a linear scale in cm⁻³. The D reference is the density under the drain contact.
- **Probe profile** plots a horizontal slice at the selected depth. Its slope gives the horizontal contribution only. **Probe arrow** includes the vertical contribution too. Arrow lengths use a compressed scale. The numeric values retain physical units.

Switch between **Electric field** and **Force on electron** at a fixed point. The arrows reverse because $\mathbf E=-\nabla\psi$ and $\mathbf F_e=-q\mathbf E$. A field of 1 V/µm produces a force magnitude of about 0.1602 pN on one electron.

## Where the numbers come from

[`mosSection`](../models/nmos-switch/motion.js) couples the [Poisson solver](../engine/poisson.js) to the [steady electron continuity solver](../engine/continuity.js) at each bias. The mesh has 107 horizontal positions and 56 depths. It resolves the gate edges with 4 nm spacing and the first vertical interval with 0.25 nm.

| Input | Value |
| --- | --- |
| Gate width and length | 3.00 µm and 1.20 µm |
| Temperature and thermal voltage | 300 K and 25.85 mV |
| $n_i$, $N_A$, $N_D$ | $10^{10}$, $3\times10^{16}$, $10^{18}$ cm⁻³ |
| Low-field electron mobility and saturation speed | 300 cm²/(V·s) and $10^5$ m/s |
| Zero-body-bias threshold parameter and body coefficient | 0.49 V and 0.42 V½ |
| $V_{GS}$, $V_{DS}$, $V_{BS}$ | 0 to 1.80 V, 0 to 0.20 V, −0.60 to 0 V |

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

## Geometry and thermal events

**Top** shows the one-finger [nmos2v layout reference](../engine/nmos2v.js) from a TSMC 180 nm layout in Cadence Virtuoso. It has six contacts on each diffusion and two on the gate extension. The four-terminal illustration adds a separate P⁺ body tap. **3D** and **Front** enlarge shallow regions. The junction contours, doping and transport parameters are teaching inputs. The layout dimensions alone do not determine them.

Under **Source of Bulk Leak Current**, select **Track a thermally generated pair**. The gate holds its current voltage. Follow the electron and hole from the cyan pulse to collection or recombination. A gold pulse marks recombination. The animation samples these events separately from the steady electron continuity equation. It does not calculate a leakage current in amperes.

## Verify the implementation

Run `node --test tests/nmos-layout.cjs tests/nmos-switch.cjs tests/transport.cjs`. The [layout test](../tests/nmos-layout.cjs) checks the original contacts and conductor footprints. The [switching test](../tests/nmos-switch.cjs) checks gate sweeps, charge exchange and thermal events. The [transport test](../tests/transport.cjs) exercises an exact two-path example and 165 bias changes, checks integrated flux conservation and prints the +610 nm experiment.

For the carrier symbols and the origin of the junction field, see the [PN junction guide](pn-junction.md).
