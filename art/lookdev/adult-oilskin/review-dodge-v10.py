"""Preview the game's dodge on the v9 test coat; never save the master."""
import bpy
import sys

sys.path.insert(0, "/Users/andrey/.codex/skills/blender-asset-qa/scripts")
import review_shots

before_objects = set(bpy.data.objects)
before_actions = set(bpy.data.actions)
if "FINISHED" not in bpy.ops.import_scene.gltf(filepath="/tmp/saltmarsh-dodge-review.glb"):
    raise RuntimeError("Failed to import dodge review GLB")
new_objects = set(bpy.data.objects) - before_objects
for obj in new_objects:
    obj.hide_render = True
    obj.hide_viewport = True
actions = [action for action in set(bpy.data.actions) - before_actions if action.name.startswith("Dodge review")]
if len(actions) != 1:
    raise RuntimeError(f"Expected one imported dodge action; found {[a.name for a in actions]}")
action = actions[0]
rig = bpy.data.objects["Armature"]
rig.data.pose_position = "POSE"
rig.animation_data.action = action
rig.animation_data.action_slot = action.slots[0]
first, last = action.frame_range
print("DODGE_ACTION", action.name, first, last, len(action.slots))
for fraction in [0.25, 0.5, 0.75]:
    frame = first + (last - first) * fraction
    bpy.context.scene.frame_set(int(frame), subframe=frame % 1)
    bpy.context.view_layer.update()
    path = f"art/lookdev/adult-oilskin/review-v10-dodge-{int(fraction * 100)}.png"
    print("DODGE_REVIEW", fraction, frame, review_shots.run(objects=["Adult_master_reference", "Oilskin_candidate_v9"], out=path, mode="random"))
