"""New static draped oilskin mesh. Research only: no garment skinning or motion QA.
Run using coat-panoramic-mask-v2.blend as input; the original file is untouched.
"""
import bpy, math
from pathlib import Path
from mathutils import Vector
bpy.ops.object.select_all(action='DESELECT')
arm = bpy.data.objects['Armature']
arm.data.pose_position = 'REST'
body = bpy.data.objects['Adult_master_reference']
mat=bpy.data.materials.new('Oilskin - weathered olive study'); mat.diffuse_color=(.115,.142,.09,1); mat.use_nodes=True
p=mat.node_tree.nodes.get('Principled BSDF'); p.inputs['Base Color'].default_value=(.115,.142,.09,1); p.inputs['Roughness'].default_value=.76
mat.use_nodes=True; mat.surface_render_method='DITHERED'; mat.use_backface_culling=False
# Shape each open coat panel with a continuous surface from shoulder to hem.
# Front is negative Y; the gap remains open like the selected concept.
verts=[]; faces=[]
levels=[(.40,.285,.22),(.54,.284,.22),(.70,.270,.22),(.87,.25,.22),(1.02,.235,.22),(1.18,.238,.22),(1.30,.245,.21),(1.39,.245,.18),(1.44,.235,.16),(1.47,.205,.14)]
steps=40
for z,rx,ry in levels:
    for j in range(steps+1):
        # Front opening at theta=-pi/2 and a softly curved back.
        t=-math.pi/2+.22+(2*math.pi-.44)*j/steps
        fold=.005*math.sin(7*t+z*3)*max(0,(1.05-z)/.65)
        verts.append(((rx+fold)*math.cos(t), .01+(ry+fold)*math.sin(t), z))
for i in range(len(levels)-1):
    for j in range(steps):
        a=i*(steps+1)+j; b=a+steps+1; faces.append((a,a+1,b+1,b))
mesh=bpy.data.meshes.new('Hand built draped coat panels'); mesh.from_pydata(verts,[],faces); mesh.update()
obj=bpy.data.objects.new('Draped oilskin - static panels',mesh); bpy.context.collection.objects.link(obj); obj.data.materials.append(mat)
for p in mesh.polygons:p.use_smooth=True
# Sleeves follow measured adult rest-pose joints, using elliptical section
# lofts instead of a single cylinder. Their edges overlap the torso.
def sleeve(side):
    centers=[Vector((side*.18,-.012,1.39)),Vector((side*.25,-.015,1.32)),Vector((side*.36,-.020,1.21)),Vector((side*.43,-.11,1.15)),Vector((side*.49,-.20,1.085))]
    radii=[(.115,.105),(.108,.105),(.092,.095),(.084,.086),(.078,.075)]
    vs=[]; fs=[]; n=20
    for i,c in enumerate(centers):
        axis=(centers[min(i+1,len(centers)-1)]-centers[max(i-1,0)]).normalized()
        u=axis.cross(Vector((0,1,0))).normalized(); w=axis.cross(u).normalized()
        for j in range(n):
            a=2*math.pi*j/n; q=c+u*(math.cos(a)*radii[i][0])+w*(math.sin(a)*radii[i][1]);vs.append(q)
    for i in range(len(centers)-1):
        for j in range(n):a=i*n+j;b=i*n+(j+1)%n;fs.append((a,b,b+n,a+n))
    m=bpy.data.meshes.new('Sleeve loft');m.from_pydata(vs,[],fs);m.update();o=bpy.data.objects.new('Draped oilskin - sleeve',m);bpy.context.collection.objects.link(o);o.data.materials.append(mat)
    for p in m.polygons:p.use_smooth=True
    return o
left=sleeve(1);right=sleeve(-1)
# Transfer the benchmark weights to each separate garment mesh. This remains
# an experimental skinning pass; joints and cloth tails require visual QA.
for garment in (obj, left, right):
    for vg in body.vertex_groups:
        garment.vertex_groups.new(name=vg.name)
    transfer = garment.modifiers.new("Transfer body weights", 'DATA_TRANSFER')
    transfer.object = body
    transfer.use_vert_data = True
    transfer.data_types_verts = {'VGROUP_WEIGHTS'}
    transfer.vert_mapping = 'POLYINTERP_NEAREST'
    transfer.layers_vgroup_select_src = 'ALL'
    transfer.layers_vgroup_select_dst = 'NAME'
    bpy.ops.object.select_all(action='DESELECT')
    garment.select_set(True)
    bpy.context.view_layer.objects.active = garment
    bpy.ops.object.modifier_apply(modifier=transfer.name)
    bpy.ops.object.vertex_group_limit_total(group_select_mode='ALL', limit=4)
    bpy.ops.object.vertex_group_normalize_all(group_select_mode='ALL', lock_active=False)
    # UVs are necessary for eventual baked cloth textures.
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(island_margin=0.02)
    bpy.ops.object.mode_set(mode='OBJECT')
    mod = garment.modifiers.new("Adult skeleton", 'ARMATURE')
    mod.object = arm
    garment.parent = arm
# Restore animation evaluation after weight transfer.
arm.data.pose_position = 'POSE'
# Preserve evaluated geometry and send the garment with the source skeleton.
bpy.ops.object.select_all(action='DESELECT')
for o in (body,arm,obj,left,right):o.select_set(True)
bpy.context.view_layer.objects.active=arm
out=Path('art/lookdev/adult-oilskin/new-coat-rig-study.glb').resolve()
bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',use_selection=True,export_animations=True)
bpy.ops.wm.save_as_mainfile(filepath=str(Path('art/lookdev/adult-oilskin/new-coat-rig-study.blend').resolve()))
print('EXPORTED',out)
