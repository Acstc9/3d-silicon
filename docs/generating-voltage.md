# One Typical Way to Generate Voltage

[Open the model](https://3d-electronics.linearili.com/generating-voltage/) · [Circuit Fundamentals](https://3d-electronics.linearili.com/circuit-fundamentals/)

<!-- walkthrough -->
## Where do the electrons move?

1. Choose **0°** under **Rotor angle**. The animation pauses at that angle. Set **B along Y** to −1.00 T and choose **Stop**. Look along the upper copper section A. Each blue marker lines up with an orange positive ion core.
2. Change only **Shaft speed** to **+20** rad/s. You are looking at a frozen instant of rotation. The blue markers in A shift left, away from the split ring. Those in B shift right, toward it. A has an electron deficit at its terminal, B an excess. **Coil A − B** reads +5.00 V.
3. Turn on **Forces on an electron in A**. Motion through the field gives the electron a magnetic force to the left. The separated charge produces an electric force to the right. At this angle each reads 0.641 aN.
4. Set **B along Y** to 0 T at the same speed. The separation and voltage vanish. Restore −1.00 T.

## What switches every half turn?

1. Keep **+20** rad/s and −1.00 T. Select **0°**. Follow the copper from A to the gold-edged half of the ring. The upper carbon brush touches that half. Both voltage readings are +5.00 V.
2. Select **90°**. The insulating gaps pass the brushes as both voltages cross zero.
3. Select **180°**. A is now below B. **Coil A − B** reads −5.00 V. The upper brush now touches the half wired to B. **Brush voltage** still reads +5.00 V.
4. Press **Play**. Watch the crank, winding and split ring turn together. The two brushes stay still. Compare the blue coil trace and the gold brush trace over a full turn.
5. Pause at **180°**. Select **−20** to reverse the shaft. OUT now reads −5.00 V.
<!-- /walkthrough -->

## Follow the copper

The crank supplies mechanical work. One continuous copper turn runs from one ring segment through side A, around the insulated hub on the left, and back through side B to the other segment. The two ring segments are insulated from each other and from the shaft. The fixed carbon brushes carry the voltage to OUT and GND.

The copper ion cores rotate with the metal. Each positive core includes the nucleus and the bound electrons. The blue spheres sample conduction electrons. Their relative displacement is magnified so that the same number can be followed in either direction. The two rows help compare positions. Individual electrons have no permanent partners in copper.

## Voltage and polarity

The active length is 0.625 m and the separation is 0.400 m. At zero angle side A is at the top. At positive shaft speed it moves toward +Z. With the field along −Y, the magnetic force on an electron in A points along −X. The electrostatic field builds until the longitudinal forces balance in the open circuit.

For a uniform field and one turn of area S, the voltage of A relative to B is −ω Bᵧ S cos θ. The brush voltage is −ω Bᵧ S |cos θ|. The split ring selects the upper side for OUT. This gives two pulses per revolution. The gold trace coincides with the blue trace whenever A touches the output brush.

The picture enlarges the commutator gap. The calculation assumes instantaneous switching at each zero and neglects brush resistance and fringing. Each field setting represents a separate static field. At 1× playback a turn at 20 rad/s takes 16 seconds on screen.

[University of Texas · The Direct Current Generator](https://farside.ph.utexas.edu/teaching/302l/lectures/node91.html) · [UNSW · Electric motors and generators](https://www.animations.physics.unsw.edu.au/jw/electricmotors.html) · [University of Tennessee · Motional emf](https://labs.phys.utk.edu/mbreinig/phys222core/modules/m5/motional_emf.html)

[Generator and contacts](../engine/rotary-generator.js) · [Next · Visualizing Voltage](https://3d-electronics.linearili.com/visualizing-voltage/)
