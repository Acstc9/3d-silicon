# How Charges Generate Fields

[Open the model](https://3d-silicon.linearili.com/electron-fields/) · [RF Effects](https://3d-silicon.linearili.com/rf-effects/)

<!-- walkthrough -->
## Watch the pulse pass two places

1. Select **1** electron and **Pulse**. Choose **Radiation field**, turn off **Follow electron** and click **Reset probe position**. The probe sits 2 mm to the right of the starting point. Keep both fields on.
2. Scrub **Time** to 5 ps. The electron is 0.50 mm above its starting point. At 10 ps it has returned and stays at rest. Use **Rewind** and **Play** to watch the round trip.
3. Pause at **12 ps**. The electron is still. At **X = 2 mm**, B reads **3.12 pT**. Change only X to **4 mm**. B is still **0.00 pT** there.
4. Leave X at 4 mm. Move **Time** to **18 ps**. B now reads **1.41 pT**. Change X back to 2 mm. B has returned to **0.00 pT** there. The pulse has passed the nearer point and reached the farther one.

## Compare fields in one frame

1. Keep **Pulse**, **1**, **18 ps**, **Follow electron** off and the probe at **(2, 0, 0) mm**. In **Radiation field** the two readings are zero.
2. Switch to **Velocity field**. The gold field around the stationary electron reads **0.36 mV/m** at the probe. This term includes the electric field of a charge at rest.
3. Select **Total field**. The same point still reads **0.36 mV/m** and **0.00 pT**. Look farther out to see where the fields are changing. Switch between components without moving the camera or advancing time.
4. Choose **Lines** for E and **Rings** for B to inspect directions. **Fog** adds contributions along the full line of sight. A patch of fog may be in front of or behind the probe. Toggle either field off to inspect the other one.

## Watch an electron pass at constant velocity

1. Choose **Uniform**, **Total field**, **1** and **Reset probe position**. Keep **Follow electron** off. Set **Time** to 12 ps. The electron passes below the probe at (0, 2, 0) mm. E reads **0.42 mV/m** and B reads **0.73 pT**.
2. At 19.5 ps the same point reads **0.27 mV/m** and **0.41 pT**. Switch to **Radiation field**. Both readings are zero throughout this motion. A fixed probe detects the passing electron even when it radiates no energy.
3. Choose **Velocity field** and turn on **Follow electron**. The probe now stays 2 mm above the moving electron. Drag **Time** between 12 and 19.5 ps. E stays at 0.42 mV/m and B at 0.73 pT.

## Locate the axis

1. Set **Pulse**, **1**, **Radiation field** and **Time** to 12 ps. Turn off **Follow electron**. Compare (2, 0, 0) mm with (0, 2, 0) mm. The second point lies on the vertical acceleration axis where the radiation term vanishes.
2. Choose **At rest**, **Total field** and reset the probe. At (0, 2, 0) mm, E points down and reads 0.36 mV/m. Lower Y to 1 mm. E rises to 1.44 mV/m. B stays zero.
3. Use **X**, **Y** and **Z** or drag the white ring. Each curved arrow zeros one coordinate. The crosshair restores the transverse observation point for the current motion. With **3** or **5**, the follow option tracks the middle electron.
<!-- /walkthrough -->

The prescribed trajectories are in vacuum. Uniform motion extends into the past at −0.52 c along X. Pulse is a single excursion along Y. For 0 < t < T, its displacement is 0.50 mm × [4u(1 − u)]³, where u = t/T and T = 10 ps. Outside that interval the displacement, velocity and acceleration are zero. In a group the electrons keep a separation of 1.46 mm along the motion axis.

Each observation uses the source at the retarded time. For a stationary probe at distance d from the starting point, the first change arrives at d/c and the last at T + d/c. At 2 mm those times are 6.67 and 16.67 ps. At 4 mm they are 13.34 and 23.34 ps.

The [point-charge solver](../engine/point-fields.js) separates the Liénard–Wiechert velocity term, which falls as 1/R², and the transverse acceleration term, which falls as 1/R. R is the distance to the retarded source. **Total field** adds the signed vectors across terms and sources before measuring magnitude. A change of the field at one point alone does not establish radiation. See [the University of Virginia derivation](https://galileoandeinstein.phys.virginia.edu/Elec_Mag/18_7420/18_7420_19_Lienard_Weichert.pdf).

The probe reads laboratory fields with either a fixed or a moving sampling position. A dash marks an undefined field at a point charge. The 12.32 × 8.80 × 8.80 mm window has 1 mm grid spacing. Gold and teal use separate scales. Display thresholds of 0.10 mV/m and 0.20 pT leave the probe unchanged.
