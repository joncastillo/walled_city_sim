# Shop studies

Four self-contained shop builders. None is placed in a map yet. Each export returns the footprint in metres, walk blockers and a group. The origin is the middle of the front line on the floor; the front faces +Z.

| Study | Footprint (width x depth) | Stands proud of the front line | Photo | Self score |
| --- | --- | --- | --- | --- |
| tobacco | 2.85 x 1.9 | 0 | P15 | 88 |
| rice | 3.55 x 3.97 | 0 | P39 | 82 |
| redSign | 5.0 x 1.75 | 0.36 (overhang, above 2 m) | P28 | 87 |
| tiffin | 4.1 x 2.3 | 0.3 at floor level | P35 | 79 |

Widths include the outer walls. The plan's Kwong Ming Street between the two junctions is about 2.8 to 3 m clear, with shop-side frontages of about 12.3, 11.7, 7.3, 6.5, 4.1 and 3.8 m (measured from `trace.json` on `realism-lane-pass`). Each study fits at least one of them; redSign needs a run of 5 m or more.

Preview with `npm run dev` and open `/tools/shop-view/?shop=tobacco&pos=0,1.27,1.2&look=0,1.13,-1.7&fov=40`.

Brands and wall lettering follow the photos where they can be read; see [art](art/README.md). Unreadable wrappers stay plain. No photograph ships.

The tobacco shop has a curved back corner: its shelving is laid out straight and wrapped with `bend` in `kit.ts`.
