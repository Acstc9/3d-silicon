# MOSFET Transit Frequency

[Open the model](https://3d-silicon.linearili.com/transit-frequency/)

<!-- walkthrough -->
## Find unity current gain

The transit frequency **fT** is the frequency at which the two current amplitudes match with the output shorted for AC.

1. Leave **gₘ** at 10.0 mS, **Cgs** at 80 fF and **Cgd** at 20 fF. At 5 GHz the gate current peaks at 3.14 µA and the drain current at 10.02 µA.
2. In **Current gain**, click **At fT**. The curve crosses 0 dB at 16.24 GHz. The ratio reads 1.000.
3. Select **Amplitudes**. The two curves cross at 10.21 µA. Click **½ fT** and **2 fT** and compare the ratio, 1.970 and 0.529 respectively.
4. At a fixed gate amplitude, a faster cycle gives the gate less time to charge. Its current amplitude rises with frequency. The transconductance contribution to drain current stays fixed.

## Change the gate capacitance

1. Keep **gₘ** and **Cgd** fixed. Set **Cgs** to 160 fF. The crossing moves to 8.90 GHz.
2. Choose **At fT** again. The currents have equal amplitudes. Their instantaneous arrows can still point in different directions.
<!-- /walkthrough -->

This is a small-signal common-source NMOS test. The gate has a 1 mV peak AC input. The source and body are at AC ground. An AC short holds the drain voltage constant about its bias. The DC operating point is implicit in the adjustable small-signal parameters. Labels show amplitudes. Arrows show signed instantaneous currents, with gate and drain currents positive into the transistor. The cross section illustrates connectivity. These parameters are illustrative.

## Current definition

With $\omega=2\pi f$, $I_g=j\omega(C_{gs}+C_{gd})V_g$ and $I_d=(g_m-j\omega C_{gd})V_g$. The display includes the direct gate-drain capacitive current. The magnitude is $|h_{21}|=|I_d/I_g|$ and the plot uses $20\log_{10}|h_{21}|$.

$$ f_T=\frac{g_m}{2\pi\sqrt{C_{gs}^2+2C_{gs}C_{gd}}}. $$

Neglecting the feedthrough term in the numerator gives the familiar estimate $g_m/[2\pi(C_{gs}+C_{gd})]$. The illustration holds the capacitances and transconductance constant across frequency.

[University of Illinois on the short-circuit test](https://courses.grainger.illinois.edu/ece342/sp2013/Review_2.pdf#page=43) · [NMOS operation](nmos.md)

[Implementation](../models/transit-frequency/scene.js) · [Numerical checks](../tests/circuit-lessons.cjs)
