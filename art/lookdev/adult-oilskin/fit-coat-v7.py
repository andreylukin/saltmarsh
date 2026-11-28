"""Test sleeve ease on a separate v5-derived copy; never overwrite a master."""
import bpy
from pathlib import Path

out = Path('art/lookdev/adult-oilskin/coat-fit-v7.blend')
if out.exists():
    raise RuntimeError('Refusing to overwrite v7')
coat = bpy.data.objects['Oilskin_candidate_v5']
coat.name = 'Oilskin_candidate_v7'
groups = {g.index: g.name for g in coat.vertex_groups}
normals = [vertex.normal.copy() for vertex in coat.data.vertices]
for vertex in coat.data.vertices:
    weights = {groups[g.group]: g.weight for g in vertex.groups}
    arm = sum(weights.get(name, 0) for name in
              ('LeftArm', 'RightArm', 'LeftForeArm', 'RightForeArm'))
    # Add at most 12 mm of sleeve ease, fading out at the seam.
    factor = max(0.0, min(1.0, (arm - 0.1) / 0.4))
    vertex.co += normals[vertex.index] * (0.012 * factor)
coat.data.update()
bpy.ops.wm.save_as_mainfile(filepath=str(out.resolve()))
