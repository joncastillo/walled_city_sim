# Fit a MetaHuman head to a photo-made head and its portrait. Reads fit-barber/head.json and portrait.png; writes fit.txt.
import unreal, os, json, traceback, time
here = os.environ.get('MH_WORK') or os.path.dirname(__file__)      # the work folder: inputs are read and results written here
log = open(os.path.join(here, 'fit.txt'), 'w', encoding='utf-8')
def say(*a):
    log.write(' '.join(str(x) for x in a) + '\n'); log.flush()
sub = unreal.get_editor_subsystem(unreal.MetaHumanCharacterEditorSubsystem)
tools = unreal.AssetToolsHelpers.get_asset_tools()
folder = os.path.join(here, os.environ.get('MH_FOLDER', 'fit-barber'))
head = json.load(open(os.path.join(folder, 'head.json')))

def new_person(name):
    path = '/Game/Fit/' + name
    if unreal.EditorAssetLibrary.does_asset_exist(path): unreal.EditorAssetLibrary.delete_asset(path)
    person = tools.create_asset(asset_name=name, package_path='/Game/Fit', asset_class=unreal.MetaHumanCharacter, factory=unreal.new_object(type=unreal.MetaHumanCharacterFactoryNew))
    sub.try_add_object_to_edit(character=person)
    return person

def finish(person, name):
    """Skin, textures, rig and export, so there is a picture to judge."""
    skin = person.get_editor_property('skin_settings')
    skin.skin.u, skin.skin.v, skin.skin.face_texture_index = 0.42, 0.38, 4
    sub.commit_skin_settings(person, skin)
    p = unreal.MetaHumanCharacterTextureRequestParams(); p.blocking = True; p.report_progress = False
    sub.request_texture_sources(character=person, params=p)
    p = unreal.MetaHumanCharacterAutoRiggingRequestParams(); p.blocking = True; p.report_progress = False; p.rig_type = unreal.MetaHumanRigType.JOINTS_ONLY
    sub.request_auto_rigging(character=person, params=p)
    e = unreal.MetaHumanDCCExportParams(); e.external_path = os.path.join(here, 'export-fit', name); e.bake_make_up = False; e.compress_in_zip_file = False
    os.makedirs(e.external_path, exist_ok=True)
    unreal.MetaHumanCharacterExportBlueprintLibrary.export_dcc(person, e)
    sub.remove_object_to_edit(character=person)
    unreal.EditorAssetLibrary.save_loaded_asset(person)

def tracked():
    size, pixels = unreal.PromotedFrameUtils.get_promoted_frame_as_pixel_array_from_disk(os.path.join(folder, 'portrait.png'))
    found = sub.track_face_landmarks_from_image(pixels, size.x, size.y)
    if isinstance(found, tuple) and len(found) == 1: found = found[0]
    return size, found

def conform(name, with_picture):
    began = time.time()
    person = new_person(name)
    want = unreal.ConformTargetParams()
    mesh = want.conform_target_mesh
    mesh.target_parts_type = unreal.TargetPartsType.HEAD_ONLY
    mesh.head_vertices = [unreal.Vector3f(*v) for v in head['vertices']]
    mesh.head_vertex_indices = [i for t in head['triangles'] for i in t]
    want.conform_target_mesh = mesh
    want.auto_solve = True
    settings = want.body_conform_solve_settings; settings.pipeline_name = 'head_only'; want.body_conform_solve_settings = settings   # the editor's own default for a head alone
    if with_picture:
        size, curves = tracked()
        say(name, 'curves found on the portrait:', len(curves) if curves else 0, sorted(curves.keys())[:6] if curves else '')
        view = unreal.MinimalViewInfo()
        view.location = unreal.Vector(*head['camera']); view.rotation = unreal.Rotator(pitch=0.0, yaw=-90.0, roll=0.0)
        view.fov = head['fov']; view.aspect_ratio = 1.0; view.projection_mode = unreal.CameraProjectionMode.PERSPECTIVE
        want.curve_tracking_points = curves; want.camera_view_info = view; want.image_size = size
    key = unreal.MetaHumanCharacterTargetMeshKey()
    key.head_mesh = unreal.load_asset('/Engine/BasicShapes/Cube')      # only a label under which the plugin stores this fit
    ok = sub.conform_to_target_meshes(person, key, want)
    say(name, 'conform returned', ok, 'in %.0f s' % (time.time() - began))
    if ok:
        try: sub.commit_posed_state_as_a_pose(person, key)
        except Exception: say(name, 'commit as A pose failed', traceback.format_exc()[-400:])
        sub.commit_face_state(character=person)
    finish(person, name)
    say(name, 'finished in %.0f s' % (time.time() - began))

for name, with_picture in ((os.environ.get('MH_NAME', 'barber_fit2'), True),):
    try: conform(name, with_picture)
    except Exception: say('FAILED', name, traceback.format_exc())
log.close()
unreal.SystemLibrary.quit_editor()
