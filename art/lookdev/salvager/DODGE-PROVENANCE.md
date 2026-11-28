# Adult dodge retarget: experimental

The source is `Dodge_roll.glb` from the free [KinemIQ animation pack](https://github.com/KinemIQ/free-game-animations/releases/tag/v1.0), downloaded 28 November 2026. The pack's `README.txt` identifies it as CC0 1.0 and states that the motion originates in Quaternius' [Universal Animation Library](https://quaternius.com/packs/universalanimationlibrary.html), also published as CC0. KinemIQ retargeted, cleaned and exported the pack. No paid assets were used.

- Source GLB archive SHA-256: `64ca5ab4a92c9da079c5e88ca509391b0a58a24ccf2a1307b16e2f0fc6b23ffc`.
- Source `GLB/Dodge_roll.glb` SHA-256: `050adfb075510242762cba02b4305df8fe052b0b425997e238fb1b8c47095b76`.
- Derived `public/models/anims/adult-dodge.json` SHA-256: `0af8b9e53fc5b340c61f539be611b12d414ab8cf24a4a976062059c707d152f3`.
- Conversion: `prototype/adult-animation-adapter.js` maps the source humanoid bones to the adult candidate's 26-joint rig, samples at 60 fps, removes horizontal root motion (the simulation moves the player), corrects sampled ground height and retimes the clip to the game's 18-frame / 0.3-second dodge. `tests/adult-dodge-benchmark.mjs` reconstructs the clip from the checked-in source files, compares it to the baked output and documents the input files and conversion. `prototype/experimental-adult-loader.js` loads the adult model and mapped animation controller only when explicitly called.

The sampled 61-frame floor-contact range was approximately -1.1 to +1.3 cm; the benchmark was visually checked from three angles at six poses. The original character and source archive were not changed. This is **not production-approved**: full animation transitions, the proposed outfit, garment deformation, game-camera readability and device performance still need review. The adult model itself has separate source and license records in `NEXT-CANDIDATE.md`.
