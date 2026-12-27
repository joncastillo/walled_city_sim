# Build the shared human template with MPFB: blender -b -P template.py -- out-folder
import bpy, sys, os, json, math
from bl_ext.blender_org.mpfb.services.humanservice import HumanService
from bl_ext.blender_org.mpfb.services.targetservice import TargetService
from bl_ext.blender_org.mpfb.services.faceservice import FaceService
from bl_ext.blender_org.mpfb.services.locationservice import LocationService
out = sys.argv[sys.argv.index('--') + 1]
os.makedirs(out, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
macro = TargetService.get_default_macro_info_dict()
print('MACRO', json.dumps(macro))
macro.update(gender=1.0, age=0.6, muscle=0.45, weight=0.35, height=0.5, proportions=0.5)
macro['race'] = dict(asian=1.0, caucasian=0.0, african=0.0)
base = HumanService.create_human(macro_detail_dict=macro, scale=0.1)
print('BASE', base.name, len(base.data.vertices), len(base.data.polygons))
print('GROUPS', [g.name for g in base.vertex_groups])
ud = LocationService.get_user_data()
def asset(kind, rel):
    p = os.path.join(ud, rel)
    r = HumanService.add_mhclo_asset(p, base, asset_type=kind, subdiv_levels=0, set_up_rigging=False, import_subrig=False, import_weights=False)
    print('ASSET', kind, r.name if r else r)
    return r
for kind, rel in (('Eyes', 'eyes/high-poly/high-poly.mhclo'), ('Teeth', 'teeth/teeth_base/teeth_base.mhclo'), ('Tongue', 'tongue/tongue01/tongue01.mhclo'),
                  ('Eyelashes', 'eyelashes/eyelashes01/eyelashes01.mhclo'), ('Eyebrows', 'eyebrows/eyebrow001/eyebrow001.mhclo')):
    try: asset(kind, rel)
    except Exception as e: print('ASSET FAIL', kind, repr(e)[:300])
try:
    HumanService.set_character_skin(os.path.join(ud, 'skins/middleage_asian_male/middleage_asian_male.mhmat'), base, skin_type='GAMEENGINE')
except Exception as e: print('SKIN FAIL', repr(e)[:300])
try:
    FaceService.load_targets(base, load_microsoft_visemes=False, load_meta_visemes=True, load_arkit_faceunits=True)
except Exception as e: print('FACE FAIL', repr(e)[:300])
keys = base.data.shape_keys
print('KEYS', [k.name for k in keys.key_blocks] if keys else None)
print('OBJECTS', [(o.name, o.type, len(o.data.vertices) if o.type == 'MESH' else 0) for o in bpy.data.objects])
import numpy as np
co = np.array([v.co[:] for v in base.data.vertices])
print('BBOX', co.min(0).round(3).tolist(), co.max(0).round(3).tolist())
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out, 'template.blend'))
# front picture of the head
head = co[[v.index for v in base.data.vertices if any(base.vertex_groups[g.group].name == 'head' for g in v.groups)]] if 'head' in base.vertex_groups else co[co[:, 2] > co[:, 2].max() - .28]
c = (head.min(0) + head.max(0)) / 2
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
bpy.context.scene.collection.objects.link(cam)
cam.data.type, cam.data.ortho_scale = 'ORTHO', .36
cam.location, cam.rotation_euler = (c[0], c[1] - 2, c[2]), (math.pi / 2, 0, 0)
sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN'))
bpy.context.scene.collection.objects.link(sun)
sun.rotation_euler, sun.data.energy = (math.radians(70), 0, math.radians(15)), 3
s = bpy.context.scene
s.camera, s.render.resolution_x, s.render.resolution_y = cam, 1024, 1024
s.render.filepath = os.path.join(out, 'template-front.png')
bpy.ops.render.render(write_still=True)
