# Silicon 3D

[Open the interactive models](https://silicon-3d.pages.dev/) · [PN junction](https://silicon-3d.pages.dev/pn-junction/) · [NMOS](https://silicon-3d.pages.dev/nmos/) · [PMOS](https://silicon-3d.pages.dev/pmos/)

Explore how charge moves through silicon. Change a voltage, pause the motion, then use the probes and the equations in the guides to explain what you see.

| Start with a question | Model and guide | Source |
| --- | --- | --- |
| If a reverse-biased junction blocks majority carriers, where does its current come from? | [PN junction](https://silicon-3d.pages.dev/pn-junction/) · [Formation, bias and carrier collection](docs/pn-junction.md) | [Junction physics](models/pn-junction/motion.js) |
| Near the drain, how can electrons move right while the electric force points left? | [NMOS](https://silicon-3d.pages.dev/nmos/) · [Gate control, drift and diffusion](docs/nmos.md) | [Device model](models/nmos-switch/motion.js) · [Transport test](tests/transport.cjs) |
| How does lowering the gate voltage form a channel of holes? | [PMOS](https://silicon-3d.pages.dev/pmos/) · [Hole transport and well bias](docs/pmos.md) | [Device model](models/pmos-switch/motion.js) · [Switching test](tests/pmos-switch.cjs) |

Each guide includes an experiment, expected observations, the equations behind the readouts and links to the implementation. For a text reader or an AI assistant, use the [plain PN guide](https://raw.githubusercontent.com/Acstc9/silicon-3d/main/docs/pn-junction.md), [plain NMOS guide](https://raw.githubusercontent.com/Acstc9/silicon-3d/main/docs/nmos.md) or [plain PMOS guide](https://raw.githubusercontent.com/Acstc9/silicon-3d/main/docs/pmos.md). A useful question is “At the NMOS surface, compare the horizontal drift and diffusion velocities at +610 nm. Which one determines the sign of the net velocity here?”

## Run offline

Use Node.js 24 and a WebGL browser. The repository includes Three.js r160. No package installation or local server is required.

```sh
git clone https://github.com/Acstc9/silicon-3d.git
cd silicon-3d
node website/build.cjs
```

Open `website/public/index.html` or any of the self-contained files in `Exports/`. The animations work offline. The standalone PMOS file includes an offline guide. The other documentation links open GitHub.

| Browser route | Standalone file | Model |
| --- | --- | --- |
| [`/pn-junction/`](https://silicon-3d.pages.dev/pn-junction/) | `Exports/pn-junction.html` | [Junction formation and bias](models/pn-junction/) |
| [`/nmos/`](https://silicon-3d.pages.dev/nmos/) | `Exports/nmos-switch.html` | [Four-terminal NMOS](models/nmos-switch/) |
| [`/pmos/`](https://silicon-3d.pages.dev/pmos/) | `Exports/pmos-switch.html` | [PMOS switching](models/pmos-switch/) · [Hole transport guide](docs/pmos.md) |
| Offline layout reference | `Exports/nmos.html` | [Static NMOS geometry](models/nmos/) |

## Change a model

Each model's `modules.json` lists its shared modules in load order. Edit `motion.js` for carrier motion or `scene.js` for the presentation. The MOS models share a [section solver](engine/mos-section.js) and [interactive view](engine/mos-view.js). [The viewer](engine/viewer.js) handles the camera and layers. [The build script](engine/build.cjs) embeds the dependencies, controls and model in a single HTML file.

To rebuild just the NMOS animation, run `node engine/build.cjs nmos-switch`. To test all models, regenerate the site and check every export, run these commands from the repository root.

```sh
node --test tests/*.cjs
node website/build.cjs
node website/build.cjs --check
```

[Tests](tests/) cover geometry, carrier motion, the junction profile and the coupled NMOS and PMOS calculations. [The workflow](.github/workflows/pages.yml) checks pull requests. After the checks pass on `main`, it publishes the home page and all three interactive models to Cloudflare Pages and compares the four live files with the build. Local builds stay on disk.

## License

[MIT](LICENSE) covers the code and guides. Three.js r160 retains its [MIT notice](engine/vendor/three-r160/LICENSE.txt). Both notices travel with each standalone model.
