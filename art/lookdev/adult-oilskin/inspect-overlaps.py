import bpy, sys
from mathutils.bvhtree import BVHTree
sys.path.insert(0, '/Users/andrey/.codex/skills/blender-asset-qa/scripts')
from qa_check import _point_in_tri
o = bpy.data.objects['Oilskin_candidate_v3']
mesh = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
mesh.calc_loop_triangles()
verts = [o.matrix_world @ v.co for v in mesh.vertices]
tris = [tuple(t.vertices) for t in mesh.loop_triangles]
tree = BVHTree.FromPolygons(verts, tris)
pairs = set()
for i, t in enumerate(tris):
    a,b,c = [verts[k] for k in t]; n = (b-a).cross(c-a).normalized(); center = (a+b+c)/3
    for p in (center, center.lerp(a,.6), center.lerp(b,.6), center.lerp(c,.6)):
        for _,_,j,_ in tree.find_nearest_range(p,.001):
            if j is None or i == j or set(t) & set(tris[j]): continue
            a2,b2,c2 = [verts[k] for k in tris[j]]; n2 = (b2-a2).cross(c2-a2).normalized()
            if n.dot(n2) < .999: continue
            q = p-n2*n2.dot(p-a2)
            if _point_in_tri(q,a2,b2,c2,n2): pairs.add(tuple(sorted((i,j))))
for i,j in sorted(pairs):
    print('OVERLAP', i,j, 'polygons', mesh.loop_triangles[i].polygon_index, mesh.loop_triangles[j].polygon_index, 'centers', tuple(sum((verts[k] for k in tris[i]), start=verts[0]*0)/3), tuple(sum((verts[k] for k in tris[j]), start=verts[0]*0)/3))
