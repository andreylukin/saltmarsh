"""Conservative body masking experiment on a separate oilskin v9 copy."""
import bpy
import json
from pathlib import Path
from mathutils.bvhtree import BVHTree

out = Path('art/lookdev/adult-oilskin/coat-fit-v10.blend')
if out.exists():
    raise RuntimeError('Refusing to overwrite v10')
rig = bpy.data.objects['Armature']
body = bpy.data.objects['Adult_master_reference']
coat = bpy.data.objects['Oilskin_candidate_v9']
rig.data.pose_position = 'REST'
bpy.context.view_layer.update()
depsgraph = bpy.context.evaluated_depsgraph_get()
tree = BVHTree.FromObject(coat, depsgraph)
inverse = coat.matrix_world.inverted()
normal_matrix = body.matrix_world.to_3x3().inverted().transposed()
normal_to_coat = inverse.to_3x3()
eligible = set()
for v in body.data.vertices:
    p = inverse @ (body.matrix_world @ v.co)
    n = (normal_to_coat @ (normal_matrix @ v.normal)).normalized()
    # A short outward probe only masks vertices that actually sit under the coat.
    hit, _, _, distance = tree.ray_cast(p + n * 0.0002, n, 0.045)
    if hit is not None and distance > 0.0005:
        eligible.add(v.index)

# Leave a full mesh ring near any exposed boundary to avoid cutting cuffs or openings.
neighbors = [set() for _ in body.data.vertices]
for e in body.data.edges:
    a, b = e.vertices
    neighbors[a].add(b)
    neighbors[b].add(a)
hidden = [v for v in eligible if neighbors[v].issubset(eligible)]
group = body.vertex_groups.new(name='Oilskin_hidden_interior')
if hidden:
    group.add(hidden, 1.0, 'REPLACE')
mask = body.modifiers.new('Oilskin conservative interior mask', 'MASK')
mask.vertex_group = group.name
mask.invert_vertex_group = True
rig.data.pose_position = 'POSE'
bpy.ops.wm.save_as_mainfile(filepath=str(out.resolve()))
print('@@JSON@@' + json.dumps({'hidden_vertices':len(hidden),'body_vertices':len(body.data.vertices),'candidate_vertices':len(eligible)}))
