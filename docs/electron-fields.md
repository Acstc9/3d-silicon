# How Charges Generate Fields

[Open the model](https://3d-electronics.linearili.com/electron-fields/) · [Electromagnetism](https://3d-electronics.linearili.com/electromagnetism/)

<!-- walkthrough -->
## A passing electron

1. Select **1** electron, **Uniform** and **Total field**. Turn on both fields, turn off **Follow electron** and use **Reset probe position**. At **0 ps** the electron is already moving left at 0.52 c.
2. Set **Time** to **12 ps**. The electron passes directly below the probe at (0, 2, 0) mm. E reads **0.42 mV/m** and B reads **0.73 pT**. At **19.5 ps** the same probe reads **0.27 mV/m** and **0.41 pT**.
3. Choose **Radiation field**. Both readings stay zero throughout the pass. The fixed probe detects the passing electron even though its radiation field is zero.
4. Choose **Velocity field** and turn on **Follow electron**. Scrub back to **12 ps**. The probe stays 2 mm above the electron and reads 0.42 mV/m and 0.73 pT throughout. Turn **Follow electron** off again.

## When the first change arrives

1. Select **Pulse** and **Total field**. Keep **Follow electron** off. Set X to **4 mm**, Y to **0.50 mm** and Z to **0 mm**. The electron starts at rest, turns at **5 ps** and returns home at **10 ps**.
2. Compare **0 ps**, **5 ps** and **13.4 ps**. E stays at **0.089 mV/m**. Light takes 13.45 ps to travel from the starting point to this probe. At **13.5 ps**, E reads **0.097 mV/m**.
3. Return to **5 ps**. Turn on **Follow electron**. E now reads **0.085 mV/m**. The probe moved up with the electron to Y = 1.00 mm, sampling a different part of the original field. Turn tracking off to restore the fixed probe.

## The same turn at two distances

1. Keep **Pulse**, Y = **0.50 mm** and Z = **0 mm**. At **5 ps** the electron is level with the probe. Its velocity is zero for an instant as it turns downward.
2. Set X to **2 mm** and **Time** to **11.7 ps**. Switch between **Velocity field** and **Radiation field**. E reads **0.36 mV/m** and **0.96 mV/m**, respectively.
3. Repeat at **4 mm** and **18.3 ps**. E reads **0.090 mV/m** and **0.48 mV/m**. The extra 2 mm takes about 6.7 ps to cross. The two times capture the same turn.
4. At that last point, the velocity term points nearly left and the radiation term nearly down. **Total field** points down and left at **0.49 mV/m**. The arrows add as vectors.

## Watch the pulse pass

1. Select **Radiation field** and **Reset probe position**. At **12 ps**, the electron has stopped. B reads **3.12 pT** at (2, 0, 0) mm. Change only X to **4 mm**. B is still **0.00 pT** there.
2. At **18 ps**, B at 4 mm reads **1.41 pT**. Return X to **2 mm**. B is back to **0.00 pT**. The pulse has passed the nearer point and reached the farther one.
3. Keep the probe at 2 mm. **Velocity field** and **Total field** both give **0.36 mV/m** and **0.00 pT**. A stationary electron still has an electric field.
4. At **12 ps** in **Radiation field**, compare (2, 0, 0) mm with (0, 2, 0) mm. The second point lies on the acceleration axis, where this electron emits no radiation.
<!-- /walkthrough -->

## What a fixed probe measures

**At rest.** Select **Total field** and reset the probe. At (0, 2, 0) mm, E points down toward the electron and reads 0.36 mV/m. Lower Y to 1 mm and E rises to 1.44 mV/m. The same electric flux crosses a sphere with a quarter of the area.

**Uniform.** Time zero is the first frame of a pass already in progress. The field at a fixed point can change from the first frame. Its electric field points toward its present position because continuing its earlier motion at constant velocity gives exactly that position. This [uniform-motion result](https://www.feynmanlectures.caltech.edu/II_26.html) includes light travel time.

Two fixed probes at (0, 2, 0) and (−1.56, 2, 0) mm see their peaks about 10 ps apart, near 12 and 22 ps. This measures the speed of the passing pattern, 0.52 c. If the electron were to brake, a distant probe would keep following the original, changing trace until the effect of braking arrived at c.

**Pulse.** The electron stays at the origin before 0 ps and after 10 ps. At a fixed point a distance d from the origin, the first possible change arrives at d/c and the last at 10 ps + d/c. At 20 ps the disturbance lies between radii of about 3 and 6 mm. Both inside and outside this shell the field is the original static field.

## Field strength and radiated energy

**Velocity field** uses the charge's position and velocity when its influence left for the probe. **Radiation field** isolates the part due to acceleration. Both use the same travel time. **Total field** adds the signed vectors before measuring their magnitude.

For the turn at 5 ps, compare points along the same ray from the turning point. The velocity term falls as 1/R² and the radiation term as 1/R. At twice the distance, one falls to a quarter and the other to half. R measures the distance from the electron at the time of the turn. The displayed times are rounded to 0.1 ps.

One way to see the extra factor of R is to consider a slow charge that briefly accelerates sideways and then coasts. The change spreads through a shell whose thickness is set by the duration of the acceleration. By the time the shell travels twice as far, the charge has moved about twice as far sideways. The field lines bridge twice the sideways offset across the same thickness. The ratio of transverse to radial field doubles. The radial field falls to a quarter, so the transverse field falls to half. See [Purcell’s geometric argument](https://galileoandeinstein.phys.virginia.edu/Elec_Mag/2022_Lectures/EM_66_Radiation_Accelerating_Charge.html).

The probe shows field strengths. Energy density depends on the squares of E and B. The direction of energy flow follows **E × B**. To count energy leaving a sphere, take the outward component of **E × B / μ₀**, sum over the sphere and integrate over the pulse. Two instantaneous field readings alone cannot tell us how much energy a region stored.

At twice the distance the radiation carries a quarter of the power per unit area across four times the area. The same pulse energy can therefore reach arbitrarily distant spheres. For a uniformly moving charge, both fields fall as 1/R². Even an upper bound on outward power, obtained by counting the entire energy flow as outward, falls as 1/R² after accounting for the sphere's area. It tends to zero. The change in that bound gives no measure of energy lost along the way. [Field energy and energy flow](https://www.feynmanlectures.caltech.edu/II_27.html) · [Fields of a moving charge](https://galileoandeinstein.phys.virginia.edu/Elec_Mag/2022_Lectures/EM_67_Lienard_Weichert.html)

## Model and controls

The [point-charge solver](../engine/point-fields.js) evaluates the Liénard–Wiechert fields in vacuum. See [the University of Virginia derivation](https://galileoandeinstein.phys.virginia.edu/Elec_Mag/18_7420/18_7420_19_Lienard_Weichert.pdf). The [motion](../models/electron-fields/motion.js) is prescribed. Uniform speed is 0.52 c toward negative X. The vertical pulse follows y = 0.50 mm × [4u(1 − u)]³ for u = t/(10 ps) between 0 and 1. In a group, the electrons stay 1.46 mm apart along the motion axis.

**Follow electron** treats X, Y and Z as offsets in the laboratory frame. With **3** or **5** electrons, **Follow middle** tracks the middle one. Each curved arrow zeros one coordinate. The crosshair resets all three. A dash marks the point charge itself.

**Lines** and **Rings** show direction. **Fog** combines samples along the line of sight. The gold and teal display thresholds of 0.10 mV/m and 0.20 pT leave probe readings unchanged. The window measures 12.32 × 8.80 × 8.80 mm with 1 mm grid spacing. **Rewind** returns to 0 ps. **Play** resumes motion.

[Next · How Electric and Magnetic Fields Evolve Together](https://3d-electronics.linearili.com/electromagnetic-waves/)
