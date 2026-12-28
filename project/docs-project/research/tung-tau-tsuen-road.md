# Tung Tau Tsuen Road

**Experimental work is paused. Main work is on the original scene** (owner, 2026-12-24). The road that counts is the
one in the original scene, `world/kowloon/ground/tung-tau-tsuen/shops`, opened with `?start=road`. Everything below
that speaks of the block, `?preview=block` or `road-plan.ts` records the earlier experimental build; its objects and
its estate are now used by the original road, as the next section says.

## Original scene, 2026-12-24

| Item | Before | Now | Source |
| --- | --- | --- | --- |
| Carriageway | 7.3 m, two lanes | 12 m kerb to kerb, four lanes: kerb lanes for standing vehicles, two middle lanes for traffic | Resident plan, U24 |
| Far side | Three separate blocks behind a yard wall | Mei Tung House: podium of shops with the slab set back on its deck, 5.9 m behind the far kerb | Plan, 1989 aerial, Commons 2007 to 2021 |
| Far pavement | 2.5 m | 7.4 m, to the podium shop fronts, with the market | Photographs of the podium shops |
| Corner tenements across the road at both ends | Painted blocks | Removed: the slab runs there | Plan |
| Standing vehicles | One taxi | Box lorry, stake lorry, red lorry, light bus, van, four cars, motorbike, two handcarts | P03, P06, photo guide |
| Kerb objects | Lamps, railings | Hydrant, KENT sign, name squares, orange flag, kerb goods, litter bins, kerb post, signals, bus stop, striped board, rail notice | P03, P06 |
| People | None on the road | Four from P03 and P06, and the market's keepers and shoppers | P03, P06 |
| East of the walk | Painted tenement | Corner store with the Coca-Cola board and three white hung boards on its face | P03, P06 |

Where things stand is data in `shops/plan.ts` (`kerbParked`, `standing`); `shops/photo-cutouts.ts` builds them and Mei
walks round them. The estate, the market and the washing hang in a group moved 0.8 m north, because the block's road
was measured from a kerb at z -2.6 and this road's kerb is at -3.4.

Open on the original road: the 5.6 degree turn east of the gate is not applied; the new objects have no narration
lines; the lines for the removed estate wall and yard remain in `game/documentary/lines/road.json`; the stage is still
58 m long.

The road along the north edge of the City, in front of the [north block](map-block.md). The road layout is data in
[road-plan.ts](../../world/kowloon/north-block/road-plan.ts). Use `?preview=block&walk=1&start=road` to walk it.

## References and dates

