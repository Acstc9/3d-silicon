# One Typical Way to Generate Voltage

[Open the model](https://3d-silicon.linearili.com/generating-voltage/) · [RF Effects](https://3d-silicon.linearili.com/rf-effects/)

<!-- walkthrough -->
## Where does the voltage come from?

1. Set **Rod velocity** to +3.00 m/s and click **Replay**. The copper rod slides to the right. The crosses show a 1.00 T magnetic field into the screen in the front view. The silver rails touch the rod. Their separation is 1 m.
2. Watch the blue electrons move slightly down relative to the copper. The bottom gains electrons. The top loses the same number. Read the top voltage relative to the lower rail at 0 V.
3. Compare the arrows on either side of the center electron. The mint magnetic force points down. As the charges separate, the gold electric force grows upward. At +3.00 V both forces read 0.481 aN. The rod keeps sliding and the electrons stop shifting along it.
4. **Pause** holds a frame. **Replay** repeats the separation. A run pauses at the end of the rails.

## Reverse one input

1. Keep **B along Z** at −1.00 T. Select **+5 m/s** and press **Play** if paused. The top settles at +5.00 V. Choose **Stop**. The separated charge relaxes and the top returns to 0 V.
2. Select **−5 m/s**. The magnetic force on each electron points up and the top becomes negative. The lower rail stays at 0 V.
3. Keep the velocity fixed and set **B along Z** to zero. Motion alone gives 0 V. Change the field to +1.00 T and compare the direction marks and the voltage.
<!-- /walkthrough -->

The rod and its conduction electrons share the horizontal motion. A mechanical drive maintains that motion. Electrons also move along the rod during separation. The copper ions move with the rod. At the electron-poor end the positive ionic charge is less fully balanced.

With +Y up, +X right and +Z toward the viewer, the magnetic force on an electron along Y is e vₓ B_z. The electric force is e V/L for top-minus-bottom voltage V. Balance gives V = −vₓ B_z L. The opposite arrows show these two components on the same scale. The motor supplies the energy that separates charge. The display enlarges the shift and slows the buildup. Editing while paused shows the new equilibrium. Each field setting represents a separate static applied field.

[University of Tennessee · Motional emf](https://labs.phys.utk.edu/mbreinig/phys222core/modules/m5/motional_emf.html) · [Rod equations and geometry](../engine/motional-generator.js) · [Next · Visualizing Voltage](https://3d-silicon.linearili.com/visualizing-voltage/)
