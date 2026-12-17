# People

Four fictional heads: keeper, barber, customer and Mei. Await loadPeople(), then call person(name). Add head to a body with the chin at the collar and call update(time, dt) every frame. say(text) moves the mouth and hush() closes it. Morphs: open, wide, round, smile, blink and brows.

Shapes, skin, hair, eyes and teeth come from [MakeHuman](https://github.com/makehumancommunity/makehuman) and its [system asset pack](https://files.makehumancommunity.org/asset_packs/makehuman_system_assets/makehuman_system_assets_cc0.zip), both released under CC0. Nobody real is depicted.

To rebuild, put the repository in src/ and the extracted pack in pack/ under one folder, then run:

    blender -b -P people.py -- <folder> [preview.png]

Edit PEOPLE in people.py to change age, face shape, skin, hair or size. Preview with /?preview=staff.
