"""Add a provisional oilskin coat to the CC0 test rig, without modifying its source."""
import bpy
import bmesh
import math
import sys

out = sys.argv[sys.argv.index("--") + 1]
body = bpy.data.objects["char1"]
rig = bpy.data.objects["Armature"]

# Open-front coat shell in metres, in Blender's Z-up space. Source body is 1.81 m tall.
rings = [(1.43, .24, .18), (1.34, .25, .205), (1.20, .24, .215),
         (1.04, .22, .21), (.90, .225, .20), (.75, .24, .19), (.60, .25, .18)]
steps = 40
vertices = []
for z, rx, ry in rings:
    for i in range(steps + 1):
        angle = .26 + (math.tau - .52) * i / steps
        vertices.append((rx * math.sin(angle), .035 - ry * math.cos(angle), z))
faces = []
for ring in range(len(rings) - 1):
    for i in range(steps):
        # Leave armholes through the upper two strips instead of wrapping across sleeves.
        angle = .26 + (math.tau - .52) * (i + .5) / steps
        if ring < 2 and (abs(angle - math.pi / 2) < .44 or abs(angle - 3 * math.pi / 2) < .44):
            continue
        a = ring * (steps + 1) + i
        faces.append((a, a + 1, a + steps + 2, a + steps + 1))
mesh = bpy.data.meshes.new("OilskinCoatMesh")
mesh.from_pydata(vertices, [], faces); mesh.update()
bm = bmesh.new(); bm.from_mesh(mesh)
bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
uv = bm.loops.layers.uv.new("UVMap")
for face in bm.faces:
    for loop in face.loops:
        x, y, z = loop.vert.co
        angle = (math.atan2(x / .25, -(y - .035) / .20) + math.tau) % math.tau
        loop[uv].uv = (angle / math.tau, (z - .6) / .83)
bm.to_mesh(mesh); bm.free(); mesh.update()
coat = bpy.data.objects.new("OilskinCoat", mesh)
bpy.context.collection.objects.link(coat)
for polygon in mesh.polygons: polygon.use_smooth = True
material = bpy.data.materials.new("Oilskin")
material.diffuse_color = (.075, .12, .105, 1)
bsdf = next(node for node in material.node_tree.nodes if node.type == "BSDF_PRINCIPLED")
bsdf.inputs["Base Color"].default_value = (.075, .12, .105, 1)
bsdf.inputs["Roughness"].default_value = .78
coat.data.materials.append(material)

# Blend down the spine; avoid leg weights pulling the continuous coat into a bulb.
groups = {name: coat.vertex_groups.new(name=name) for name in ("Hips", "Spine02", "Spine01", "Spine")}
levels = [(.90, "Hips"), (1.10, "Spine02"), (1.25, "Spine01"), (1.42, "Spine")]
for vertex in mesh.vertices:
    z = vertex.co.z
    if z <= levels[0][0]: groups["Hips"].add([vertex.index], 1, "REPLACE"); continue
    if z >= levels[-1][0]: groups["Spine"].add([vertex.index], 1, "REPLACE"); continue
    for (low, a), (high, b) in zip(levels, levels[1:]):
        if low <= z <= high:
            t = (z - low) / (high - low)
            if t < 1: groups[a].add([vertex.index], 1 - t, "REPLACE")
            if t > 0: groups[b].add([vertex.index], t, "REPLACE")
            break
armature = coat.modifiers.new("Armature", "ARMATURE"); armature.object = rig
solidify = coat.modifiers.new("Hem thickness", "SOLIDIFY"); solidify.thickness = .004
coat.parent = rig
coat.matrix_parent_inverse = rig.matrix_world.inverted()
bpy.ops.wm.save_as_mainfile(filepath=out)
