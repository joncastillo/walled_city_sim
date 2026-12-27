"""Builds the lorry and exports it: blender -b --factory-startup --python build.py
Writes stake-lorry.glb, and stake-lorry-phone.glb with fewer segments for lighter graphics."""
import os
import sys
import bpy

here = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, here)
sys.dont_write_bytecode = True
import geo, cab, fittings, interior, wheels, chassis, bed, load

for phone in (False, True):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    geo.buckets.clear()
    geo.light = phone
    cab.shell(phone)
    cab.glazing()
    cab.gaps()
    fittings.grille()
    fittings.headlamps(phone)
    fittings.bumper()
    fittings.wipers()
    fittings.mirrors()
    fittings.handles()
    fittings.arches()
    interior.interior(phone)
    wheels.wheels(phone)
    chassis.chassis(phone)
    bed.bed(phone)
    load.load(phone)
    total = geo.write()
    counts = {k: sum(len(f) - 2 for f in v[1]) for k, v in geo.buckets.items()}
    print('TRIANGLES', 'phone' if phone else 'full', total, sorted(counts.items(), key=lambda c: -c[1])[:12])
    path = os.path.join(here, '..', 'stake-lorry-phone.glb' if phone else 'stake-lorry.glb')
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_yup=True, export_materials='EXPORT')
