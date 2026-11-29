"""Experimental coat-hem weighting; run with shoulder-connected-study.blend in Blender.

Reduces the lower-leg weights that pull the coat around the shins. The lower
panels blend between pelvis and adjacent leg; this is not cloth physics.
"""
import bpy
from pathlib import Path

arm = bpy.data.objects['Armature']
coat = bpy.data.objects['Connected shoulder oilskin study']
groups = coat.vertex_groups
for v in coat.data.vertices:
    z = v.co.z
    # Keep transferred torso weights above hip height, smoothly transitioning
    # into manually shaped panel weights in the skirt.
    amount = max(0.0, min(1.0, (.9 - z) / .22))
    if amount == 0:
        continue
    current = {groups[g.group].name: g.weight for g in v.groups}
    side = max(0.0, min(1.0, (v.co.x + .07) / .14))
    target = {'Hips': .1, 'LeftUpLeg': .7 * side, 'RightUpLeg': .7 * (1 - side), 'LeftLeg': .2 * side, 'RightLeg': .2 * (1 - side)}
    merged = {name: value * (1 - amount) for name, value in current.items()}
    for name, value in target.items():
        merged[name] = merged.get(name, 0) + amount * value
    merged = dict(sorted(merged.items(), key=lambda item: item[1], reverse=True)[:4])
    total = sum(merged.values())
    for vg in groups:
        vg.remove([v.index])
    for name, value in merged.items():
        if value > .0001:
            groups[name].add([v.index], value / total, 'REPLACE')

bpy.ops.object.select_all(action='DESELECT')
for name in ['Armature', 'Adult_master_reference', 'Connected shoulder oilskin study']:
    bpy.data.objects[name].select_set(True)
bpy.context.view_layer.objects.active = arm
path = Path('art/lookdev/adult-oilskin/motion-hem-study.glb').resolve()
bpy.ops.export_scene.gltf(filepath=str(path), export_format='GLB', use_selection=True, export_animations=True)
bpy.ops.wm.save_as_mainfile(filepath=str(Path('art/lookdev/adult-oilskin/motion-hem-study.blend').resolve()))
print('EXPORTED', path)
