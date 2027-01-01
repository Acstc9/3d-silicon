# Power Spectral Density

[Open the model](https://3d-mathematics.linearili.com/power-spectral-density/) · [Signals and Spectra](https://3d-mathematics.linearili.com/signals-and-spectra/)

How much of the current's mean square falls in one hertz? Follow the gold trace from the original signal to one column of the spectrum.

<!-- walkthrough -->
## Take a waveform apart

1. The model opens on **White Noise**. Leave **Fit Y** off. Select **Multiple Sine Waves**, set **Bandwidth** to **4 Hz** and tap **Signal**. The gold trace shows one second of the combined current.
2. Tap **Bands**. The 3, 10 and 18 Hz waves have peak amplitudes of 6, 4 and 2 nA. Measure each peak from its own zero line. Their heights are in the ratio 3 to 2 to 1, from front to back.
3. Tap the fastest wave or move **Band** to 17–20 Hz. Tap **Solo**. Count 18 cycles in one second. The pale dots mark the 64 samples. A peak can fall between two dots.
4. Tap **Square**. Each negative half-cycle turns upward, giving 36 peaks. Tap **Mean** to see the average of the 64 squared samples, 2 nA². Tap **PSD** to see 2 nA² spread over 4 Hz, or 0.5 nA²/Hz.
5. Switch to **1 Hz**. The bar at 18 Hz is now 1 Hz wide and 2 nA²/Hz tall. Turn **Solo** off. The three bars contribute 18, 8 and 2 nA², a total of 28 nA².
6. Drag **Transform** back to **Signal**. At each sample, adding all the band currents gives the original AC current.

## Turn one trace into a column

1. Select **Single Sine Wave**, **4 Hz** and **Bands**. Choose the first band and tap **Solo**. Its peak current is 8 nA.
2. Tap **Square**. Both halves now point upward. The peaks reach 64 nA².
3. Tap **Mean**. The trace levels out halfway up the same scale, at 32 nA². The square root gives a **Band RMS** of 5.66 nA.
4. Tap **PSD**. The column spans 4 Hz and reads 8 nA²/Hz. Its height times its width gives back 32 nA². Change **Bandwidth** to **8 Hz**. The same tone now occupies a column twice as wide and half as tall.

## Compare equal widths

1. Select **White Noise**, **1 Hz** and **PSD**. Each bin contributes 4 nA². The first band's RMS is 2 nA.
2. Keep the first band selected and switch to **4 Hz**. Mean square rises from 4 to 16 nA². RMS doubles to 4 nA. The density remains 4 nA²/Hz.
3. Return to **1 Hz** and select **Flicker Noise**. Move **Band** from 2 Hz to 8 Hz. Density falls from 12 to 3 nA²/Hz.
4. Tap **Signal**, then **New phases**. The waveform changes. Tap **PSD** to see the same column heights.

## Try your own signal

1. Select **Square Wave** and **1 Hz**. Look at the peaks at 2, 6 and 10 Hz in **PSD**.
2. Choose **Custom Signal**. Drag across the editor to draw a new record. A horizontal line leaves zero AC current.
3. Tap **Play** to follow the same record to the spectrum. Drag the scene to rotate it. Tap **Pause** or any stage to hold the view.

<!-- /walkthrough -->

## Reading the experiment

Each record contains 64 current samples, spaced 1/64 s apart. The model subtracts their average to isolate the AC current. **Signal** shows the complete AC waveform. The three panel readings always refer to the selected band.

The dots on **Signal** and on a solo trace mark the original sample times. The curves between them use the amplitudes and phases of the Fourier components. The input square wave keeps its steps and the freehand input connects the points you drew. The line at 1 s returns to the first value. Each mean counts the original 64 samples once.

A band marked 1–4 Hz includes the four bin centers 1, 2, 3 and 4 Hz. Each bin has width 1 Hz. Columns occupy contiguous intervals with the bin count as their width in hertz. The frequency runs into the scene in **Bands**, then across the front of the columns in **PSD**. In **Bands**, tap a trace to highlight it in gold. In **PSD**, tap the face of a column. Changing the bandwidth keeps the selected frequency. For a newly selected group, the strongest bin sets that frequency, with ties going to the lowest bin.

## Compare heights

Keep **Fit Y** off and the camera still. **Signal** and **Bands** use the same current scale. **Solo** centers a band at its original amplitude. The orthographic view gives the same height to a 1 nA change in every row. **Square** and **Mean** share a scale in nA². The density scale in nA²/Hz stays fixed when you change the bandwidth.

For **Multiple Sine Waves**, the current axis runs from −12 to 12 nA. Select 1–4 Hz and tap **Solo**. The 3 Hz wave peaks at 6 nA. **Square** peaks at 36 nA² and **Mean** reaches 18 nA². These stages and **PSD** use a numerical range of 0 to 64. At 4 Hz bandwidth the PSD reads 4.5 nA²/Hz, so the bar is a quarter of the mean height.

For a small trace, tap **Fit Y**. This fits the scale to the visible data and keeps **Square** and **Mean** on the same scale. Tap it again to restore fixed scales. Noise and custom inputs can require wider ranges. The stage buttons stop the animation at each measurement.

## From samples to density

For an even record of N real samples, use the Fourier coefficients X[k] = Σ x[j] exp(−2πijk/N) / N. The spacing Δf is the sample rate divided by N. DC is stored separately. For k from 1 to N/2 − 1, combine the positive and negative frequencies to get 2|X[k]|² per bin. Count the real Nyquist bin only once. Reconstruct a band with the corresponding complex coefficients and their conjugates.

Squaring and averaging that band in time gives the same mean square as adding its bin powers. Distinct Fourier bins are orthogonal over this record. Divide the band mean square by the included bandwidth to obtain the average density. Multiplying each column's height by its bandwidth and summing gives the full AC mean square. A tone's contribution stays fixed when its display band widens.

The noise examples use random phases with prescribed bin powers of 4 nA² for white noise and 24/k nA² for flicker noise. A measured noise record typically varies from bin to bin. These examples keep magnitudes fixed so the effect of grouping is easy to see. Reversing the transform uses the stored phases. Many waveforms have the same PSD.

[Signal processing and spectral analysis](https://docs.scipy.org/doc/scipy/tutorial/signal.html#spectral-analysis) · [Band calculation](../engine/spectral-bands.js) · [Source signals](../models/power-spectral-density/motion.js) · [Checks](../tests/spectral-density.cjs)
