"""Draft, sew and drape a plain garment on the adult A-pose.

Run from the repo root:
blender -b art/lookdev/adult-oilskin/coat-panoramic-mask-v2.blend \
    --python-exit-code 1 -P art/lookdev/adult-oilskin/panel-drape-study.py

The stored cut is the hand-drafted, pre-positioned pattern used for the
simulation. The runtime shell uses the settled geometry and adult skin weights.
"""
import math
from collections import defaultdict
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

scene = bpy.context.scene
rig = bpy.data.objects["Armature"]
body = bpy.data.objects["Adult_master_reference"]
rig.data.pose_position = "REST"
scene.frame_set(1)
scene.render.fps = 24

points, faces, labels = [], [], []
coarse = [
    (.39, .278, .184, .35), (.48, .269, .178, .29),
    (.60, .249, .169, .24), (.71, .233, .159, .23),
    (.83, .218, .156, .24), (.94, .205, .150, .25),
    (1.05, .198, .143, .26), (1.15, .202, .142, .29),
    (1.24, .206, .148, .39), (1.31, .209, .145, .46),
    (1.398, .219, .143, .48), (1.441, .206, .133, .51),
    (1.475, .170, .109, .51), (1.488, .106, .085, .48),
    (1.504, .095, .078, .43), (1.530, .111, .087, .54),
]
steps = 40


def smooth(lo, hi, value):
    f = min(1, max(0, (value - lo) / (hi - lo)))
    return f * f * (3 - 2 * f)


def add(indices, panel):
    faces.append(tuple(indices))
    labels.append(panel)


for z, rx, ry, opening in coarse:
    for j in range(steps + 1):
        angle = -math.pi / 2 + opening + (2 * math.pi - 2 * opening) * j / steps
        tail = 1 - smooth(.43, .99, z)
        fold = tail * (.006 * math.cos(12 * angle + z * 6) + .003 * math.cos(17 * angle))
        # Flared open front and a subtly longer rear hem.
        hem_shape = .017 * max(0, -math.sin(angle)) * (1 - smooth(.39, .71, z))
        y = -.021 + (ry + fold) * math.sin(angle)
        points.append(((rx + fold) * math.cos(angle), y, z + hem_shape))

