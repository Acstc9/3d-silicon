# PN junction

[Open the model](https://3d-silicon.linearili.com/pn-junction/) · [Junction physics](../models/pn-junction/motion.js) · [Scene and controls](../models/pn-junction/scene.js) · [Tests](../tests/pn-junction.cjs)

**Why can a reverse-biased diode collect an electron?** The barrier opposes an electron trying to cross from N to P. An electron already on the P side approaches the same barrier from the other direction. If it reaches the depletion region, the electric field sweeps it into N.

<!-- walkthrough -->
Start with **Formation** to see how the barrier forms. Use **Bias** to change it with the external voltage source. P is on the left and N is on the right. The **+** beside the meter marks the higher voltage. The signs swap when you reverse the bias and disappear at zero.

## Watch the junction form

1. Choose **Formation**. Drag the **Formation timeline** to the left. Moving the slider pauses the animation. At **Intrinsic silicon**, follow the bonds across the whole crystal.
2. Advance to **Doping**. Look for gold B⁻ on the left and green P⁺ on the right. A phosphorus donor releases an electron. A boron acceptor takes a bond electron and leaves a hole. The charged dopants stay on their lattice sites.
3. Move slowly through **Diffusion** and **Built-in field**. Electrons spread from N to P and holes from P to N. Watch the violet band widen as the exposed ions create a field pointing from N to P.
4. Stop at **Equilibrium** and press **Play** if paused. Mobile charges still move. Drift and diffusion balance for each species. Use **Replay formation** to start again.

## Find the source of reverse current

1. Choose **Bias**. Set **Bias (P − N)** to **0.00 V** and read **Junction barrier**. It is about **0.62 V**. Set **−0.30 V**. The barrier rises to **0.92 V**, the violet region widens and the **Origin** menu appears.
2. Choose **P-side electron** and let the animation play. Follow the next marked blue sphere on the left. Once it reaches the violet region, the field sweeps it to the right into N.
3. Switch to **N-side hole**. Follow the marked red vacancy from the right toward P. Then select **Depletion pair** and look inside the violet region. The electron and hole start together and separate in opposite directions.
4. Return to **All origins**. Watch several events. Each choice highlights a path that can contribute to reverse current.

## Compare forward bias

1. Move **Bias (P − N)** from **0.00 V** to **+0.30 V**. Look for a **0.32 V** barrier and a narrower violet band. The reverse-only menu disappears.
2. Watch carriers cross the junction and follow the external leads to the contacts. The source maintains the bias while the contacts replace or remove charge. Return to **0.00 V** and compare the current ratio.

## Follow a single bond

1. Set **Speed** to **0.25×**. Under **Layers**, keep **Crystal lattice**, **Bond electrons** and **Holes** visible. Watch a neighboring electron fill a red vacancy. The vacancy moves the other way.
2. Use **Pause** or the space bar to freeze the frame. A cyan pulse marks thermal generation. A gold pulse marks recombination. At **1×**, one second of playback advances the teaching clock by a quarter of a second.
<!-- /walkthrough -->

## Carrier symbols

| Mark | What to follow |
| --- | --- |
| Blue sphere | A mobile conduction electron |
| Red ring | A vacancy in a bond. A neighboring valence electron fills it, moving the vacancy the other way. |
| Gold B⁻ and green P⁺ | Fixed ionized boron on the P side and phosphorus on the N side |
| Violet shading | The local fraction of majority carriers depleted relative to neutral material |
| Cyan and gold pulses | Thermal pair generation and electron–hole recombination, respectively |

## Bias, barrier and width

P is on the left, N on the right. The model uses a symmetric abrupt silicon junction at 300 K. The bias is $V=V_P-V_N$. The thermal voltage is $V_T=kT/q$ with $q>0$. The zero-bias built-in potential is $V_{bi}=24V_T$, about 0.6204 V.

The displayed barrier is the electrostatic potential rise from P to N. An electron moving from N to P must climb the energy $q\Delta\psi$.

$$
\Delta\psi=V_{bi}-V,\qquad
\frac{W(V)}{W(0)}=\sqrt{\frac{V_{bi}-V}{V_{bi}}}.
$$

| Bias | Displayed barrier | Width relative to zero bias |
| --- | ---: | ---: |
| −0.30 V | 0.92 V | 1.22 |
| 0.00 V | 0.62 V | 1.00 |
| +0.30 V | 0.32 V | 0.72 |

In [`setBias` and `potential`](../models/pn-junction/motion.js), the zero-bias half-width is 1.12 scene units. Let $s$ be $2x/W$ clipped to $[-1,1]$, with the metallurgical junction at $x=0$. The code returns electron potential energy in units of $kT$, relative to the N plateau.

$$
\frac{U_e}{kT}=\frac{\Delta\psi}{V_T}
\begin{cases}
1-(1+s)^2/2 & s<0 \\
(1-s)^2/2 & s\ge 0
\end{cases}
$$

The panel plots electrostatic potential, which rises where electron energy falls. Its slope gives the triangular field $E_x=-d\psi/dx$. The force $-qE_x$ points toward N. The violet opacity varies continuously as $1-\exp[-U_e(|x|)/kT]$. This mirrored profile explains why the depletion edges look soft.

## Reading the current

The display uses the ideal diffusion current normalized by the saturation current $I_S$.

$$
\frac{I}{I_S}=\exp(V/V_T)-1.
$$

At zero bias the ratio is zero. At −0.30 V it is close to −1. The three **Origin** examples illustrate paths for minority carriers. Thermal generation inside the depletion region is a separate mechanism and contributes no additional term to this displayed ratio.

The animation compresses the current range using an inverse hyperbolic sine. Particle counts, timing and wire motion show selected events. Use the numeric readout for current ratios. The formation timeline orders events for inspection.

## Verify the implementation

Run `node --test tests/pn-junction.cjs tests/carriers.cjs`. The [junction checks](../tests/pn-junction.cjs) sweep all 121 bias settings from −0.60 V to +0.60 V, verify the profile and current, and trace contact exchange, collection and recombination. The [carrier checks](../tests/carriers.cjs) track one vacancy through a bond exchange. The [silicon lattice](../engine/silicon.js), [thermal integrator](../engine/thermal.js) and [carrier renderer](../engine/carriers.js) are shared with the [NMOS model](nmos.md).
