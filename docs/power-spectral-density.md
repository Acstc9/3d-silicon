# Power Spectral Density

[Open the model](https://3d-mathematics.linearili.com/power-spectral-density/) · [Signals and Spectra](https://3d-mathematics.linearili.com/signals-and-spectra/)

Follow one waveform to see how much average power each frequency band delivers to a resistor.

<!-- walkthrough -->
## Compare the full signal with its bands

1. Select **Multiple Sine Waves**, **Voltage**, **1 Ω** and **4 Hz** bandwidth. Leave **Solo** and **Fit Y** off. Tap **Signal** to see one second of voltage.
2. Tap **Bands**. The white curve is the full signal. The three colored waves peak at 6, 4 and 2 V. Set **Time** to **125 ms**. The dots mark the same instant on every trace. **Full signal** and **Sum of bands** both read 3.02 V.
3. Tap **Square**. The white curve squares the combined voltage. Each colored curve squares one band's voltage on its own. The two readings now differ, 9.14 V² and 28.96 V².
4. Tap **Power**. At 1 Ω the readings become 9.14 W and 28.96 W. Only **Full signal** tells you what the resistor dissipates with all three waves present. At this instant one voltage partly cancels the others.
5. Move **Time** to **250 ms**. The three voltages now have the same sign. **Full signal** rises to 58.64 W and **Sum of bands** reads 45.04 W.
6. Tap **Mean**. Both readings are 28 W. The three colored rows contribute 18, 8 and 2 W. Over all 64 samples, the extra power from reinforcement balances the reduction from cancellation.

## Change the load

1. Keep **Multiple Sine Waves**, **4 Hz** and **Mean**. Select the **1–4 Hz** band. With **Voltage** held fixed, change **Load resistance** from **1 Ω** to **2 Ω**. The selected band falls from 18 to 9 W. The full signal falls from 28 to 14 W.
2. Keep **2 Ω** and switch to **Current**. The numbers on the input waveform now represent amperes. The first band delivers 36 W and the full signal delivers 56 W. Change the resistance back to **1 Ω**. Both powers halve.
3. Tap **Power** and drag **Transform** back to **Square**. A fixed voltage gives v² / R watts. A fixed current gives i² R watts. Changing the load leaves the chosen input samples unchanged.

## Turn one band into a column

1. Select **Single Sine Wave**, **Voltage**, **1 Ω** and **4 Hz**. Tap **Bands**, select **1–4 Hz** and turn **Solo** on. The 3 Hz wave peaks at 8 V.
2. Tap **Square**. Both halves point upward and the peaks reach 64 V². Tap **Power**, then **Mean**. The mean is 32 W, halfway up the same scale. **Band RMS** is 5.66 V.
3. Tap **PSD** and choose **Power in R**. The column spans 4 Hz and reads 8 W/Hz. Its height times its width gives 32 W. Switch to **8 Hz**. The same power occupies twice the width at 4 W/Hz.
4. Return to **4 Hz**. Set the load to **2 Ω**. **Power in R** drops to 4 W/Hz. Choose **Signal PSD** to read 8 V²/Hz. Only the power in the load depends on R.
5. Return to **Multiple Sine Waves**, **1 Ω** and **Power in R**. Tap **Bands**, select **17–20 Hz** and turn **Solo** on. Count 18 cycles. Tap **Square** for 36 peaks, **Mean** for 2 W and **PSD** for 0.5 W/Hz. Change to **1 Hz** to see 2 W/Hz at 18 Hz.
6. Turn **Solo** off, tap **Bands** and rotate toward a side view. Find **3**, **10** and **18 Hz** along the depth axis. Select **10 Hz** and follow the gold row through **Square**, **Power** and **Mean**. The label keeps the input frequency even as the waveform changes. At **Mean** the 10 Hz row reads **8 W**.

## Try other waveforms

1. Select **White Noise**, **Voltage**, **1 Ω**, **1 Hz** and **PSD** with **Power in R**. Each bin contributes 4 W. Switch to **4 Hz**. Each band now contributes 16 W and the density stays at 4 W/Hz.
2. Return to **1 Hz** and choose **Flicker Noise**. Move **Band** from **2 Hz** to **8 Hz**. Density falls from 12 to 3 W/Hz. Tap **Signal**, then **New phases**. The waveform changes while the PSD stays the same.
3. Select **Square Wave** and tap **Power**. The white line stays at 64 W because both +8 V and −8 V give the same power. The individual band powers vary with time. Look at the 2, 6 and 10 Hz columns in **PSD**.
4. Choose **Custom Signal**. Draw a trace. The model removes its DC offset before splitting it into bands. A horizontal line leaves zero AC power.
5. Tap **Play** to follow the record to the spectrum. Drag the scene to rotate it. Tap **Pause** or any stage to hold the view.

<!-- /walkthrough -->

## Read the dots

A record contains 64 equally spaced samples in one second. **Time** steps through those samples in **Bands**, **Square** and **Power**. **Mean** averages all 64 samples. The table compares the complete AC signal, the sum over all bands and the gold band. **Solo** isolates the gold curve while keeping the other readings for comparison. In **Signal** and **PSD** the panel reports the selected band.

At 125 ms in the first experiment, the three band voltages are approximately +4.243, −2.869 and +1.651 V. The resistor sees their sum. To obtain the white curve, add the voltages first and square the result. To obtain the colored curves, apply each band separately to the same resistance. The model calculates with unrounded values.

For two bands the difference between those powers is 2v₁v₂ / R. This term is positive when the signs agree and negative when they differ. Distinct Fourier bands have zero average product over the complete record. Every pair's contribution averages to zero, so only the individual mean powers remain. A shorter interval need not give the same equality.

## Read the units

In **Voltage**, the waveform sets the voltage across a pure resistance. Instantaneous power is v² / R and mean power is Vrms² / R. In **Current**, it sets the current through that resistance. Instantaneous power is i² R and mean power is Irms² R. The two input modes use the same numerical samples in different units. At 2 Ω, an 8 V peak and an 8 A peak describe different experiments.

**Signal PSD** divides the selected band's mean square by bandwidth, in V²/Hz or A²/Hz. **Power in R** divides its mean power by bandwidth, in W/Hz. The frequency axis identifies the original signal components. An 8 V peak sine at 3 Hz contributes its average power at 3 Hz, even though its instantaneous power repeats six times per second. Taking the spectrum of the power waveform itself would answer a different question.

## Compare heights

Measure each trace from its own baseline. The orthographic view keeps the same scale at every depth. **Signal** and **Bands** share one input scale. **Power** and **Mean** share one watt scale. For a fixed waveform and load, changing the bandwidth, selected band or **Solo** leaves the rulers unchanged. A load that would push peaks off the chart extends the watt scale. Tap **Fit Y** to magnify a weak component, then tap again to return to fixed scales.

A band labeled 1–4 Hz includes bin centers 1, 2, 3 and 4 Hz. From **Bands** through **Mean**, each tick on the depth axis marks one input band. When space is tight, the selected band keeps its gold label. The white trace combines all bands and sits beyond the last tick. In **PSD**, frequency runs across the columns. Tap a trace or a column to select it. Changing bandwidth keeps the selected frequency. A newly selected group uses its strongest bin, with ties going to the lowest frequency.

## From samples to density

The pale dots in **Signal** and **Solo** mark the measured samples. The curves between them preserve the Fourier amplitudes and phases. The input square wave keeps its steps and the freehand signal connects the points you drew. At 1 s the display repeats the first point. Each mean counts the original 64 samples once.

For an even record of N real samples, use the Fourier coefficients X[k] = Σ x[j] exp(−2πijk/N) / N. The spacing Δf is the sample rate divided by N. DC is stored separately. For k from 1 to N/2 − 1, combine the positive and negative frequencies to get 2|X[k]|² per bin. Count the real Nyquist bin once. Reconstruct a band with the corresponding complex coefficients and their conjugates.

Each band's mean square equals the sum of its bin contributions. Summing column height times bandwidth over the whole spectrum recovers the AC mean square in **Signal PSD** or the AC mean power in **Power in R**. For a custom signal with a DC offset, the resistor would also dissipate Vdc² / R or Idc² R from that offset.

The noise examples use random phases and prescribed mean squares per bin of 4 for white noise and 24/k for flicker noise, in the selected input units squared. A measured noise record typically varies from bin to bin. The fixed magnitudes let you compare different phases at the same PSD.

[Signal processing and spectral analysis](https://docs.scipy.org/doc/scipy/tutorial/signal.html#spectral-analysis) · [Band calculation](../engine/spectral-bands.js) · [Source signals](../models/power-spectral-density/motion.js) · [Checks](../tests/spectral-density.cjs)
