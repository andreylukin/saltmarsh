"""Make a separate, static twin-lens respirator fitting study. Not a final rigged mask."""
import bpy, math
from mathutils import Vector
from pathlib import Path

output = Path('public/experimental/twin-lens-mask-study.glb').resolve()

def mat(name, color, roughness, metal=0):
    m=bpy.data.materials.new(name); m.diffuse_color=(*color,1); m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF'); p.inputs['Base Color'].default_value=(*color,1); p.inputs['Roughness'].default_value=roughness; p.inputs['Metallic'].default_value=metal
    return m
rubber=mat('Aged charcoal rubber',(.025,.031,.029),.8)
edge=mat('Worn lens rims',(.075,.08,.069),.54,.18)
glass=mat('Dark smoked glass',(.075,.115,.12),.22,.12)
filtermat=mat('Olive filter body',(.115,.123,.09),.65,.32)
strapmat=mat('Canvas webbing',(.075,.068,.051),.92)
metal=mat('Weathered fasteners',(.23,.21,.15),.53,.65)
parts=[]
def finish(name, material):
    obj=bpy.context.object; obj.name=name; obj.data.materials.append(material)
    for face in obj.data.polygons: face.use_smooth=True
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); parts.append(obj); return obj

def ellipsoid(name, center, scale, material):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=40, ring_count=24, location=center)
    bpy.context.object.scale=scale; return finish(name,material)
def cylinder(name, center, radius, depth, material):
    bpy.ops.mesh.primitive_cylinder_add(vertices=48,radius=radius,depth=depth,location=center,rotation=(math.pi/2,0,0)); ob=finish(name,material)
    bevel=ob.modifiers.new('Soft machined edges','BEVEL'); bevel.width=.0018; bevel.segments=2
    ob.modifiers.new('Weighted normals','WEIGHTED_NORMAL'); return ob

def tube(name, coords, radius, material):
    curve=bpy.data.curves.new(name,'CURVE'); curve.dimensions='3D'; curve.bevel_depth=radius; curve.bevel_resolution=3
    spl=curve.splines.new('POLY'); spl.points.add(len(coords)-1)
    for p,xyz in zip(spl.points,coords): p.co=(*xyz,1)
    ob=bpy.data.objects.new(name,curve); bpy.context.collection.objects.link(ob); bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active=ob; bpy.ops.object.convert(target='MESH'); return finish(name,material)

# Blender adult benchmark coordinates: front is -Y, head center approximately z=1.60 m.
ellipsoid('Moulded rubber face seal', (0,-.115,1.591),(.083,.052,.105),rubber)
ellipsoid('Nose and mouth bridge', (0,-.163,1.566),(.047,.035,.058),rubber)
for side in (-1,1):
    x=side*.042
    cylinder('Lens rubber surround', (x,-.164,1.632),.033,.012,rubber)
    cylinder('Lens retaining ring', (x,-.172,1.632),.029,.008,edge)
    cylinder('Round lens', (x,-.178,1.632),.024,.003,glass)
    # perimeter studs read as real mechanical retention at close range
    for angle in range(0,360,90):
        a=math.radians(angle); cylinder('Lens rim rivet',(x+.027*math.cos(a),-.178,1.632+.027*math.sin(a)),.0013,.0015,metal)
# Front mounted detachable cartridge, projecting forward from the mouth.
cylinder('Filter mount', (0,-.19,1.55),.029,.025,rubber)
cylinder('Filter canister', (0,-.218,1.55),.036,.045,filtermat)
cylinder('Filter base lip', (0,-.241,1.55),.0375,.004,edge)
cylinder('Filter intake face', (0,-.244,1.55),.031,.003,edge)
for y in (-.202,-.210,-.218,-.226,-.234): cylinder('Canister rolled seam', (0,y,1.55),.0368,.0017,edge)
# Three cloth/rubber bands wrap around head, geometry sized to the adult master.
for z,tilt in ((1.635,0),(1.58,0)):
    coords=[]
    for i in range(65):
        a=2*math.pi*i/64; coords.append((.081*math.cos(a),-.045+.093*math.sin(a),z+tilt*math.cos(a)))
    tube('Retaining strap',coords,.004,strapmat)
for s in (-1,1):
    tube('Diagonal harness',[(s*.07,-.115,1.62),(s*.083,-.045,1.66),(s*.058,.025,1.68),(0,.05,1.68)],.0035,strapmat)
    ellipsoid('Strap anchor',(s*.075,-.10,1.61),(.009,.004,.012),edge)

# Join by material to keep the review asset's draw calls manageable.
joined=[]
groups = [[ob for ob in parts if ob.data.materials and ob.data.materials[0] == material] for material in (rubber, edge, glass, filtermat, strapmat, metal)]
for group in groups:
    if not group:
        continue
    bpy.ops.object.select_all(action='DESELECT')
    for ob in group: ob.select_set(True)
    bpy.context.view_layer.objects.active=group[0]
    bpy.ops.object.join()
    joined.append(bpy.context.object)
parts=joined

# Export only the new pieces; coordinates stay aligned with the benchmark bind pose.
bpy.ops.object.select_all(action='DESELECT')
for ob in parts: ob.select_set(True)
bpy.context.view_layer.objects.active=parts[0]
bpy.ops.export_scene.gltf(filepath=str(output),export_format='GLB',use_selection=True,export_animations=False)
print('TWIN_MASK_PARTS',len(parts),'OUTPUT',output)
