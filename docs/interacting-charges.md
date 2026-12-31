# How Charges Interact Through Fields

[Open the model](https://3d-silicon.linearili.com/interacting-charges/) · [RF Effects](https://3d-silicon.linearili.com/rf-effects/)

<!-- walkthrough -->
## When does B feel a change?

1. Choose **Move A** and **B   −e**. Set **Time** to 0 ps. Two electrons are held 4.50 mm apart. B already feels a force of 11.39 yN to the right. The long arrows show the force from the other charge.
2. Select **15 ps**. A has moved 1.50 mm to the right and stopped. B still feels 11.39 yN. The first change takes about 15.01 ps to cross the original separation in vacuum.
3. Compare **19 ps** and **26 ps**. The force rises as the change passes B. It settles at 25.63 yN. B stays fixed so you can compare one location.
4. Switch B to **+e**. The electric field at B from A stays the same. The force reverses. Toggle **Electric field** to see the two force arrows alone.

## What if both charges can move?

1. Select **Release both** and **B   −e**. Press **Replay**. Start from the final 3.00 mm spacing with both charges at rest. The time scale now reads microseconds.
2. Watch both markers move apart. Each force weakens as the separation grows. Set **Time** to 5.00 µs, then change B to **+e**. Both move inward and the forces grow.
3. Press **Replay** to compare the two runs. The midpoint stays fixed because the two particles have equal mass and their forces are opposite in this slow-motion experiment.
<!-- /walkthrough -->

In Move A, an external drive sets A's motion and a separate support holds B. The arrows show only the mutual electrical forces. The display uses a compressed arrow length. The fog sums both retarded electric fields. Each force uses the other charge's field alone. A moving charge also produces a magnetic field, which vanishes on the common axis. A yoctonewton (yN) is 10⁻²⁴ N.

Release both uses the electrostatic limit on the longer time scale. With separation d and individual mass m, the relative acceleration is ±2ke²/(m d²). The paths conserve energy and stop before an attractive pair meets.

[Calculation](../models/interacting-charges/motion.js) · [Retarded fields](../engine/point-fields.js) · [Next · Free Electrons in Copper](https://3d-silicon.linearili.com/electrons-in-copper/)
