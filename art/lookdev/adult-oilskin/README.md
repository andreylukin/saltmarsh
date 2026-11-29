# Adult oilskin exploration — not approved

No asset in this folder is in the playable game. Neither the short work jacket nor the long-coat overlay is a finished oilskin outfit. The original adult benchmark is unchanged.

## Full-face mask blockout

`mask-blockout.py` adds three primitive placeholder pieces to a separate copy of v5, saved as `coat-mask-blockout.blend`; the original benchmark and v5 are unchanged. The chosen direction is grounded realism. This is a rough scale and attachment study, **not a realistic or approved mask**: it lacks the correct face seal, straps, materials and final detailing. Its placement and deformation during motion have not been validated. The v5 coat underneath still fails visual dodge review.

Mask-only geometry QA passes with 960, 960 and 124 triangles respectively. It reports two n-gons on the filter caps and a ground-offset warning, expected for a head-worn prop. These checks do not establish fit or visual quality. Random-color and wireframe views were inspected; a full-character view shows that further fitting is needed. No export or runtime integration was performed.

### Mask fitting study v2

`mask-fit-v2.py` builds `coat-mask-fit-v2.blend` from the separate v5 working copy, adding a visor frame, filter cap and head strap. The adult benchmark and v5 remain unchanged. The result is a geometry study, **not an approved or playable mask**: the proportions, face seal, straps and materials do not yet meet the realistic reference, and the v5 coat still clips in motion. Mask-only QA reports 3,576 triangles in six objects, two n-gons on each filter part, hidden back-to-back faces at the filter and visor, and an expected ground-offset warning for a head-worn asset. These warnings remain unresolved. Random-color and wireframe views were inspected. The nine sampled idle, run and sword-slash poses in `review-mask-v2.py` show the mask keeps its position relative to the head (maximum sampled offset 0.000001 m); the dodge, equipment transitions and actual in-game appearance have not been reviewed. No GLB was exported and nothing was integrated into the game.

### Panoramic respirator fitting study

