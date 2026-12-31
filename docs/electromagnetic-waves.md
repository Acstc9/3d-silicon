# How Electric and Magnetic Fields Evolve Together

[Open the model](https://3d-electronics.linearili.com/electromagnetic-waves/) · [Electromagnetism](https://3d-electronics.linearili.com/electromagnetism/)

<!-- walkthrough -->
## Follow a crest

1. Choose **Right →** and set **Time** to 0 ps. At **Probe X** = 0.00 mm, E is +300.0 V/m and B is +1.001 µT. The white ring marks the observation location. Gold and mint arrows start there.
2. Choose **5 ps**. The two readings fall to zero. Move only **Probe X** to +1.50 mm. Both readings are back near their original peaks. The crest has moved about 1.50 mm in 5 ps.
3. Return to X = 0 and **0 ps**. Choose **← Left**. E still points up. B reverses. Orbit the box to separate Y from Z. **Play** shows the direction of travel.

## Watch what the neighbors do

1. Choose **Standing** and set **0 ps**. At X = 0 the electric field is strongest and the magnetic field is zero. Check X = +1.50 mm. Both readings are nearly zero here.
2. Stay at +1.50 mm and compare the gold arrows just to the left and right. They point in opposite directions. Drag toward **5 ps**. B grows to about +1.001 µT at the ring while E there stays near zero.
3. Return to X = 0 at **5 ps**. The mint arrows on the two sides point in opposite directions. Drag toward **10 ps**. E becomes negative there. The spatial change of each field determines how the other changes in time.
4. Toggle **Electric field**, **Magnetic field** and **Field volume** to separate the views. The curves join arrow tips. The center line samples the same field as any parallel line in this plane wave.
<!-- /walkthrough -->

Each traveling wave is a vacuum solution with period 20 ps and wavelength 5.996 mm. The arrows have separate scales for E and B. For rightward propagation Eᵧ = E₀ cos(kx − ωt) and B_z = Eᵧ/c. A leftward wave uses kx + ωt and the opposite sign for B_z. Standing adds two counterpropagating waves of half amplitude. The pattern has fixed nodes. The optional fog shows magnitude.

In this geometry ∂B_z/∂t = −∂Eᵧ/∂x and ∂Eᵧ/∂t = −c² ∂B_z/∂x. Compare nearby arrows at the same instant before advancing time.

[University of Kentucky · Vacuum plane waves](https://www.pa.uky.edu/~crawford/phy417/notes_09_2.pdf) · [Calculation](../models/electromagnetic-waves/motion.js) · [Next · How Charges Interact Through Fields](https://3d-electronics.linearili.com/interacting-charges/)
