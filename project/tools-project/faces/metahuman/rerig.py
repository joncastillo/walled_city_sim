# Give a fitted MetaHuman dark eyes and a face rig with ready-made expression shapes, then export it again. Set MH_NAME. Writes rerig.txt.
import unreal, os, traceback, time
here = os.environ.get('MH_WORK') or os.path.dirname(__file__)      # the work folder: inputs are read and results written here
name = os.environ.get('MH_NAME', 'barber_bald')
log = open(os.path.join(here, 'rerig.txt'), 'w', encoding='utf-8')
def say(*a):
    log.write(' '.join(str(x) for x in a) + '\n'); log.flush()
try:
    began = time.time()
    sub = unreal.get_editor_subsystem(unreal.MetaHumanCharacterEditorSubsystem)
    person = unreal.load_asset('/Game/Fit/' + name)
    sub.try_add_object_to_edit(character=person)
    eyes = person.eyes_settings
    for side in ('eye_left', 'eye_right'):
        eye = getattr(eyes, side); iris = eye.iris
        say(side, 'iris before: u %.2f v %.2f, second u %.2f v %.2f, tint %s' % (iris.primary_color_u, iris.primary_color_v, iris.secondary_color_u, iris.secondary_color_v, iris.global_tint))
        iris.global_tint = unreal.LinearColor(0.16, 0.09, 0.05, 1.0)          # dark brown, multiplied over the iris
        eye.iris = iris; setattr(eyes, side, eye)
    sub.commit_eyes_settings(character=person, eyes_settings=eyes)
    try: sub.remove_face_rig(person)
    except Exception: say('remove_face_rig failed', traceback.format_exc()[-300:])
    p = unreal.MetaHumanCharacterAutoRiggingRequestParams(); p.blocking = True; p.report_progress = False; p.rig_type = [getattr(unreal.MetaHumanRigType, n) for n in dir(unreal.MetaHumanRigType) if 'BLEND' in n][0]; say('rig types:', [n for n in dir(unreal.MetaHumanRigType) if n.isupper()])
    sub.request_auto_rigging(character=person, params=p)
    say('rigged with shapes in %.0f s' % (time.time() - began))
    e = unreal.MetaHumanDCCExportParams(); e.external_path = os.path.join(here, 'export-fit', name); e.bake_make_up = False; e.compress_in_zip_file = False
    unreal.MetaHumanCharacterExportBlueprintLibrary.export_dcc(person, e)
    sub.remove_object_to_edit(character=person)
    unreal.EditorAssetLibrary.save_loaded_asset(person)
    say('done in %.0f s' % (time.time() - began))
except Exception:
    say('FAILED', traceback.format_exc())
log.close()
unreal.SystemLibrary.quit_editor()
