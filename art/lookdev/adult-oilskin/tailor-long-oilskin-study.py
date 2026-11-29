"""Reference-led garment fitting experiment, not a motion-approved character.
Run with coat-panoramic-mask-v2.blend loaded. Creates a separate study GLB.
The donor's weighted topology remains provisional; coat-tail dynamics are absent.
"""
from pathlib import Path
import bpy

coat = bpy.data.objects['Oilskin_candidate_v5']
coat.name = 'Long_oilskin_study'
# The existing weighted garment is only a donor topology: lengthen the lower
# panels progressively and remove exaggerated width at the waist and hip.
for v in coat.data.vertices:
    x, y, z = v.co
    if z < 1.03:
        t = min(1.0, max(0.0, (1.03 - z) / .38))
        v.co.z -= .24 * t * t
        v.co.x *= 1.0 - .055 * t
    # Shallow the torso; leave weighted arms alone so they retain clearance.
    if abs(x) < .23 and z > .94:
        v.co.y *= .92
coat.data.update()
# Replace the padded-looking donor material with a restrained waxed-canvas
# approximation; preserve its existing fabric image as color variation.
mat = coat.active_material.copy()
coat.data.materials.clear(); coat.data.materials.append(mat)
mat.name = 'Weathered olive oilskin study'
bsdf = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
bsdf.inputs['Roughness'].default_value = .76
for link in list(mat.node_tree.links):
    if link.to_node == bsdf and link.to_socket.name == 'Normal':
        mat.node_tree.links.remove(link)
# Exclude mask and studio props. Only the body, rig and garment are exported.
bpy.ops.object.select_all(action='DESELECT')
for name in ['Adult_master_reference', 'Armature', 'Long_oilskin_study']:
    bpy.data.objects[name].select_set(True)
bpy.context.view_layer.objects.active = bpy.data.objects['Armature']
output = Path('art/lookdev/adult-oilskin/long-oilskin-donor-study.glb').resolve()
bpy.ops.export_scene.gltf(filepath=str(output), export_format='GLB', use_selection=True)
print('EXPORTED', output)
