# Parasitic BJTs and latch-up in a CMOS inverter

[Open CMOS Latch-Up](https://3d-silicon.linearili.com/latch-up/) · [Circuit and transport](../models/latch-up/motion.js) · [Cross section](../models/latch-up/scene.js)

<!-- walkthrough -->
## Drive OUT below ground

1. Choose **Front** and set **Cutaway** to **50%**. Select **Below GND** and **Far**, then press **Replay**.
2. During **Normal**, find the two inner drains under **OUT**. The outer N⁺ source connects to GND and the outer P⁺ source connects to VDD.
3. Pause during **Triggering**. Read **−0.70 V** on OUT. Blue electrons leave the inner N⁺ drain and enter the N-well. Watch the **N-well** voltage fall and **PNP VEB** rise.
4. Move the progress slider to **Positive feedback**. Red holes from the P⁺ source reach the P-substrate. The rise in **P-substrate** voltage turns on the lateral NPN at the N⁺ source.
5. At **Latched**, OUT has returned to **0.00 V**. Move to the end. Both base junctions read about **0.70 V** and **Supply current** stays at **2.36 mA**. Press **Play** to follow both paths.

## Compare tap spacing

1. Pause at the end and switch to **Near**. The two taps move closer to the sources. The same excursion now ends at **Recovered** with **0.00 mA**.
2. Scrub back to **Triggering**. Switch between **Far** and **Near** without moving the slider. Compare the N-well reading in the silicon with **VDD** on Metal 1.
3. Select **Top** to compare the tap and source connections. Return to **Front** to resume at the same cut.

## Drive OUT above VDD

1. Select **Above VDD** and **Far**. Press **Replay**. OUT rises from **1.80 V** to **2.50 V**.
2. Watch red holes leave the inner P⁺ drain. **P-substrate** and **NPN VBE** rise first. The NPN then draws current through the N-well and turns on the PNP.
3. At **Latched**, compare **1.80 V** on OUT with the continuing current. Press **Cut power** and then **Restore power**. The supply returns to **1.80 V** with both base junctions at zero. Press **Replay** to trigger again.
<!-- /walkthrough -->

## Which junctions conduct?

The inner drain diffusions share OUT. An external driver briefly forces OUT past one rail. The drain on that side injects carriers. The two outer sources act as the emitters of the pair that can keep conducting after the excursion ends. The dots below the sources mark the base potentials represented by the model. The two bars under the junction readings indicate collector current.

The NMOS source, P-substrate and N-well form the lateral NPN. The PMOS source, N-well and P-substrate form the vertical PNP. The NPN collector draws current through the well resistance. The PNP collector supplies current to the substrate. Moving the taps closer reduces both voltage drops. See [Analog Devices AN-397, p. 4](https://www.analog.com/media/en/technical-documentation/application-notes/AN-397.pdf#page=4) and the [TI latch-up white paper](https://www.ti.com/lit/wp/scaa124/scaa124.pdf).

## Two-node model

The supply is 1.80 V. IN stays high for an undershoot and low for an overshoot so that the initial output sits at the rail being tested. OUT follows a prescribed trapezoid. Its excursion beyond that rail is ΔV. A compact series-diode relation sets the effective **excess** current collected from OUT. The 0.70 V excursion and 0.63 mA peak define a teaching example.

- ΔV = VT ln(1 + I / I₀) + I R, with VT = 25.85 mV and R = 0.20 kΩ
- I₀ = 0.63 mA / expm1((0.70 V − 0.63 mA × R) / VT)
- Below GND, Iₙ = I and Iₚ = 0. Above VDD, Iₚ = I and Iₙ = 0. Both vanish at the rail.

Let u = Vsub and w = VDD − Vwell at the two source junctions. The grounded NPN emitter gives VBE = u. The PNP emitter at VDD gives VEB = w. Using positive base and collector current magnitudes gives

- Csub du/dt = Iₚ + ICp − u/Rsub − IBn
- Cwell dw/dt = Iₙ + ICn − w/Rwell − IBp
- IDD = ICp + IBp + w/Rwell

**Supply current** counts the VDD current in the parasitic circuit. The external OUT driver and MOS channel load are outside this model. The base current for each forward-biased junction is 0.10 mA × expm1(Vforward/VT) / expm1(0.65 V/VT). Collector gains are 6 and 5 with a 1.18 mA ceiling per collector. The two resistances are 2.05 kΩ for Far and 0.43 kΩ for Near. A midpoint integrator uses normalized capacitances 0.61 and 0.64 and a step of 1/480 in teaching time.

The progress slider follows the transient. The carrier streams continue at the final operating point. Marked carriers show representative paths, with no calibrated transit time. Trigger and holding currents in a particular fabrication process require measurement.
