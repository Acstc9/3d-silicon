# 3D Silicon · 3D Mathematics · 3D Electronics

[3D Silicon](https://3d-silicon.linearili.com/) · [3D Mathematics](https://3d-mathematics.linearili.com/) · [3D Electronics](https://3d-electronics.linearili.com/) · [PN junction](https://3d-silicon.linearili.com/pn-junction/) · [NMOS](https://3d-silicon.linearili.com/nmos/) · [PMOS](https://3d-silicon.linearili.com/pmos/) · [NPN](https://3d-silicon.linearili.com/npn/) · [Guard Rings](https://3d-silicon.linearili.com/guard-ring/) · [PNP](https://3d-silicon.linearili.com/pnp/) · [CMOS Latch-Up](https://3d-silicon.linearili.com/latch-up/) · [Visualizing Voltage](https://3d-electronics.linearili.com/visualizing-voltage/)

Explore semiconductor devices, engineering mathematics and electronic circuits with interactive 3D models. Change a voltage, pause the motion, then use the probes and the equations in the guides to explain what you see.

For a guided walkthrough, open a lesson and choose **Connect your agent** in the upper right. Select **Copy prompt** and paste it into your AI assistant. The prompt includes the lesson and its Markdown guide. You operate the controls. The GitHub icon above Reset opens the guide directly.

The three libraries share a renderer and keep separate catalogs, guides and public URLs. Start with [3D Silicon](https://3d-silicon.linearili.com/) for devices, measurements and layout. In [3D Mathematics](https://3d-mathematics.linearili.com/), turn a time record into a spectrum. In [3D Electronics](https://3d-electronics.linearili.com/), follow [Electromagnetism](https://3d-electronics.linearili.com/electromagnetism/) and then [Circuit Fundamentals](https://3d-electronics.linearili.com/circuit-fundamentals/) before exploring feedback and RF. [Electronics 3D Studio](https://studio.linearili.com/) provides the toolkit and GDSII viewer.

| Start with a question | Model and guide | Source |
| --- | --- | --- |
| How much mean square falls in one hertz? | [Power Spectral Density](https://3d-mathematics.linearili.com/power-spectral-density/) · [Guide](docs/power-spectral-density.md) | [Signal analysis](engine/spectral-bands.js) |
| Why does a capacitor stop looking capacitive? | [Capacitor Self-Resonance](https://3d-electronics.linearili.com/capacitor-self-resonance/) · [Guide](docs/capacitor-self-resonance.md) | [Model](models/capacitor-self-resonance/scene.js) |
| How can a winding carry current when the terminals draw very little? | [Inductor Self-Resonance](https://3d-electronics.linearili.com/inductor-self-resonance/) · [Guide](docs/inductor-self-resonance.md) | [Model](models/inductor-self-resonance/scene.js) |
| How does wire resistance change a free oscillation? | [LC Resonance](https://3d-electronics.linearili.com/lc-resonance/) · [Guide](docs/lc-resonance.md) | [Model](models/lc-resonance/scene.js) |
| Which load absorbs an incident pulse? | [Transmission Lines & Matching](https://3d-electronics.linearili.com/transmission-line/) · [Guide](docs/transmission-line.md) | [Model](models/transmission-line/scene.js) |
| Why does a buffer overshoot with a capacitive load? | [Buffer Stability](https://3d-electronics.linearili.com/buffer-stability/) · [Guide](docs/buffer-stability.md) | [Model](models/buffer-stability/scene.js) |
| At what frequency are the gate and drain current amplitudes equal? | [MOSFET Transit Frequency](https://3d-silicon.linearili.com/transit-frequency/) · [Guide](docs/transit-frequency.md) | [Model](models/transit-frequency/scene.js) |
| Why does a rising edge take two laps to return? | [Ring Oscillator](https://3d-electronics.linearili.com/ring-oscillator/) · [Guide](docs/ring-oscillator.md) | [Model](models/ring-oscillator/scene.js) |
| How does the same field act on opposite charges? | [How Fields Act on Charges](https://3d-electronics.linearili.com/uniform-fields/) · [Guide](docs/uniform-fields.md) | [Source](models/uniform-fields/) |
| When does a change in an electron’s motion reach a probe? | [How Charges Generate Fields](https://3d-electronics.linearili.com/electron-fields/) · [Guide](docs/electron-fields.md) | [Source](models/electron-fields/) |
| How do electric and magnetic fields evolve in a standing wave? | [How Electric and Magnetic Fields Evolve Together](https://3d-electronics.linearili.com/electromagnetic-waves/) · [Guide](docs/electromagnetic-waves.md) | [Source](models/electromagnetic-waves/) |
| When does the second charge feel the first one move? | [How Charges Interact Through Fields](https://3d-electronics.linearili.com/interacting-charges/) · [Guide](docs/interacting-charges.md) | [Source](models/interacting-charges/) |
| How do a rotating coil and a split ring generate a voltage of one polarity? | [One Typical Way to Generate Voltage](https://3d-electronics.linearili.com/generating-voltage/) · [Guide](docs/generating-voltage.md) | [Source](models/generating-voltage/) |
| Where does the voltage drop between a wire and ground? | [Visualizing Voltage](https://3d-electronics.linearili.com/visualizing-voltage/) · [Guide](docs/visualizing-voltage.md) | [Wire above ground](engine/cylinder-plane.js) |
| Does current flow through the whole cross section? | [Visualizing Current](https://3d-electronics.linearili.com/visualizing-current/) · [Guide](docs/visualizing-current.md) | [Source](models/visualizing-current/) |
| If a reverse-biased junction blocks majority carriers, where does its current come from? | [PN junction](https://3d-silicon.linearili.com/pn-junction/) · [Formation, bias and carrier collection](docs/pn-junction.md) | [Junction physics](models/pn-junction/motion.js) |
| Where does the extra drain voltage fall? | [Reading a MOS channel](docs/mos-physics.md) · [Temperature and noise](docs/mos-physics.md#temperature-and-noise) | [Probe and threshold checks](tests/mos-size.cjs) |
| Near the drain, how can electrons move right while the electric force points left? | [NMOS](https://3d-silicon.linearili.com/nmos/) · [Gate control, drift and diffusion](docs/nmos.md) | [Device model](models/nmos-switch/motion.js) · [Transport test](tests/transport.cjs) |
| How does length change the influence of the drain on the source barrier? | [NMOS](docs/nmos.md#measure-drain-induced-barrier-lowering) · [PMOS](docs/pmos.md#measure-drain-induced-barrier-lowering) | [DC curves](engine/mos-dc.js) · [Checks](tests/mos-size.cjs) |
| Why does current keep flowing past pinch-off? | [NMOS](https://3d-silicon.linearili.com/nmos/) · [Pinch-off and saturation](docs/nmos.md#watch-pinch-off-and-current-saturation) | [Inversion contour and current](engine/mos-output.js) · [Output test](tests/mos-output.cjs) |
| How does lowering the gate voltage form a channel of holes? | [PMOS](https://3d-silicon.linearili.com/pmos/) · [Hole transport and well bias](docs/pmos.md) | [Device model](models/pmos-switch/motion.js) · [Switching test](tests/pmos-switch.cjs) |
| How do electrons reach the collector through a thin base? | [NPN](https://3d-silicon.linearili.com/npn/) · [Injection, diffusion and collection](docs/npn.md) | [Device model](models/npn/motion.js) · [Geometry and current tests](tests/npn.cjs) |
| How do holes reach the substrate collector? | [Vertical PNP](https://3d-silicon.linearili.com/pnp/) · [Walkthrough](docs/pnp.md) | [Transport](models/pnp/motion.js) |
| Why can current persist after OUT returns within the supply rails? | [CMOS Latch-Up](https://3d-silicon.linearili.com/latch-up/) · [Walkthrough](docs/latch-up.md) | [Transport](models/latch-up/motion.js) |
| Can a carrier pass underneath a double guard ring? | [Guard Rings](https://3d-silicon.linearili.com/guard-ring/) · [Compare a double ring with a triple well](docs/guard-ring.md) | [Cross section and transport](models/guard-ring/motion.js) · [Path and voltage tests](tests/guard-ring.cjs) |

Open **Documentation** in the header. Use the GitHub icon above Reset. Closing the guide restores the previous playback state. The guide indexes for [Silicon](https://3d-silicon.linearili.com/llms.txt), [Mathematics](https://3d-mathematics.linearili.com/llms.txt) and [Electronics](https://3d-electronics.linearili.com/llms.txt) pair each public model with its plain Markdown guide. A reader or AI assistant can follow the numbered steps directly. For example, open Guard Rings, set **N⁺ injection** to **0.50 µA** and compare **Double** with **Triple well** using **Under the ring** and **Pause below ring**.

Each guide includes an experiment, expected observations, the equations behind the readouts and links to the implementation. For a text reader or an AI assistant, use the [plain PN guide](https://raw.githubusercontent.com/Acstc9/3d-silicon/main/docs/pn-junction.md), [plain NMOS guide](https://raw.githubusercontent.com/Acstc9/3d-silicon/main/docs/nmos.md), [plain PMOS guide](https://raw.githubusercontent.com/Acstc9/3d-silicon/main/docs/pmos.md), [plain NPN guide](https://raw.githubusercontent.com/Acstc9/3d-silicon/main/docs/npn.md) or [plain Guard Rings guide](https://raw.githubusercontent.com/Acstc9/3d-silicon/main/docs/guard-ring.md). A useful question is “At the NMOS surface, compare the horizontal drift and diffusion velocities at +610 nm. Which one determines the sign of the net velocity here?”

## Run offline

Use Node.js 24 and a WebGL browser. The repository includes Three.js r160. No package installation or local server is required.

```sh
git clone https://github.com/Acstc9/3d-silicon.git
cd 3d-silicon
node website/build.cjs
```

Open any file in `Exports/` directly. Each file includes its own walkthrough. The full equations and source links are in `docs/`. Serve each output directory separately over HTTP. Silicon uses `website/public/`, Mathematics uses `website/public-mathematics/` and Electronics uses `website/public-electronics/`.

| Browser route | Standalone file | Model |
| --- | --- | --- |
| [`/pn-junction/`](https://3d-silicon.linearili.com/pn-junction/) | `Exports/pn-junction.html` | [Junction formation and bias](models/pn-junction/) |
| [`/nmos/`](https://3d-silicon.linearili.com/nmos/) | `Exports/nmos-switch.html` | [Four-terminal NMOS](models/nmos-switch/) |
| [`/pmos/`](https://3d-silicon.linearili.com/pmos/) | `Exports/pmos-switch.html` | [Four-terminal PMOS](models/pmos-switch/) · [Hole transport guide](docs/pmos.md) |
| [`/npn/`](https://3d-silicon.linearili.com/npn/) | `Exports/npn.html` | [Vertical NPN](models/npn/) · [Bias and carrier transport](docs/npn.md) |
| [`/guard-ring/`](https://3d-silicon.linearili.com/guard-ring/) | `Exports/guard-ring.html` | [Guard rings and triple wells](models/guard-ring/) |
| [/pnp/](https://3d-silicon.linearili.com/pnp/) | Exports/pnp.html | [Vertical PNP](models/pnp/) |
| [/latch-up/](https://3d-silicon.linearili.com/latch-up/) | Exports/latch-up.html | [CMOS Latch-Up](models/latch-up/) |
| [`/uniform-fields/`](https://3d-electronics.linearili.com/uniform-fields/) | `Exports/uniform-fields.html` | [How Fields Act on Charges](models/uniform-fields/) · [Guide](docs/uniform-fields.md) |
| [`/electron-fields/`](https://3d-electronics.linearili.com/electron-fields/) | `Exports/electron-fields.html` | [How Charges Generate Fields](models/electron-fields/) · [Guide](docs/electron-fields.md) |
| [`/electromagnetic-waves/`](https://3d-electronics.linearili.com/electromagnetic-waves/) | `Exports/electromagnetic-waves.html` | [How Electric and Magnetic Fields Evolve Together](models/electromagnetic-waves/) · [Guide](docs/electromagnetic-waves.md) |
| [`/interacting-charges/`](https://3d-electronics.linearili.com/interacting-charges/) | `Exports/interacting-charges.html` | [How Charges Interact Through Fields](models/interacting-charges/) · [Guide](docs/interacting-charges.md) |
| [`/generating-voltage/`](https://3d-electronics.linearili.com/generating-voltage/) | `Exports/generating-voltage.html` | [One Typical Way to Generate Voltage](models/generating-voltage/) · [Guide](docs/generating-voltage.md) |
| [`/visualizing-voltage/`](https://3d-electronics.linearili.com/visualizing-voltage/) | `Exports/visualizing-voltage.html` | [Voltage and surface charge](models/visualizing-voltage/) · [Guide](docs/visualizing-voltage.md) |
| [`/visualizing-current/`](https://3d-electronics.linearili.com/visualizing-current/) | `Exports/visualizing-current.html` | [Visualizing Current](models/visualizing-current/) · [Guide](docs/visualizing-current.md) |
| [`/transit-frequency/`](https://3d-silicon.linearili.com/transit-frequency/) | `Exports/transit-frequency.html` | [MOSFET Transit Frequency](models/transit-frequency/) |
| [`/power-spectral-density/`](https://3d-mathematics.linearili.com/power-spectral-density/) | `Exports/power-spectral-density.html` | [Power Spectral Density](models/power-spectral-density/) |
| [`/lc-resonance/`](https://3d-electronics.linearili.com/lc-resonance/) | `Exports/lc-resonance.html` | [LC Resonance](models/lc-resonance/) |
| [`/buffer-stability/`](https://3d-electronics.linearili.com/buffer-stability/) | `Exports/buffer-stability.html` | [Buffer Stability](models/buffer-stability/) |
| [`/capacitor-self-resonance/`](https://3d-electronics.linearili.com/capacitor-self-resonance/) | `Exports/capacitor-self-resonance.html` | [Capacitor Self-Resonance](models/capacitor-self-resonance/) |
| [`/inductor-self-resonance/`](https://3d-electronics.linearili.com/inductor-self-resonance/) | `Exports/inductor-self-resonance.html` | [Inductor Self-Resonance](models/inductor-self-resonance/) |
| [`/transmission-line/`](https://3d-electronics.linearili.com/transmission-line/) | `Exports/transmission-line.html` | [Transmission Lines & Matching](models/transmission-line/) |
| [`/ring-oscillator/`](https://3d-electronics.linearili.com/ring-oscillator/) | `Exports/ring-oscillator.html` | [Ring Oscillator](models/ring-oscillator/) |
| Offline layout reference | `Exports/nmos.html` | [Static NMOS geometry](models/nmos/) · [Layout guide](docs/nmos-layout.md) |

## Compare operating points

The muted GitHub icon above Reset opens each model’s guide. Adjust a bias by dragging or by clicking its number and pressing Enter. Click the cut depth or speed to enter a precise value. Reset restores the starting conditions.

Use **Pin** on a MOS or bipolar characteristic, then change one fixed voltage or a MOS dimension. Compare the two curves at the same horizontal coordinate. **Sweep** changes just that axis. **Log** displays magnitudes. The panel keeps the signed values. The PN junction also offers an ideal normalized current curve and its potential profile. Guard rings and latch-up keep their scenario controls.

## Change a model

Register each model in [the model list](engine/models.json) and write its English Markdown guide in `docs/`. Put the numbered experiments between `<!-- walkthrough -->` and `<!-- /walkthrough -->`. Give the initial settings, controls in order, where to look and the expected observation. Use second-level headings, paragraphs, bold control names and numbered lists. The same steps appear under the model title online and offline. Add a model to the [site catalog](website/catalog.cjs) when it is ready to publish. A guide slug also identifies the stable public model route.

Follow the [component review](AGENTS.md) when editing a lesson. The [runtime lock](engine/studio.lock.json) pins the files maintained in [Studio](https://github.com/Acstc9/electronics-3d-studio). Each lesson records shared additions and local behavior in `reuse.json`.

Each model's `modules.json` lists its shared modules in load order. Edit `motion.js` for carrier motion or `scene.js` for the presentation. The MOS models share a [section solver](engine/mos-section.js) and [interactive view](engine/mos-view.js). [The viewer](engine/viewer.js) handles the camera and layers. [The build script](engine/build.cjs) embeds the dependencies, controls and model in a single HTML file.

To rebuild just the NMOS animation, run `node engine/build.cjs nmos-switch`. To test all models, regenerate the site and check every export, run these commands from the repository root.

```sh
node --test tests/*.cjs
node website/build.cjs
node website/build.cjs --check
```

[Tests](tests/) cover geometry, carrier motion, the junction profile, MOS transport, guard ring collection and documented settings. [The workflow](.github/workflows/pages.yml) checks pull requests. After the checks pass on `main`, it publishes the three libraries, category pages, listed models and Markdown guides to Cloudflare Pages and compares each live file with the build. Local builds stay on disk.

## License

[MIT](LICENSE) covers the code and guides. Three.js r160 retains its [MIT notice](engine/vendor/three-r160/LICENSE.txt). Both notices travel with each standalone model.
