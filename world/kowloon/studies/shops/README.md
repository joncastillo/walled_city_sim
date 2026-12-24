# Shop studies

Self-contained builders. The noodle works is also placed in the lane; these files place nothing. The last four rows of this table are sign boards and goods, scored ignoring lighting; the road front and South Street place them. Each export returns the footprint in metres, walk blockers and a group. The origin is the middle of the front line on the floor; the front faces +Z.

| Study | Footprint (width x depth) | Photo | Self score |
| --- | --- | --- | --- |
| tobacco | 2.6 x 1.8 | P15 | 79 |
| rice | 3.3 x 3.97 | P39 | 77 |
| redSign | 5.4 x 2.4 | P28 | 81 |
| tiffin | 5.18 x 5.32 | P35 | 77 |
| noodle | 4.24 x 5.32 | study-8 (also P29), desk from study-7 | 74 |
| metal | 4.04 x 2.52 | P65 (a drawing) | 76 |
| packing | 2.4 x 5.0 | P36; its mouth after city2 (passage-front.ts) | 74 |
| denture | 2.2 wide, board 1.5 x 0.8 | P47 | 90 |
| spill | 4.6 x 1.0 | P07 | 87 |
| jamb | 1.8 wide | P14 | 89 |
| upright | 2.4 wide, boards 1.45 high | P47 | 90 |

The studies below are cutouts seen only in the preview page; the game does not place them yet. Scores are self scores, ignoring lighting.

| Study | What it is | Photo | Self score |
| --- | --- | --- | --- |
| cola | Coca-Cola corner boards and fruit store board | P03 | 88 |
| shutter | Rolled shutter, lattice gate and a passer-by | P04 | 89 |
| dentalFront | Dentist front with a washing trough | P05 | 86 |
| kent | Kent light box | P06 | 92 |
| nameBoard, toothBill | Painted dentist board and toothpaste bill | P18 | 89, 90 |
| casts | Window of jaw casts and tooth cards | P19 | 90 |
| roofSign | Rooftop dentist sign | P60 | 89 |
| nightFront | Lit ground floor fronts | P61 | 83 |

Widths include the outer walls. The plan's Kwong Ming Street between the two junctions is about 2.8 to 3 m clear, with shop-side frontages of about 12.3, 11.7, 7.3, 6.5, 4.1 and 3.8 m (measured from `trace.json` on `realism-lane-pass`). Each study fits at least one of them; redSign needs a run of 5 m or more.

Preview with `npm run dev` and open `/tools-project/shop-view/?shop=tobacco&pos=0,1.27,1.2&look=0,1.13,-1.7&fov=40`.

Brands and wall lettering follow the photos where they can be read; see [art](art/README.md). Unreadable wrappers stay plain. No photograph ships.

The tobacco shop has a curved back corner: its shelving is laid out straight and wrapped with `bend` in `kit.ts`.

## Noodle workshop sizes

The photos give no scale, so sizes are read from the man at the table, taken as 1.65 m tall. Table: 1.44 x 1.14 m, top at 0.9 m. Roller: about 1.2 m wide over its gears, 0.74 m deep, 1.2 m high, with 0.94 m rolls. Flour sacks: about 0.74 x 0.46 m. Aisle between roller and table: about 1 m. The room is 4.0 x 5.2 m inside (about 21 m2), a little over the 18.6 m2 the workshop README records for the Kwong Ming Street noodle workshop. It fits any traced frontage of 6.5 m or more and needs about 5.3 m of depth.
