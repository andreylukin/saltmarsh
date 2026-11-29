"""Export the fitted-coat/mask study without Blender's review set.

Run with coat-panoramic-mask-v2.blend open in a background Blender process.
This is an experimental comparison asset, not an approved gameplay character.
"""
from pathlib import Path
import bpy

names = ["Adult_master_reference", "Armature", "Oilskin_candidate_v5",
         "Full-face respirator with panoramic visor"]
names.extend(f"Panoramic mask {i:02d}" for i in range(1, 7))
missing = [name for name in names if name not in bpy.data.objects]
if missing:
    raise RuntimeError(f"Missing expected study objects: {missing}")
bpy.ops.object.select_all(action="DESELECT")
for name in names:
    bpy.data.objects[name].select_set(True)
bpy.context.view_layer.objects.active = bpy.data.objects["Armature"]
output = Path("public/experimental/coastal-repairer-study.glb").resolve()
result = bpy.ops.export_scene.gltf(filepath=str(output), export_format="GLB", use_selection=True)
if "FINISHED" not in result:
    raise RuntimeError(f"Export failed: {result}")
print(f"Exported {output}")
