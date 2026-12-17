# People

Three whole bodies (keeper, barber, Mei) and one head and neck (customer), all fictional. Await loadPeople(), then call person(name, { top, bottom }) with cloth colors. Feet are at the origin, facing -Z. Turn bones to pose, or use reach(side, point) and close(side, amount) for hands. Call update(time, dt) every frame. say(text) moves the mouth and hush() closes it.

skeleton.ts straightens the MakeHuman rig so limbs hang down at zero rotation. ../routine.ts drifts between short actions of uneven length; give each person their own list of actions.

Shapes, skin, hair, eyes, teeth, clothes and shoes come from [MakeHuman](https://github.com/makehumancommunity/makehuman) and its [system asset pack](https://files.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip), both released under CC0. Nobody real is depicted.

To rebuild, put the repository in src/ and the extracted pack in pack/ under one folder, then run:

    blender -b -P people.py -- <folder> [preview.png]

Edit PEOPLE in people.py to change age, face shape, skin, hair or size. Preview with /?preview=staff.
