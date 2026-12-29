# PN junction

[Open the model](https://silicon-3d.pages.dev/pn-junction/) · [Junction physics](../models/pn-junction/motion.js) · [Scene and controls](../models/pn-junction/scene.js) · [Tests](../tests/pn-junction.cjs)

**Why can a reverse-biased diode collect an electron?** The barrier opposes an electron trying to cross from N to P. An electron already on the P side approaches the same barrier from the other direction. If it reaches the depletion region, the electric field sweeps it into N.

## Try it in the model

1. Select **Formation**. Drag the timeline from **Intrinsic silicon** to **Doping**. Phosphorus donates an electron and leaves a fixed positive ion. Boron accepts a bond electron and leaves a mobile hole. Both dopants stay at their lattice sites.
2. Advance through **Diffusion**. Electrons spread from N to P and holes spread from P to N. As carriers leave the junction, the uncompensated dopants create an electric field pointing from N to P. Pause at **Equilibrium**. Carriers still move. Drift and diffusion balance for each species.
3. Select **Bias** and set **Bias (P − N)** to **−0.30 V**. In **Origin**, change **All origins** to **P-side electron**. Follow a blue particle from the P side into the violet region. Switch to **N-side hole** for the opposite path. Under **Depletion pair**, the electron and hole start together and the field separates them.
4. Set **+0.30 V**. The barrier falls and the violet band narrows. More majority carriers can diffuse across the junction. The contacts supply and remove carriers as the voltage source maintains the bias.

Use **Pause** or the space bar to freeze a frame. Toggle **Crystal lattice**, **Bond electrons** and **Holes** to see how a missing electron changes position.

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
