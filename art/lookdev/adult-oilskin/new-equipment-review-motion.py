"""Review equipment in sampled poses; no changes to the source blend."""
import bpy, sys
sys.path.insert(0, '/Users/andrey/.codex/skills/blender-asset-qa/scripts')
import review_shots
rig=bpy.data.objects['Armature'];rig.data.pose_position='POSE'
names=['Adult_master_reference','Left boot shaft','Right boot shaft','Left boot vamp','Right boot vamp','Left sole','Right sole','Left heel','Right heel','Canvas satchel body','Satchel folded flap','Satchel closing tab','Satchel closing tab.001','Satchel buckle','Satchel buckle.001','Satchel front strap','Satchel back strap']
for name in ['Idle','Run']:
    action=bpy.data.actions[name];rig.animation_data.action=action;rig.animation_data.action_slot=action.slots[0]
    first,last=action.frame_range;bpy.context.scene.frame_set(round(first+(last-first)*.5));bpy.context.view_layer.update()
    out=f'art/lookdev/adult-oilskin/new-equipment-{name.lower()}-50.png'
    print('REVIEW',name,review_shots.run(objects=names,out=out,mode='material'))