`source-panoramic-respirator.glb` is an original Innerscene model released under CC0, downloaded from [its source page](https://www.innerscene.com/tools/library/3d-parts/full-face-respirator-with-panoramic-visor-855e38bb) on 2026-11-28. SHA-256: `2527a76ede4e2f25634b916b7db5cee26fca81449b4d87465fe8284627b20537`. The provider identifies it as a generic mask, not a historically verified 1979 design. `fit-panoramic-mask.py` fits a separate copy to the adult rig and changes the filter from magenta to an olive placeholder; `coat-panoramic-mask-v2.blend` is the current fitting test. Source, adult benchmark and coat masters remain unchanged.

The fitted model looks more plausible than the primitive mask and follows the head during sampled motions, but **is not production-ready**. Its straps visibly extend behind the head; the mask needs proper fit, period review and material review. The source contains 13,456 triangles in six objects and QA warns about many duplicate vertices, boundary edges and heavily overlapping or out-of-range UVs; the ground-offset warning is expected for a head-worn part. These findings need investigation and optimization. Twelve multi-angle stills at 25%, 50% and 75% of idle, run, attack and reconstructed dodge were generated with `review-panoramic-mask.py`; measured maximum head-relative displacement is below 0.000001 m. The v5 coat still has severe intersections in dodge. This review does not establish full-motion quality, runtime blending, mask on/off behavior or rights for other character assets. No export or runtime integration was made.

## Jacket comparison

`benchmark-params.json` regenerates an adult body with a long-sleeved `male_casualsuit05` jacket, instead of the previously generated short-sleeved overalls. It was generated using Ara 3D Gen's `npm run export` and the same body sliders and game-lite rig as the earlier benchmark. The upstream MakeHuman asset's `.mhclo` and `.mhmat` headers state CC0-1.0 (Data Collection AB, Joel Palmius, Jonas Hauquier, September 2020); the generator's source identifies its code as MIT. Source: https://github.com/TuriaArt/3d-gen-TU and https://static.makehumancommunity.org/about/license.html. The exact outfit's local source files are `vendor/sys/clothes/male_casualsuit05/` in the isolated Ara checkout. Verify all exported components and redistribution rights before shipping.

- `Saltmarsh_jacket_candidate_-_benchmark_only.glb`: 5,193,456 bytes, 1.74 m reported by the generator, 18,430 triangles, 8 materials, 48 clips.
- `jacket-optimized.glb`: 1,079,488 bytes, 26 joints, Idle/Run/Sword slash only. Generated with `optimize-benchmark.mjs` using glTF Transform dedup/prune/resample, WebP at most 1024 px, and Meshopt. Other animations were deliberately stripped; there is no dodge.
- `node tests/adult-oilskin-candidate.mjs` and `OILSKIN_OPTIMIZED=1 node tests/adult-oilskin-candidate.mjs` load the respective GLB, render the three actions in front/side/back views, and check for browser errors. Resulting `jacket-review*.png` files are inspection artifacts. They are sampled stills, not proof of complete deformation or gameplay quality.

Visual finding: the sleeves are a better starting point, but the dark, short casual jacket, trousers, and lack of oilskin silhouette do not match the 1979 salvage brief. Retain as research only.

## Trench coat research

`upstream-trenchcoat.glb` is a standalone garment from [Kasper Olesen's CharacterCreator](https://github.com/kblood/CharacterCreator/blob/852e48f316b90a0937234886630e4fb4cdfd1f78/output/clothing_trenchcoat.glb). Its [license notes](https://github.com/kblood/CharacterCreator/blob/852e48f316b90a0937234886630e4fb4cdfd1f78/LICENSE-NOTES.md) explicitly release generated garment GLBs under CC0-1.0; the project **code** is GPL-3.0-or-later and has not been copied into the game. The garment derives from the MakeHuman `male_casualsuit05` jacket plus project-generated extensions. Downloaded GLB SHA-256: `7ba089a6bd00af369ad9746120a82ac48d949e898493ee3b345d169f7ce6170c`. It contains 4,480 triangles, one material, one skin and 52 named joints; it has no clips.

The adult benchmark has a different 26-joint Mixamo-style skin; the coat has an Unreal-style skeleton and also weights thumb bones absent from the adult. A naive independent skeleton retarget was sampled in Idle, Run and Sword slash (`tests/adult-oilskin-retarget.mjs`). **Visual QA failed:** the sleeves detach/expose the arms, shoulders and torso distort, and coat tails intersect the legs. `retarget-review*.png` are failed-comparison artifacts, not approved assets. Global scaling did not solve the problem.

The creator also offers a separate matching base body with the same garment rig, but that body has not been vetted, has a different animation contract, and is not the selected adult benchmark. It cannot be substituted without fresh rights, animation, runtime, performance and gameplay review.

## Fitted coat experiment

After the user selected the adult benchmark as master, `fit-coat-v1.py` imported it and the CC0 coat, remapped weights to the adult rig and saved separate Blender working copies. The original files remain unchanged. The donor's imported shape keys initially defaulted to full strength; neutralizing them corrected severe distortion. The v3 working copy shortens the coat to reduce leg intersections.

**V3 fails technical and visual QA.** The coat has 2,204 vertices and 3,724 triangles, with no unweighted vertices, vertices exceeding four influences, degenerate faces or zero-area UV faces. Automated QA reports two overlapping coplanar triangle pairs, 109 duplicate-vertex warnings and 664 boundary edges; garment seams and open edges need inspection. Multi-angle stills at 25%, 50% and 75% of Idle, Run and Sword slash show remaining intersections around the underarms and cuffs, and imperfect movement around the legs. Review sheets include `review-v3-idle-50.png`, `review-v3-run-50.png`, and `review-v3-sword-slash-50.png` (local inspection artifacts). V4 also fails the overlapping-triangle gate. Dodge has not been tested on the fitted coat.

V5 is a separate experimental copy based on v3. The two overlapping pairs were located at symmetric underarms and separated; the script also adds clearance at the underarms and cuffs and flares the hem. Coat-only automated QA reports pass, zero overlapping pairs and zero unweighted or over-four-influence vertices, but warns of 105 duplicate vertices and one back-to-back pair; 664 boundary edges remain. Sampled idle, run and sword-slash stills show exposed underarms and poor cuff and leg fit, so **visual QA still fails**. Dodge was not sampled: its Three.js JSON has not been reliably converted into a Blender action. See `fit-coat-v5.py`, `coat-fit-v5.blend` and `review-v5-run-50.png`. V5 was not exported or integrated.

V6 tests a feathered nearest-face transfer of body weights to the shoulders and sleeves, leaving coat-tail weights alone. The approach was informed by the publicly available [clothing guidance](https://github.com/EL4CTEO/blender-skills/tree/main/skills/blender-clothing); its scripts were inspected as reference and were not installed or run. The result is **rejected**: Blender's evaluated coat-only QA found three overlapping coplanar triangle pairs (v5 reported zero), and `review-v6-run-50.png` shows larger exposed underarm areas than `review-v5-run-50.png`. The coat still has 2,204 vertices, 3,724 triangles, 105 duplicate vertices, 664 boundary edges and one back-to-back pair; it has no unweighted vertices or vertices with more than four influences. Idle, run and sword-slash samples were generated; dodge was not tested. `coat-fit-v6.blend` and `fit-coat-v6.py` are retained only as a failed experiment; no export or game integration was performed.

## Dodge review (v5)

The review tools reconstruct the game's 23 dodge tracks on the original rig as a temporary GLB, then import the action in Blender to sample the unmodified v5 working copy. The 25%, 50% and 75% sheets (`review-v5-dodge-*.png`) show severe body penetration through sleeves, back and coat tails. The v5 candidate **fails dodge visual QA** and remains excluded. These are sampled previews, not full-motion visual validation. No master or runtime asset is changed.

Reproduce from the repository root, replacing the first argument with the selected original benchmark GLB if it has moved:

```sh
node art/lookdev/adult-oilskin/dodge-review-glb.mjs /Users/andrey/Documents/Codex/2026-11-27/lo-2/work/ara-benchmark.mcxYH7/source/benchmark/Saltmarsh_candidate_benchmark_only.glb public/models/anims/adult-dodge.json /tmp/saltmarsh-dodge-review.glb
python3 /Users/andrey/.codex/skills/blender-core/scripts/run_in_blender.py --blend art/lookdev/adult-oilskin/coat-fit-v5.blend --script art/lookdev/adult-oilskin/review-dodge.py
```

The reconstructed Blender action was compared with the optimized runtime model
at 19 samples across the 0.3-second dodge. Fifteen joint positions relative to
the hips differ by at most 0.000037 m. This verifies the sampled joint positions,
not every mesh vertex, material, runtime blend or intermediate moment. After
generating the temporary GLB above, reproduce the comparison with:

```sh
node art/lookdev/adult-oilskin/compare-runtime-dodge.mjs
python3 /Users/andrey/.codex/skills/blender-core/scripts/run_in_blender.py --blend art/lookdev/adult-oilskin/coat-fit-v5.blend art/lookdev/adult-oilskin/compare-blender-dodge.py
```

## Sleeve-ease experiment (v7)

`fit-coat-v7.py` creates a separate v5-derived working copy with up to 12 mm
of sleeve ease along vertex normals, feathered by arm weights. Coat-only
evaluated QA passes with 2,204 vertices, 3,724 triangles, 664 boundary edges,
26 duplicate-vertex warnings, and no unweighted or over-four-influence
vertices. The reported ground offset is expected for a garment rather than a
full character. The duplicate count falling from 105 in v5 to 26 is a concern:
independently offset normals can separate coincident seam vertices.

The run sample (`review-v7-run-50.png`) shows less visible underarm exposure
than v5 but a bulkier sleeve. Dodge samples (`review-v7-dodge-*.png`) still
show pronounced body penetration at the underarms, back, and tails. This is
**not an approved outfit**, and no export or game integration was made. The
review actions and their limitations are the same as for v5 above.

## Seam-preserving sleeve ease (v9)

`fit-coat-v9.py` repeats the v7 sleeve ease on a separate v5 copy while
averaging the displacement for coincident seam vertices. Coat-only evaluated
QA passes with 2,204 vertices, 3,724 triangles, 105 duplicate vertices, 664
boundary edges, no unweighted vertices and no vertices with more than four
influences. The duplicate-vertex and garment ground-offset warnings remain;
the duplicate count alone does not establish that every seam is sound.

Idle and run samples and a wireframe sheet were reviewed. The dodge samples
still show severe body penetration at the underarms and coat tails, so v9 is
**rejected** and has not been exported or integrated. See `review-v9-run-50.png`,
`review-v9-dodge-50.png`, and `review-v9-wire.png`.

## Remaining gate

### Conservative hidden-body experiment (v10)

`fit-coat-v10.py` builds a separate copy from v9. It identifies body vertices
under the coat using short rest-pose outward ray probes, keeps a full edge ring
near visible boundaries, and adds a reversible mask modifier. The experiment
hid 1,279 of 11,837 body vertices. It did not solve the coat's deformation:
the dodge review still shows pronounced leg and underarm intersections, so
**v10 is rejected and has not been exported or integrated**. Idle, run and
attack samples and three dodge frames were reviewed in multiple angles; these
are samples, not a complete animation review. Coat-only QA reports 3,724
triangles, no errors, 105 duplicate vertices and 664 boundary edges; the
ground-offset warning is expected for a garment. The body mask can leave
holes and its evaluated geometry needs further inspection. Review scripts
and the separate Blender copy are retained as research, not production art.

### Tail weight-transfer experiment (v8)

`fit-coat-v8.py` builds a separate v5-derived copy and blends nearest body
weights into the coat tails, feathering upward from the hem. This experiment
is **rejected**: `review-v8-dodge-50.png` shows stretched triangular tails,
and `review-v8-run-50.png` shows severe collapse through the legs. The
underarm problems remain. Coat-only automated QA passes with 2,204 vertices,
3,724 triangles, 105 duplicate vertices, 664 open boundary edges and one
back-to-back face pair; no vertices are unweighted or exceed four influences.
The ground-offset warning is expected for a garment. These diagnostics do
not override the motion failures. The copy was not exported or integrated.

The motion review uses the same reconstructed dodge action and limitations
described above. Random and wireframe review sheets are saved with the copy.

A real oilskin requires a properly fitted, weighted coat that follows the chosen adult rig throughout idle, locomotion, attack and dodge. Fix the geometry and deformation, repeat Blender QA and extreme-pose review, then perform export checks and inspect at the actual game camera. The existing adult benchmark's dodge and runtime integration are separate work; this folder does not solve them. No fitted coat was exported or integrated.
