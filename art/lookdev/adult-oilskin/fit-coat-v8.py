"""Test body weight transfer on the coat tails; preserve the v5 master."""
import bpy
from pathlib import Path

out = Path('art/lookdev/adult-oilskin/coat-fit-v8.blend')
if out.exists():
    raise RuntimeError('Refusing to overwrite v8')
body = bpy.data.objects['Adult_master_reference']
coat = bpy.data.objects['Oilskin_candidate_v5']
coat.name = 'Oilskin_candidate_v8'
for group in body.vertex_groups:
    if group.name not in coat.vertex_groups:
        coat.vertex_groups.new(name=group.name)
mask = coat.vertex_groups.new(name='TailWeightTransfer')
for vertex in coat.data.vertices:
    # Fade body weights from the hem to the waist; leave the jacket untouched.
    blend = 0.6 * max(0.0, min(1.0, (1.03 - vertex.co.z) / 0.16))
    if blend:
        mask.add([vertex.index], blend, 'REPLACE')
transfer = coat.modifiers.new('Tail body weights', 'DATA_TRANSFER')
transfer.object = body
transfer.use_object_transform = True
transfer.use_vert_data = True
transfer.data_types_verts = {'VGROUP_WEIGHTS'}
transfer.vert_mapping = 'POLYINTERP_NEAREST'
transfer.layers_vgroup_select_src = 'ALL'
transfer.layers_vgroup_select_dst = 'NAME'
transfer.vertex_group = mask.name
with bpy.context.temp_override(object=coat, active_object=coat, selected_objects=[coat], selected_editable_objects=[coat]):
    bpy.ops.object.modifier_move_to_index(modifier=transfer.name, index=0)
    bpy.ops.object.modifier_apply(modifier=transfer.name)
coat.vertex_groups.remove(coat.vertex_groups['TailWeightTransfer'])
with bpy.context.temp_override(object=coat, active_object=coat, selected_objects=[coat], selected_editable_objects=[coat]):
    bpy.ops.object.vertex_group_clean(group_select_mode='ALL', limit=0.001, keep_single=True)
    bpy.ops.object.vertex_group_limit_total(group_select_mode='ALL', limit=4)
    bpy.ops.object.vertex_group_normalize_all(group_select_mode='ALL', lock_active=False)
bpy.ops.wm.save_as_mainfile(filepath=str(out.resolve()))
