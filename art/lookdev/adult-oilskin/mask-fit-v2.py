"""Experimental full-face respirator fitting study on a separate adult copy."""
import bpy
from math import pi, cos, sin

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
strap = material("Mask straps", (0.055, 0.048, 0.037), 0.9)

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
bpy.ops.mesh.primitive_torus_add(major_segments=40, minor_segments=8, location=(0, -0.166, 1.624), rotation=(pi / 2, 0, 0), major_radius=0.063, minor_radius=0.005)
bpy.context.object.scale = (1.2, 0.68, 1)
finish("Visor frame", rubber)
bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=0.032, depth=0.045, location=(0.064, -0.158, 1.558), rotation=(pi / 2, 0, 0))
finish("Mask filter blockout", metal)
bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=0.027, depth=0.004, location=(0.064, -0.183, 1.558), rotation=(pi / 2, 0, 0))
finish("Filter end cap", rubber)

# A continuous band wraps around the head; keep the original rig untouched.
curve = bpy.data.curves.new("Mask strap curve", "CURVE")
curve.dimensions = "3D"
curve.bevel_depth = 0.004
curve.bevel_resolution = 2
spline = curve.splines.new("POLY")
spline.points.add(47)
for i, point in enumerate(spline.points):
    angle = 2 * pi * i / 48
    point.co = (0.083 * cos(angle), -0.050 + 0.095 * sin(angle), 1.625, 1)
spline.use_cyclic_u = True
obj = bpy.data.objects.new("Head strap", curve)
bpy.context.collection.objects.link(obj)
bpy.context.view_layer.objects.active = obj
obj.select_set(True)
bpy.ops.object.convert(target="MESH")
finish("Head strap", strap)

bpy.ops.wm.save_as_mainfile(filepath=bpy.path.abspath("//coat-mask-fit-v2.blend"))
