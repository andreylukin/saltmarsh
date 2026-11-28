import bpy
import json
import sys

source, destination = sys.argv[sys.argv.index("--") + 1:]
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=source)
for obj in bpy.data.objects:
    print("OBJECT", obj.name, obj.type, "dimensions", tuple(round(x, 4) for x in obj.dimensions))
    if obj.type == "ARMATURE":
        print("BONES", len(obj.data.bones), [bone.name for bone in obj.data.bones])
print("ACTIONS", [action.name for action in bpy.data.actions])
bpy.ops.wm.save_as_mainfile(filepath=destination)
