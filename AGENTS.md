# 3D Silicon · 3D Mathematics · 3D Electronics

This repository owns three lesson libraries. Put semiconductor physics, devices, characterization and layout in 3D Silicon. Put mathematical tools and signal analysis in 3D Mathematics. Put electromagnetic phenomena, circuits and systems in 3D Electronics. Keep the Studio toolkit first on the Electronics page. [Electronics 3D Studio](https://github.com/Acstc9/electronics-3d-studio) owns the reusable renderer, authoring tools and GDSII viewer. A pinned engine snapshot makes standalone builds work offline. The lesson-specific models, semiconductor section solvers and device data stay here.

## Project icons

Use the project's homepage artwork for its tab icon. Keep a square version in website/<library>.svg, distinct from the Studio mark. The library, sections, lessons and offline exports use this one file. Check the icon at 16 and 32 pixels when the homepage card changes.

## Build a lesson

Use Node.js 24. Register the model in engine/models.json, add its scene, optional motion, controls and numbered Markdown guide, then add an entry in website/catalog.cjs only for an intended public lesson. Keep Documentation in the header. Every viewer opens its guide from the muted GitHub icon above Reset. Use one editable value per adjustable quantity. Keep only the lesson-specific controls in the panel. Verify the actual starting controls, a comparison and the predicted reading. Keep the dark grid, one compact panel, fixed finish, slow playback and manual camera. Give each terminal a single centered name and live voltage where applicable.

## Basic semiconductor devices

Give each device one continuously adjustable operating point. Terminal voltages drive the geometry, carriers, probe and measurements together. Selectors may change the measured quantity or the sweep axis. Put named effects, example settings and observations in Documentation. Use a single symbol per bias, W and L for MOS geometry, and one plot with a quantity selector. Reuse the shared controls for signed inputs, reference curves, logarithmic magnitudes and sweeps. Spatial plots move X. Current plots change the corresponding voltage. Keep the probe and camera steady during sweeps. Show the spatial inversion contour in place of a panel-wide surface label. Preserve the dedicated scenarios and comparisons in Layout Techniques. Label any physical cut slider **Cutaway depth**. A full crystal such as the PN junction needs no cut slider.

## Instruments and circuits

Reuse the Studio dc-source instrument for adjustable DC supplies. Share the bias input with the crown. Keep the face upright and adapt the range, size and wiring to the experiment. Use circuit-parts and circuit-lab for the 3D components and a synchronized floating scope. Scrubbing a trace pauses time. Frequency plots tune the measurement. Test component limits, current direction and a numerical operating point. Check each intended directory route.

## Teach from the operating point

Check the published controls and data before reusing an old reading. Pick one question. State what stays fixed, change one quantity and compare readings at named points with units. Explain the missing physical step before introducing a formula. For a discrepancy, check sign, reference, depth and bias first. Separate the direction of force, the population at a point and the rate of charge flow through a section. Distinguish a local probe, a terminal measurement and an example calculation. Keep material beyond the controls in the full guide.

When a learner already understands a step, continue from there. Keep a request to skip a derivation specific to that question. At a teaching checkpoint, keep reusable explanations and verified comparisons, update the relevant walkthrough and numerical checks, and link shared notes from the guide index. Test [the MOS examples](docs/mos-physics.md) against both polarities.

## Review reuse before finishing

1. Read engine/studio.lock.json and the model's modules.json before writing a new helper. Put the component names in load order in modules.json, including an empty array if needed.
2. When an addition belongs in other lessons, implement and test it in the Studio source. Materials, particles, reusable probes, physical solvers and interaction controls are likely examples. Leave operating points and experiment-specific geometry or narration with the lesson.
3. From the matching Studio checkout, run `node scripts/sync.cjs /path/to/3d-silicon`. Review the snapshot diff. Avoid hand-editing files listed in the lock.
4. Complete models/<id>/reuse.json. List new shared module names under promoted, or [] if none. In local describe the lesson-specific work. Revisit this decision after a significant change. Record a specific follow-up if the Studio checkout is unavailable.
5. Run `node --test tests/*.cjs`, `node website/build.cjs` and `node website/build.cjs --check`. A missing component, incomplete review or drift from the runtime lock fails the build. Inspect the actual lesson on desktop and mobile. Keep private layouts and raw input data out of public files.

On main the workflow deploys Mathematics and Electronics before Silicon. Check all three sites with `node website/deploy.cjs --verify`. Keep moved pages and Markdown guides reachable at their former URLs via the Silicon redirect rules. The old /gds route redirects to Studio.
