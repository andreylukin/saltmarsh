"""Experimental copy only; no source or production model is overwritten."""
import bpy
from pathlib import Path
from math import copysign

out = Path('art/lookdev/adult-oilskin/coat-fit-v5.blend')
if out.exists(): raise RuntimeError('Refusing to overwrite v5')
coat = bpy.data.objects['Oilskin_candidate_v3']
coat.name = 'Oilskin_candidate_v5'
groups = {g.index:g.name for g in coat.vertex_groups}
for v in coat.data.vertices:
    x,y,z = v.co
    weights = {groups[g.group]:g.weight for g in v.groups}
    # Give the underarms and cuffs modest clearance; flare the lower hem.
    if 1.18 < z < 1.43 and abs(x) > .15:
        v.co.x += copysign(.012, x)
    forearm = weights.get('LeftForeArm', 0) + weights.get('RightForeArm', 0)
    if forearm > .25:
        v.co.y += copysign(.007 * forearm, y if y else 1)
    if z < .94:
        v.co.x *= 1.04
        v.co.y *= 1.04
# Two near-coplanar triangles on symmetric underarms. Separate one layer by
# 3 mm rather than deleting potentially necessary garment faces.
for face in (410,1163):
    for index in coat.data.polygons[face].vertices:
        v = coat.data.vertices[index]
        v.co.x += copysign(.0035, v.co.x)
coat.data.update()
bpy.ops.wm.save_as_mainfile(filepath=str(out.resolve()))
