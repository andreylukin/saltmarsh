"""Fit Elvaerwyn's CC BY 4.0 trench to the selected adult benchmark.

From the project root:
blender -b art/lookdev/adult-oilskin/coat-panoramic-mask-v2.blend --python-exit-code 1 -P art/lookdev/adult-oilskin/fit-elvs-oilskin.py
"""
from pathlib import Path
import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector

rig = bpy.data.objects["Armature"]
body = bpy.data.objects["Adult_master_reference"]
rig.data.pose_position = "REST"
bpy.ops.import_scene.gltf(filepath=str(Path("public/experimental/coat-compare/elvs-trench-coat.glb").resolve()))
coat = next(ob for ob in bpy.context.selected_objects if ob.type == "MESH")
coat.name = "Elvs_weathered_oilskin"
coat.data.transform(coat.matrix_world)
coat.matrix_world = Matrix.Identity(4)
coordinates = [v.co.copy() for v in coat.data.vertices]


def smooth(lo, hi, value):
    t = min(1.0, max(0.0, (value - lo) / (hi - lo)))
    return t * t * (3.0 - 2.0 * t)


# The source uses horizontal arms. Fit each sleeve along the benchmark's
# segmented shoulder–elbow–wrist path and merge the fit through the armhole.
for vertex, source in zip(coat.data.vertices, coordinates):
    x, y, z = source
    side = 1 if x >= 0 else -1
    names = "Left" if side > 0 else "Right"
    shoulder, elbow, wrist = [
        rig.data.bones[names + name].head_local.copy()
        for name in ("Arm", "ForeArm", "Hand")
    ]
    depth = 1.03 + .11 * smooth(.02, .43, z)
    torso = Vector((x * .99, (y - .075) * depth, .94 + .84 * z))
    along = abs(x)
    if along < .475:
        start, end, lo, hi = shoulder, elbow, .215, .475
    else:
        start, end, lo, hi = elbow, wrist, .475, .745
    t = (along - lo) / (hi - lo)
    axis = (end - start).normalized()
    rotation = Vector((side, 0, 0)).rotation_difference(axis)
    cuff_ease = 1.17 if along < .53 else 1.12
    offset = rotation @ Vector((0, (y - .047) * cuff_ease, (z - .595) * cuff_ease))
    sleeve = start.lerp(end, t) + offset
    sleeve_blend = smooth(.15, .34, along) * smooth(.34, .50, z)
    vertex.co = torso.lerp(sleeve, sleeve_blend)
coat.data.update()

for group in body.vertex_groups:
    if group.name in rig.data.bones:
        coat.vertex_groups.new(name=group.name)
transfer = coat.modifiers.new("Interpolate benchmark skin", "DATA_TRANSFER")
transfer.object = body
transfer.use_vert_data = True
transfer.data_types_verts = {"VGROUP_WEIGHTS"}
transfer.vert_mapping = "POLYINTERP_NEAREST"
transfer.layers_vgroup_select_src = "ALL"
transfer.layers_vgroup_select_dst = "NAME"
bpy.context.view_layer.objects.active = coat
bpy.ops.object.modifier_apply(modifier=transfer.name)

for vertex, source in zip(coat.data.vertices, coordinates):
    weights = {coat.vertex_groups[g.group].name: g.weight for g in vertex.groups}
    z = vertex.co.z
    if z < .93:
        # Keep side panels riding with the legs while allowing the lower fabric
        # to trail. The middle of the back shares both sides continuously.
        hem = 1 - smooth(.68, .93, z)
        lateral = smooth(-.12, .12, source.x)
        knees = .48 * (1 - smooth(.47, .76, z))
        for name in weights:
            weights[name] *= 1 - hem
        weights["Hips"] = weights.get("Hips", 0) + hem * .12
        for side, blend in (("Left", lateral), ("Right", 1 - lateral)):
            for bone, part in (("UpLeg", 1 - knees), ("Leg", knees)):
                key = side + bone
                weights[key] = weights.get(key, 0) + hem * .88 * blend * part
    if source.z > .5 and abs(source.x) > .34:
        side = "Left" if source.x > 0 else "Right"
        arm = smooth(.40, .56, abs(source.x))
        strength = smooth(.34, .48, abs(source.x))
        weights = {name: weight * (1 - strength) for name, weight in weights.items()}
        for bone, part in (("Arm", 1 - arm), ("ForeArm", arm)):
            key = side + bone
            weights[key] = weights.get(key, 0) + strength * part
    best = sorted(((name, weight) for name, weight in weights.items() if weight > .0001),
                  key=lambda pair: pair[1], reverse=True)[:4] or [("Hips", 1)]
    total = sum(weight for _, weight in best)
    for index in [entry.group for entry in vertex.groups]:
        coat.vertex_groups[index].remove([vertex.index])
    for name, weight in best:
        coat.vertex_groups[name].add([vertex.index], weight / total, "REPLACE")

