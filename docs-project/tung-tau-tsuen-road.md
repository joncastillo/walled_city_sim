# Tung Tau Tsuen Road

The road along the north edge of the City, in front of the [north block](map-block.md). The road layout is data in
[road-plan.ts](../world/kowloon/north-block/road-plan.ts). Use `?preview=block&walk=1&start=road` to walk it.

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
| [Wikipedia, Mei Tung Estate](https://en.wikipedia.org/wiki/Mei_Tung_Estate) | Read 2026-12-24 | Says both old houses were demolished by 2022 | Conflicts with the brief that the block still stands. Not checked on Street View |

Street View was not opened in this run. Today's appearance was not used. The slab follows the 1989 aerial.

## Plan overlay, 2026-12-24

The game's road lines were drawn on the plan with the transform in `plan.ts`, and the game was captured from above.

| Item | Plan and photos | Game before | Now |
| --- | --- | --- | --- |
| Carriageway | 12 m kerb to kerb, four lanes (U24) | 28 m | 12 m |
| City kerb | 2.6 m from the building line at the alley mouth, widening to about 5 m at the west end | 2.6 m, straight | Unchanged. Widening open |
| Slab face | 5.9 m behind the far kerb | 21.6 m behind it | 5.9 m |
| Slab | Three lengths, low one at the west, dark cores at the joints, east end near x 28 (estimate). The aerial shows 8 storeys in the west length and about 10 in the others; the Housing Authority figure of 12 is not seen on this face | One grey 9 storey slab, 140 m long | 8, 10 and 10 storeys with cores, washed cream |
| Far pavement | Kerb railing, few trees (U24, aerial) | Railing, 22 trees, park shelters | Railing, 11 trees, shelters removed (no evidence here) |
| Road bend | The road turns about 20 degrees at x -44 | Straight | Open. The block west of x -44 is scenery |
| Alley mouths | Blue arrows at x 0, about -20 and about -38; another near x 40 | Alley B at x 0 only | Open |
| Slab porches | Two stair porches on the south face | None | Open |
| Building line | Steps forward about 1 m at units 19A and 24 | From the traced lots | Not rechecked lot by lot |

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

## Invention

Shop names, goods, keepers and where each vehicle stands are invented unless a row above cites a photo.
