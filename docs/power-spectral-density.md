# Power Spectral Density

[Open the model](https://3d-mathematics.linearili.com/power-spectral-density/) · [Signals and Spectra](https://3d-mathematics.linearili.com/signals-and-spectra/)

Follow one waveform to see how much average power each frequency band delivers to a resistor.

<!-- walkthrough -->
## Compare the full signal with its bands

1. Tap **Signal**. Under **Input Signal**, set **Waveform** to **Multiple Sine Waves**, **Quantity** to **Voltage** and **Load resistance** to **1 Ω**. Set **Group frequencies by** to **4 Hz**. Leave **Show selected only** and **Auto-scale vertical axis** off.
2. Tap **Signal** and set **Time on waveform** to **125 ms**. The gold dot marks the selected sample. **Voltage at cursor** reads 3.02 V.
3. Tap **Bands**. The white trace shows the original voltage. The three colored waves peak at 6, 4 and 2 V. At 125 ms, **Original voltage** and **Sum of band voltages** both read 3.02 V.
4. Tap **Square**. **Square of sum** takes the combined voltage and squares it, giving 9.14 V². **Sum of squares** squares each band's voltage separately and adds the results, giving 28.96 V².
5. Tap **Power**. At 1 Ω, **Power of combined signal** reads 9.14 W. This is what the resistor dissipates. **Sum of individual powers** reads 28.96 W. At this instant the voltages partly cancel when applied together.
6. Move **Time on waveform** to **250 ms**. The three voltages now have the same sign. The combined signal delivers 58.64 W. The individual powers add up to 45.04 W.
7. Tap **Mean**. **Average power** and **Sum of band averages** both read 28.00 W. The three rows contribute 18, 8 and 2 W. Over all 64 samples, the extra power from reinforcement balances the reduction from cancellation.

## Change the load

1. Keep **Multiple Sine Waves**, **4 Hz** and **Mean**. Set **Selected band** to **1–4 Hz**. With **Voltage** held fixed, change **Load resistance** from **1 Ω** to **2 Ω**. The selected band falls from 18 to 9 W. The full signal falls from 28 to 14 W.
2. Keep **2 Ω** and switch **Quantity** to **Current**. The numbers on the input waveform now represent amperes. The first band delivers 36 W and the full signal delivers 56 W. Change the resistance back to **1 Ω**. Both powers halve.
3. Tap **Power** and drag the **Analysis** slider back to **Square**. A fixed voltage gives v² / R watts. A fixed current gives i² R watts. Changing the load leaves the chosen input samples unchanged.

## Turn one band into a column

1. Select **Single Sine Wave**, **Voltage**, **1 Ω** and **4 Hz**. Tap **Bands**, select **1–4 Hz** and check **Show selected only**. The 3 Hz wave peaks at 8 V.
2. Tap **Square**. Both halves point upward and the peaks reach 64 V². Tap **Power**, then **Mean**. The mean is 32 W, halfway up the same scale. **Band RMS** is 5.66 V.
3. Tap **PSD**. In **Measurements**, choose **Power PSD · W/Hz**. The column spans 4 Hz and reads 8 W/Hz. Its height times its width gives 32 W. Switch to **8 Hz**. The same power occupies twice the width at 4 W/Hz.
4. Return to **4 Hz**. Set the load to **2 Ω**. **Power PSD** drops to 4 W/Hz. Choose **Voltage PSD · V²/Hz** to read 8 V²/Hz. Only the power in the load depends on R.
5. Return to **Multiple Sine Waves**, **1 Ω** and **Power PSD**. Tap **Bands**, select **17–20 Hz** and check **Show selected only**. Count 18 cycles. Tap **Square** for 36 peaks, **Mean** for 2 W and **PSD** for 0.5 W/Hz. Change to **1 Hz** to see 2 W/Hz at 18 Hz.
6. Uncheck **Show selected only**, tap **Bands** and rotate toward a side view. Find **3**, **10** and **18 Hz** along the depth axis. Set **Selected frequency** to **10 Hz** and follow the gold row through **Square**, **Power** and **Mean**. The label keeps the input frequency even as the waveform changes. At **Mean** the 10 Hz row reads **8 W**.

## Try other waveforms

1. Select **White Noise**, **Voltage**, **1 Ω**, **1 Hz** and **Mean**. Turn on **Auto-scale vertical axis**. All 32 rows reach 4 W. **Measurements** shows 128 W for the whole signal. Switch to **4 Hz** to see 16 W per row. Tap **PSD** and choose **Power PSD**. The density stays at 4 W/Hz.
2. Return to **1 Hz**, choose **Flicker Noise** and tap **Mean**. The 1, 2 and 4 Hz rows reach 24, 12 and 6 W. Tap **PSD** and move **Selected frequency** from **2 Hz** to **8 Hz**. Density falls from 12 to 3 W/Hz. Tap **Signal**, then **Randomize phases**. The waveform changes while the PSD stays the same.
3. Turn off **Auto-scale vertical axis**. Select **Square Wave** and tap **Power**. The white line stays at 64 W because both +8 V and −8 V give the same power. The individual band powers vary with time. Look at the 2, 6 and 10 Hz columns in **PSD**.
4. Choose **Custom Signal**. Draw a trace. The model removes its DC offset before splitting it into bands. A horizontal line leaves zero AC power. Tap **Clear waveform** to start over.
5. Tap **Play** to follow the record to the spectrum. **Playback speed** controls how quickly the lesson advances. Drag the scene to rotate it. Tap **Pause** or any step to hold the view.

<!-- /walkthrough -->

## Follow a sample

The **Analysis** slider moves between calculations. **Time on waveform** picks one of the 64 samples in a one-second record. In **Signal**, it moves the gold dot along the original AC waveform. In **Bands**, **Square** and **Power**, every dot marks that same instant. **Mean** averages all 64 samples. During a transition the small step name beside **Measurements** identifies which completed calculation the readings describe.

**Group frequencies by** sets the width Δf of each band. At **1 Hz**, use **Selected frequency** to choose one component. With wider groups, use **Selected band** to choose a range. The subscript k in the formulas identifies one such row. **Show selected only** isolates the gold trace while keeping the totals for comparison. At **PSD**, the readouts apply to the selected band.

At 125 ms in the first experiment, the three band voltages are approximately +4.243, −2.869 and +1.651 V. The resistor sees their sum. To obtain the white curve, add the voltages first and square the result. To obtain the colored curves, apply each band separately to the same resistance. The model calculates with unrounded values.

For two bands the difference between those powers is 2v₁v₂ / R. This term is positive when the signs agree and negative when they differ. Distinct Fourier bands have zero average product over the complete record. Every pair's contribution averages to zero, so only the individual mean powers remain. A shorter interval need not give the same equality.

## Read the units

In **Voltage**, the waveform sets the voltage across a pure resistance. Instantaneous power is v² / R and mean power is Vrms² / R. In **Current**, it sets the current through that resistance. Instantaneous power is i² R and mean power is Irms² R. The two input modes use the same numerical samples in different units. At 2 Ω, an 8 V peak and an 8 A peak describe different experiments.

**Voltage PSD · V²/Hz** and **Current PSD · A²/Hz** divide the selected band's mean square by its width. The available option follows **Quantity**. **Power PSD** divides its mean power by bandwidth, in W/Hz. The frequency axis identifies the original signal components. An 8 V peak sine at 3 Hz contributes its average power at 3 Hz, even though its instantaneous power repeats six times per second. Taking the spectrum of the power waveform itself would answer a different question.

## Compare heights

With **Auto-scale vertical axis** on, all visible bands use one scale per step. **Mean** fits the largest band average. The dots above the frequency ticks mark those averages. The combined signal stays in **Measurements**.

Turn auto-scaling off to compare heights across steps and see the white combined trace. **Signal** and **Bands** share one input scale. **Power** and **Mean** share one watt scale. With the same waveform and load, changing the grouping, selection or **Show selected only** keeps the scales fixed.

A band labeled 1–4 Hz includes bin centers 1, 2, 3 and 4 Hz. From **Bands** through **Mean**, each tick on the depth axis marks one input band. When space is tight, the selected band keeps its gold label. With fixed scales, the white trace sits beyond the last tick. In **PSD**, frequency runs across the columns. Tap a trace or a column to select it. Changing bandwidth keeps the selected frequency. A newly selected group uses its strongest bin, with ties going to the lowest frequency.

## From samples to density

The pale dots mark the measured samples in **Signal** and when a single waveform is isolated. The curves between them preserve the Fourier amplitudes and phases. The input square wave keeps its steps and the freehand signal connects the points you drew. At 1 s the display repeats the first point. Each mean counts the original 64 samples once.

For an even record of N real samples, use the Fourier coefficients X[k] = Σ x[j] exp(−2πijk/N) / N. The spacing Δf is the sample rate divided by N. DC is stored separately. For k from 1 to N/2 − 1, combine the positive and negative frequencies to get 2|X[k]|² per bin. Count the real Nyquist bin once. Reconstruct a band with the corresponding complex coefficients and their conjugates.

Each band's mean square equals the sum of its bin contributions. The total column area in **Voltage PSD** or **Current PSD** equals the AC mean square. In **Power PSD** the same calculation gives the average AC power. For a custom signal with a DC offset, the resistor would also dissipate Vdc² / R or Idc² R from that offset.

The noise examples use random phases and prescribed mean squares per bin of 4 for white noise and 24/k for flicker noise, in the selected input units squared. A measured noise record typically varies from bin to bin. The fixed magnitudes let you compare different phases at the same PSD.

[Signal processing and spectral analysis](https://docs.scipy.org/doc/scipy/tutorial/signal.html#spectral-analysis) · [Band calculation](../engine/spectral-bands.js) · [Source signals](../models/power-spectral-density/motion.js) · [Checks](../tests/spectral-density.cjs)
