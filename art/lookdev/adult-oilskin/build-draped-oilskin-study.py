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
levels=[(.40,.285,.22),(.54,.284,.22),(.70,.270,.22),(.87,.25,.22),(1.02,.235,.22),(1.18,.238,.22),(1.30,.245,.21),(1.39,.235,.18),(1.44,.190,.15)]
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
    radii=[(.08,.09),(.095,.10),(.092,.095),(.084,.086),(.078,.075)]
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
# Static only: panels and sleeves remain independent rather than claiming skinning.
for o in (body,arm,obj,left,right):o.select_set(True)
bpy.context.view_layer.objects.active=arm
out=Path('art/lookdev/adult-oilskin/draped-oilskin-static-study.glb').resolve()
bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',use_selection=True,export_animations=False)
print('EXPORTED',out)
