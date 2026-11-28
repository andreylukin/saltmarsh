"""Experimental sleeve weight transfer; run against v5, never overwrite it."""
import bpy
from pathlib import Path

out = Path('art/lookdev/adult-oilskin/coat-fit-v6.blend')
if out.exists():
    raise RuntimeError('Refusing to overwrite v6')
body = bpy.data.objects['Adult_master_reference']
coat = bpy.data.objects['Oilskin_candidate_v5']
coat.name = 'Oilskin_candidate_v6'
for group in body.vertex_groups:
    if group.name not in coat.vertex_groups:
        coat.vertex_groups.new(name=group.name)
mask = coat.vertex_groups.new(name='SleeveWeightTransfer')
for vertex in coat.data.vertices:
    x, y, z = vertex.co
    # Feather the transfer towards the shoulders, preserving coat-tail weights.
    blend = max(0.0, min(1.0, (abs(x) - 0.14) / 0.08))
    blend *= max(0.0, min(1.0, (z - 1.00) / 0.12))
    if blend:
        mask.add([vertex.index], blend, 'REPLACE')
dt = coat.modifiers.new('Sleeve body weights', 'DATA_TRANSFER')
dt.object = body
dt.use_object_transform = True
dt.use_vert_data = True
dt.data_types_verts = {'VGROUP_WEIGHTS'}
dt.vert_mapping = 'POLYINTERP_NEAREST'
dt.layers_vgroup_select_src = 'ALL'
dt.layers_vgroup_select_dst = 'NAME'
dt.vertex_group = mask.name
with bpy.context.temp_override(object=coat, active_object=coat, selected_objects=[coat], selected_editable_objects=[coat]):
    bpy.ops.object.modifier_move_to_index(modifier=dt.name, index=0)
    bpy.ops.object.modifier_apply(modifier=dt.name)
coat.vertex_groups.remove(coat.vertex_groups['SleeveWeightTransfer'])
with bpy.context.temp_override(object=coat, active_object=coat, selected_objects=[coat], selected_editable_objects=[coat]):
    bpy.ops.object.vertex_group_clean(group_select_mode='ALL', limit=0.001, keep_single=True)
    bpy.ops.object.vertex_group_limit_total(group_select_mode='ALL', limit=4)
    bpy.ops.object.vertex_group_normalize_all(group_select_mode='ALL', lock_active=False)
bpy.ops.wm.save_as_mainfile(filepath=str(out.resolve()))
