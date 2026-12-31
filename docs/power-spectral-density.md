# Power Spectral Density

[Open the model](https://3d-mathematics.linearili.com/power-spectral-density/) · [Signals and Spectra](https://3d-mathematics.linearili.com/signals-and-spectra/)

How much of the current's mean square falls in one hertz? Follow the gold trace from the original signal to one column of the spectrum.

<!-- walkthrough -->
## Take a waveform apart

1. Select **Multiple Sine Waves** and **4 Hz**. Tap **Signal** to freeze the complete waveform. Its horizontal axis covers one second.
2. Tap **Bands**. The three active rows contain 3, 10 and 18 Hz. Move **Band** to 9–12 Hz and tap **Solo**. Count ten cycles across one second.
3. Turn **Solo** off and drag **Transform** back to **Signal**. Each sample is the sum of the corresponding samples in the rows. The phases stay fixed.

## Turn one trace into a column

1. Select **Single Sine Wave**, **4 Hz** and **Bands**. Choose the first band and tap **Solo**. Its peak current is 8 nA.
2. Tap **Square**. Both halves now point upward. At the peaks the squared current reaches 64 nA².
3. Tap **Mean**. The samples level out at 32 nA². The square root gives a **Band RMS** of 5.66 nA.
4. Tap **PSD**. The column spans 4 Hz and reads 8 nA²/Hz. Its height times its width gives back 32 nA². Change **Bandwidth** to **8 Hz**. The same tone now occupies a column twice as wide and half as tall.

## Compare equal widths

1. Select **White Noise**, **1 Hz** and **PSD**. Each bin contributes 4 nA². The first band's RMS is 2 nA.
2. Keep the first band selected and switch to **4 Hz**. Mean square rises from 4 to 16 nA². RMS doubles to 4 nA. The density remains 4 nA²/Hz.
3. Return to **1 Hz** and select **Flicker Noise**. Move **Band** from 2 Hz to 8 Hz. Density falls from 12 to 3 nA²/Hz.
4. Try **New phases**. The heights stay fixed. Drag back to **Signal** to see the change in the waveform.

## Try your own signal

1. Select **Square Wave** and **1 Hz**. Look at the peaks at 2, 6 and 10 Hz in **PSD**.
2. Choose **Custom Signal**. Drag across the editor to draw a new record. A horizontal line leaves zero AC current.
3. Tap **Play** to follow the same record to the spectrum. Drag the scene to rotate it. Tap **Pause** or any stage to hold the view.

<!-- /walkthrough -->

## Reading the experiment

Each trace uses 64 current samples over one second at 64 samples/s. A final repeat of the first point closes the periodic trace for display. Calculations use the original 64 samples once. The editor subtracts the average current. Units are nA for current, nA² for mean square and nA²/Hz for one-sided power spectral density.

A band marked 1–4 Hz includes the four bin centers 1, 2, 3 and 4 Hz. Each bin has width 1 Hz. Columns occupy contiguous intervals with the bin count as their width in hertz. The frequency runs into the scene in **Bands**, then across the front of the columns in **PSD**. The gold band follows the selection. The vertical scale changes with the stage. Read the numbers for quantitative comparisons.

## From samples to density

For an even record of N real samples, use the Fourier coefficients X[k] = Σ x[j] exp(−2πijk/N) / N. The spacing Δf is the sample rate divided by N. DC is stored separately. For k from 1 to N/2 − 1, combine the positive and negative frequencies to get 2|X[k]|² per bin. Count the real Nyquist bin only once. Reconstruct a band with the corresponding complex coefficients and their conjugates.

Squaring and averaging that band in time gives the same mean square as adding its bin powers. Distinct Fourier bins are orthogonal over this record. Divide the band mean square by the included bandwidth to obtain the average density. Multiplying each column's height by its bandwidth and summing gives the full AC mean square. A tone's contribution stays fixed when its display band widens.

The noise examples use random phases with prescribed bin powers of 4 nA² for white noise and 24/k nA² for flicker noise. A measured noise record typically varies from bin to bin. These examples keep magnitudes fixed so the effect of grouping is easy to see. Reversing the transform uses the stored phases. Many waveforms have the same PSD.

[Signal processing and spectral analysis](https://docs.scipy.org/doc/scipy/tutorial/signal.html#spectral-analysis) · [Band calculation](../engine/spectral-bands.js) · [Source signals](../models/power-spectral-density/motion.js) · [Checks](../tests/spectral-density.cjs)
