# Guard rings

[Open the model](https://3d-silicon.linearili.com/guard-ring/) · [Section and transport](../models/guard-ring/motion.js) · [Drawing](../models/guard-ring/scene.js) · [Tests](../tests/guard-ring.cjs)

<!-- walkthrough -->
Set **N⁺ injection** to **0.50 µA**. Under **Guard configuration**, the table compares all four structures at the same injection. **ΔVbody** samples the silicon 1.30 µm below the gate center. **At S/D** is the share of injected electrons collected at the NMOS source or drain.

## Carrier stream · Compare the rings

1. Choose **Front** and **Observe** → **Carrier stream**. Select **None**. Find the **Noisy N⁺ injector** at the left, the sensitive NMOS in the middle and the grounded P⁺ tap B at the right. Read the voltages on **Metal 1**. The **≈** on IN marks the voltage estimated from the injection current. **Electron destinations** shows the steady fractions.
2. Switch to **P⁺**. The nearby P⁺ contact reduces the body shift from **−3.47 mV** to **−0.57 mV**. The fraction reaching S/D stays at **37.6%**.
3. Switch to **Double**. An N-well tied to +1.8 V surrounds the P⁺ ring and collects electrons. The fraction reaching S/D falls to **1.5%**.
4. Choose **3D** and set **Cutaway depth** to **0%** to see both closed rings. Choose **Top** to inspect the layout, then **Front**. Drag **Cutaway depth** to **50%** to expose the middle of the NMOS. The two blue N-well slices belong to the same ring.

## Electron collection · Follow a shallow path

1. Select **None** and choose **Electron collection** in **Observe**. Press **Replay**. Follow the marked blue electron from the left injector beneath the shallow isolation to the source. S and G are at 0 V and D is at +1.80 V. The injector is driven below ground.
2. Choose **P⁺** and replay the same path. The electron passes below the grounded ring. Try **Double**. The reverse-biased junction sweeps it into the side N-well. Follow it to the N⁺ contact.

## Under the ring · Compare the same deep path

1. Choose **Double**, then **Under the ring**. Press **Pause below ring**. Find the circled electron below the NMOS. It has already passed beneath the left N-well.
2. While paused, switch between **Double** and **Triple well**. The electron stays in place. Look directly above it. The blue deep N-well joins both sidewalls and encloses the inner P-well.
3. Press **Replay** for each structure. In **Double**, this electron diffuses upward to the source. In **Triple well**, the field sweeps it into the buried N layer. Follow it to the N⁺ contact through the connected N-type silicon.
4. In **Triple well**, set **P-well bias** to **−0.30 V**. Both inner P⁺ strips now read **−0.3 V**. The outer N⁺ strips stay at **1.8 V** and the remote substrate tap B stays at **0 V**. Both P regions form reverse-biased junctions with the N region at +1.8 V. Return the bias to **0 V**.

## Recombination · See the carriers meet

1. Choose **None** and **Recombination**. Press **Pause at contact**. Find the blue sphere centered inside the red vacancy on the same bond.
2. Move the replay slider slightly to the right. The electron fills the vacancy and a gold pulse marks energy transfer to the lattice. Press **Replay** to watch the approach.
3. For a clearer view, hide **Crystal lattice** under **Layers** and keep **Recombination pulse** visible. Restore the lattice before following the next path. At **1×**, one second of playback advances the teaching clock by a quarter of a second.

## Hole supply · Find the contact that supplies a hole

1. Select **None** and **Hole supply**. Press **Replay** and start at B on the right. Follow the red vacancy as neighboring valence electrons fill it. It passes below the body probe before the final recombination.
2. Select **P⁺** or **Double** and press **Replay**. This example starts at the nearby P⁺ ring and ends at the same site. The distant tap can still contribute to the total hole current.
3. Choose **Triple well**. Watch the path from B below the deep N-well. The inner P⁺ ring now connects to the isolated P-well. Only B can supply this external site in the illustrated section.

## Substrate voltage drop · Compare two depths

1. Select **None**, **Substrate voltage drop** and **0.50 µA**. Set **Sample depth** to **1.30 µm**. Read from right to left. Expect **−0.87 mV** below B, **−3.47 mV** below the gate and **−6.66 mV** below the injector. B itself stays at 0 V.
2. Move the sample line to **4.50 µm**. Below B, the reading changes to **−2.01 mV**. The orange arrows show the net hole current. Compare different positions along the same line. The local voltage depends on currents throughout the connected silicon.
3. Select **Triple well** and return to **1.30 µm**. Below the injector the shift is **−5.92 mV**. The middle probe in the isolated P-well reads **0.00 mV**.
4. Lower the line to **3.30 µm**. The middle reading disappears inside the deep N-well because this map samples P-type silicon. At **4.50 µm** the middle reading returns at **−3.01 mV**. Follow the arrows from B underneath the well toward the injector. The table above still samples **1.30 µm**.
5. Set **N⁺ injection** to **0.00 µA**. The arrows stop and the voltage changes return to zero. Restore **0.50 µA** to replay the individual paths.

The readings show the change from zero injection at a fixed bias. Ideal collection gives **0.00 mV** inside the isolated P-well and **0.0%** at S/D. Real junctions have leakage and capacitance. The P-well bias sets the DC reference while the collection geometry stays fixed.
<!-- /walkthrough -->

## Calculation

The model uses a 0.20 µm mesh through the central cross section of a 3 µm wide strip. Its neutral P region extends from 0.8 to 5.6 µm below the surface. The side N-well reaches 2.4 µm. In the triple well the buried N layer spans depths of 2.4 to 3.6 µm and overlaps both sidewalls in plan. The collection region extends 0.2 µm into the adjacent P-type silicon. The remaining boundaries reflect minority electrons except at the injecting and collecting junctions. The P⁺ contacts act as ideal hole reservoirs with negligible minority transmission.

At low injection, the steady excess electron density Δn obeys Dₙ ∇²Δn = Δn / τₙ in the interior. The imposed electron flux enters from the injector. Integrating electron flux at each collector and recombination over the bulk accounts for all injected electrons. The sample walks use the same diffusion, reflection and absorption probabilities.

Each recombination removes one hole. The hole quasi-Fermi potential Vₚ satisfies ∇·(σₚ ∇Vₚ) = q Δn / τₙ with σₚ = q μₚ Nₐ. Vₚ is measured from the zero-injection reference of each connected P region and vanishes at its own P⁺ ties. The arrows follow Jₚ = −σₚ ∇Vₚ. The model uses the current through each cell face to find the arrow direction. Local charge neutrality gives Δψ = Vₚ − Vₜ ln(1 + Δn / Nₐ) relative to zero injection.

The IN slider sets the electron current. The [injector readout](../models/guard-ring/motion.js) estimates the terminal voltage from the [electron quasi-Fermi potential](https://www.iue.tuwien.ac.at/phd/ayalew/node53.html) at the P-side edge of the junction. It extends the imposed flux half a grid cell to that edge and averages Δψ − Vₜ ln(1 + Δn / n₀) across the injector. Here n₀ = nᵢ² / Nₐ with nᵢ = 10¹⁰ cm⁻³. This assumes negligible voltage drop through the junction for electrons and through the N⁺ contact. At **0.50 µA** with **Double** selected, IN reads about **−0.63 V** relative to B.

The inputs are Nₐ = 10¹⁶ cm⁻³, Dₙ = 30 cm²/s, τₙ = 20 ns, μₚ = 420 cm²/(V·s) and Vₜ = 25.85 mV. The calculation assumes weak bulk fields and an ideal electron injector. The solved recombination rates and contact currents determine the distribution of sink sites and supplying contacts. The animation arranges the last bond exchanges and capture in slow motion. The geometry and timing illustrate the mechanism. The calculation omits transport around the ends of the cut and the parasitic transistor feedback involved in latch-up.

The body probe and the movable sample line interpolate Δψ on the same neutral P mesh. A probe inside the deep N-well or its collecting region has no P-region reading. The solver uses all the steady currents to obtain this distribution. The animation replays selected events with that distribution held fixed.

## Sources

[CMOS latch-up and guard rings, IEEE J-EDS](https://alab.iee.nycu.edu.tw/~mdker/Referred%20Journal%20Papers/2023_02_J-EDS_2023_Overview_on_Latch-Up_Prevention_in_CMOS_Integrated_Circuits_by_Circuit_Solutions.pdf) · [Minority carrier diffusion, Georgia Tech](https://alan.ece.gatech.edu/ECE3040/Lectures/Lecture10-EquationsStateMinorityCarrierDiffusion.pdf) · [Triple-well cross section, MOSIS, p. 14](https://class.ece.iastate.edu/djchen/ee501/2016/scmos.pdf#page=14)
