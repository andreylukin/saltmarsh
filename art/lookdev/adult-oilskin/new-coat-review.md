# New coat rig study — rejected

Working copy derived from `build-draped-oilskin-study.py` and the adult benchmark in `coat-panoramic-mask-v2.blend`. The separate `new-coat-rig-study.py` generates the rigged blend and GLB; source master is unchanged.

This is a low-detail olive silhouette experiment, not a realistic reference-matching coat. Body weights were transferred to a 720-triangle torso and two 160-triangle sleeves, with four influences maximum, and each piece has UVs. Blender asset QA passed its numerical checks with a ground-offset warning, expected for a garment, but the pieces have open boundaries. This says nothing about realistic materials or satisfactory motion.

Three.js renders of Idle (0.6 s) and Run (0.3 s) are in `new-coat-idle-review.png` and `new-coat-run-review.png`. Sleeves and shoulders still visibly separate, and the hem distorts when running. A trial that bound the lower hem to the pelvis made the legs pierce it and was reverted. Dodge was not tested. The garment has no collar, seams, textured oilskin, retopologized shoulder junctions, or cloth motion. Do not use as the playable character. A properly tailored connected garment mesh and manually refined weights or suitable cloth rig remain necessary.
