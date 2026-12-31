# Transmission Lines & Matching

[Open the model](https://3d-electronics.linearili.com/transmission-line/) · [RF Effects](https://3d-electronics.linearili.com/rf-effects/)

<!-- walkthrough -->
## Catch a reflection

A 1 V pulse on a 50 Ω line carries 20 mA. The ratio of traveling voltage to traveling current is the characteristic impedance **Z₀**.

1. Start with **Line Z₀** at 50 Ω, **Load R** at 150 Ω, **Length** at 1.0 m and **Probe** at 70%. Select **Voltage**. The orange pulse travels toward the load on the right.
2. Drag the time cursor to 4.3 ns. The incident pulse peaks at 1 V at the probe. At 7.3 ns the returning green pulse peaks at +0.50 V. The blue wave is their sum.
3. The voltage reflection coefficient is +0.500. Its square gives 25.0% reflected energy. Click **Match**. The load is now 50 Ω and both readings fall to zero.

## Test the boundary

1. Set **Probe** to 100% and drag to 5.8 ns. This places the cursor at the pulse peak at the load.
2. Choose **Open**. The voltage reaches 2 V. Switch to **Current**. The incident and reflected currents cancel.
3. Choose **Short**. The total current reaches 40 mA while the load voltage stays at zero.
4. Choose **Match** again and press **Play**. Try a 2.0 m line. The delay doubles from 5 ns to 10 ns. The reflection stays zero.
<!-- /walkthrough -->

The two conductors carry a traveling pulse between a matched source and a resistive load. The blue, orange and green heights show the total, incident and returning waves at each position. Switch between voltage and current to change both the heights and the probe reading. One incident peak sets the vertical scale. The time plot measures the selected quantity at the blue probe ring. Positive current points to the right on the signal conductor.

## Why the match works

Each forward wave has $V^+/I^+=Z_0$. At the load, voltage and current must also satisfy $V=R_L I$. A matched termination already obeys both conditions. Otherwise a wave travels back with voltage coefficient $\Gamma=(R_L-Z_0)/(R_L+Z_0)$. The sign of its current reverses relative to its voltage.

The source has a 2 V open-circuit pulse and $R_s=Z_0$. This launches a 1 V peak pulse and absorbs the return. The pulse is a 1.6 ns raised cosine. With speed $v=2\times10^8$ m/s and length $\ell$, the voltage is $s(t-x/v)+\Gamma s(t-(2\ell-x)/v)$. For current, subtract the second term and divide by $Z_0$. Changing length rescales the position axis of the 3D fixture. The model assumes a lossless line.

[MIT on reflection from a resistive termination](https://ocw.mit.edu/courses/6-013-electromagnetics-and-applications-fall-2005/1fc37201b3ee1e8c2abfd195135312d3_lec12_13.pdf#page=5)

[Implementation](../models/transmission-line/scene.js) · [Numerical checks](../tests/circuit-lessons.cjs)