# Remove fully covered sleeve triangles on the exported character copy.
# Keep the wrists and palms so the sleeve openings still have skin behind them.
arm_names = {"LeftArm", "LeftForeArm", "RightArm", "RightForeArm"}
arm_groups = {group.index for group in body.vertex_groups if group.name in arm_names}
wrists = [rig.data.bones[name + "Hand"].head_local for name in ("Left", "Right")]
covered = set()
for vertex in body.data.vertices:
    point = body.matrix_world @ vertex.co
    arm_weight = sum(group.weight for group in vertex.groups if group.group in arm_groups)
    if arm_weight > .8 and min((point - wrist).length for wrist in wrists) > .065:
        covered.add(vertex.index)
mesh = bmesh.new()
mesh.from_mesh(body.data)
bmesh.ops.delete(mesh, geom=[
    face for face in mesh.faces
    if body.data.materials[face.material_index].name in {"Skin", "Outfit"}
    and all(vertex.index in covered for vertex in face.verts)
], context="FACES")
mesh.to_mesh(body.data)
mesh.free()
body.data.update()

coat.parent = rig
skin = coat.modifiers.new("Adult character skin", "ARMATURE")
skin.object = rig

# Retain the artist's UVs and tonal details. Remap the brown fabric toward
# deep olive and vary the wax finish with the same mottled wear in roughness.
material = coat.data.materials[0]
material.name = "Weathered olive oilskin"
shader = next(node for node in material.node_tree.nodes if node.type == "BSDF_PRINCIPLED")
color = shader.inputs["Base Color"].links[0].from_node
original = color.image
width, height = original.size
pixels = np.empty(width * height * 4, dtype=np.float32)
original.pixels.foreach_get(pixels)
pixels = pixels.reshape((height, width, 4))
luma = pixels[:, :, :3] @ np.array([.25, .63, .12], dtype=np.float32)
lo, hi = np.percentile(luma, [8, 94])
detail = np.clip((luma - lo) / max(.01, hi - lo), 0, 1)
u, v = np.meshgrid(np.arange(width) / width, np.arange(height) / height)
wear = np.clip(.51 * detail + .22 * np.sin(73 * u + 12 * np.sin(14 * v)) * np.cos(62 * v + 5 * u)
               + .10 * np.sin(477 * u + 344 * v), 0, 1)
rgb = np.array([.134, .150, .092]) + detail[:, :, None] * np.array([.110, .116, .064])
rgb += wear[:, :, None] * np.array([.105, .090, .061])


def make_image(name, channels, space):
    image = bpy.data.images.new(name, width, height, alpha=False)
    image.colorspace_settings.name = space
    rgba = np.ones((height, width, 4), dtype=np.float32)
    rgba[:, :, :3] = channels
    image.pixels.foreach_set(rgba.ravel())
    image.update()
    image.pack()
    return image


color.image = make_image("Olive oilskin color", rgb, "sRGB")
roughness = material.node_tree.nodes.new("ShaderNodeTexImage")
roughness.image = make_image("Oilskin wax wear", (.43 + .40 * wear)[:, :, None], "Non-Color")
material.node_tree.links.new(roughness.outputs["Color"], shader.inputs["Roughness"])
shader.inputs["Metallic"].default_value = 0
material.use_backface_culling = False

# Export only the adult and fitted garment. Mask and equipment are reviewed
# with the same animation separately in the Three.js study.
rig.data.pose_position = "POSE"
for obj in bpy.context.scene.objects:
    obj.select_set(obj in (body, rig, coat) and not obj.hide_get())
bpy.context.view_layer.objects.active = rig
for action in list(bpy.data.actions):
    if action.name not in {"Idle", "Run"}:
        bpy.data.actions.remove(action)
out = Path("public/experimental/elvs-oilskin-rig.glb").resolve()
bpy.ops.export_scene.gltf(filepath=str(out), export_format="GLB", use_selection=True,
                         export_animations=True, export_image_format="WEBP")
# Keep the editable file with only the objects shown in this study.
for obj in list(bpy.context.scene.objects):
    if obj not in (body, rig, coat):
        bpy.data.objects.remove(obj, do_unlink=True)
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(Path("art/lookdev/adult-oilskin/elvs-oilskin-rig.blend").resolve()))
