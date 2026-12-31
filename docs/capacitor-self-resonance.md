# Capacitor Self-Resonance

[Open the model](https://3d-electronics.linearili.com/capacitor-self-resonance/) · [RF Effects](https://3d-electronics.linearili.com/rf-effects/)

<!-- walkthrough -->
## Find the impedance minimum

At the self-resonant frequency (SRF), the reactance of the equivalent series inductance (ESL) cancels the capacitive reactance. The equivalent series resistance (ESR) sets the floor.

1. Keep **Capacitance** at 100 pF, **Lead ESL** at 2.5 nH and **ESR** at 0.25 Ω. At 100 MHz the capacitor reads 14.35 Ω.
2. Choose **At SRF**. At 318.31 MHz the two reactances cancel. The terminal impedance falls to 0.25 Ω, the series resistance.
3. Choose **Phase**. Compare **Below SRF** and **Above SRF**. At half the resonant frequency the phase is −88.1°. At twice the frequency it is +88.1°.
4. Choose **Waves**. Watch the dashed current crest before the voltage below resonance and after it above resonance. At resonance the crests line up.

## Change one lead property

1. Return to **Impedance** and keep the capacitor at 100 pF.
2. Increase **Lead ESL** to 10 nH. The gold line moves to 159.15 MHz. Four times the inductance halves the resonant frequency.
3. Choose **At SRF** again. Increase only **ESR** to 1.00 Ω. The minimum rises to 1.00 Ω while its frequency stays fixed.
<!-- /walkthrough -->

The two binding posts are the measurement terminals. The blue field between the plates follows capacitor voltage. Gold rings around the leads follow current magnitude. Arrows indicate instantaneous conventional current. Field brightness is scaled within the selected cycle.

## Series model

For angular frequency $\omega=2\pi f$, the series impedance is $Z=R+j(\omega L-1/(\omega C))$. The zero of the imaginary part is $f_0=1/(2\pi\sqrt{LC})$. ESR represents total series loss. ESL includes the connections. The drawing holds the package shape fixed as these equivalent values change.

Drag the frequency trace to sample the circuit. In **Waves**, drag to freeze a time. Each waveform uses its own peak as one unit. Playback stretches one period so phase is easy to see. The time axis shows the electrical period.

[How Murata describes capacitor self-resonance](https://www.murata.com/en-eu/products/emc/emifil/library/knowhow/basic/chapter06-p6) · [Compare an inductor](inductor-self-resonance.md)

[Implementation](../models/capacitor-self-resonance/scene.js) · [Numerical checks](../tests/circuit-lessons.cjs)
