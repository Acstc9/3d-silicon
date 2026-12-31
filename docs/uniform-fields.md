# How Fields Act on Charges

[Open the model](https://3d-electronics.linearili.com/uniform-fields/) · [Electromagnetism](https://3d-electronics.linearili.com/electromagnetism/)

<!-- walkthrough -->
## Start with the field alone

1. Leave **Test charge** on **None**. Choose **Electric**, then **Magnetic**, then **E + B**. Gold arrows show the electric field along Y. Mint arrows show the magnetic field along Z. Drag the view to see which way Z points. An arrow seen end on becomes **⊙** toward you or **⊗** away from you.
2. Choose **Lines** to compare their directions. Reverse a field by dragging its value through zero. Each field has the same magnitude and direction everywhere in the viewing region at a given setting.
3. Use **+e** for a positive test charge or **−e** for an electron. **Both** overlays two independent launches with the same initial velocity. Red and blue markers have equal mass and opposite charge. A split marker shows when the two positions coincide. Alternating path colors mark identical straight trajectories.

## Electric field from rest

1. Reset the view. Leave **Electric** at 200 V/m. Set **X** under **Initial velocity** to zero using its curved arrow. Leave Y and Z at zero.
2. Select **Both** to launch. Watch the positive charge accelerate along the gold arrows and the negative charge accelerate against them. The gold arrow attached to each charge shows its electric force. The white arrow shows its velocity.
3. Set **Time** to 8.00 ns. Each charge has reached 281.4 km/s. Reverse the field to −200 V/m at this same time. The paths exchange sides.

## Turning in a magnetic field

1. Reset. Choose **Magnetic** with B at 2.0 mT. Select **Both**. The two charges start toward positive X at 400 km/s. The positive charge turns toward negative Y and the electron turns toward positive Y.
2. Set **Time** to 4.47 ns. Compare the white velocity arrow and the mint magnetic force arrow attached to each charge. They point at right angles to each other. Both speeds still read 400.0 km/s. Look from the tip of positive Z toward the origin to see the positive charge turn clockwise.
3. Try **Rewind**. Set initial X to zero while Y and Z are zero. The force is zero. Set Z to 100 km/s and press **Play**. Motion along the magnetic field also produces zero magnetic force.
4. Keep Z at 100 km/s, restore X to 400 km/s and scrub to 26 ns. Orbit the view to see the helix. Only the part of the velocity perpendicular to B turns.

## Electric and magnetic fields together

1. Reset. Choose **E + B** with E at 200 V/m and B at 2.0 mT. Set X to 100 km/s and select **+e**. The gold electric force points up and the mint magnetic force points down. Each reads 32.0 aN. Turn on **Net force**. It reads 0.0 aN and the charge travels straight.
2. Set X to 400 km/s and press **Rewind**. The magnetic force now reads 128.2 aN. The purple net force points down and reads 96.1 aN. Select **−e** to reverse all three force directions at launch.
3. Select **Both**. Set X, Y and Z to zero. Scrub to 17.86 ns. The paths bend in opposite directions and meet again about 1.79 mm along positive X. Each orbit advances in the same direction.

## Read the motion

1. Click a number to type it. Drag **Time** to pause. **Rewind** returns to launch and preserves the fields. **Replay** starts the same run again. A run pauses after 36 ns or as the first marker reaches the edge of the viewing region.
2. Change a field or initial velocity while paused to compare a fresh launch at the same elapsed time. Uncheck **Show field** to isolate the paths and force arrows. The force checkboxes control the arrows independently. The applied fields and motion stay the same.
3. The velocity readout gives speed. The force readouts give magnitudes in attonewtons. **Net force** is the vector sum. At zero force the corresponding arrow disappears. One shared value means both readings agree. Different readings use the colors of the charges.
<!-- /walkthrough -->

The observation window is in vacuum. External sources set the fields. The test charges have electron mass and charges ±e. Each run solves the nonrelativistic Lorentz equation independently, with no interaction between trials. The positive test particle has the charge and mass of a positron. A grid interval is 1 mm.

The launch starts at the origin. E = (0, Ey, 0) and B = (0, 0, Bz). In SI units the electric force is q(0, Ey, 0) and the magnetic force is q(vy Bz, −vx Bz, 0). The path is the analytic integral for static fields. The signed angular frequency parameter is q Bz / m. For nonzero Bz the orbit drifts along X at Ey / Bz. See [Charged Particle Motion in Electric and Magnetic Fields, University of Texas at Austin](https://farside.ph.utexas.edu/teaching/336k/Newtonhtml/node30.html).

The viewing region measures 12.32 mm along X and 8.8 mm along Y and Z. The field continues beyond it. The fog uses fixed thresholds of 4.9 V/m and 0.049 mT, below the smallest nonzero controls. Arrow lengths use compressed scales. Use the panel for magnitudes.

[Next · How Charges Generate Fields](https://3d-electronics.linearili.com/electron-fields/)
