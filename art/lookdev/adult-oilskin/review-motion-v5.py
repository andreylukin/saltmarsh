"""Render non-shipping coat fitting at sampled poses; never saves the blend."""
import bpy
import sys

sys.path.insert(0, "/Users/andrey/.codex/skills/blender-asset-qa/scripts")
import review_shots

rig = bpy.data.objects["Armature"]
rig.data.pose_position = "POSE"
for name in ["Idle", "Run", "Sword slash"]:
    action = bpy.data.actions[name]
    rig.animation_data.action = action
    rig.animation_data.action_slot = action.slots[0]
    for fraction in [0.25, 0.5, 0.75]:
        first, last = action.frame_range
        frame = round(first + (last - first) * fraction)
        bpy.context.scene.frame_set(frame)
        bpy.context.view_layer.update()
        path = f"art/lookdev/adult-oilskin/review-v5-{name.replace(' ', '-').lower()}-{int(fraction * 100)}.png"
        print("MOTION_REVIEW", name, fraction, frame, review_shots.run(objects=["Adult_master_reference", "Oilskin_candidate_v5"], out=path, mode="random"))
