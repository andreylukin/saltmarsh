# Character and environment art: production audit

Status: planning baseline, 27 November 2026. This is an inventory of existing evidence, not asset approval or a new visual direction. The game's target is a grounded 1979 English seaside fair; the current working visual contract is `art/lookdev/ART-DIRECTION.md`.

## What exists

| Asset family | Current source and runtime use | Status and gap |
| --- | --- | --- |
| Gleaner characters | KayKit Adventurers models in `public/models/adventurers/`; the hooded and bareheaded Rogue are the two creator options. Shared rig clips are in `public/models/anims/humanoid.glb`. | Functional placeholders, not the adult-proportioned oilskin character in `art/concepts/salvager-design-v1.png`. The `?lookdev` view adds provisional costume geometry at runtime. |
| Candidate realistic gleaner | Grab3D base and editable coat iterations under `art/lookdev/salvager/`; provenance and inspection notes in its README. | Not integrated. The documented v4 has clipping, missing attack/dodge clips, 97 sampled zero-area UV faces and overlapping geometry; its optimized variant has not passed visual or deformation review. Do not ship it as finished. |
| Fair stall | `public/lookdev/stall-v1.glb`; source, specifications and two reports in `art/lookdev/stall/`. | Experimental blockout. Iteration 02's geometry report has zero errors, but its own notes reject the canopy and rear panel visually. |
| Crab | `public/lookdev/crab-v1.glb`, with source and provenance in `art/lookdev/crab/`. | Static benchmark, not a finished or animated enemy; source is a tropical species. |
| Deck material | `public/lookdev/deck-v1.jpg`; generated source `art/lookdev/deck-source.png`. | Benchmark candidate; seamless tiling and in-game appearance are not yet approved. |
| Concepts | `art/concepts/midway-direction-v1.png` and `salvager-design-v1.png`. | Generated reference images, not production models or proof of achievable fidelity. |
| Other runtime characters | KayKit skeleton models in `public/models/skeletons/`. | Prototype assets; their style and historical fit need review against the approved character target. |

`art/CREDITS.json` records the KayKit source versions and CC0 license; the source packs retain license files. Grab3D's documented license statements are in the relevant source notes. A complete per-runtime-asset manifest, including derivative history, verification and generated-content records, is still needed. Do not assume a source is cleared solely because a note describes it as CC0; retain the source terms and verify intended distribution.

## Production frame and gates

- Preserve the roughly 55-degree orthographic gameplay view and 480 × 320 simulation coordinates. The fullscreen display scales that scene; assess art at actual viewport and gameplay size, not just a close-up render.
- Keep restrained movement, adult-readable proportions, cold slate/sea green and weathered materials; reserve bright accents for useful information. Compare every candidate against the same real Fair scene and lighting.
- Establish and record measurable target-device budgets for triangles, material slots, texture memory, draw calls and frame time before expanding assets. Existing `tests/assets.mjs` checks model size below 2 MB, skins, shared animation targets and clip duplication for the two KayKit packs; it does not establish a full performance or quality budget for new art.
- For character candidates, verify multi-angle silhouette; mesh topology, normals and UVs; skeleton and weights; scale, pivot and ground contact; material color spaces; and deformation throughout idle, run, attack and dodge. Review full animations in-game for clipping and readability. Author or license missing clips rather than imply they exist.
- For props and surfaces, verify scale, collision fit, geometry, seams and repetition under actual camera and lighting. Treat the stall's geometry-only pass as one check, not visual acceptance.
- Validate the exported GLB in the actual browser scene: loading, animation binding, appearance, runtime errors and device performance. Keep editable sources and provenance; distinguish temporary, candidate and approved assets in the manifest.
- The existing `test:assets`, `test:animation`, `test:character` and `test:visual` scripts are useful regression checks; `tests/lookdev.mjs` checks loading and takes a screenshot, but does not automatically judge artistic quality. Human visual review remains a release gate.

## First independent assignments

1. **Visual target and frame** — Capture the current creator and Fair scene at a defined desktop viewport, plus one lower-resolution view. Annotate what must read (head, hand/tool, movement and interaction cues). Propose measurable budgets and a reference-device test; do not start a large asset batch. Deliver a review sheet and budget proposal.
2. **Character feasibility** — Audit the existing realistic base's license evidence, topology, UVs, skinning and clip coverage; compare repair cost against sourcing a properly licensed alternative. Deliver a pass/fail report and recommendation. Do not integrate a candidate with known failed checks.
3. **One representative environment patch** — Review the current stall and deck together in-game against the established concept; document the highest-impact visual and seam defects, and propose one limited revision. Preserve existing collision and simulation. Deliver annotated screenshots and a test plan.
4. **Asset register and reproducibility** — Inventory every shipped runtime asset with source, license snapshot, derivative/export steps, AI-generation status, budget measurements and current review state. Resolve missing evidence before a release; identify missing editable sources rather than inventing them.

After these reports, approve one character and one environment target before assigning variants. Each implementation assignment should name its source files and exclusive output paths, include acceptance evidence, and leave integration to the coordinator. No deployment is implied by passing an art review.
