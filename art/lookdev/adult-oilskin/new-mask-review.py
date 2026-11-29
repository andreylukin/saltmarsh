import bpy, json, sys
sys.path.insert(0,'/Users/andrey/.codex/skills/blender-asset-qa/scripts')
import review_shots
rig=bpy.data.objects['Armature']; rig.data.pose_position='POSE'
parts=[o for o in bpy.data.objects if o.name.startswith('NewMask_')]
objects=['Adult_master_reference']+[o.name for o in parts]
reference=None; max_offset=0
for action_name in ['Idle','Run','Sword slash']:
    action=bpy.data.actions.get(action_name)
    if not action: continue
    rig.animation_data.action=action; rig.animation_data.action_slot=action.slots[0]
    start,end=action.frame_range
    for frac in (.25,.5,.75):
        f=start+(end-start)*frac; bpy.context.scene.frame_set(int(f),subframe=f%1); bpy.context.view_layer.update()
        h=rig.matrix_world @ rig.pose.bones['Head'].matrix
        vals=[(h.inverted() @ p.matrix_world).translation.copy() for p in parts]
        if reference is None: reference=vals
        max_offset=max(max_offset,*(float((a-b).length) for a,b in zip(reference,vals)))
    if action_name == 'Idle': review_shots.run(objects=objects,out='/tmp/new-mask-idle.png',mode='material')
print('MAX_HEAD_OFFSET',max_offset,'PARTS',[p.name for p in parts])
