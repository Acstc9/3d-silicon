# How Charges Generate Fields

[Open the model](https://3d-silicon.linearili.com/electron-fields/) · [RF Effects](https://3d-silicon.linearili.com/rf-effects/)

<!-- walkthrough -->
## Watch the field change at one point

1. Choose **At rest** and **1** electron. Leave **Follow electron** off. Click **Reset probe position**. At (0, 2, 0) mm the gold electric field points down toward the electron. E reads 0.36 mV/m and B reads 0.00 pT.
2. Choose **Uniform**. The electron is already moving left at 0.52 c. The blue path grows behind it. Set **Time** to 12.0 ps. As the electron passes under the probe, E reads 0.42 mV/m and B reads 0.73 pT.
3. Set **Time** to 19.5 ps. The electron has moved away. The same point now reads 0.27 mV/m and 0.41 pT.
4. Choose **Rings** for **Magnetic field**. The bright ring passes through the probe. Turn off **Electric field** to see how B circles the axis. Drag **Time** back and forth. **Rewind** returns to the first frame.

## See the delay after acceleration

1. Enable both fields, select **Fog** for each and leave **Follow electron** off. Choose **Speed up** with **1** electron. The electron starts at X = 1.18 mm and reaches 0.52 c after 4 ps.
2. Click **Reset probe position**. Set **Time** to 7.7 ps. The electron has moved, yet the fixed probe still reads the initial 0.27 mV/m and 0.00 pT. The first change takes 7.75 ps to cross the 2.32 mm from the starting position.
3. Set **Time** to 9.0 ps. E now reads 0.51 mV/m and B reads 1.36 pT. Watch the surrounding arrows change at different times as you drag the time slider.
4. Set **X** to 1.18 mm, **Y** to 1.00 mm and **Z** to zero. At **5.0 ps** the probe reads 3.85 pT. Change only **Y** to 2.00 mm. It still reads 0.00 pT. The change travels 1.50 mm in 5 ps in vacuum.

## Compare a fixed point with a moving point

1. Choose **Uniform** and **1**. Set **Time** to 12.0 ps and reset the probe. Check **Follow electron**. X, Y and Z now give offsets from the electron. At (0, 2, 0) mm, the gold arrow points down and the mint arrow points along positive Z.
2. Drag **Time** to 19.5 ps. The probe stays 2 mm above the electron and still reads 0.42 mV/m and 0.73 pT. Clear **Follow electron** to measure at the fixed origin plus the same offsets. The readings fall to 0.27 mV/m and 0.41 pT.
3. With **Follow electron** on, set **X** to 2.00 mm and reset **Y** to zero. The probe is now on the axis. E is 0.26 mV/m and B is zero. The ring disappears. Raise **Y** to move off the axis and see it return.
4. Choose **3** or **5**. The arrows now show the combined fields of all the electrons. **Follow middle** uses the middle electron as the origin.

## Inspect the observation box

1. In **At rest**, use **1** electron, clear **Follow electron** and reset the probe. Change **Y** from 2.00 mm to 1.00 mm. The electric field rises from 0.36 to 1.44 mV/m. Choose **Lines** to see the field point toward the electron.
2. Click in the scene or drag the white ring to move the probe. Rotate the view to change the plane of motion. Each curved arrow resets one coordinate. The crosshair resets all three. The field at a point charge is undefined and the probe shows a dash.
3. Choose **Uniform**. Switch **Electric field** between **Fog** and **Lines**, and **Magnetic field** between **Fog** and **Rings**. The probe reads the same fields in each view. The fog arrows sample fixed points. Brighter fog indicates stronger fields and also depends on how much fog lies along the line of sight.
4. The thin frame marks a 12.32 × 8.80 × 8.80 mm view of space. The fields continue beyond its edges. The fog fades below 0.10 mV/m for E and 0.20 pT for B. The probe still measures weaker fields.
<!-- /walkthrough -->

The electron trajectories are prescribed in vacuum. Multiple electrons keep their spacing. Each point receives the sum of the retarded Liénard–Wiechert fields. The probe reads lab-frame fields even when it follows an electron. A zero field has no direction arrow. One grid square is 1 mm. The blue path covers the distance travelled since the start of playback.

The field calculation follows the [University of Virginia notes on moving charges](https://galileoandeinstein.phys.virginia.edu/Elec_Mag/18_7420/18_7420_19_Lienard_Weichert.pdf).

[Next · How Electric and Magnetic Fields Evolve Together](https://3d-silicon.linearili.com/electromagnetic-waves/)
