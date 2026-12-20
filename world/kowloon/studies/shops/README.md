# Shop studies

Five self-contained shop builders. None is placed in a map yet. Each export returns the footprint in metres, walk blockers and a group. The origin is the middle of the front line on the floor; the front faces +Z.

| Study | Footprint (width x depth) | Stands proud of the front line | Photo | Self score |
| --- | --- | --- | --- | --- |
| tobacco | 2.85 x 1.9 | 0 | P15 | 89 |
| rice | 3.55 x 3.97 | 0 | P39 | 87 |
| redSign | 5.0 x 1.75 | 0.36 (overhang, above 2 m) | P28 | 88 |
| tiffin | 4.1 x 2.3 | 0.3 at floor level | P35 | 85 |
| noodle | 4.24 x 5.32 | 0 | study-8 (also P29), desk from study-7 | 87 |

Widths include the outer walls. The plan's Kwong Ming Street between the two junctions is about 2.8 to 3 m clear, with shop-side frontages of about 12.3, 11.7, 7.3, 6.5, 4.1 and 3.8 m (measured from `trace.json` on `realism-lane-pass`). Each study fits at least one of them; redSign needs a run of 5 m or more.

Preview with `npm run dev` and open `/tools/shop-view/?shop=tobacco&pos=0,1.27,1.2&look=0,1.13,-1.7&fov=40`.

Brands and wall lettering follow the photos where they can be read; see [art](art/README.md). Unreadable wrappers stay plain. No photograph ships.

The tobacco shop has a curved back corner: its shelving is laid out straight and wrapped with `bend` in `kit.ts`.

## Noodle workshop sizes

The photos give no scale, so sizes are read from the man at the table, taken as 1.65 m tall. Table: 1.44 x 1.14 m, top at 0.9 m. Roller: about 1.2 m wide over its gears, 0.74 m deep, 1.2 m high, with 0.94 m rolls. Flour sacks: about 0.74 x 0.46 m. Aisle between roller and table: about 1 m. The room is 4.0 x 5.2 m inside (about 21 m2), a little over the 18.6 m2 the workshop README records for the Kwong Ming Street noodle workshop. It fits any traced frontage of 6.5 m or more and needs about 5.3 m of depth.
