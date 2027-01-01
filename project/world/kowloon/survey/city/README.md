# Reading the ground plan

Open [the 850 by 672 resident plan](../../../../public/references/study-3.png).
All points here are pixels from its top left, positive down. The first corner
of a lot is its fixed local origin. The last corner joins the first. Keep the
order when editing an edge. Each address-like ID is a map key, and can
identify a row, one bay or part of a block. A key by itself does not prove
a tenancy.

## Sources and accuracy

- The plan is scene source `lane-20261220/photo/05f5195930dfe2c4d71b4c19`.
  Trace the outside ink, preserving party walls and changes in direction.
  The 329 rings include service plots, structures in the central yard,
  partial outlines at the east crop and perimeter plots at the ownership
  boundary. This count is a drawing inventory. It is not a historical
  census of buildings. Do not infer a complete base beyond the sheet.
- [The existing transform](../map.ts) sets the Kwong Ming junctions 26 m
  apart. The distance is an estimate. On the [1965 survey](../control-points.json),
  source `astra-bulldoze/photo/1965-survey`, 905 px spans 182.88 m. The two
  long exterior spans disagree by -3.59% and -2.41%. Use this frame throughout.
  Resolving a half pixel in the scan still leaves about 14 cm of local
  uncertainty before drift between drawings. Base 0 means the assumed
  walking plane at the junction. The drawing supplies no threshold heights.
- A previous key points to [trace](../trace.json), [north-block](../../north-block/lots.ts)
  or the [early Tai Chang draft](../tai-chang.json). Shared corners were
  reconciled by eye. The return at Km 25 no longer cuts across the Lo Yan
  passage. Points at north lots 8 and 17 shifted by 0.25 px each within
  the ink to keep the narrow slot clear. Compare before replacing a fitted
  wall on the detailed street. Keep the existing shells and all owner-only
  work in place.
