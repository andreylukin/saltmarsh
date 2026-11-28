# Salvager character: work in progress

The visual target is `../../concepts/salvager-design-v1.png`. The CC0 [Grab3D Casual Man](https://grab3d.com/models/characters/man/) was downloaded as a candidate rigged base on 2026-11-27. The source page states CC0 1.0 and describes its high-detail base meshes as AI-generated. The original is `base-rigged.glb` and the untouched Blender import is `base-source.blend`.

`make-coat.py` adds a provisional oilskin coat to a copy of that rig. It deliberately does not alter the source. The newest editable result is `salvager-coat-v4.blend`. This is not production-ready: it still looks unlike the reference, the coat clips during motion, and it has no authored attack or dodge clips. The source provides walk and run only.

The automated game-profile QA on v4 reports zero unweighted coat vertices and no loose coat vertices, but fails on 97 sampled zero-area UV faces in the source body and overlapping faces in both the body and body/coat intersection. The original mesh has 244,257 triangles; a separately optimized candidate reduced to 30,106 triangles, but its appearance and skin deformation have not been approved. No candidate has been connected to gameplay or deployed.

Iterations: v1 had back clipping and distorted weighting; v2 used spine weights but wrapped across the arms; v3 introduced arm openings but left loose vertices; v4 removed the loose vertices and added UVs. Material and wire review sheets are in this directory.
