# Buffer Stability

[Open the model](https://3d-electronics.linearili.com/buffer-stability/) · [Feedback and Stability](https://3d-electronics.linearili.com/feedback-and-stability/)

<!-- walkthrough -->
## Make a follower ring

1. Choose **Light load**. The input rises by 10 mV. The output is wired to the minus input. The two blue probes therefore move together.
2. Keep **Gain bandwidth** at 5.0 MHz. Increase **Load C** from 20 pF to 500 pF, or click **Ringing**. Phase margin drops from 67.1° to 39.3°. The first peak rises from about 10.3 mV to 13.1 mV.
3. Drag the cursor to the first peak. The minus input now exceeds the plus input. Watch the output correct, overshoot the other way and settle. Press **Play** to resume.

## Cross the stability boundary

1. Hold **Load C** at 500 pF. Raise **Gain bandwidth** slowly through 18.4 MHz.
2. Select **Unstable**. At 20.0 MHz the phase margin is −2.3°. Successive swings grow.
3. Return to **Ringing** and compare the direction of the change from peak to peak. Press **Play** after dragging to resume. Each replay starts with the same step.
<!-- /walkthrough -->

The vertical probes and graph measure voltage changes about a DC bias. The two feedback probes are electrically connected. The load takes current to charge, so the voltage fed back to the minus input can respond too late to stop an overshoot. The time window adapts to the poles. Compare the axis values across settings.

## Small-signal model

The loop has an integrator, one internal pole at 12 MHz and a load pole from 50 Ω driving the selected capacitance. With angular frequencies $p$, $q=1/(50\,C_L)$ and $\omega_t=2\pi\,\mathrm{GBW}$,

$$ A(s)=\frac{\omega_t}{s(1+s/p)(1+s/q)},\qquad H(s)=\frac{A(s)}{1+A(s)}. $$

The crossover solves $|A(j\omega_c)|=1$. The margin is $90^\circ-\tan^{-1}(\omega_c/p)-\tan^{-1}(\omega_c/q)$. The cubic characteristic polynomial reaches marginal stability at $\omega_t=p+q$. The graph shows the onset of growth within a small-signal model. It stops before large-signal clipping or slew limiting.

[Texas Instruments on capacitive loading](https://www.ti.com/lit/ds/symlink/opa2365.pdf#page=14)

[Implementation](../models/buffer-stability/scene.js) · [Numerical checks](../tests/circuit-lessons.cjs)
