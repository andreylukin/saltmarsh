"""Compare the review action's joint positions with the game's runtime rig."""
import bpy
import json
import math

before = set(bpy.data.actions)
if 'FINISHED' not in bpy.ops.import_scene.gltf(filepath='/tmp/saltmarsh-dodge-review.glb'):
    raise RuntimeError('Could not import the review action')
actions = [action for action in set(bpy.data.actions) - before if action.name.startswith('Dodge review')]
if len(actions) != 1:
    raise RuntimeError('Expected one review action')
action = actions[0]
rig = bpy.data.objects['Armature']
rig.animation_data.action = action
rig.animation_data.action_slot = action.slots[0]
with open('/tmp/saltmarsh-three-dodge.json') as source:
    positions = json.load(source)
maximum = (0.0, None, None)
for time, joints in positions.items():
    frame = action.frame_range[0] + float(time) * bpy.context.scene.render.fps / bpy.context.scene.render.fps_base
    bpy.context.scene.frame_set(int(frame), subframe=frame % 1)
    bpy.context.view_layer.update()
    origin = rig.matrix_world @ rig.pose.bones['Hips'].head
    for name, expected in joints.items():
        actual = rig.matrix_world @ rig.pose.bones[name].head - origin
        error = math.dist(actual, expected)
        if error > maximum[0]:
            maximum = (error, time, name)
print('@@JSON@@' + json.dumps({'max_error_m': maximum[0], 'time_s': maximum[1], 'joint': maximum[2], 'samples': len(positions)}))
if maximum[0] > 0.001:
    raise RuntimeError('Blender and runtime dodge joints differ by more than 1 mm')
