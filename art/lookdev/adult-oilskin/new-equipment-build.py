"""Experimental equipment fitted to the adult benchmark. Original blend is untouched.

blender -b art/lookdev/adult-oilskin/coat-panoramic-mask-v2.blend --python art/lookdev/adult-oilskin/new-equipment-build.py
"""
import bpy, bmesh, math
from mathutils import Vector
from pathlib import Path

arm=bpy.data.objects['Armature']; arm.data.pose_position='REST'
body=bpy.data.objects['Adult_master_reference']
parts=[]
def material(name,color,roughness,metal=0):
    m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True
    p=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    p.inputs['Base Color'].default_value=(*color,1);p.inputs['Roughness'].default_value=roughness;p.inputs['Metallic'].default_value=metal
    return m
rubber=material('Boot rubber - dark salt worn',(.065,.073,.058),.77)
sole=material('Sole edge',(.033,.037,.03),.88)
canvas=material('Satchel canvas - faded khaki',(.19,.17,.115),.94)
leather=material('Webbing and leather',(.105,.078,.048),.91)
brass=material('Aged buckle',(.27,.21,.12),.52,.55)
thread=material('Stitching',(.32,.28,.19),.95)
def assign(o,name,mat):
    o.name=name; o.data.materials.append(mat); parts.append(o)
    return o
def weight(o,bone):
    group=o.vertex_groups.new(name=bone); group.add(list(range(len(o.data.vertices))),1,'REPLACE')
    mod=o.modifiers.new('Adult rig','ARMATURE');mod.object=arm
    o.parent=arm;o.matrix_parent_inverse=arm.matrix_world.inverted()
def rounded_box(name,location,scale,mat,bone,bevel=.012):
    bpy.ops.mesh.primitive_cube_add(size=1,location=location);o=bpy.context.object
    o.dimensions=scale;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    mod=o.modifiers.new('Soft corners','BEVEL');mod.width=min(bevel,min(scale)*.30);mod.segments=3
    bpy.context.view_layer.objects.active=o;bpy.ops.object.modifier_apply(modifier=mod.name)
    for p in o.data.polygons:p.use_smooth=True
    assign(o,name,mat);weight(o,bone);return o
def ellipsoid(name,loc,scale,mat,bone):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=12,location=loc);o=bpy.context.object
    o.scale=scale;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    for p in o.data.polygons:p.use_smooth=True
    assign(o,name,mat);weight(o,bone);return o
def shaft(side):
    # Tapered calf, with a subtle raised rim, follow the benchmark lower-leg bone.
    n=24; rings=[(.09,.080,.098),(.17,.082,.098),(.25,.084,.099),(.35,.089,.104),(.40,.090,.106),(.405,.093,.109),(.414,.093,.109)]
    vs=[];fs=[]
    for z,rx,ry in rings:
        x=side*(.19-(z-.074)*.09);y=-.012-(z-.074)*.035
        for j in range(n):
            t=2*math.pi*j/n;vs.append((x+rx*math.cos(t),y+ry*math.sin(t),z))
    for i in range(len(rings)-1):
        for j in range(n):a=i*n+j;b=i*n+(j+1)%n;fs.append((a,b,b+n,a+n))
    mesh=bpy.data.meshes.new('Boot shaft mesh');mesh.from_pydata(vs,[],fs);mesh.update()
    o=bpy.data.objects.new(('Left' if side>0 else 'Right')+' boot shaft',mesh);bpy.context.collection.objects.link(o)
    for p in mesh.polygons:p.use_smooth=True
    assign(o,o.name,rubber);weight(o,('Left' if side>0 else 'Right')+'Leg')
    return o
for side in [-1,1]:
    side_name='Left' if side>0 else 'Right'; bone=side_name+'Foot'
    shaft(side)
    # Low boot foot and sole, oriented to the model's forward (-Y) direction.
    ellipsoid(side_name+' boot vamp',(side*.19,-.095,.059),(.075,.145,.045),rubber,bone)
    rounded_box(side_name+' sole',(side*.19,-.095,.021),(.148,.283,.027),sole,bone,.018)
    rounded_box(side_name+' heel',(side*.19,.004,.012),(.13,.085,.023),sole,bone,.008)
# Canvas satchel sits at left hip outside a loose coat. Rounded edges and a flap add depth.
bag=rounded_box('Canvas satchel body',(-.29,.015,.79),(.25,.115,.225),canvas,'Hips',.023)
flap=rounded_box('Satchel folded flap',(-.29,-.052,.866),(.257,.022,.088),canvas,'Hips',.008)
for x in [-.365,-.215]:
    rounded_box('Satchel closing tab',(x,-.065,.827),(.023,.012,.085),leather,'Hips',.004)
    rounded_box('Satchel buckle',(x,-.073,.813),(.031,.006,.027),brass,'Hips',.003)
# Sewn webbing: strips are positioned front and back, from the opposite shoulder to bag.
def ribbon(name, points, width):
    vs=[];fs=[]
    for p in points: vs.extend([(p[0]-width/2,p[1],p[2]),(p[0]+width/2,p[1],p[2])])
    for i in range(len(points)-1):a=i*2;fs.append((a,a+1,a+3,a+2))
    m=bpy.data.meshes.new(name);m.from_pydata(vs,[],fs);m.update();o=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(o)
    assign(o,name,leather);o.data.materials[0].use_backface_culling=False
    # Gradually blend hips and upper spine so the strap can follow the torso.
    hips=o.vertex_groups.new(name='Hips');spine=o.vertex_groups.new(name='Spine2')
    for i,v in enumerate(m.vertices):
        t=max(0,min(1,(v.co.z-.83)/.48));hips.add([i],1-t,'REPLACE');spine.add([i],t,'REPLACE')
    mod=o.modifiers.new('Adult rig','ARMATURE');mod.object=arm;o.parent=arm;o.matrix_parent_inverse=arm.matrix_world.inverted()
    return o
ribbon('Satchel front strap',[(-.29,-.052,.87),(-.20,-.18,1.00),(-.07,-.20,1.14),(.08,-.17,1.28),(.19,-.08,1.40)],.037)
ribbon('Satchel back strap',[(-.29,.06,.87),(-.20,.15,1.03),(-.06,.17,1.18),(.08,.14,1.30),(.19,-.08,1.40)],.037)
# Merge any coincident bevel vertices and unwrap the generated meshes for later texturing.
for o in parts:
    bm=bmesh.new();bm.from_mesh(o.data)
    bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-6)
    bm.to_mesh(o.data);bm.free();o.data.update()
    bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
    bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project();bpy.ops.object.mode_set(mode='OBJECT')
# Export standalone rigged props and a full benchmark comparison, without modifying master.
root=Path('art/lookdev/adult-oilskin')
for obj in bpy.context.selected_objects:obj.select_set(False)
for o in parts+[arm]:o.select_set(True)
bpy.context.view_layer.objects.active=arm
bpy.ops.export_scene.gltf(filepath=str((root/'new-equipment.glb').resolve()),export_format='GLB',use_selection=True,export_animations=True)
body.select_set(True)
bpy.ops.export_scene.gltf(filepath=str((root/'new-equipment-with-adult.glb').resolve()),export_format='GLB',use_selection=True,export_animations=True)
bpy.ops.wm.save_as_mainfile(filepath=str((root/'new-equipment.blend').resolve()),copy=True)
print('PARTS',[(o.name,len(o.data.vertices),len(o.data.polygons)) for o in parts])