| Reference | Date | Used for | Limits |
| --- | --- | --- | --- |
| Resident plan, `public/references/study-3.png` | Mid 1980s, undated | Building line, kerbs, road width, alley mouths, estate outline | No scale bar. 0.27 m a pixel, about 10 percent |
| 1965 survey, `public/references/grs8.jpg` | 1965 | Scale of the north edge, about 190 m | Too early for buildings |
| Ian Lambot aerial, `research/photos/mei-tung-1989-aerial.jpg` | 1989 | Slab across the road: three lengths, heights, cores, gap to the City | Oblique. No plan dimensions |
| Greg Girard facade, `public/references/study-5.jpg` | 1987 | Sign density, cages, shop row | One stretch, address unknown |
| U01, U04, U05 | About 1989, colour | Taxis, light bus, vans, fruit stall, corner awnings, cage colours | Exact corner unverified |
| U22, U25, U26 | Late 1980s, black and white | Pavement dining, bakery with steamers, stake lorry, bus, van, sign frames | Dates unconfirmed |
| U24 (HKHPDB 14424) | Unknown, before 1990 | Four lanes, kerb railings both sides, box lorry, saloon car | Police vehicles are an event, not daily traffic |
| U06 | Late 1980s | Estate facade: piers, balcony fronts, globe lamps | Exact block unverified |
| City of Darkness pp. 83-85, 172, 178-179 (private library) | Before 1993 | South Garden restaurant, Chung Fat cafe, taxis at the kerb, night signs | Scans stay private |
| Housing Authority, [Mei Tung Estate](https://www.housingauthority.gov.hk/en/about-us/publications-and-statistics/housing-dimensions/article/20170714/20170714_newmoves4.html) | 2017 | Mei Tung House 1974, 12 storeys. Mei Po House 1983, 8 storeys. Old Slab type | No dimensions |
| [Wikipedia, Mei Tung Estate](https://en.wikipedia.org/wiki/Mei_Tung_Estate) | Read 2026-12-24 | Says both old houses were demolished by 2022 | The block is gone today but is well recorded before 2022 (rows below) |
| Commons: [Mei Tung House west](https://commons.wikimedia.org/wiki/File:Mei_Tung_Estate_Mei_Tung_House_west.jpg), [east](https://commons.wikimedia.org/wiki/File:Mei_Tung_Estate_Mei_Tung_House_east.jpg) (Wrightbus, CC BY 3.0) | 2007-11-28 | Two storey podium of shops with flats over them; slab of 8 storeys set back on the deck; deck railing; screen-block end bays; three storey podium at the east end with the estate name | Paint (orange, green) is later than 1989 |
| Commons: [Mei Tung Estate overview](https://commons.wikimedia.org/wiki/File:Mei_Tung_Estate_Overview_201010.jpg) (Wing1990hk, CC BY 3.0) | 2010-10-04 | Whole block from above: long slab on a longer podium, low podium running on to the west | |
| Commons: [2021 03 part1](https://commons.wikimedia.org/wiki/File:Mei_Tung_Estate_2021_03_part1.jpg), [part3](https://commons.wikimedia.org/wiki/File:Mei_Tung_Estate_2021_03_part3.jpg), [part4](https://commons.wikimedia.org/wiki/File:Mei_Tung_Estate_2021_03_part4.jpg) (Qwer132477, CC BY-SA 4.0) | 2021-03-30 | Shop bays with roller shutters and name boards between white piers, thin canopy, windows with a painted panel under each, kerb railing, concrete road slabs | Shops already cleared; road surface is today's |
| Google Street View history, frames supplied by the owner | 2019 to 2022 | Second floor of flats on the east podium, covered passage and stair entrance at the joints, recessed screen-block cores, blank east end walls at Pui Man Street with a taller core behind | Used for shape, floors and windows only. Not stored in the repository, not used in textures |
| Period aerial of the city from the south-west, supplied by the owner | About 1989 | The slab starts near the city's west corner, runs about seven tenths of the north side and steps up to the east in three near-equal lengths | Traced by eye against the city's corners; good to about 10 percent |

Street View would not render in the capture browser; the owner supplied frames from its history instead. The block's
shape, floors and windows follow those frames and the Commons photographs. Its 1989 paint is not recorded: the cream
of the 1989 aerial is kept and the later orange and green panels are shown in muted tones. The podium shop names are
invented.

## Plan overlay, 2026-12-24

The game's road lines were drawn on the plan with the transform in `plan.ts`, and the game was captured from above.

| Item | Plan and photos | Game before | Now |
| --- | --- | --- | --- |
| Carriageway | 12 m kerb to kerb, four lanes (U24) | 28 m | 12 m |
| City kerb | 2.6 m from the building line at the alley mouth, widening to about 5 m at the west end | 2.6 m, straight | Unchanged. Widening open |
| Slab face | 5.9 m behind the far kerb | 21.6 m behind it | 5.9 m |
| Slab | A podium on the road (shops, one floor of flats over them, two at the east length) with the slab of 8 storeys set back 5 m on its deck; screen-block cores at the joints; blank east end (Commons 2007 to 2021, Street View history) | One grey 9 storey slab of balconies, 140 m long, 21.6 m back | Built as described, 10 storeys in all (8 at the west length), cream |
| Far pavement | Kerb railing, few trees (U24, aerial) | Railing, 22 trees, park shelters | Railing, 11 trees, shelters removed (no evidence here) |
| Road bend | The road turns about 20 degrees at x -44 | Straight | Open. The block west of x -44 is scenery |
| Alley mouths | Blue arrows at x 0, about -20 and about -38; another near x 40 | Alley B at x 0 only | Open |
| Slab porches | Two stair porches on the south face | None | Open |
| Building line | Steps forward about 1 m at units 19A and 24 | From the traced lots | Not rechecked lot by lot |

### Second overlay, same day

The plan was warped onto a top-down capture taken from 1,500 m (0.107 m a pixel) and the plan's lines were measured
along the road. Private working images: `.local/ttt/blend-*.png`. Roofs lean up to 1.3 m at the edges of that view.

| Item | Plan | Game before | Now |
| --- | --- | --- | --- |
| Road east of alley B | Turns 5.6 degrees north: city kerb 2.8 m off the axis at x 2, 4.1 at x 15, 6.0 at x 35, 8.0 at x 55 | Straight, so up to 5.4 m out at x 55 | Turned (`road-bend.ts`): ground, kerbs, railings, lamps, vehicles, stalls, people, passing traffic and the walk limits |
| Lot fronts east of x 12 | Step forward with the road, 2.4 m at x 16 and 4 m at x 40 | Straight | Fronts of the regular row turn with the road; their backs stay |
| Far kerb | 15.5 m off the axis at x 0, 18.7 at x 39 | 14.6, straight | Turned |
| Estate face | 19.8 m at x -35, 21.5 at x -3, 24 at x 21 | 20.5, straight | 22 m at the alley, turned east of it |
| Estate stair halls | Two, in the south face, at x -51 to -35 and x -3 to 7 | Joints at x -73 and -27 | Joints at x -43 and 2 |
| Alley mouths | x -43.5, -19.5, 0, about 40.5 and 60 | Alley B only | Open. The regular plots have boundaries near -38.7, -19.5 and 38 but no gaps |
| Lot boundaries on the front | -61, -55, -50, -44, -40, -32.5, -29, -20, -11, 0, 11.6, 16.5, 22, 27.3, 31, 37.5, 46, 53, 60, 66 | Random widths of 5 to 11 m outside the traced lots | Open |
| City kerb west of the alley | 2.4 m of pavement (kerb 0.5 m off the axis, fronts 1.9 m inside it) | 3.9 m of pavement | Open |
| Road west of x -44 | Turns about 20 degrees the other way | Straight scenery | Open |

## Centre block and right-hand boards, 2026-12-24

From `public/references/study-5.jpg`. `shops/centre-block.ts` dresses the fifth to eighth storeys of the eastern bay
(x 14 to 17.2) with the photograph's beige block: two built-out bays, joist ends, drying racks, windows, small
washing, a drain pipe and brackets. The pieces are in `components/architecture/enclosed-bay`. `shops/right-signs.ts`
adds the plant, brass side bars, braces and dark awning edge among the copied boards. The photograph's order and
shapes are copied; widths are squeezed to fit one bay, and depths, colours in shade and which building it was are
inferred. `frontage.ts` calls both (until 2026-12-25 neither was called, so none of it showed). The board
for 德源牙科 hangs in front of the eating-house board, and the black and gold board sits back behind the skin clinic's
board, as photographed (`at` in `shops/city4-boards.ts`). The dark awning climbs in front of the low boards.

As of 2026-12-25 `centre-block.ts` and `components/architecture/photo-balconies` are not placed in the game. The
photograph's upper floors are drawn by `study5-front.ts`, `study5-upper.ts` and `girard-floors.ts`, all called from
`frontage.ts`. The centre block's projecting glazed bay is in `study5-front.ts`, made with `projectingBay` from
`components/architecture/enclosed-bay`.

## Shops and vehicles, 2026-12-24

Five gated bays that the stalls, carts and awnings leave free are dressed as shops (`road-shops.ts`, bays listed in
`road-plan.ts`). The bays are at x 41.6, -42.9, 51, -53.7 and 60.9, so none stands near the start of the walk. Each
has a name board, goods on the pavement, an open gate and a keeper. A bay is skipped when a prop or a wall stands in
its strip of pavement. Goods come out 1.1 m from the wall; the pavement there is about 4 m deep, so the walking route
stays clear.

| Shop | Evidence for the trade | Invented |
| --- | --- | --- |
| Bakery with drum stoves and steamers | U22 | Name, bay, bun case |
| Fruit | U04 | Name, bay, crates |
| Cafe with Coca-Cola board, counter, phone, cigarette shelf, calendar leaf | U04, blue3 (March 1989) | Name, bay; the counter stands at the shop mouth, not inside |
| Grocer with rice sacks, tins, oil | General period practice only | All of it |
| Hardware with brooms, buckets, basins, rope | City of Darkness p. 82 (brooms) | Name, bay, stock |

Each trade is its own module in [world/kowloon/north-block/road-fronts](../../world/kowloon/north-block/road-fronts), built facing +z
with its wall at z 0, so the original scene can place one without loading the block. `road-shops.ts` only places them
and their keepers. The fronts need `loadGoods()` and `loadProduce()` first. The scores below predate the rebuilt fronts.

Vehicles parked or standing (`road-vehicles.ts`): two taxis, a public light bus, a double decker at a stop, a box
lorry, a stake lorry, a van, two saloons, two hatchbacks, a motorbike and two handcarts. The code refuses to build if
one overlaps another object or blocks the mouth of alley B. Kinds follow U24 and U25; places and the lorry's company
name are invented.

Scores from a separate checker (Sonnet 5.6, out of 100, shape and surface only) are low: shops 17 to 27, keepers 34,
vehicles 27 to 57, road 50, slab 33, far pavement 28. The shapes are simple code-built solids. Reaching the realism
goal needs modelled and photo-textured pieces (Hunyuan3D then Blender); that is not done.

Still open: pavement dining tables (U22), alley mouths at x -20, -38 and 40, the city kerb widening, the road bend,
slab porches, lane markings, a lot by lot check of the building line and floor levels, and women and seated people
among the keepers.

## Estate market, 2026-12-24

The owner asked for the estate side as a busy market with the boards copied from the photographs.

| Bay (x) | Board as read | Source | In the game |
| --- | --- | --- | --- |
| -12 | 公利食品公司, red on white | Street View history frame | Board, shelves, cartons and oil tins at the door. The first character is hard to read |
| -8 | 美東單車行, red brush on cream | Street View history frame | Board, wheels and frames in the opening, two bicycles outside. The third character is hard to read |
| -4 | Cream awning lettered 美東 ... 零件部, yellow board 零件部 | Street View frame, Commons 2021 part3 | Awning with a lettered edge, stock racks, tyres outside. The small blue lettering between is not legible and is left out |
| 4 | 房屋署辦事處 美東邨 | Commons 2021 part3 | Board, glass doors, notice board |
| 8 | Red and white striped awning over a shut shutter | Street View frame | As seen |

A fifth board (four characters, red on white, over a shop hung with posters) could not be read with confidence and is
not copied. Every other podium board is invented. The boards are from 2007 to 2022; the 1989 tenants are not recorded.
Three produce stalls, eight people and where each thing stands are invented. `estate-market.ts` refuses to build if
anything overlaps a tree, a lamp or another object.

## Kerbside cutouts, 2026-12-24

From two 1980s photographs in the scene database (P03, the junction with Tung Tsing Road, and P06, the road front).
Scores are from a separate checker (Sonnet 5.6) against those photographs.

| Object | Source | Score | Worst fault |
| --- | --- | --- | --- |
| KENT store box sign | P06 | 58 | Crest too small and plain; hangs on a post, not braced to the building |
| Kerb post, white over yellow | P03 | 55 | Too thin and smooth |
| Traffic signal | P03 | 42 | Dim lenses read as lit; plain box head |
| Red lorry with headboard | P06 | 40 | Blocky cab; headboard characters are invented (not legible in the photo) |
| Fire hydrant | P06 | 22 | Scored while hidden behind a stall; since moved to x 29.4, not rescored |
| Orange litter bin | P03 | 18 | Plain box, no opening or mount |
| Kerb clutter (buckets, cartons, bag) | P06 | not scored | Too small in the capture |
| Estate podium, grey concrete as in P03 | P03 | 35 | Flat repeated tile, blank end wall |
| Estate slab | Commons 2007 to 2021 | 44 | No depth, bays repeat |
| Copied boards | Street View frames, Commons | 52 | Clean lettering, no paint texture or fixings |
| Market stalls | invented | 30 | Sparse, identical tables |
| Market people | invented | 27 | Stiff, arms down |

## Estate front in depth (2026-12-25)

The flats over the shops and the slab's lengths are no longer painted on a flat face. `north-block/estate-front.ts`
builds walls with openings; `components/architecture/estate-flat` builds the recessed steel casements, louvres,
glass, curtains, balconies with rails, window coolers, sill clutter, washing and stain marks, merged by material. The
end bays have built screen blocks. Lighter graphics keep the painted front. The balconies (two 3.2 m bays in every
four), window grilles, curtains, colours and every household's things are invented: no 1989 view of the front is
close enough to show them. No photograph is used as a texture.

## Invention

Shop names, goods, keepers and where each vehicle stands are invented unless a row above cites a photo.

## Girard's pavement, second pass (2026-12-24)

The entries of the `study-5` photo list for the road, pavement and people were checked against the road. Most were
already there. Added: a striped passer-by, a furled white and green canvas, a heap of red and black bags by a green
bin, a red tin, a yellow post, the long dark pole on the handcart and a sack truck for the man in the vest. The code
is `shops/front-life.ts` and `front-figure.ts` (moved here from `north-block/road-front-life.ts`) and
`components/props/kerb-things`. The photograph shows each of these in a few pixels, so their detail is inferred.

## Front lots and alley mouths from the plan (2026-12-24)

The two rows of regular plots on the road now take their widths from the plan's lot lines instead of random widths.

| Item | Before | Now | Source |
| --- | --- | --- | --- |
| West row lot lines (x, m) | random 5 to 11 m plots | -70, -66, -61, -55, -50, -44.25, then -42.75, -32.5, -29.5 | resident plan, read 2.5 to 7 m inside the building line |
| East row lot lines (x, m) | random 5 to 11 m plots | 12, 16.5, 22, 27.3, 31, 39.75, then 41.25, 46, 53, 59.25, then 60.75, 66, 70 | same |
| Alley mouths on the road | alley B only (x 0) | also x -43.5, 40.5 and 60, each 1.5 m wide | plan's blue arrows |
| Road shops | bays near x 41.6, -42.9, 51, -53.7, 60.9 | bays at x 43.6, -47.1, 49.5, -52.5, 56.1 | bays moved with the lots; which bay held which shop is still invented |

Limits: the new mouths are open for their first 12 m only, because the plots behind the front row are not traced. The plan's
mouth at x -19.5 falls in the traced lots around alley B and is not opened. The plan is good to about 10 percent, so a lot line
can be half a metre out. Parked vehicles and kerb objects now slide east to the next clear place, or are left out and named in
`globalThis.roadVehiclesLeftOut` and `roadKerbsideLeftOut`, instead of stopping the build when a lot change moves a prop.

## Photo fittings (2026-12-24)

Built in `road-photo-fittings.ts` and `road-vehicles.ts` from the two 1980s road photographs (scene database P03 and P06).
Scores are from a separate checker (Sonnet 5.6) against the photographs, out of 100, ignoring lighting.

| Object | Source | Round 1 | Round 2 | Worst fault left |
| --- | --- | --- | --- | --- |
| Dentist name squares up a post | P06, beside the KENT sign | 62 | 58 | squares now too small and gapped; round 1 size was closer |
| Kerb railings, city and estate side | P03 | not seen | 45 | too sparse and clean; the photo's are darker and denser |
| Walker with a red bag | P03 | not seen | 35 | the photo shows a woman, the street figures are all men; bag is a ball |
| Man in a white shirt at the kerb | P03 | 70 | - | plain forearms, wrist seams |
| Washing poles on the estate | P03 | 38 | 48 | still too tidy and sparse; poles too short |
| Red lorry: hood, two characters, maker's band | P06 | 50 | 52 | hood too boxy; single headlamps; blank windscreen |

The six characters on the name squares and the two on the lorry are read by eye from a 640 px photograph and may be wrong.
Where each object stands along the road is invented. The box lorries' windscreens sat behind the cab skin and were hidden;
they are now 5 cm further out.

### Refinement round 3 (2026-12-24)

| Object | Before | Now | Worst fault left |
| --- | --- | --- | --- |
| Kerb post | 55 | 72 | stepped cap on top; paint too clean |
| Dentist name squares | 58 | 66 | lettering heavier than the photo's brush; stands clear of the buildings |
| Litter bin | 18 | 55 | hood is a plain half drum; no side frame |
| Walker with a red bag | 35 | 52 | still a man for the photo's woman; bag too stiff |
| Kerb railings | 45 | 45 | reads as short separate panels; the photo's is one long run with a curved end |
| Red pillar hydrant | 22 | 32 | photo has a swan-neck head and a flared foot; ours is a plain dome |

### Refinement round 4 (2026-12-24)

| Object | Before | Now | Worst fault left |
| --- | --- | --- | --- |
| Red pillar hydrant | 32 | 66 | outlet cap too big; foot is a tall bell, not a thin wide flange |
| Kerb railings | 45 | 52 | end still square (the curved return does not show); board too clean |

Twelve road cutouts are recorded in the scene database as `north-block/road-*` with their photo and box. Grades are not in
the database (it takes them only through a started run); they are in this file and on the review page.

### Two men from P06 (2026-12-24)

| Object | Score | Worst fault |
| --- | --- | --- |
| Man squatting at the kerb | 25 | arms hang stiffly behind the knees; vest sits on the body like a shell; nothing in his hands |
| Man in a white shirt at a shop front | 46 | faces sideways with an open palm, the photo has his back turned; forearm seams |

Both use the shared street figures with bones turned by hand. Positions are invented.
# Tung Tau Tsuen Road: plan and game

Source: the [resident plan](../../public/references/study-3.png), which also
draws both sides of the road and the face of Mei Tung House. The plan is not
dated here and has no scale bar. The scale of 0.27 m per pixel is the fitted
value in [plan.ts](../../world/kowloon/north-block/plan.ts), about 10 percent.

## Draw the overlay

    python3 -I tools-project/map-trace/road-overlay.py .local/road-overlay.png

Orange is the plan's city-side road edge, magenta its far kerb and red the
slab face. Blue, cyan and purple are the game's kerb, far kerb and slab
face. Green is the game's building line. The picture holds the plan, so it
stays local.

## Differences

Game x runs east from the mouth of alley B. z is negative to the north.
Metres.

| Line | Plan | Game | Difference |
|---|---|---|---|
| Carriageway width, x -90 to 20 | 13 to 16.5 | 26.6 | game 10 to 14 m too wide |
| Far kerb at x 0 | z -15.8 | z -29.3 | game 13.5 m too far north |
| Slab face at x -40 to -10 | z -20 to -23 | z -38 | game 15 to 18 m too far north |
| City road edge at x -40 to 0 | z -1 to 1.7 | kerb z -2.7 | close |
| City road edge at x -90 | z -13.4 | z -2.7 | the plan bends north, the game is straight |
| City road edge at x 40 | z -7.6 | z -2.7 | the same, to the east |

## Limits

- The plan lines were read by eye, to about 0.5 m.
- The plan's road edge may be a kerb or a property line. It does not say.
- The game keeps a straight road. Bending it would move every lot, vehicle
  and walking limit on it.
- No photograph has been matched to check the widths.

## Edge pieces from study-5, 2026-12-25

[shops/study5](../../world/kowloon/ground/tung-tau-tsuen/shops/study5) builds what Greg Girard's 1987 photograph shows at
the foot of its left edge and of its right edge tower, on the first two storeys over the shops. The east end of bay 9
takes part of two front cells (`study5Taken`); the cages there keep to what is left. The second floor up is built by
`shops/study5-front.ts`, which replaced the saved pieces for those floors. Places along the road follow the boards'
mapping. Heights, sizes, widths and hidden sides are inferred. The right tower's foot is mostly hidden by name boards.
