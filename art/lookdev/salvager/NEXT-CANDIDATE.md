# Next adult-character benchmark

Research only; no model was downloaded, generated, edited, or approved. No single verified candidate was found that already has the desired adult proportions, period clothing, game-compatible rig, and all four required idle, run, melee attack, and dodge animations.

## Candidate: Ara 3D Gen / MakeHuman

- [Ara 3D Gen](https://github.com/TuriaArt/3d-gen-TU) describes a self-hosted human-character generator with adult body and clothing options, rigged GLB export, and documented idle, run and sword-slash clips. It lists sprint, but **does not list a dodge/roll**; sprint is not evidence of an acceptable dodge. The repository describes its own code as MIT and its MakeHuman character data as CC0. Its documented setup downloads external character data; none was downloaded for this research.
- [MakeHuman's official license](https://static.makehumancommunity.org/about/license.html) states its **core assets** are CC0. Its [full license explanation](https://github.com/makehumancommunity/makehuman/blob/master/makehuman/license.txt) distinguishes the MakeHuman application's AGPL code and warns that third-party assets can have different terms. Verify each garment, texture, animation, derivative, and redistribution permission independently before use; do not treat all community content as CC0.
- Ara documents a 65-bone, Mixamo-named game rig. The current game consumes clips targeted at the existing KayKit rig and requires `idle`, `run`, `dash`, and `swing_1`; **no evidence establishes direct skeleton, bind-pose, track-name or animation compatibility**. The advertised GLB exporter and triangle counts have not been independently tested here.

## Potential animation sources

- [Kay Lousberg's Character Animations](https://kaylousberg.com/game-assets/character-animations) documents CC0 glTF/FBX locomotion, melee and dodge animations, and explicitly says other humanoids require retargeting. These are the same animation family used by the current prototype; an adult rig still needs a verified mapping and rest-pose correction.
- [Quaternius Universal Animation Library](https://quaternius.com/packs/universalanimationlibrary.html) documents CC0 humanoid animations and GLB. The [author's itch page](https://quaternius.itch.io/universal-animation-library) describes Mixamo compatibility and combat/locomotion. A [third-party sample listing](https://kinemiq.itch.io/free-game-animations) describes roll and sword clips, but their presence, terms and identity have not been checked against the exact original files. Do not claim the final pack provides a suitable dodge until inspected.

## Non-shipping benchmark gate

1. Verify exact asset sources, licenses and redistribution terms; preserve source and derivative provenance. Do not use paid services without separate authorization.
2. Generate or obtain one adult candidate in an isolated benchmark, with period-appropriate clothes and a separate untouched source. Measure triangles, material count, texture memory, dimensions, pivot, skin and bone count; validate the GLB.
3. Inspect the actual rig and clip names. Implement and test explicit rig mapping/rest-pose correction or source clips authored for that rig; match the game actions without presenting sprint or a static pose as dodge or attack.
4. Review both character proportions and deformation at idle, run, attack and dodge extremes from front, side, back and the game's actual camera. Check shoulder, neck, garment and weapon clipping, ground contact, skin weights, normals and UVs. Run applicable Blender QA and export checks for any Blender edits.
5. Load the benchmark in the real browser renderer, test animation transitions, reduced motion and camera-scale readability, then profile the target device. Keep the current playable model until the benchmark passes these gates and receives visual approval.

## Isolated feasibility result

An experimental candidate was generated locally on 28 November 2026 using Ara 3D Gen commit `3d78dcad462feeeb64db7fe667a7c34105a10a45`, in the separate temporary workspace `work/ara-benchmark.mcxYH7/source/` beside the game checkout. No game model was replaced. The generator declares MIT code and includes `scripts/ASSETS_LICENSE.txt`; the MakeHuman system archive and the selected `male_worksuit01`, `short04`, and `shoes04` source headers identify CC0. Verify all remaining exact components and archive provenance before release.

- Original: `benchmark/Saltmarsh_candidate_benchmark_only.glb`, 5,379,556 bytes, 19,420 triangles, 8 materials, 1 skin, 26 joints and 48 embedded clips. The exported mesh was about 1.74 m tall. The chosen workwear is plain short-sleeved overalls, **not** the oilskin concept.
- Candidate optimized copy: `benchmark/Saltmarsh_candidate_optimized.glb`, 1,123,720 bytes. The original remains unchanged. The experiment retained `Idle`, `Run`, `Sword slash` and `Rifle sprint`, removed the other clips, deduplicated/pruned, resampled animation, encoded textures as WebP at at most 1024 px (quality 85), and used Meshopt compression. The loader requires Meshopt and WebP support. The four clips are not the project's clip names, and the source had **no dodge or roll**; rifle sprint is not a dodge. The reduction is not equivalent to a complete game-ready animation set.
- `benchmark-inspect.mjs` found zero zero-weight skin vertices and zero zero-area UV triangles among the exported mesh primitives. These limited checks are not comprehensive topology, skinning or intersection QA.
- `benchmark-test.mjs` loaded each model with Three.js `GLTFLoader` without page errors and rendered front/side/back midpoint frames of the four retained clips. The contact sheets are `benchmark/motion-review.png` and `benchmark/motion-review-optimized.png`. Appearance was similar at those sampled views, with no claim that all poses are free of clipping.
- `benchmark-compare.mjs` compared the 26 bones at eight times per retained clip. Across the four clips, the largest measured world-space position change was 1.73 mm and largest quaternion angle change was 0.447 degrees. This verifies only the sampled animation values, not motion quality, game-camera framing or all deformations.

This proof of feasibility is **not integrated, shipped, or production-approved**. Outstanding work includes a suitable dodge animation, an adapter or verified retarget to the game's animation states, historically appropriate clothing, a full deformation and clipping review, actual game-camera comparison, device performance, texture color-space verification, and final rights review. The original source files and both benchmark outputs are in the isolated workspace, not the game asset tree.
