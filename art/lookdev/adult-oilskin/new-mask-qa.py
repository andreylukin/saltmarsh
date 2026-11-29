import bpy, sys, json
sys.path.insert(0,'/Users/andrey/.codex/skills/blender-asset-qa/scripts')
import qa_check
names=[o.name for o in bpy.data.objects if o.name.startswith('NewMask_')]
r=qa_check.run(objects=names,profile='game')
print('@@QA@@'+json.dumps(r,default=str))
