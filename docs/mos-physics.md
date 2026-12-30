# Reading a MOS channel

[Open NMOS](https://3d-silicon.linearili.com/nmos/) · [NMOS controls and checks](nmos.md) · [Open PMOS](https://3d-silicon.linearili.com/pmos/) · [PMOS controls and checks](pmos.md)

Start with the observation that needs explaining. Choose one comparison below and leave the other controls fixed. The probe samples a point in a two-dimensional section. **ID** comes from a separate terminal characterization at the same dimensions and bias.

## Which way does the carrier feel a force?

The voltages on the electrodes set boundary conditions. Mobile carriers and charged dopants inside the silicon help determine the potential between those boundaries. The carriers themselves redistribute as the voltages change.

In **Front**, hold Y fixed and read **Electrostatic potential** on either side of the point of interest. An electron feels a force toward higher potential. A hole feels a force toward lower potential. The same voltage change across a shorter distance gives a stronger force. Compare **Horizontal** with this slope. Moving Y deeper checks the other component. The arrow takes upward as positive.

To see what can turn an electron back, follow its path from S. A fall in potential costs the electron kinetic energy. Whether it can cross depends on the size of that fall and the energy it has. Raising the lowest potential along the path reduces this barrier. For holes, look for a rise in potential along the path.

## Why can electrons move against the force?

Use the NMOS at **W 3 µm**, **L 1.20 µm**, **VGS 1.80 V**, **VDS 0.10 V**, **VBS 0 V**, **Y Surface**. Read **Electron concentration** from **X +590** to **+610 nm**. The surface just to the left of the probe is even richer in electrons than the point on the right.

At **+610 nm**, drift is about 8.52 km/s left. Diffusion down that density slope is about 8.69 km/s right. The small difference gives a net velocity of about 0.17 km/s right. Read both horizontal components at the same point. The average density of the entire drain would miss the slope.

## Why is the drain end less populated?

Reset the NMOS. At **VGS 0.60 V**, raise **VDS** from **0.10** to **0.20 V**. At **X +450 nm**, **Y Surface**, the potential rises from **0.033 V** to **0.059 V** while the electron density falls from **9.2 × 10¹⁶** to **1.5 × 10¹⁶ cm⁻³**. The net speed toward D rises from about **1.2** to **7.8 km/s**.

- **Force** depends on the potential change between neighbors.
- **Inversion charge** depends on how strongly the gate attracts carriers relative to the channel underneath. As the drain end rises toward the gate voltage, this drive weakens there.
- **Current** counts net charge crossing a whole section per second. Fewer carriers can carry the same current if they move through faster. The population changes whenever arrival and generation fail to balance departure and recombination.

Cyan follows the depth where the inversion carrier density equals the effective body doping. Gold marks a surface interval below that density while the center is strongly inverted. Carriers can cross the gold interval. Its edge gives a visual estimate of pinch-off.

## Where does the extra voltage fall?

With the gate fixed, compare the change in potential at the center and near D. For **VDS 0.20 → 0.80 V**, the NMOS surface moves by about **2 mV** at **X 0** and **435 mV** at **+580 nm**. The difference between those changes, **433 mV**, falls between the two probes. The low-charge end takes much of the extra voltage. The source end changes little, so the current rises only slightly.

Now hold **VDS 0.80 V** and raise **VGS** from **0.60** to **0.80 V**. At **+450 nm** the gold interval gives way to strong inversion. The gate can sustain inversion farther toward D. The same terminal voltage can be distributed differently along the channel.

In the long-channel approximation, the strongly inverted part at saturation supports about the overdrive, VGS − Vth. A larger overdrive increases both the charge per unit length near S and the lateral drift speed. This gives the familiar square law. If the speed responds weakly to further field increases, the current depends more nearly linearly on overdrive. One fast point near D alone cannot establish current saturation. Check **ID vs VDS**.

## Two different threshold comparisons

Use **W 3 µm**, **VBS 0 V** and the same current criterion, |ID| = 100 nA × W/L. The targets scale with W/L. Interpolate between voltage steps on the transfer curve. For PMOS the table gives the positive gate drive VSG.

| Device | L (µm) | Target magnitude (µA) | Gate drive at 0.05 V drain bias (V) | Gate drive at 1.80 V (V) |
| --- | ---: | ---: | ---: | ---: |
| NMOS | 1.20 | 0.25 | 0.393 | 0.378 |
| NMOS | 0.18 | 1.67 | 0.429 | 0.379 |
| PMOS | 1.20 | 0.25 | 0.473 | 0.453 |
| PMOS | 0.18 | 1.67 | 0.507 | 0.459 |

**Change only the drain bias.** Read across one row. The short NMOS needs about 49 mV less gate drive for a 1.75 V drain step, or about 28 mV/V of DIBL. Use unrounded values for the difference. A surface probe shows how the barrier changes. The transfer curve gives the current-based shift.

**Change only the length.** Read down the low-bias column for one polarity. The shorter devices here need more gate drive. This [reverse short-channel trend](https://www.eng.auburn.edu/~niuguof/elec6710dev/html/subthreshold.html) can coexist with DIBL. Check the direction in the data before predicting it from a uniform-doping example.

A separate question is whether the drain can lower a barrier deep in the body enough to admit substantial current from S with the surface off. That is subsurface punch-through. A shift near D alone cannot establish it.

## Temperature and noise

The viewers report steady currents at **300 K**. The following comparisons are calculations for a circuit designer. Particle playback speed sets the viewing pace.

### Temperature at fixed terminal voltages

Near room temperature, stronger lattice scattering usually reduces mobility. Even at the same field the mean drift slows. Thermal excitation also increases the equilibrium minority carrier density. Strong inversion typically requires less surface band bending, and the NMOS threshold usually falls. The two changes push the current in opposite directions.

For example, assume a 25% mobility loss and a 50 mV threshold drop. In the long-channel saturation model the current scales with mobility times overdrive squared. Starting at 0.20 V overdrive gives about **17% more** current. Starting at 0.60 V gives about **12% less**. At a bias where the two sensitivities cancel, the current has zero first-order temperature coefficient.

### Zero drain bias and thermal noise

Set **VGS 1.20 V**, **VDS 0 V** and **VBS 0 V**. The channel contains mobile electrons and the average drain current is zero. Random motion still causes fluctuations. Holding the terminals at equal voltage lets a noise current flow. An open drain develops a fluctuating voltage as charge moves.

For a conducting channel of resistance R at zero drain bias, the one-sided short-circuit current noise density is 4kT/R in A²/Hz. The open-circuit voltage noise density is 4kTR in V²/Hz. These describe the same source.

In ideal long-channel strong-inversion saturation, the channel current noise density is approximately 4kT × (2/3) × gm. Here gm equals the zero-drain-bias conductance at the same gate drive in the square-law model. A flat output curve can coexist with a noisy conducting channel. Its slope alone cannot predict this noise.

### One trap and many traps

A trapped electron changes the potential seen by passing carriers for as long as it stays in the oxide. If a trap stayed filled, it would shift the mean current. Now compare two equal observation windows. The current can sit at the lower level for most of one window and very little of the next. The difference between these averages is a slow fluctuation.

A single trap gives a spectrum that flattens at low frequencies and falls roughly as 1/f² at high frequencies. In a common tunneling model, equal steps in oxide depth multiply the characteristic time by a fixed factor. With similar weights and a roughly uniform trap density, each decade of times contributes comparable variance. The 10–100 Hz and 100–1000 Hz bands then contain similar noise power. The latter spans ten times as many hertz, so its average power per hertz is about one tenth as large. This is the 1/f region. The frequency labels the fluctuation being measured.

A useful design comparison holds W/L fixed. Doubling W and L quadruples the area. Each trapped charge then causes about a quarter of the equivalent gate-voltage step. Four times as many independent traps give about half the input-referred flicker noise RMS over the same band, at the cost of more gate capacitance.

[Channel noise and trapping](https://www.chu.berkeley.edu/wp-content/uploads/2020/01/Chenming-Hu_ch6-1.pdf#page=40) · [Trap time constants](https://www2.eecs.berkeley.edu/Pubs/TechRpts/2009/Archive/EECS-2009-18.pdf#page=10) · [OTA sizing example](https://www2.eecs.berkeley.edu/Pubs/TechRpts/1998/Archive/ERL-98-75.pdf#page=69)
