# Parasitic BJTs and latch-up in a CMOS inverter

[Open CMOS Latch-Up](https://3d-silicon.linearili.com/latch-up/) · [Circuit and transport](../models/latch-up/motion.js) · [Cross section](../models/latch-up/scene.js)

<!-- walkthrough -->
## Trigger and latch

1. Choose **Front**, set **Cutaway** to **50%** and choose **Trigger and latch** under **Observe**. Press **Replay**. The left N⁺ source connects to ground. The right P⁺ source connects to VDD.
2. Watch **Substrate pulse** turn on. Red holes enter the substrate. Compare **Local substrate** with **NPN VBE**. Follow a blue electron from the left source into the N-well.
3. As **Local N-well** falls, **PNP VEB** rises. Follow the red holes from the right source down across the well floor and back toward the NPN base.
4. Pause at **Latched after the pulse**. The pulse now reads **Off**. Both junctions still conduct and the supply still delivers current. Press **Play** to watch the two paths continue.
5. Press **Cut power** and read **0.00 V** on VDD. Press **Restore power** and check that VDD returns to **1.80 V**. The current stays at zero until another trigger. **Replay** applies the pulse again.

## Find both transistors

1. Choose **Parasitic NPN**. Read E, B and C from the left N⁺ source through the P substrate to the N-well. An extra low-resistance well connection keeps the PNP off.
2. Choose **Parasitic PNP**. E is the right P⁺ source, B is the N-well and C is the P substrate. A brief current sink lowers the local well voltage. The substrate tie now holds the NPN off.
3. Drag **Experiment progress** below the phase label to compare the pulse and recovery. The blue and red rings identify selected electrons and holes.

## Compare tap placement

1. Choose **Tap placement** and **Far**. Pause after the pulse. Read both base junction voltages and the supply current.
2. Choose **Near**. The two body ties move closer to their sources. The same pulse now drives a smaller voltage across the substrate resistance.
3. Move the time slider to the end. The supply current has returned to zero. Switch to **Top** to inspect the two tap positions, the shared input and the joined drains.

## Normal operation

1. Choose **Inverter switching** in **Front**. Read **IN** on the darker strip behind **OUT**. As IN goes low, watch holes travel through the right PMOS and the voltage on OUT rise.
2. When IN goes high, blue electrons enter the left NMOS channel from GND and the output falls. Drag **Experiment progress** and compare the voltage on the OUT strip with the output reading in the panel.
3. Return to **Trigger and latch**. Compare the paths deep in silicon with the two surface channels. The latch can carry supply current even with a fixed logic input.
<!-- /walkthrough -->

## Equivalent circuit

The demonstration uses a 1.80 V supply. The switching experiment animates an illustrative output transition. The parasitic experiments hold the logic input low and show the ideal high output while powered. The parasitic NPN emitter is grounded and the PNP emitter is at VDD. The NPN collector and PNP base share the well. The PNP collector and NPN base share the substrate. A voltage drop develops between each local base and its remote tie. This is the two-transistor feedback mechanism described in the [TI latch-up white paper](https://www.ti.com/lit/wp/scaa124/scaa124.pdf).

Let u be the local substrate voltage and w = VDD − Vwell. Both are positive forward biases. The two node equations use positive magnitudes for the collector and base currents.

- Csub du/dt = Ipulse + ICp − u/Rsub − IBn
- Cwell dw/dt = Isink + ICn − w/Rwell − IBp
- IDD = ICp + IBp + w/Rwell

The demonstration sets each base current to 0.10 mA × expm1(Vforward/VT) / expm1(0.65 V/VT), with VT = 25.85 mV. The collector gains are 6 and 5 with a 1.18 mA ceiling per collector. Far taps use 2.05 kΩ, near taps 0.43 kΩ. Each isolated experiment sets the opposite tie to 0.04 kΩ. The external pulse is 0.63 mA. The two bars track collector currents. The current readout covers the parasitic circuit.

The inverter is an illustrative bulk CMOS layout. Normal switching uses a separate capacitive output animation. The pulse experiment uses normalized time, capacitances 0.61 and 0.64 and midpoint integration. The two moving carrier streams illustrate injection and collection. The tap values, transit times and sustaining current illustrate feedback and do not predict latch-up limits for a process.
