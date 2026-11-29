"""Check head-relative mask transforms and render selected benchmark poses."""
import bpy
import json
import sys

sys.path.insert(0, "/Users/andrey/.codex/skills/blender-asset-qa/scripts")
import review_shots

rig = bpy.data.objects["Armature"]
parts = ["Mask shell blockout", "Mask visor blockout", "Mask filter blockout", "Visor frame", "Filter end cap", "Head strap"]
objects = ["Adult_master_reference", "Oilskin_candidate_v5", *parts]
reference = None
largest = 0.0
for name in ["Idle", "Run", "Sword slash"]:
    action = bpy.data.actions[name]
    rig.animation_data.action = action
    rig.animation_data.action_slot = action.slots[0]
    start, end = action.frame_range
    for fraction in [0.25, 0.5, 0.75]:
        bpy.context.scene.frame_set(round(start + (end - start) * fraction))
        bpy.context.view_layer.update()
        head = rig.matrix_world @ rig.pose.bones["Head"].matrix
        local = [(head.inverted() @ bpy.data.objects[part].matrix_world).translation.copy() for part in parts]
        if reference is None:
            reference = local
        largest = max(largest, *(float((a - b).length) for a, b in zip(local, reference)))
        if fraction == 0.5:
            review_shots.run(objects=objects, out=f"/tmp/saltmarsh-mask-{name.replace(' ', '-').lower()}.png", mode="random")
print("@@JSON@@" + json.dumps({"max_head_relative_offset_m": largest, "clips": ["Idle", "Run", "Sword slash"], "samples_per_clip": 3}))
