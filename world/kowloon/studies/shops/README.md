# Shop studies

Four self-contained shop builders. None is placed in a map yet. Each export returns the footprint in metres, walk blockers and a group. The origin is the middle of the front line on the floor; the front faces +Z.

| Study | Footprint (width x depth) | Photo | Self score |
| --- | --- | --- | --- |
| tobacco | 2.6 x 1.8 | P15 | 84 |
| rice | 3.3 x 2.2 | P39 | 66 |
| redSign | 4.9 x 1.75 | P28 | 79 |
| tiffin | 3.9 x 2.3 | P35 | 57 |

Preview with `npm run dev` and open `/tools/shop-view/?shop=tobacco&pos=0,1.27,1.2&look=0,1.13,-1.7&fov=40`.

Brands and wall lettering follow the photos where they can be read; see [art](art/README.md). Unreadable wrappers stay plain. No photograph ships.

The tobacco shop has a curved back corner: its shelving is laid out straight and wrapped with `bend` in `kit.ts`.
