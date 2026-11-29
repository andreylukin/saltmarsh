"""Sample benchmark clips and reconstructed dodge without saving the source."""
import bpy
import json
import sys

sys.path.insert(0, '/Users/andrey/.codex/skills/blender-asset-qa/scripts')
import review_shots

parts = [f'Panoramic mask {i:02d}' for i in range(1, 7)]
objects = ['Adult_master_reference', 'Oilskin_candidate_v5', *parts]
before_objects, before_actions = set(bpy.data.objects), set(bpy.data.actions)
if 'FINISHED' not in bpy.ops.import_scene.gltf(filepath='/tmp/saltmarsh-dodge-review.glb'):
    raise RuntimeError('Could not import reconstructed dodge review')
for obj in set(bpy.data.objects) - before_objects:
    obj.hide_render = obj.hide_viewport = True
actions = [a for a in set(bpy.data.actions) - before_actions if a.name.startswith('Dodge review')]
if len(actions) != 1:
    raise RuntimeError('Dodge review action is ambiguous')
rig = bpy.data.objects['Armature']
rig.data.pose_position = 'POSE'
reference = None
largest = 0.0
for label, action in [('idle', bpy.data.actions['Idle']), ('run', bpy.data.actions['Run']), ('attack', bpy.data.actions['Sword slash']), ('dodge', actions[0])]:
    rig.animation_data.action = action
    rig.animation_data.action_slot = action.slots[0]
    start, end = action.frame_range
    for fraction in [0.25, 0.5, 0.75]:
        frame = start + (end - start) * fraction
        bpy.context.scene.frame_set(int(frame), subframe=frame % 1)
        bpy.context.view_layer.update()
        head = rig.matrix_world @ rig.pose.bones['Head'].matrix
        local = [(head.inverted() @ bpy.data.objects[part].matrix_world).translation.copy() for part in parts]
        if reference is None:
            reference = local
        largest = max(largest, *(float((a - b).length) for a, b in zip(local, reference)))
        review_shots.run(objects=objects, out=f'/tmp/panoramic-{label}-{int(fraction*100)}.png', mode='random')
print('@@JSON@@' + json.dumps({'max_head_relative_offset_m':largest, 'clips':['idle','run','attack','dodge'], 'samples_per_clip':3}))
