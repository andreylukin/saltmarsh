"""Rejected proportion experiment. Load coat-panoramic-mask-v2.blend first.

Six-view review showed exposed forearms and a padded coat, so this does not
meet the chosen reference. This experiment must not be promoted to gameplay.
"""
from pathlib import Path
import bpy

coat = bpy.data.objects['Oilskin_candidate_v5']
for vertex in coat.data.vertices:
    x, y, z = vertex.co
    if z < 1.02:
        t = min(1.0, (1.02 - z) / .37)
        vertex.co.z -= .15 * t * t
        vertex.co.x *= 1.0 - .06 * t
    vertex.co.y *= .96
coat.data.update()
names = ['Adult_master_reference', 'Armature', 'Oilskin_candidate_v5',
         'Full-face respirator with panoramic visor']
names.extend(f'Panoramic mask {i:02d}' for i in range(1, 7))
bpy.ops.object.select_all(action='DESELECT')
for name in names:
    bpy.data.objects[name].select_set(True)
bpy.context.view_layer.objects.active = bpy.data.objects['Armature']
output = Path('art/lookdev/adult-oilskin/rejected-slim-study.glb').resolve()
bpy.ops.export_scene.gltf(filepath=str(output), export_format='GLB', use_selection=True)
print(f'Exported rejected experiment: {output}')
