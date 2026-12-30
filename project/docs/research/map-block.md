# Map block for the 1:1 rebuild

Check the [shop map](shop-map.html) and [address register](shop-addresses.md) before assigning tenants.

The current lane follows the resident plan. The 26 m interval between junctions is an estimate. See [the map transform](../../world/kowloon/survey/map.ts).

## Chosen block

The north-central block on Tung Tau Tsuen Road, in the resident plan (public/references/study-3.png), from the units numbered 15, 16 and 17 and the road entrance beside them, down the orange lane and east along the north side of the Old People's Centre compound.

Why this block:
- It has street access: units 15 to 20 front Tung Tau Tsuen Road, and an orange alley mouth opens off the road between them.
- The alley is narrow and runs between numbered units with possible entrances marked by red triangles. Brown lines also appear in the plan. Keep those lines as evidence with their endpoints until their meaning is established.
- It has perimeter units: their fronts face the road and their backs face the alley. That is the case the back-to-back rule covers.
- It borders the big white compound (the old yamen, now the Youth Centre and Old People's Centre), a landmark that can be matched against the 1965 survey.
- The existing north approach already lands on this edge (approach/README.md), so it needs the least rework in the scene.

## Scale

- The 1965 survey (grs8.jpg, 3070 x 2326 px) has a scale bar: 0 to 600 ft spans x 235 to 1140 in a crop starting at x 921. That is 150.8 px per 100 ft, so 1 px = 0.202 m at full size.
- The north edge of the city runs about 941 px, which is about 190 m.
- The resident plan has no scale bar. Calibrate it by fitting the same north edge (about 190 m) and the Old People's Centre compound, then check one lot width against the survey. Record the factor here once measured.

## Method

1. Crop the block from the resident plan at 4x with a pixel grid, and read the corners of each numbered unit and the alley edges.
2. Write the corner points in metres. Use the red triangles as entrance
   candidates. Trace brown lines and black dots separately. Check the
   [entrance and passage rules](../scene-workflow.md#entrance-and-passage-symbols)
   before assigning a route or pipe to those marks.
3. Generate walls, floors and openings from the data. Do not hand place boxes.
4. Place shops and rooms into the real units, using the cross sections for what goes on each floor.
5. Compare against the photographs for each view (blue1, blue2, study-0, study-1, study-4, city2, city3).

## State

The [plan data](../../world/kowloon/north-block/plan.ts) includes both alleys
and the cross lane. The fitted scale is an estimate. See the scale check below.

## Route evidence

For each change, record the location, source and date if known, visible
landmarks, supported dimensions, estimates, decision and walk result.
Keep private captures local. Update the entry when evidence changes.

### Cross-lane panel (2026-12-19)

A large flat grey panel stood in the cross-lane view (camera at the lane start, looking east) in the reviewed build. It is absent now that the wall stair, its roof and its two doors are off, and the same camera shows none, so it was the stair gallery geometry (the 0.95 by 1.96 m doors or the roof sheet), not a lane wall. The cross-lane view is still nearly black in both builds: only alley B has lamps.

### Alley B stair and gallery - open question

- **Plan.** On the [resident plan](../../public/references/study-3.png), follow
  the orange lane from Tung Tau Tsuen Road near units 15 to 17, past the
  cross lane near pixel (518, 211). The band is continuous. It does not
  establish an upper connection or rule one out.
- **Placement.** At commit `6a166d6` the model starts a stair 13 m along
  alley B and joins two flights with an 11 m gallery at 2.9 m height.
  These are model settings. The cited [study 1](../../public/references/study-1.jpg),
  [study 4](../../public/references/study-4.jpg) and [blue 5](../../public/references/blue5.webp)
  have no documented landmark match locating both flights here.
- **Reported obstruction.** The stair obstructs the lane and boards appear
  across the upper route. Awnings at 3.0 to 4.2 m could intersect the
  walking space above the gallery. Check their actual positions in play.
  The 1.8 m lane width is a gameplay choice, not a measured clearance.
- **Decision, 2026-12-19.** The user reviewed the A/B (19 of 22 pairs favoured the candidate) and said to remove the stair and gallery if no reference evidence places them. None does, so `stairEnabled` is false in `elevation.ts`: the stair, gallery, doors, drain-side stair walking and the awning filter are off, and the lane is back to 1.5 m. The model stays in code for a future location match. Route test after removal: ground route open both ways, cross lane open both ways (.local/reviews/lane-ab/route-no-stair.json).
- **Earlier note.** Require a location match and evidence of both
  landings before accepting this connection. Otherwise preserve the
  continuous ground path and keep the speculative connection out of the
  historical layout. Record the route check in both directions, including
  the cross-lane turn. No walk result is claimed here.

## Judging the layout against the map

Run `python -I tools/map-trace/judge.py --min 95`. A score of 95 or above
is required for the plan check. It does not verify stair placement, overhead
clearance or the playable route. Check those separately before acceptance.

- Alley trace on map: alley points sit on the orange or peach bands.
- Lots on building fill: outlines do not cover alley bands.
- No overlaps: lots do not overlap each other or the alleys.
- Lot coverage: ground within 8.6 m of the alleys (west of plan x 575) that a lot covers.
- Every lot has a door side: it touches the road or an alley.
- Lot edges on map lines: outline edges lie on lines drawn on the plan.
- Resources recorded: the references and the texture queue entry exist.

Tools: `lots.py` finds cells, `discover.py` adds missed ones to `seeds.json`, `refine.py` snaps them to the drawn lines and writes `lots.ts`, `snap-alleys.py` centres the alley lines on their bands.

Last run (2026-12-19):

```
alley trace on map            99.0
lots on building fill         96.7
no overlaps                   97.0
lot coverage                  35.7
every lot has a door side     93.3
lot edges on map lines        78.7
resources recorded           100.0
TOTAL                         82.8
```


Last run (2026-12-19), accepted at 95 or above:

```
alley trace on map            99.0
lots on building fill         99.6
no overlaps                   97.2
lot coverage                  89.5
every lot has a door side    100.0
lot edges on map lines        97.5
resources recorded           100.0
TOTAL                         97.1
```

Cells come from `cells.py` (line segments on the plan) plus a few hand seeds, then `discover.py` and `refine.py`. The north block is the default playable map.

## Texture trials

`tools/textures/comfy-trial.py` sends a prepared photo crop to any running ComfyUI over its HTTP API (default port 8188, no shared folders) and saves private trials under `.local/photo-trials`. First run: an alley floor crop from study-4, three seeds at strength .55. All three show deep pits and puddles but also baked reflections, so they are references for the relief, not installed textures. Before installing one, remove the reflections, make it tile and score three variants as `docs/textures/common.md` says.

## Default view

The site opens the north block by default. Use `?area=lane` or any `?start=` link for the old lane, which the checks still use. Shops open onto Alley B through notches in the ground floor (`shops.ts`). Hop Kee Cycles is on lot 3. The hair salon, Uncle Keung's and the noodle factory stand in a row on lot 7. The salon is one long room along alley B with its door on the cross lane and a shut storage room behind its far end (`shops/barber`). The dental clinic is on lot 6 at the far east end of the cross lane.

## Elevation and light

- **No elevation map exists for the 1980s.** The Lands Department open data has Kowloon Peninsula sheets for 1963 and 1970 only. The 1970 sheet (HE08, 1.7 m a pixel, downloaded to .local/maps and not committed) shows Kowloon City with no contours or spot heights, so the site is treated as flat. The 1965 survey and the 1985 map give no heights either.
- **The climbs in the photographs are stairs to upper levels and sills**, not slopes: study-1 (steps beside a shop), study-4 and blue5 (a flight up the side of a lane), blue3 (a stair over a shop counter). Floors also dip to a drain channel (study-0, moma96, blue5).
- **Light:** lanes are dark by day because 10 to 14 storey walls stand about 2 m apart, with awnings, cables and pipes over the gap. In the block the sky and sun fade out with enclosure (`preview.ts`, `enclosure`), so the lane is lit by tubes, doorways and shop light only.

## Walking it

Open `?preview=block&walk=1` to walk Mei along Tung Tau Tsuen Road, alley B and the cross lane (WASD, drag to look). Mei can also walk every open gap between the lots. Lots are solid until their units get doors.

`collision.ts` reads the walkable ground from the meshes: anything drawn between 0.22 m and 1.45 m blocks, so new props need no collision code. Shop rooms keep their own rules. `yard.ts` closes the edges of the block, dresses the lot backs and floors the gaps. The edge walls are invented to hide untraced ground and butt against the towers in `neighbours.ts`. The code is in `north-block/walk.ts`.

## Scale check

At 0.27 m per pixel the lots measure 6 to 15 m along the road and 6 to 15 m deep. Lot 9 holds units 15, 16, 17, 45 and 46 in 14.6 m, so about 2.9 m a unit, which matches a narrow shop front. The traced alley is 43 m long and the block fits inside the city's 190 m north edge. The scale is kept. Re-check it if a lot with a known unit count looks wrong.

### Verification, 2026-12-19

- **Plan.** The north edge of the resident plan (study-3.png crop) runs about 702 px along the orange boundary, so 0.27 m per pixel gives 190 m. That is the fit, not a test.
- **Independent figures.** The 1965 survey scale bar gives the same north edge as about 190 m (above). A published description of the 1898 walled city gives a parallelogram of about 700 ft by 400 ft, roughly 213 m by 122 m, and about 2.6 ha (my conversion, [Wikipedia](https://en.wikipedia.org/wiki/Kowloon_Walled_City), reports vary). The 1985 city is not the 1898 wall, so this brackets the scale and does not pin it.
- **Result.** 0.27 m per pixel is supported to about plus or minus 10 percent. If the long edge is closer to 213 m the plan would be about 11 percent larger (0.30 m per pixel). Nothing in the model depends on one lot being exact, so the scale stays at 0.27. Measuring the survey's north edge directly on grs8.jpg would narrow this and has not been done.
- **Lane width.** The orange lane band on the plan is about 8 px (2.2 m at this scale), against 1 to 1.5 m in the photographs, so the plan draws lanes about 1.5 times wider than they are. The model's 1.5 m lane follows the photographs.

### Back lanes at 11A

Follow the outside walls and the narrow lane beside 11A on the resident plan.
A service line runs across the interior to a black dot and a red door marker.
The first trace split off this strip as lot 11. The reviewed trace keeps 11A
together as lot 17 and follows the wall of lot 10 across the lane. These are
model IDs. The plan gives no height for either building.

### Shop buildings and adjoining lots

The resident plan supplies the ground outlines. The game places seven shops in
five of them. Lot 7 holds the hair salon, provisions shop and noodle
factory, lot 6 the clinic, flush on the straight part of its west wall with its washing place in front, lot 9 a stair, lot 2 the repair stall, lot 3 the bicycle
shop and lot 13 the sundry store. Their addresses, interiors
and upper floors are inferred. The clinic and store sit off-centre along
their walls so the back corners fit inside their lots.

All 16 traced footprints were checked against the plan. At the edge of the
play area, lots 5, 6 and 14 stop where the surrounding scenery begins.
Run `node tools/map-trace/check-shop-routes.mjs` from the project root to
check that Mei can reach each interior from the road. Background towers
and perimeter walls still approximate the city beyond this block. See the [plan overlay](../../public/progress/textures/north-block-footprints.webp).

## Room placement evidence (December 17, 2026)

Reviewed 2026-12-17 against the [1985 plan](https://www.chunghwabook.com.hk/blog/detail/id/404), [section detail](https://i.redd.it/2lqlnngndgad1.jpeg) and [SCMP cutaway](https://2014.sopawards.com/wp-content/uploads/2014/06/City-of-anarchy.pdf). These show routes and examples of mixed uses. They do not establish a tenancy list for one building.

Kwong Ming has a [documented noodle workshop](https://www.theguardian.com/artanddesign/gallery/2024/nov/19/inside-kowloon-walled-city-in-pictures). Barber, provisions, meters, WC and standpipe locations are inferred. Keep tenant addresses fictional unless dated evidence identifies the building.