for i in range(len(coarse) - 1):
    for j in range(steps):
        if 7 <= i < 11 and (7 <= j < 13 or 27 <= j < 33):
            continue
        a = i * (steps + 1) + j
        panel = ("Front left", "Back left", "Back right", "Front right")[j // 10]
        if i >= 13:
            panel = "Stand collar"
        add((a, a + 1, a + steps + 2, a + steps + 1), panel)


def add_sleeve(side, start):
    perimeter = [7 * (steps + 1) + j for j in range(start, start + 6)]
    perimeter += [i * (steps + 1) + start + 6 for i in range(7, 11)]
    perimeter += [11 * (steps + 1) + j for j in range(start + 6, start, -1)]
    perimeter += [i * (steps + 1) + start for i in range(11, 7, -1)]
    n = len(perimeter)
    prefix = "Left" if side > 0 else "Right"
    shoulder, elbow, wrist = [rig.data.bones[prefix + bone].head_local.copy()
                             for bone in ("Arm", "ForeArm", "Hand")]
    centers = [shoulder.lerp(elbow, f) for f in (.13, .25, .40, .62, .84, 1)]
    centers += [elbow.lerp(wrist, f) for f in (.20, .42, .64, .84, .96)]
    radii = [.092, .089, .081, .075, .071, .067, .066, .064, .061, .060, .062]
    base = len(points)
    for i, center in enumerate(centers):
        direction = (centers[min(i + 1, len(centers)-1)] - centers[max(0, i-1)]).normalized()
        normal = direction.cross(Vector((0, 1, 0))).normalized()
        tangent = direction.cross(normal).normalized()
        for j in range(n):
            angle = math.tau * j / n
            radius = radii[i] + .002 * math.sin(angle * 4 + i * 2)
            coord = center + normal * (radius * math.cos(angle)) + tangent * (radius * math.sin(angle))
            points.append(tuple(coord))
    _, offset, winding = min(
        (sum((Vector(points[perimeter[k]]) - Vector(points[base + (o + d*k) % n])).length_squared for k in range(n)), o, d)
        for o in range(n) for d in (-1, 1)
    )
    ring = [base + (offset + winding*k) % n for k in range(n)]
    for j in range(n):
        k = (j + 1) % n
        add((perimeter[j], perimeter[k], ring[k], ring[j]), prefix + " sleeve")
    for i in range(len(centers)-1):
        for j in range(n):
            a = base + i*n + j
            b = base + i*n + (j+1) % n
            add((a, b, b+n, a+n), prefix + " sleeve")


add_sleeve(1, 7)
add_sleeve(-1, 27)

# Draft topology is laid around the A-pose before sewing. Duplicate shared
# edge vertices so Blender can close them with sewing springs. The rear vent
# intentionally has two free edges all the way to the hem.
draft_points, draft_faces, seams = [], [], []
lookup, partners, panel_vertices, logical = {}, defaultdict(list), defaultdict(list), []
for face, label in zip(faces, labels):
    dst = []
    for src in face:
        key = label, src
        if key not in lookup:
            x, y, z = points[src]
            rear_vent = src < len(coarse) * (steps + 1) and src % (steps + 1) == steps // 2 and z < .72
            vent_side = -1 if label == "Back right" else 1
            index = len(draft_points)
            lookup[key] = index
            panel_vertices[label].append(index)
            if rear_vent:
                x += vent_side * (.007 + .008 * (1 - smooth(.4, .73, z)))
            # The initial 2 mm separation makes the sewing springs finite.
            x += (1 if label.endswith(("left", "sleeve")) else -1) * .001
            draft_points.append((x, y, z))
            seam_key = (src, vent_side) if rear_vent else (src, 0)
            logical.append(seam_key)
            partners[seam_key].append(index)
        dst.append(lookup[key])
    draft_faces.append(dst)
for group in partners.values():
    seams.extend((group[0], other) for other in group[1:])

mesh = bpy.data.meshes.new("Editable coat panels")
mesh.from_pydata(draft_points, seams, draft_faces)
mesh.update()
draft = bpy.data.objects.new("Oilskin panel draft and sewing springs", mesh)
scene.collection.objects.link(draft)
for name, indices in panel_vertices.items():
    draft.vertex_groups.new(name=name).add(indices, 1.0, "REPLACE")

pins = draft.vertex_groups.new(name="Shoulders, neckline and arm fit")
for i, (_, _, z) in enumerate(draft_points):
    if z > .91:
        pins.add([i], smooth(.91, 1.10, z), "REPLACE")


def recalc(mesh_data):
    bm = bmesh.new()
    bm.from_mesh(mesh_data)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(mesh_data)
    bm.free()
    mesh_data.update()


recalc(mesh)
collision = body.modifiers.new("Temporary drape body collision", "COLLISION")
body.collision.thickness_outer = .005
cloth = draft.modifiers.new("Pin, sew and gravity settle", "CLOTH")
cloth.settings.vertex_group_mass = pins.name
cloth.settings.use_sewing_springs = True
cloth.settings.sewing_force_max = 18
cloth.settings.quality = 8
cloth.settings.mass = .26
cloth.settings.tension_stiffness = 26
cloth.settings.compression_stiffness = 22
cloth.settings.shear_stiffness = 14
cloth.settings.bending_stiffness = .3
cloth.collision_settings.distance_min = .006
cloth.collision_settings.use_self_collision = True
cloth.collision_settings.self_distance_min = .003
cloth.point_cache.frame_end = 28
for frame in range(1, 29):
    scene.frame_set(frame)
    evaluated = draft.evaluated_get(bpy.context.evaluated_depsgraph_get())
    evaluated.data.vertices[0].co

settled = [v.co.copy() for v in evaluated.data.vertices]
motions = [(p - Vector(q)).length for p, q in zip(settled, draft_points)]
print("DRAPE", len(settled), "verts; mean displacement", sum(motions) / len(motions),
      "max", max(motions), "seam max", max((settled[a]-settled[b]).length for a, b in seams), flush=True)
if not .002 < max(motions) < .35:
    raise RuntimeError("Drape did not settle within the expected displacement range")
body.modifiers.remove(collision)

# Weld matched sewn edges to one runtime surface after baking the evaluated
# cloth fit. Keep the rear vent open. Preserve separate draft groups in Blender.
combined = []
weld = {}
for key, group in partners.items():
    weld[key] = len(combined)
    combined.append(sum((settled[i] for i in group), Vector()) / len(group))
joined_faces = [tuple(weld[logical[i]] for i in face) for face in draft_faces]
# Maintain a narrow clearance above the benchmark shirt at the yoke.
body_tree = BVHTree.FromObject(body, bpy.context.evaluated_depsgraph_get())
body_inverse = body.matrix_world.inverted()
for v in combined:
    if v.z < 1.27 or not .080 < abs(v.x) < .275:
        continue
    local = body_inverse @ v
    hit, normal, _, _ = body_tree.find_nearest(local)
    if hit is None:
        continue
    signed = (local - hit).dot(normal)
    if signed < .014:
        lift = min(.045, .014 - signed)
        v += (body.matrix_world.to_3x3() @ normal) * lift

runtime_mesh = bpy.data.meshes.new("Settled sewn oilskin")
runtime_mesh.from_pydata(combined, [], joined_faces)
runtime_mesh.update()
recalc(runtime_mesh)
coat = bpy.data.objects.new("Panel-draped oilskin", runtime_mesh)
scene.collection.objects.link(coat)
clay = bpy.data.materials.new("Untextured cloth")
clay.diffuse_color = (.31, .32, .285, 1)
clay.use_nodes = True
shader = next(n for n in clay.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
shader.inputs["Base Color"].default_value = clay.diffuse_color
shader.inputs["Roughness"].default_value = .82
coat.data.materials.append(clay)
for face in coat.data.polygons:
    face.use_smooth = True

# The draft, sewn rest fit and runtime skin are intentionally distinct outputs.
# The short offline settle only establishes the rest silhouette.
for group in body.vertex_groups:
    coat.vertex_groups.new(name=group.name)
transfer = coat.modifiers.new("Adult body weight transfer", "DATA_TRANSFER")
transfer.object = body
transfer.use_vert_data = True
transfer.data_types_verts = {"VGROUP_WEIGHTS"}
transfer.vert_mapping = "POLYINTERP_NEAREST"
transfer.layers_vgroup_select_src = "ALL"
transfer.layers_vgroup_select_dst = "NAME"
bpy.ops.object.select_all(action="DESELECT")
coat.select_set(True)
bpy.context.view_layer.objects.active = coat
bpy.ops.object.modifier_apply(modifier=transfer.name)

for vertex in coat.data.vertices:
    x, _, z = vertex.co
    weights = {coat.vertex_groups[g.group].name: g.weight for g in vertex.groups}
    tail = 1 - smooth(.67, .99, z)
    if tail:
        left = smooth(-.085, .085, x)
        shin = .47 * (1 - smooth(.46, .77, z))
        weights = {name: value * (1-tail) for name, value in weights.items()}
        weights["Hips"] = weights.get("Hips", 0) + .10 * tail
        for side, ratio in (("Left", left), ("Right", 1-left)):
            for limb, part in (("UpLeg", 1-shin), ("Leg", shin)):
                key = side + limb
                weights[key] = weights.get(key, 0) + .90 * ratio * part * tail
    top = sorted(((n,w) for n,w in weights.items() if w > .0001), key=lambda x:x[1], reverse=True)[:4]
    if not top:
        top = [("Hips", 1)]
    total = sum(weight for _, weight in top)
    for index in [g.group for g in vertex.groups]:
        coat.vertex_groups[index].remove([vertex.index])
    for name, weight in top:
        coat.vertex_groups[name].add([vertex.index], weight / total, "REPLACE")

# Trim fully covered benchmark arm triangles from this preview copy,
# preserving the neckline, front torso and the cuffs' exposed wrists.
arms = {"LeftArm", "LeftForeArm", "RightArm", "RightForeArm"}
arm_groups = {g.index for g in body.vertex_groups if g.name in arms}
wrists = [rig.data.bones[side + "Hand"].head_local for side in ("Left", "Right")]
covered = set()
for vertex in body.data.vertices:
    point = body.matrix_world @ vertex.co
    arm = sum(g.weight for g in vertex.groups if g.group in arm_groups)
    under_sleeve = arm > .57 and abs(point.x) > .155
    under_yoke = abs(point.x) > .112 and abs(point.y + .022) < .085 and 1.34 < point.z < 1.490
    if (under_sleeve or under_yoke) and min((point-w).length for w in wrists) > .065:
        covered.add(vertex.index)
bm = bmesh.new()
bm.from_mesh(body.data)
bmesh.ops.delete(bm, geom=[
    face for face in bm.faces
    if body.data.materials[face.material_index].name in {"Skin", "Outfit"}
    and all(v.index in covered for v in face.verts)
], context="FACES")
bm.to_mesh(body.data)
bm.free()
body.data.update()

coat.parent = rig
coat.modifiers.new("Adult character armature", "ARMATURE").object = rig
# Stable geometry at playback. Keep the single-layer open mesh double-sided.
clay.use_backface_culling = False

# Export the same body and rig that the benchmark's native clips target.
for obj in list(scene.objects):
    if obj not in (body, rig, coat, draft):
        bpy.data.objects.remove(obj, do_unlink=True)
scene.frame_set(1)
draft.hide_set(True)
draft.hide_render = True
rig.data.pose_position = "POSE"
for action in list(bpy.data.actions):
    if action.name not in {"Idle", "Run"}:
        bpy.data.actions.remove(action)
for obj in scene.objects:
    obj.select_set(obj in (body, rig, coat))
bpy.context.view_layer.objects.active = rig
bpy.ops.export_scene.gltf(filepath=str(Path("public/experimental/panel-drape-study.glb").resolve()),
                          export_format="GLB", use_selection=True, export_animations=True,
                          export_image_format="WEBP")
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(Path("art/lookdev/adult-oilskin/panel-drape-study.blend").resolve()))
