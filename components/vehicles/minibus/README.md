# Public light bus

`minibus(green, number)` returns a second-generation Toyota Coaster (BB20, sold 1982 to 1992) in Hong Kong public
light bus livery: cream body, red (or green) roof, 16 seats. The origin is on the road under the middle; the nose
points +X; the driver sits on the right (+Z) and the folding door is on the near side (-Z). About 6.3 m over the
bumpers, 2 m wide (2.4 m over the mirrors) and 2.65 m high.

| File | What it does |
| --- | --- |
| `model.py` | Builds the shape in Blender: `blender -b -P components/vehicles/minibus/model.py` |
| `minibus.glb`, `minibus-phone.glb` | About 32,000 and 16,000 triangles. The phone file is used on lighter graphics. |
| `finishes.ts` | Paint wear, glass dirt and wiper arcs, plates and materials. No custom shader. |
| `art/` | Lettering, destination board and windscreen cards. `guides.py` draws the flat guides. |
| `index.ts` | Loads the model and places it. The shell appears when the file has arrived. |

## Sources

Photographs on Wikimedia Commons, read for shape, lettering places and colours. None is in the repository or used
in a texture. Most were taken long after 1989, of buses then still in service.

- [ToyotaCoaster 80s SmallDestinationDisplay](https://commons.wikimedia.org/wiki/File:ToyotaCoaster_80s_SmallDestinationDisplay.jpg):
  the driver's side, red roof with its English and Chinese lettering, three sliding windows, engine grille.
- [HK Toyota 90s MiniBus](https://commons.wikimedia.org/wiki/File:HK_Toyota_90s_MiniBus.jpg): the door side, nose,
  lamps, grille, kerb window, mirrors, roof hump. A camera was fitted to it (1 to 8 pixels) to read the places of the
  wheels, windows, door, lamps, bumper and roof.
- [NWMinibus88E](https://commons.wikimedia.org/wiki/File:NWMinibus88E.jpg),
  [EF3923 Kowloon 10A](https://commons.wikimedia.org/wiki/File:EF3923_Kowloon_10A.jpg) and the
  [B20/B30 category](https://commons.wikimedia.org/wiki/Category:Toyota_Coaster_(B20/B30)_in_Hong_Kong): the same
  body on green minibuses.
- [Toyota, the 1982 Coaster](https://global.toyota/detail/7714342): standard body 6,180 mm long and 1,995 mm wide.
- [Public light bus](https://en.wikipedia.org/wiki/Public_light_bus): cream body, red or green roof; Japanese models
  made up the fleet by the 1980s. The 16-seat limit is reported as 1988
  ([Chinese bus wiki](https://hkbus.fandom.com/wiki/%E4%B8%89%E8%8F%B1Rosa)), not checked against an official record.

The wheelbase from the fit is 3.22 m. `public/references` shows no light bus close enough to measure.

## Inferred or invented

- The tail (two rear windows, lamp clusters, hatch joint, plate) and the underside: no photograph used shows them.
- The inside: seat places, dashboard and rails.
- Route (Mong Kok to Kowloon City), fare, plate number, all wear and dirt.
- The model keeps a little more width than the real 1,995 mm, as the earlier one did, so kerb places still fit.
