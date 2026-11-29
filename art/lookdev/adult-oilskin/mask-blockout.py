"""Non-production mask blockout on a copy of the adult oilskin benchmark."""
import bpy
from math import pi

rig = bpy.data.objects["Armature"]
if "Head" not in rig.data.bones:
    raise RuntimeError("Expected adult benchmark head bone")

def material(name, color, roughness):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1)
    mat.use_nodes = True
    bsdf = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Base Color"].default_value = (*color, 1)
    bsdf.inputs["Roughness"].default_value = roughness
    return mat

rubber = material("Mask rubber blockout", (0.045, 0.052, 0.045), 0.8)
visor = material("Visor blockout", (0.12, 0.15, 0.15), 0.28)
metal = material("Filter blockout", (0.16, 0.16, 0.12), 0.7)

def finish(name, mat):
    obj = bpy.context.object
    obj.name = name
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(mat)
    for face in obj.data.polygons:
        face.use_smooth = True
    world = obj.matrix_world.copy()
    obj.parent = rig
    obj.parent_type = "BONE"
    obj.parent_bone = "Head"
    obj.matrix_world = world
    return obj

# Approximate rest-pose placements in metres; fit is subject to visual review.
bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, location=(0, -0.116, 1.591))
bpy.context.object.scale = (0.091, 0.052, 0.105)
finish("Mask shell blockout", rubber)
bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, location=(0, -0.162, 1.624))
bpy.context.object.scale = (0.075, 0.012, 0.041)
finish("Mask visor blockout", visor)
bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=0.032, depth=0.045, location=(0.064, -0.158, 1.558), rotation=(pi / 2, 0, 0))
finish("Mask filter blockout", metal)

bpy.ops.wm.save_as_mainfile(filepath=bpy.path.abspath("//coat-mask-blockout.blend"))
