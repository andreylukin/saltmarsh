"""Create a non-shipping coat fitting on an immutable selected master.

The original files are never saved. Output is a new .blend, not a runtime asset.
"""
import bpy
import bmesh
from pathlib import Path
from mathutils import Matrix, Vector

MASTER = Path("/Users/andrey/Documents/Codex/2026-11-27/lo-2/work/ara-benchmark.mcxYH7/source/benchmark/Saltmarsh_candidate_benchmark_only.glb")
COAT = Path("/Users/andrey/Documents/Codex/2026-11-27/lo-2/work/saltmarsh/art/lookdev/adult-oilskin/upstream-trenchcoat.glb")
OUTPUT = Path("/Users/andrey/Documents/Codex/2026-11-27/lo-2/work/saltmarsh/art/lookdev/adult-oilskin/coat-fit-v4.blend")
if OUTPUT.exists():
    raise RuntimeError(f"Refusing to overwrite {OUTPUT}")

def load(path):
    before = set(bpy.data.objects)
    if "FINISHED" not in bpy.ops.import_scene.gltf(filepath=str(path)):
        raise RuntimeError(f"Cannot import {path}")
    return [o for o in bpy.data.objects if o not in before]

for obj in bpy.context.scene.objects:
    obj.hide_render = True  # factory-startup objects are not part of the character
human = load(MASTER)
rig = next(o for o in human if o.type == "ARMATURE")
body = next(o for o in human if o.type == "MESH" and any(m.type == "ARMATURE" for m in o.modifiers))
costume = load(COAT)
coat = next(o for o in costume if o.type == "MESH" and any(m.type == "ARMATURE" for m in o.modifiers))
original_rig = next(o for o in costume if o.type == "ARMATURE")
coat.name = "Oilskin_candidate_v4"
body.name = "Adult_master_reference"
mapping = {
    "Root": "Hips", "pelvis": "Hips", "spine_01": "Spine", "spine_02": "Spine1", "spine_03": "Spine2", "neck_01": "Neck", "head": "Head",
    "clavicle_l": "LeftShoulder", "upperarm_l": "LeftArm", "lowerarm_l": "LeftForeArm", "hand_l": "LeftHand", "thumb_01_l": "LeftHand",
    "clavicle_r": "RightShoulder", "upperarm_r": "RightArm", "lowerarm_r": "RightForeArm", "hand_r": "RightHand", "thumb_01_r": "RightHand",
    "thigh_l": "LeftUpLeg", "calf_l": "LeftLeg", "foot_l": "LeftFoot", "ball_l": "LeftToeBase",
    "thigh_r": "RightUpLeg", "calf_r": "RightLeg", "foot_r": "RightFoot", "ball_r": "RightToeBase",
}
# Neutralize donor shape keys before trimming the hem on the derived copy.
# The selected adult is a fixed body: donor body morphs are not used.
if coat.data.shape_keys:
    for key in list(coat.data.shape_keys.key_blocks)[1:]: key.value = 0.0
    coat.shape_key_clear()
fit = Matrix.Diagonal((1.20, 1.15, 1.08, 1.0))
coat.data.transform(fit)
# Mid-thigh hem avoids the extreme ankle-length flaps from intersecting the
# player's running legs. This remains an unapproved geometry experiment.
bm = bmesh.new(); bm.from_mesh(coat.data)
bmesh.ops.bisect_plane(bm, geom=list(bm.verts) + list(bm.edges) + list(bm.faces), dist=0.00001,
                       plane_co=Vector((0, 0, 0.72)), plane_no=Vector((0, 0, 1)), clear_inner=True)
bm.to_mesh(coat.data); bm.free(); coat.data.update()
groups = {group.index: group.name for group in coat.vertex_groups}
weights = []
for vertex in coat.data.vertices:
    merged = {}
    for member in vertex.groups:
        source = groups[member.group]
        if member.weight > 1e-7 and source not in mapping:
            raise RuntimeError(f"Unmapped nonzero influence: {source}")
        if source in mapping:
            target = mapping[source]
            merged[target] = merged.get(target, 0.0) + member.weight
    chosen = sorted(merged.items(), key=lambda pair: pair[1], reverse=True)[:4]
    total = sum(value for _, value in chosen)
    if total < 1e-7:
        raise RuntimeError(f"Unweighted coat vertex {vertex.index}")
    weights.append([(name, value / total) for name, value in chosen])

coat.vertex_groups.clear()
for name in sorted({name for per_vertex in weights for name, _ in per_vertex}):
    coat.vertex_groups.new(name=name)
for index, per_vertex in enumerate(weights):
    for name, weight in per_vertex:
        coat.vertex_groups[name].add([index], weight, "REPLACE")
coat.parent = rig
coat.matrix_parent_inverse = Matrix.Identity(4)
for modifier in coat.modifiers:
    if modifier.type == "ARMATURE": modifier.object = rig
original_rig.hide_viewport = True
original_rig.hide_render = True
for obj in human + costume:
    if obj.type == "MESH" and obj not in (body, coat): obj.hide_render = True
for material in coat.data.materials:
    if not material or not material.use_nodes: continue
    shader = next((node for node in material.node_tree.nodes if node.type == "BSDF_PRINCIPLED"), None)
    if shader and not shader.inputs["Roughness"].is_linked: shader.inputs["Roughness"].default_value = 0.68
bpy.context.view_layer.update()
points = [coat.matrix_world @ Vector(corner) for corner in coat.bound_box]
print("COAT_METRICS", {"vertices": len(coat.data.vertices), "faces": len(coat.data.polygons), "dimensions_m": list(coat.dimensions), "bounds_m": [[min(v[i] for v in points), max(v[i] for v in points)] for i in range(3)], "weights": len(weights), "groups": [g.name for g in coat.vertex_groups]})
bpy.ops.wm.save_as_mainfile(filepath=str(OUTPUT))
