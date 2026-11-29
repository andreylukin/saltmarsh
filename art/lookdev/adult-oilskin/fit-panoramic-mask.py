"""Fit a CC0 full-face respirator to a copy of the adult benchmark for review."""
import bpy
import json
from pathlib import Path
from mathutils import Matrix

out = Path('art/lookdev/adult-oilskin/coat-panoramic-mask-v2.blend')
if out.exists():
    raise RuntimeError('Refusing to overwrite the existing mask study')
rig = bpy.data.objects['Armature']
assert 'Head' in rig.data.bones
before = set(bpy.data.objects)
result = bpy.ops.import_scene.gltf(filepath=str(Path('art/lookdev/adult-oilskin/source-panoramic-respirator.glb').resolve()))
if 'FINISHED' not in result:
    raise RuntimeError('Could not import respirator')
bpy.context.view_layer.update()
parts = [o for o in bpy.data.objects if o not in before and o.type == 'MESH']
if len(parts) != 6:
    raise RuntimeError(f'Unexpected mask part count: {len(parts)}')
for index, obj in enumerate(parts):
    obj.name = f'Panoramic mask {index + 1:02d}'
    world = Matrix.Translation((0.0, -0.105, 1.51)) @ obj.matrix_world
    obj.parent = rig
    obj.parent_type = 'BONE'
    obj.parent_bone = 'Head'
    obj.matrix_world = world
    for material in obj.data.materials:
        if material and 'magenta' in material.name.lower():
            mat = material.copy()
            mat.name = 'Filter canister olive prototype'
            mat.diffuse_color = (0.18, 0.19, 0.13, 1)
            shader = next((n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
            if shader:
                shader.inputs['Base Color'].default_value = (0.18, 0.19, 0.13, 1)
            for i, old in enumerate(obj.data.materials):
                if old == material:
                    obj.data.materials[i] = mat
bpy.ops.wm.save_as_mainfile(filepath=str(out.resolve()))
print('@@JSON@@' + json.dumps({'output': str(out), 'parts': [o.name for o in parts]}))
