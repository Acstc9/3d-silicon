# LC Resonance

[Open the model](https://3d-electronics.linearili.com/lc-resonance/) · [Circuit Fundamentals](https://3d-electronics.linearili.com/circuit-fundamentals/)

<!-- walkthrough -->
## Follow the first quarter cycle

1. Use **Ideal LC** with **Inductance** at 1.00 µH and **Capacitance** at 100 pF. In **Energy**, drag the cursor to 0 ns. The capacitor starts at 1 V. The coil carries no current.
2. Drag to about 15.7 ns. The plate voltage has fallen to zero. Magnetic energy in the coil is now at its maximum. Choose **Current** to read about 10 mA.
3. Choose **Voltage** and drag to 31.4 ns. The plates have swapped polarity. At 62.8 ns the initial state returns.
4. Press **Restart**. The display repeats three natural periods, starting with a freshly charged capacitor on each replay.

## Turn the LC loop into a series RLC circuit

1. Return to **Energy**. Choose **Add loss**. This sets **Wire R** to 10.0 Ω.
2. At 62.8 ns, about 53.3% of the starting energy remains in the loop. The other 46.7% has become heat. Watch the green curve rise as the two storage curves shrink.
3. Set **Wire R** to 200 Ω and choose **Voltage**. At these L and C values this is critical damping. The voltage returns to zero without reversing polarity.
<!-- /walkthrough -->

A closed loop contains one initially charged capacitor, one inductor and the total resistance of the wire. The green arrows show conventional current around the loop. Positive current leaves the left plate and enters the left end of the winding. The electric and magnetic highlights follow plate voltage and winding current. Adjusting a component starts a fresh experiment.

## Free response

$LC\,v''+RC\,v'+v=0$ with $v(0)=1$ V and $i(0)=0$. Here $i=-C\,dv/dt$, $f_0=1/(2\pi\sqrt{LC})$ and $R_{\mathrm{crit}}=2\sqrt{L/C}$. The frequency readout is the undamped natural frequency. Under weak damping the oscillation is slightly slower.

The initial energy is $E_0=C v(0)^2/2$. The plot divides $C v^2/2$, $L i^2/2$ and the accumulated heat by $E_0$. In the ideal case the two stored fractions add to one at every instant.

[MIT on the damped series circuit](https://circuits.mit.edu/_static/F24/handouts/lec12a/lec12a.pdf#page=7)

[Implementation](../models/lc-resonance/scene.js) · [Numerical checks](../tests/circuit-lessons.cjs)
