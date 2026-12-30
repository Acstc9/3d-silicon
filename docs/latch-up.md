# Parasitic BJTs and latch-up in a CMOS inverter

[Open CMOS Latch-Up](https://3d-silicon.linearili.com/latch-up/) · [Circuit and transport](../models/latch-up/motion.js) · [Cross section](../models/latch-up/scene.js)

<!-- walkthrough -->
## Drive OUT below ground

1. Choose **Front**, **Cutaway depth 50%**, **Below GND** and **Far**. Press **Replay**, then drag the progress slider all the way left to pause at **Normal**. The percentages below give approximate positions along that slider.
2. **Start** with the two inner drains under OUT. The outer N⁺ source connects to GND and the outer P⁺ source to VDD. Read **0.00 V** on OUT and **1.80 V** on IN. Both source junctions have zero forward bias.
3. **20% · Triggering**. Read **−0.70 V** on OUT. The P-substrate is still at **0.00 V**. This forward bias sends blue electrons from the inner N⁺ drain toward the N-well. Look for the first blue sphere under OUT. Current through the well resistance pulls the N-well reading down to **1.38 V**.
4. **30%**. The N-well has fallen to **1.12 V** while VDD stays at **1.80 V**. The difference gives **PNP VEB = 0.68 V**. Follow the red holes from the outer P⁺ source, down through the well and into the substrate. The P-substrate reading starts to rise.
5. **40% · Positive feedback**. Look for a second stream of electrons, now from the outer N⁺ source at GND. The P-substrate has risen to **0.70 V**, so **NPN VBE = 0.70 V**. The NPN draws current through the N-well and keeps the PNP on. The PNP supplies holes to the substrate and keeps the NPN on.
6. **100% · Latched**. OUT is back at **0.00 V**. Press **Play**. The original drain injection has stopped, yet electrons and holes still leave the two outer sources. Both base junctions read about **0.70 V** and **Supply current** stays at **2.36 mA**.

## Compare tap spacing at the same instant

1. Pause at **40%** with **Below GND** and **Far** selected. Compare the N-well dot below the P⁺ source with VDD on Metal 1. The difference is **1.80 − 1.08 = 0.72 V**. This is the forward bias of the PNP emitter–base junction.
2. Click **Near** without moving the slider. OUT still reads **−0.70 V**. The closer N⁺ tap reduces the resistance between VDD and the well under the source. The well now reads **1.53 V**, giving **PNP VEB = 0.27 V**.
3. Watch the red holes. At this smaller forward bias, the PNP supplies too little hole current to raise the P-substrate appreciably. The closer P⁺ tap also lowers the substrate resistance. **NPN VBE** stays near zero, so the two transistors cannot sustain each other.
4. At **100%**, switch between **Near** and **Far**. The same excursion ends at **Recovered** with **0.00 mA** for Near and **Latched** with **2.36 mA** for Far. Select **Top** to inspect the tap connections, then return to **Front**.

## Drive OUT above VDD

1. Select **Above VDD** and **Far**. Press **Replay**. OUT rises from **1.80 V** to **2.50 V**. This time the inner P⁺ drain injects red holes into the N-well.
2. Pause at **20%**. The P-substrate rises first, to **0.44 V**, while the N-well is still at **1.80 V**. At **30%**, **NPN VBE** reaches **0.68 V**. Look for electrons leaving the grounded N⁺ source. They reach the N-well and the well voltage falls.
3. At **40%**, both source junctions conduct. Move to **100%**. OUT is back at **1.80 V** and **Supply current** still reads **2.36 mA**. Both trigger directions have reached the same latched state.
4. Press **Cut power** and then **Restore power**. The supply returns to **1.80 V** with both base junctions at zero. Press **Replay** to trigger again.
<!-- /walkthrough -->

## Which junctions conduct?

The inner drain diffusions share OUT. An external driver briefly forces OUT past one rail. The drain on that side injects carriers. The two outer sources act as the emitters of the pair that can keep conducting after the excursion ends. The dots below the sources mark the base potentials represented by the model. The two bars under the junction readings indicate collector current.

The NMOS source, P-substrate and N-well form the lateral NPN. The PMOS source, N-well and P-substrate form the vertical PNP. The NPN collector draws current through the well resistance. The PNP collector supplies current to the substrate. Moving the taps closer reduces both voltage drops. See [Analog Devices AN-397, p. 4](https://www.analog.com/media/en/technical-documentation/application-notes/AN-397.pdf#page=4) and the [TI latch-up white paper](https://www.ti.com/lit/wp/scaa124/scaa124.pdf).

## Why the 40% comparison works

The relevant drop is VDD − Vwell = Iwell Rwell. Here Iwell is the current through the well tap. The supply also feeds the PNP, so the supply reading alone cannot give this drop. At 40% with Below GND selected, OUT has the same voltage in both runs. Feedback has already changed the total well current in the Far run.

| Tap spacing | Rwell | N-well | PNP VEB | NPN VBE | Final supply current |
|---|---:|---:|---:|---:|---:|
| Far | 2.05 kΩ | 1.08 V | 0.72 V | 0.70 V | 2.36 mA |
| Near | 0.43 kΩ | 1.53 V | 0.27 V | 0.00 V | 0.00 mA |

The three voltage columns are readings at 40%. The final column is measured at 100%. The forward current varies exponentially with junction voltage. At 0.27 V in this model the PNP current is too small to sustain feedback. There is no abrupt turn-on at 0.70 V.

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
