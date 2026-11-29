# Boots and satchel experiment

This is a new, locally generated equipment study, not production-ready artwork. `new-equipment-build.py` builds a separate copy from `coat-panoramic-mask-v2.blend`; it does not change the master. `new-equipment.glb` has the props and adult skeleton, while `new-equipment-with-adult.glb` also includes the existing benchmark for inspection. `new-equipment.blend` retains the editable copy. The generated work uses flat materials and contains no sourced texture; benchmark rights remain documented in this directory's README.

The selected reference calls for tall rubber boots and a weathered canvas satchel. These pieces are only early shapes: the boots are visibly cylindrical, the satchel lacks cloth folds and wear, and their materials are not realistic enough. The rear strap can float. The rear of the trousers can intersect the shafts. These problems fail the requested visual bar.

All generated mesh parts have UVs and weights; the Blender game QA reports no errors and two warnings for hidden back-to-back faces between the buckle and tab. The standalone export has about 3,528 triangles and 16 draw calls; these numbers are pre-optimization. A pass in the mesh checker does not prove fit or visual quality.

`new-equipment-review-motion.py` renders sampled idle and run poses. At 50% of the run clip (`new-equipment-run-50.png`), gaps appear between the boot shafts and foot pieces and the back strap floats. Only one sample from each clip was reviewed. Dodge and actual runtime animation blending have not been tested. These props must not be presented as a finished or playable rig; a continuous boot mesh, better weights, detailed materials and full-pose review are needed.
