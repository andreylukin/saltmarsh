"""New static draped oilskin mesh. Research only: no garment skinning or motion QA.
Run using coat-panoramic-mask-v2.blend as input; the original file is untouched.
"""
import bpy, math, bmesh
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
levels=[(.40,.270,.205),(.54,.265,.205),(.70,.255,.205),(.87,.235,.20),(1.02,.225,.19),(1.18,.225,.185),(1.30,.235,.185),(1.39,.235,.18),(1.43,.225,.165),(1.45,.205,.15),(1.475,.13,.11)]
steps=40
for z,rx,ry in levels:
    for j in range(steps+1):
        # Front opening at theta=-pi/2 and a softly curved back.
        t=-math.pi/2+.22+(2*math.pi-.44)*j/steps
        fold=.005*math.sin(7*t+z*3)*max(0,(1.05-z)/.65)
        verts.append(((rx+fold)*math.cos(t), .01+(ry+fold)*math.sin(t), z))
for i in range(len(levels)-1):
    for j in range(steps):
        if 5 <= i < 8 and (7 <= j < 14 or 27 <= j < 34): continue
        a=i*(steps+1)+j; b=a+steps+1; faces.append((a,a+1,b+1,b))
# Bridge each shoulder opening to its sleeve using one continuous mesh.
def sleeve(side, j0):
    centers=[Vector((side*.235,-.012,1.365)),Vector((side*.27,-.015,1.33)),Vector((side*.36,-.020,1.21)),Vector((side*.43,-.11,1.15)),Vector((side*.49,-.20,1.085))]
    radii=[(.095,.09),(.09,.085),(.078,.078),(.071,.072),(.065,.065)]
    n=20; base=len(verts)
    for i,c in enumerate(centers):
        axis=(centers[min(i+1,len(centers)-1)]-centers[max(i-1,0)]).normalized()
        u=axis.cross(Vector((0,1,0))).normalized(); w=axis.cross(u).normalized()
        for j in range(n):
            ang=2*math.pi*j/n
            q=c+u*(math.cos(ang)*radii[i][0])+w*(math.sin(ang)*radii[i][1]); verts.append(tuple(q))
    for i in range(len(centers)-1):
        for j in range(n):
            a=base+i*n+j; b=base+i*n+(j+1)%n; faces.append((a,b,b+n,a+n))
    # Ordered perimeter of the rectangular opening: 7+3+7+3 vertices.
    perimeter=[5*(steps+1)+j for j in range(j0,j0+7)]
    perimeter += [i*(steps+1)+(j0+7) for i in range(5,8)]
    perimeter += [8*(steps+1)+j for j in range(j0+7,j0,-1)]
    perimeter += [i*(steps+1)+j0 for i in range(8,5,-1)]
    assert len(perimeter)==20
    # Choose ring winding and rotation by shortest corresponding distances.
    best=min((sum((Vector(verts[perimeter[k]])-Vector(verts[base+(offset+direction*k)%n])).length_squared for k in range(n)), offset,direction) for direction in (-1,1) for offset in range(n))
    _,offset,direction=best
    for k in range(n):
        a=perimeter[k]; b=perimeter[(k+1)%n]; c=base+(offset+direction*(k+1))%n; d=base+(offset+direction*k)%n
        faces.append((a,b,c,d))
sleeve(1,7)
sleeve(-1,27)
mesh=bpy.data.meshes.new('Continuous oilskin panels and sleeves'); mesh.from_pydata(verts,[],faces); mesh.update()
bm=bmesh.new(); bm.from_mesh(mesh); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_edges], context='VERTS'); bm.to_mesh(mesh); bm.free(); mesh.update()
obj=bpy.data.objects.new('Connected shoulder oilskin study',mesh); bpy.context.collection.objects.link(obj); obj.data.materials.append(mat)
for polygon in mesh.polygons: polygon.use_smooth=True
# Transfer the benchmark weights to each separate garment mesh. This remains
# an experimental skinning pass; joints and cloth tails require visual QA.
for garment in (obj,):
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
for o in (body,arm,obj):o.select_set(True)
bpy.context.view_layer.objects.active=arm
out=Path('public/experimental/coat-shoulder-candidate.glb').resolve()
bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',use_selection=True,export_animations=True)
bpy.ops.wm.save_as_mainfile(filepath=str(Path('art/lookdev/adult-oilskin/shoulder-connected-study.blend').resolve()))
print('EXPORTED',out)
