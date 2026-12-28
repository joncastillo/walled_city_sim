"""Brings Mei into the project as a character with her idle, walk and run, in Content/People/Mei.

Make the model file first (see tools-project/chunks/mei.mjs), then run this; it replaces the old one:
    UnrealEditor-Cmd.exe Kowloon.uproject -run=pythonscript -script=Tools/import_mei.py
"""
import os
import unreal

FOLDER = '/Game/People/Mei'
FILE = os.path.normpath(os.path.join(unreal.Paths.project_dir(), '..', '..', 'project', '.local', 'chunks', 'mei', 'mei.glb'))
if not os.path.exists(FILE):
    raise RuntimeError('No model at ' + FILE)

task = unreal.AssetImportTask()
task.filename = FILE
task.destination_path = FOLDER
task.automated = True
task.replace_existing = True
task.save = True
unreal.AssetToolsHelpers.get_asset_tools().import_asset_tasks([task])

made = unreal.EditorAssetLibrary.list_assets(FOLDER, recursive=True)
for path in made:
    data = unreal.EditorAssetLibrary.find_asset_data(path)
    unreal.log('MEI %s %s' % (data.asset_class_path.asset_name, path))
if not made:
    raise RuntimeError('Nothing was imported from ' + FILE)
unreal.EditorAssetLibrary.save_directory(FOLDER)