- Compare the [park display photograph](https://commons.wikimedia.org/wiki/File:Streets_in_Kowloon_Walled_City.jpg)
  by Lord Jaraxxus (CC BY-SA 4.0) and the street plan in *City of Darkness*
  (1993, pp. 214-215). The park plan shows a turn to Tung Tau Tsuen Road
  beside No. 26. A dotted line is evidence of overhead passage. The opening
  below it and the overhead structure have separate records.
- At Tai Chang the park plan shows a lane on the north side of No. 8.
  The early draft closed this gap and stopped at the stair. The new base
  runs east behind the stair and turns south. The wall between Nos. 10
  and 12 remains obscured. See [the register](../../../../docs/research/shop-addresses.md)
  for the frontage, barber, well and standpipe evidence.

## What the files mean

- `lots/<area>/<id>.json` holds one unclosed base ring. Traced means
  read from the drawing. Obscured means part of the edge needs another
  source. Cropped means the sheet ends. Keep a shared corner identical
  in both records.
- `entrances.json` preserves the red centre, a candidate ink tip and a
  perpendicular wall projection, clamped at the end of a segment. Edge
  numbers start at zero. Side is on the drawing, before rotation. The
  nearest public route indicates where to check for access. An ambiguous
  side, an interior mark without a wall, or a mark at a restricted boundary
  is flagged separately. The arrow symbol has no measured door width.
  Do not treat a candidate as an opening.
- `approaches.json` records 130 brown paths to the 89 dark dots in
  `stairs.json`. Multiple branches can use the same stair. Floor, far
  doorway and connection type stay unknown without supporting views.
  `uncertain.json` keeps the unresolved dashed and possible service paths,
  including the gap by Km 42 and the white stair strip by Km 24.
  [The map maker's account](https://www.seeculture.hk/en/articles/tracing-the-transformation-of-kowloon-walled-city-1-mapping-the-maze)
  supports the distinction between dots and overhead links.
- `routes.json` holds the new ground readings. It includes preliminary
  exterior connectors at the sheet edge and the court paths. The older
  Kwong Ming spine, South Street and Tung Tau Tsuen Road use their live
  alignments. `covers.json` shows overhead extents. `over` in `levels.json`
  gives the roof height of the storeys built above each one, read from the park model where it can be seen.
  The ceiling is under the first floor slab, at 2.33 m. Photographs show it just above head height.
  No roof or door height can be read off a plan arrow.
- The first independent check found a missing No. 44 and gaps by No. 12A.
  The new boundaries meet. The split behind 12A and the return beside
  Yi Hok are approximate. An orange recess replaces the draft `km-5-west`
  plot. The two keys with `shrine` describe the ink by the east road.
  The identity and internal division still need confirmation.
- The 119 ground readings touch in plan. They include the main South
  Street drawing, both slots at No. 4 and the recess at No. 2A. Each row
  says whether it follows the resident ink, a park comparison, the open
  court, an inferred passage or a fit at the edge of the sheet. The
  `back-south` margin above the player radius is only 33 mm, less than the
  uncertainty in the plan. Check all travel against the built walls.

## Heights and roof details from the park model

- `sculpture.json` holds one estimated height for each roof measured on the bronze model in the park. It is made by
  [sculpture_fit.py](../../../../tools/city/sculpture_fit.py) from a private point cloud built from 33 public photographs.
  It replaces a default height only. A height from period photographs always wins.
- The model is an artist's copy. With each photo height hidden in turn, the estimate misses by 3.2 m in the median and
  11.4 m at worst (16 lots). On 11 lots not used to choose the method, the median miss was 3.0 m against 6.4 m
  for the old defaults. Treat every value as provisional.
- `roof-levels.json` holds the height each estimated roof is built at, and the reading it had before. It is made by
  [roof_levels.py](../../../../tools/city/roof_levels.py), which brings neighbours level where our readings are too weak
  to prove a step. With each photo height hidden in turn, the median miss falls from 3.1 to 2.9 m on lots the model
  shows, and from 5.7 to 3.3 m on lots with a guess. Three choices are assumptions: roofs across a narrow lane pull on
  each other, small steps are 0 to 0.9 m, and no roof moves over 6.4 m. Photo heights, huts and sheds do not move.
- `sculpture-details.json` holds hatches, rooftop rooms, party walls and raised edges traced by eye from one flattened
  photograph of the model. Positions are good to about 1 m. The lids are typical, not recorded on that roof.
  `held` lots are drawn by the Kwong Ming modules and still need fitting there.
- The 23 traced parts were compared by eye with the 1989 oblique and the 1982 vertical aerial. The party wall on `nb-09`
  lines up with a dark join in 1982. The tin-roofed room on `km-42-rear` falls partly on a dark gap in 1982 and is in
  doubt. The other 21 are too small, blurred or hidden to confirm or reject.

## Heights from the 1988 film

- `film.json` holds 39 roof heights measured from the opening flight in a 1988 documentary (link in the file). It is made
  by [film_fit.py](../../../../tools/city/film_fit.py) from private 3D readings of the film. It replaces a guess only.
  Heights from photographs and the park model win.
- With each neighbourhood hidden in turn, the film misses 18 known roofs by 3.5 m in the median and 6.4 m at worst.
  The old defaults miss the same roofs by 5.1 m. The film does not cover the west side.
- The odd-numbered sheds on the east road (`tt-15` to `tt-55`) were 33 m by default. Drawn back on the film, 7 m lands
  on their roofs and 33 m on the tall row behind. Sheds with few points take the median of the row.
- The Yi Hok Building was a 13.7 m guess. The film reads 25 m and the park model about 23 m, from a small visible part.

## Floors, drains, pipes and power

[services.py](../../../../tools/city/services.py) places these. No drawing of the real routes is known, so every
position is an estimate. Films from 1988 and 1990 and photographs from 1993 show the kinds of fitting.

- `floors.json`: one slab outline per building, repeated at each storey. 52 buildings use a recorded floor count
  (`basis` says photo or earlier survey). The rest use the height. Slabs sit 0.8 m below the painted window rows.
- Each slab has a stair hole. It is under the traced hatch on 14 lots, above the street door on 79 and a guess on 191.
  Only a traced hatch opens the roof. Four small lots have no stair hole.
- `pipes.json`: sewage pipes on lane and gap walls, clear of doors and in the plain strips between painted windows.
  Photographs of the open fronts show no thick pipes, so 33 buildings with only open fronts have theirs indoors.
  Each has a toilet hole within 0.9 m on every slab, a trap, and a vent. It goes underground. Rain uses its own pipe.
  Water pipes have a valve for each floor. Those with `tank` end at a roof tank.
- `drains.json`: open channels on one side of a lane. `runs.json`: water mains and power cables, joined into one system
  each. A link may cross a building.
- `meters.json`: boards indoors on the ground floor. The main cable ends there at a fuse. Each home or shop has its own meter,
  cable and fuse box. `FLAT` in services.py sets the floor area of a home so the total suits the 8,494 premises reported
  before the clearance. Large buildings have more than one board.
- [rooftops.py](../../../../tools/city/rooftops.py) places `balconies.json`, `aerials.json`, `leads.json` and
  `crossings.json`. Photographs show the barred balconies, the aerials and their loose cables over the roof edge.
  Written accounts mention planks and ladders between roofs. Corrugated sheets as crossings are our assumption.
- [Roof clearance](../../../../tools/city/roof_clearance.py) moves proposed fittings clear of traced enclosures,
  reserves hatch covers and standing space, and drops unsupported ladder suggestions.
  [Aerial leads](../../../../tools/city/roof_wires.py) can follow bends on the deck or go over a rooftop room.
  The optional rim index points to the lead's roof edge. See [map 8 checks](../../../../docs/research/roof-and-plot-audit.md).
- Roof edges: photographs show low ledges, a few waist-high walls and no railings. `ledges` in shells.py adds one to each
  roof without a reading. The mix of heights is an estimate.
- `compound.json`: tiled roofs and windows of the old yamen houses, from [compound.py](../../../../tools/city/compound.py).
- `finishes.json`: the colour of the old wall and of storeys added later. [fronts.json](fronts.json) holds 31 readings from
  photographs. The other buildings are estimates in the same proportions and say so in `basis`.
- `greenery.json`: trees, hedge and pots from [trees.json](trees.json). The south row follows the 1989 panorama.
- `revisions.json` lists the maps. `objects.json` lists every object under the map that first had it. Run
  `node tools/city-objects.mjs` from `project/` after each build.
- [Tunnels, map lines and levels](../../../../docs/research/entrances-and-levels.md) explains the map keys. The ground is still flat.
- `party.json`: walls shared by neighbours. `faces.py` leaves them out of the shell.
- Street doors are open. [window_holes.py](../../../../tools/city/window_holes.py) finds the dark window panes that are holes.
  The game still stops the player at the doors, because there are no rooms to walk in.

## Recheck

Run these from the repository root with Python 3.12, Shapely 2.1 and Pillow 11 or newer.

    python project/tools/city/verify.py --report .local/full-city/readings.json
    python project/tools/city/overlay.py .local/full-city/readings.png --scale 5 --numbers

The report lists neighbors, areas, offsets in metres and pixels, intersected
lots for each stair path, scale checks and minimum centre-line clearance.
These checks do not exercise the player, account for fixtures or verify a
floor connection. Keep the source overlay in private review.

## Restore a plan without the photographs

The [coordinate register](../../../../tools/city/register.py) assigns each lot,
street, entrance, roof and trace an ID. A prefix such as `route/` identifies
the layer. The street index groups segments that share a name. An unnamed
lane keeps its route ID. The estate outlines extend beyond the resident sheet.

1. Run `python project/tools/city/build.py --check` against the current game files.
2. Run `python project/tools/city/register.py .local/city.zip` with Node installed.
   Use a new file for each revision. The register reads the occupied shells and
   checks both openings of the workshop bridge at their actual game level.
3. Copy the bundle and [replay.py](../../../../tools/city/replay.py) together.
   Run `python replay.py city.zip --restore redraw` in a new folder. Only Python
   is needed. Open `redraw/resident.svg` and compare against the saved plan.
4. Run `python replay.py city.zip --lookup building/tai-chang-8` for an example.
   Use `roof/tai-chang-8` to see how the height was chosen.

The SVG shows the source readings. Raw pixels, estimated HK1980 grid points,
local game coordinates and the actual fitted blocks are separate. Each
`city/data` file recovers a compiled part of the blockout including collision.
Keep the matching game revision to supply the detailed buildings, actors
and rooms. Repeating an observation exactly does not settle the unknown parts
of the drawing. Preserve the original uncertainty when making a new edition.

## Use the plan during the walk

Press M or tap the round map. Drag the plan or use the arrow keys. Pinch,
use the wheel or press + and - to zoom. Full city includes the estate. Find
Mei centres the map on her. Close it with M, Escape or the close button.
Settings can keep the map upright, turn it with the camera or hide the dial.
M still works with a hidden dial. Use `?map=off` to omit both during capture.

The white arrow shows the camera heading. Above ground it projects Mei
onto the ground drawing. Red entrances, brown approaches and black stair
dots are source readings. The gold walk follows the fitted game route.
Dashes flag estimates. The blue dot near 8 Tai Chang Street is provisional.
Some doors stay closed and no stair dot proves a connection upstairs.

The portable archive includes `chart.json` from version 3. The reader
still restores the eight original tables from a version 2 archive.
Run `node project/tools/city/check-map.mjs` and repeat with `wk` for
the phone and desktop controls. Check real movement and overlays in game
separately, including the existing workshop crossing at 24.64 m.

## Roof geometry review

Use Node 22.13 or later for the CPU study. Give each attempt a fresh folder.

    node project/tools/city/study.mjs .local/study-01
    node --test tools/visual-review/geometry.test.mjs

Add view names after the folder to select just those cameras, for example
`frames terrace shelters`. Each PNG uses the game's city triangles with
plain diagnostic colours. The adjoining JSON records the camera pose and
the number of visible pixels for each owner. This checks silhouettes and
occlusion. It omits retained scenery, materials and the game lighting.
Use the live scene for walking, lighting and review of existing buildings.

The south panorama establishes a front, not its depth. In
`south-elevation.json`, keep uncertain upper walls and the red-letter
band at No. 86 separate from roof levels. The oblique reading affects
the front height only when its identity is clear, the x residual is at
most a third of the projected bay and the height difference is at most
2 m. These are working rejection tests. They cannot confirm a corner.

`south-details.json` records the observed spans and estimated returns.
Each supported fitting belongs to a roof, enclosure or parapet. Window
screens sit over a solid placeholder. Only a separate access check can
open a room. Version 4 adds the stepped profiles to the plan. Version 5
includes `fixtures.json` and a matching map record for each new fitting.
Keep the earlier editions. The reader verifies the original SVG and
restores the corresponding set of tables for each version.
