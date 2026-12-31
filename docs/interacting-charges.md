# How Charges Interact Through Fields

[Open the model](https://3d-electronics.linearili.com/interacting-charges/) · [Electromagnetism](https://3d-electronics.linearili.com/electromagnetism/)

<!-- walkthrough -->
## Can two electrons attract magnetically?

1. Select **Parallel**, **B −e** and **15 ps**. White arrows show two guided electrons moving to the right at half the speed of light. The upper one is A.
2. Look at B. The long gold arrow points down, away from A. The shorter mint arrow points up, toward A. The electric force is 29.60 yN and the magnetic force is 7.40 yN.
3. Turn off **Electric field** to see the magnetic field alone. Its value at B from A is +0.308 pT along Z. Switch B to **+e**. A still produces the same field at B, but both forces on B reverse.
4. Toggle **Magnetic field** off too. This hides the fog and small field arrows. The force arrows stay visible.

## Why does the magnetic force vanish on the axis?

1. Select **Move A**, **B −e**, and **15 ps**. Turn on **Magnetic field** only. Look above and below the path. A has changed the field there. On the axis through B the magnetic field of A is zero.
2. Turn on **Electric field**. Compare **0 ps** and **15 ps**. A has moved 1.50 mm to the right and stopped. The electric force on B is still 11.39 yN to the right. The first change takes about 15.01 ps to cross the original 4.50 mm separation.
3. Compare **19 ps** and **26 ps**. The electric force on B settles at 25.63 yN. B stays fixed during this comparison.

## What if both charges can move?

1. Select **Release** and **B −e**. Press **Replay**. Both particles start at rest, 3.00 mm apart. Time now reads in microseconds.
2. Watch the two markers move apart. Each force weakens as the separation grows. Set **Time** to 5.00 µs, then select **B +e**. Both move inward and the forces grow.
3. Compare the two runs. The midpoint stays fixed because the charges have equal mass and opposite mutual forces in this slow-motion experiment.
<!-- /walkthrough -->

## Fields and forces

The gold and mint volumes show the combined electric and magnetic fields in vacuum. Each force uses only the other charge's field. The signed electric reading at B is the Y component in Parallel and the X component in Move A and Release. The signed magnetic reading is the Z component. One yoctonewton (yN) is 10⁻²⁴ N.

In Parallel, ideal external guides maintain the prescribed motion. Only the mutual forces are drawn. The transverse electric field of A at B has magnitude γke/d². The field B is v × E / c². The ratio of the magnetic force magnitude to the electric force magnitude is v²/c², or ¼ at 0.50c. The two force arrows share a linear scale in this view.

In Move A the source follows a smooth 12 ps stroke. A support holds the other charge. On the common axis the magnetic contributions vanish by symmetry. The long electric arrows use a compressed scale. Changes in the field travel at c.

Release uses the slow electrostatic limit. The relative acceleration for spacing d and individual mass m is ±2ke²/(m d²). Paths conserve energy and stop before an attractive pair meets.

[Calculation](../models/interacting-charges/motion.js) · [Retarded fields](../engine/point-fields.js) · [Next · One Typical Way to Generate Voltage](https://3d-electronics.linearili.com/generating-voltage/)
