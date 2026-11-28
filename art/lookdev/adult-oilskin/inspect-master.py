import bpy
import json
from mathutils import Vector

master = "/Users/andrey/Documents/Codex/2026-11-27/lo-2/work/ara-benchmark.mcxYH7/source/benchmark/Saltmarsh_candidate_benchmark_only.glb"
coat = "/Users/andrey/Documents/Codex/2026-11-27/lo-2/work/saltmarsh/art/lookdev/adult-oilskin/upstream-trenchcoat.glb"

def snapshot(path):
    before = set(bpy.data.objects)
    result = bpy.ops.import_scene.gltf(filepath=path)
    if "FINISHED" not in result:
        raise RuntimeError(f"Failed to import {path}")
    imported = [o for o in bpy.data.objects if o not in before]
    bpy.context.view_layer.update()
    info = []
    for obj in imported:
        entry = {"name": obj.name, "type": obj.type, "location": list(obj.location), "rotation": list(obj.rotation_euler), "scale": list(obj.scale)}
        if obj.type == "MESH":
            points = [obj.matrix_world @ Vector(corner) for corner in obj.bound_box]
            entry.update(vertices=len(obj.data.vertices), faces=len(obj.data.polygons), groups=len(obj.vertex_groups), bounds=[[min(v[i] for v in points), max(v[i] for v in points)] for i in range(3)], materials=[m.name if m else None for m in obj.data.materials])
        if obj.type == "ARMATURE":
            entry["bones"] = [{"name": bone.name, "head": list(obj.matrix_world @ bone.head_local)} for bone in obj.data.bones]
        info.append(entry)
    print("OILSKIN_REPORT " + json.dumps({"path": path, "objects": info}))

snapshot(master)
snapshot(coat)
