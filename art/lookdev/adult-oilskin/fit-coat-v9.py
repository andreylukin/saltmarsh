"""Test seam-preserving sleeve ease on a separate v5-derived copy."""
import bpy
from pathlib import Path
from collections import defaultdict
from mathutils import Vector

out = Path('art/lookdev/adult-oilskin/coat-fit-v9.blend')
if out.exists():
    raise RuntimeError('Refusing to overwrite v9')
coat = bpy.data.objects['Oilskin_candidate_v5']
coat.name = 'Oilskin_candidate_v9'
groups = {g.index: g.name for g in coat.vertex_groups}
seams = defaultdict(list)
offsets = {}
for v in coat.data.vertices:
    weights = {groups[g.group]: g.weight for g in v.groups}
    arm = sum(weights.get(name, 0) for name in ('LeftArm', 'RightArm', 'LeftForeArm', 'RightForeArm'))
    factor = max(0.0, min(1.0, (arm - 0.1) / 0.4))
    offsets[v.index] = v.normal.copy() * (0.012 * factor)
    seams[tuple(round(c, 6) for c in v.co)].append(v.index)
for members in seams.values():
    mean = sum((offsets[i] for i in members), Vector()) / len(members)
    for i in members:
        coat.data.vertices[i].co += mean
coat.data.update()
bpy.ops.wm.save_as_mainfile(filepath=str(out.resolve()))
