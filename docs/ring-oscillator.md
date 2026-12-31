# Ring Oscillator

[Open the model](https://3d-electronics.linearili.com/ring-oscillator/) · [Clock Circuits](https://3d-electronics.linearili.com/clock-circuits/)

<!-- walkthrough -->
## Follow an edge around the ring

1. Leave **Inverters** at 5 and **Stage delay** at 100 ps. Click **Restart**. A high output lights its wire. The gold dot follows the order in which outputs switch.
2. Drag the time cursor to 50 ps. Y1 and Y2 are both high because Y2 has yet to respond. At 150 ps Y2 is low.
3. At 500 ps the edge has made one lap. Y1 has changed from high to low. It needs a second lap to rise again. The period is 1000 ps and the frequency is 1.000 GHz.

## Change just one delay

1. Keep five stages and set **Stage delay** to 200 ps. The period doubles to 2000 ps. The frequency falls to 0.500 GHz.
2. Restore 100 ps and set **Inverters** to 3. One lap takes 300 ps, so the period is 600 ps and the frequency is 1.667 GHz.
3. Press **Play**. Compare the first two traces. Each transition at Y1 produces the opposite transition at Y2 one delay later.
<!-- /walkthrough -->

The outputs are numbered in signal order, starting at the front of the ring. The oscilloscope follows the first two outputs. Bright blue or orange indicates 1 V. A dim link indicates 0 V. The dot identifies the stage waiting to respond.

## Delay model

For an odd number $N$ of identical inverters, one trip takes $N t_{pd}$ and reverses polarity. A complete period takes $T=2N t_{pd}$, so $f=1/T$. Each stage has the same rising and falling propagation delay. The model starts with a traveling transition in periodic operation. Switching edges are idealized.

[UC Berkeley on delay stages and oscillator period](https://www2.eecs.berkeley.edu/Pubs/TechRpts/1998/Archive/ERL-98-5.pdf#page=166)

[Implementation](../models/ring-oscillator/scene.js) · [Numerical checks](../tests/circuit-lessons.cjs)
