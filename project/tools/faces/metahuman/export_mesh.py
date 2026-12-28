# Write a saved MetaHuman's head and body meshes to FBX files, for Blender and the game. Set MH_NAME. Writes export_mesh.txt.
import unreal, os, traceback
here = os.environ.get('MH_WORK') or os.path.dirname(__file__)      # the work folder: inputs are read and results written here
name = os.environ.get('MH_NAME', 'barber_fit2')
log = open(os.path.join(here, 'export_mesh.txt'), 'w', encoding='utf-8')
def say(*a):
    log.write(' '.join(str(x) for x in a) + '\n'); log.flush()
try:
    sub = unreal.get_editor_subsystem(unreal.MetaHumanCharacterEditorSubsystem)
    person = unreal.load_asset('/Game/Fit/' + name)
    sub.try_add_object_to_edit(character=person)
    g = unreal.MetaHumanGeometryExportParams()
    g.project_path = '/Game/Meshes/' + name; g.head_skeletal_mesh = True; g.body_skeletal_mesh = True; g.full_body_skeletal_mesh = True; g.overwrite_existing_assets = True
    unreal.MetaHumanCharacterExportBlueprintLibrary.export_geometry(person, g)
    sub.remove_object_to_edit(character=person)
    found = unreal.AssetRegistryHelpers.get_asset_registry().get_assets_by_path('/Game/Meshes/' + name, recursive=True)
    out = os.path.join(here, 'export-fit', name, 'fbx'); os.makedirs(out, exist_ok=True)
    for a in found:
        mesh = a.get_asset()
        say('asset', a.asset_name, type(mesh).__name__)
        if not isinstance(mesh, unreal.SkeletalMesh): continue
        task = unreal.AssetExportTask()
        task.object = mesh; task.filename = os.path.join(out, str(a.asset_name) + '.fbx'); task.automated = True; task.prompt = False; task.replace_identical = True
        o = unreal.FbxExportOption(); o.level_of_detail = False; o.vertex_color = False; o.export_morph_targets = True; o.collision = False
        task.options = o
        say('  fbx written:', unreal.Exporter.run_asset_export_task(task), task.filename)
except Exception:
    say('FAILED', traceback.format_exc())
log.close()
unreal.SystemLibrary.quit_editor()
