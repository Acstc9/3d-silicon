# Free Electrons in Copper

[Open the model](https://3d-silicon.linearili.com/electrons-in-copper/) · [RF Effects](https://3d-silicon.linearili.com/rf-effects/)

<!-- walkthrough -->
## Isolated copper wire

1. Start at **0 mV**. Look for the two gaps between the copper and the metal plates. Electrons move inside the wire and reflect at each end.
2. Clear **Random thermal motion** to isolate the shift. Set **Plate voltage** to **+1.00 mV**. Electrons shift slightly toward B. The blue minus marks excess electrons on the right. The red plus marks a deficit on the left.
3. Turn **Random thermal motion** back on. Hold the voltage steady. The induced charges cancel the field inside the wire. Random motion continues with zero net drift. Both ends of the floating wire settle at **0.5 mV**.
4. Reverse the voltage to **−1.00 mV**, then click **0**. The signs swap and then fade. No electron leaves the copper.
<!-- /walkthrough -->

The wire is initially neutral. For symmetric coupling to two plates, the equilibrium conductor potential is (V_A + V_B) / 2. The voltage drops across the two gaps. No charge crosses either gap. Only the internal redistribution is transient.

The 12 mm by 1.20 mm copper cylinder uses reflecting boundaries in all three dimensions. Each blue tracer represents a conduction electron near the Fermi surface. The animation slows scattering, enlarges the free path and exaggerates the charge displacement. A bounded shift conserves the population. The shaded tips indicate the sign of the induced surface charge. Their thickness and the settling time are illustrative.

[Conductors in electrostatic equilibrium](https://www.deanza.edu/faculty/lunaeduardo/documents/ConductorsinElectrostaticEqu.pdf#page=1)

- [Copper Development Association, electrical conductivity at 20 °C](https://www.copper.org/publications/pub_list/pdf/7014.pdf#page=71)
- [Georgia State University, Fermi velocities and electron densities](https://hyperphysics.phy-astr.gsu.edu/hbase/Tables/semgap2.html)
- [MIT, transport and relaxation time](https://www.ocw.mit.edu/courses/8-08-statistical-physics-ii-spring-2005/35e4c4437626cad41f37a509d17fc8d0_transport.pdf#page=14)

[Next · One Typical Way to Generate Voltage](https://3d-silicon.linearili.com/generating-voltage/)
