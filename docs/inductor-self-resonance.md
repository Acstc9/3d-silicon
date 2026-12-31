# Inductor Self-Resonance

[Open the model](https://3d-electronics.linearili.com/inductor-self-resonance/) · [RF Effects](https://3d-electronics.linearili.com/rf-effects/)

<!-- walkthrough -->
## Find the high impedance

The voltage between turns drives a small capacitive current. Near the self-resonant frequency (SRF), it can nearly cancel the winding current at the terminals.

1. Leave **Inductance** at 100 nH, **Stray C** at 2.5 pF and **Wire R** at 2.0 Ω. At 100 MHz the terminal impedance is 69.75 Ω.
2. Click **At SRF**. At 318.29 MHz the phase crosses zero and the impedance reads 20.00 kΩ. Watch the two current labels through a cycle. The winding and capacitance can carry almost opposite currents while the green terminal arrows nearly disappear.
3. In **Waves**, the normalized terminal voltage and current peak together here. Choose **Phase** and compare **Below SRF** with **Above SRF**. The phase falls from +88.5° to −89.9°.

## Bring adjacent turns closer electrically

1. Choose **Impedance**. Keep the winding inductance and resistance fixed.
2. Set **Stray C** to 10.0 pF. The gold phase-crossing marker moves down to 159.12 MHz.
3. Drag across the peak and compare the two sides. At high frequency the capacitance draws more current for the same terminal voltage.
<!-- /walkthrough -->

Gold loops show winding excitation. The blue bridges represent electric coupling between turns. The short blue arrow row in front represents the equivalent capacitive current. Both branch currents use the same left-to-right convention. Their sum flows at the green terminals. The drive is a 1 V peak sinusoid. The two current labels and the arrows refer to the same instant. Drag **Waves** to hold that instant.

## Winding model

A series $R,L$ branch is in parallel with $C_p$. Its terminal admittance is $Y=1/(R+j\omega L)+j\omega C_p$ and $Z=1/Y$. The phase crosses zero at

$$ f_{\mathrm{SRF}}=\frac{1}{2\pi}\sqrt{\frac{1}{LC_p}-\frac{R^2}{L^2}}. $$

There $Z=L/(RC_p)$. Loss shifts the maximum of $|Z|$ slightly away from this crossing. This model covers the first resonance. The sweep holds the lumped values constant. The drawing stretches each period for observation.

[Coilcraft on winding capacitance and SRF](https://www.coilcraft.com/getmedia/0216fb39-cc39-4cd9-a5b2-1578ce1c204e/Doc1189_Coilcraft_Basics-of-Inductor-Selection.pdf#page=3) · [Compare a capacitor](capacitor-self-resonance.md)

[Implementation](../models/inductor-self-resonance/scene.js) · [Numerical checks](../tests/circuit-lessons.cjs)
