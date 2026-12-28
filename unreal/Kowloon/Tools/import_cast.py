"""Import the recorded city cast after running tools-project/chunks/cast.mjs with --all."""
from hashlib import file_digest
import json
import os
from pathlib import Path
import re

import unreal

stage = '/Game/People/CastStage'
root = Path(unreal.Paths.project_dir()).resolve().parents[1]
default = root / 'project' / '.local' / 'chunks' / 'unreal-cast'
if not (default / 'cast.json').is_file():
    default = root / '.local' / 'chunks' / 'unreal-cast'
source = Path(os.environ.get('KOWLOON_CAST', str(default)))
members = json.loads((source / 'cast.json').read_text(encoding='utf-8'))
if not members:
    raise RuntimeError('The exported cast is empty.')

tools = unreal.AssetToolsHelpers.get_asset_tools()
tasks = []
for member in members:
    name = member['file']
    model = source / (name + '.glb')
    if not re.fullmatch(r'[a-z0-9_-]+', name) or not model.is_file():
        raise RuntimeError('Invalid cast file ' + name)
    with model.open('rb') as data:
        revision = file_digest(data, 'sha256').hexdigest()[:12]
    task = unreal.AssetImportTask()
    task.filename = str(model)
    folder = name.replace('_', '_u').replace('-', '_d')
    # Interchange cannot replace a skeletal asset with a different bone hierarchy in the same package.
    task.destination_path = '/Game/People/Cast/' + folder + '/v' + revision
    task.automated = True
    task.replace_existing = True
    task.save = True
    tools.import_asset_tasks([task])
    tasks.append(task)

editor = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
world = unreal.EditorLoadingAndSavingUtils.new_blank_map(False)
missing = []
placed = 0
animated = 0
for member, task in zip(members, tasks, strict=True):
    objects = task.get_objects()
    animations = {anim.get_editor_property('skeleton').get_path_name(): anim for anim in objects if isinstance(anim, unreal.AnimSequence)}
    x, y, z = member['at']
    location = unreal.Vector(100 * x, 100 * z, 100 * y)
    qx, qy, qz, qw = member.get('rotation', [0, 0, 0, 1])
    rotation = unreal.Quat(-qx, -qz, -qy, qw).rotator()
    sx, sy, sz = member.get('scale', [1, 1, 1])
    scale = unreal.Vector(sx, sz, sy)
    parts = [mesh for mesh in objects if isinstance(mesh, unreal.SkeletalMesh)]
    props = [mesh for mesh in objects if isinstance(mesh, unreal.StaticMesh)]
    if not parts and not props:
        missing.append('no meshes for ' + member['file'])
        continue
    if member['bones'] and not animations:
        missing.append('no animation for ' + member['file'])
    if not member.get('visible', True):
        continue
    placed += 1
    plays_animation = False
    for mesh in parts:
        actor = editor.spawn_actor_from_class(unreal.SkeletalMeshActor, location, rotation)
        actor.set_actor_scale3d(scale)
        actor.set_actor_label(member['name'] + ' / ' + mesh.get_name())
        component = actor.get_component_by_class(unreal.SkeletalMeshComponent)
        component.set_skeletal_mesh_asset(mesh)
        component.set_collision_enabled(unreal.CollisionEnabled.NO_COLLISION)
        component.set_editor_property('visibility_based_anim_tick_option', unreal.VisibilityBasedAnimTickOption.ONLY_TICK_POSE_WHEN_RENDERED)
        animation = animations.get(mesh.get_editor_property('skeleton').get_path_name())
        if animation:
            component.override_animation_data(animation, True, True)
            plays_animation = True
    for mesh in props:
        actor = editor.spawn_actor_from_class(unreal.StaticMeshActor, location, rotation)
        actor.set_actor_scale3d(scale)
        actor.set_actor_label(member['name'] + ' / ' + mesh.get_name())
        component = actor.get_component_by_class(unreal.StaticMeshComponent)
        component.set_static_mesh(mesh)
        component.set_collision_enabled(unreal.CollisionEnabled.NO_COLLISION)
    if member['bones'] and animations and not plays_animation:
        missing.append('no compatible animation for ' + member['file'])
    animated += int(plays_animation)

if not placed or not unreal.EditorLoadingAndSavingUtils.save_map(world, stage):
    raise RuntimeError('Could not save ' + stage)
unreal.log('Saved recordings of %d characters in %s, %d placed and %d animated' % (len(members), stage, placed, animated))
if missing:
    raise RuntimeError('Incomplete cast import: ' + ', '.join(missing))
