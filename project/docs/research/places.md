# Places before cutouts

The target is 1989. A street number cannot identify every site. Keep
detached buildings, shrines in a recess, wall fixtures, public uses and
rooms without addresses in the [03B inventory](../../../agentic_workflows/subtasks/03B-places.md).
This is the 2 January 2027 review. No private images go into the build.

## Repeat the check

From the repository root run

    python project/tools/city/verify.py --report .local/places/plan.json
    python project/tools/city/place_audit.py --photos
    python project/tools/city/survey_review.py --photos --probe
    python project/tools/city/place_audit.py --find "Fuk Tak"

The audit runs the static walker and mesh checks first. Open
`.local/places/index.html` for five local contact sheets and
`handoff.json` for place records, sources, routes, gaps and image IDs.
Omit --photos for a geometry check without the database. Use --publish
to verify source IDs and index the descriptions with the local embedding
service. The private library prefix is `library/kowloon-places/v1/`.
The importer rejects changed records under an existing key. Review changes
and version the collection before replacing evidence.

Open `.local/places/survey.html` for the comparisons or survey.json for the
measurements. The seven sheets show resident ink at left, May 1987 at centre
and November 1984 at right. The source notes are indexed separately under
`library/kowloon-survey/v1/`. Keep the older place IDs for search. These
notes resolve some of the earlier questions. The offline register includes
14 further readings, even private leads that stay off the walking map.

The [register](../../tools/city/register.py) exports the estimated footprint,
survey points and provisional standpipe to the offline map. Coordinates use
the original sheet, the resident drawing and local metres. A symbol centre
does not specify a mounting point. The overlay reserves space for review.
It changes no game collision or destination.

## Extraction order

Use the full plate with every detail. Keep the source ID, a context crop,
support, scale cue and relationship to other parts. Record missing views.
The book IDs below start with `library/city-1993/`. The Ho pages start
with `library/ho-1986/`. See the [plate index](../../tools/city-book/README.md).

1. **Fuk Tak.** Survey 11-NE-11A edition 11, May 1987, "Shr" south of
   the garden and east end map 215-P0 marker 12. The four corners give
   about 7.55 square metres in the game frame. Extract burner 026-P1,
   altar 026-P2 and offerings 027-P1. Exclude the towers in 026-P0 and
   027-P0. Use Ho 114-2 and
   [the second picture on printed p. 99](https://www.chunghwabook.com.hk/upload/files/2026/07_09/8961d31fc1bbfcc1dbd8f8cb3e13d50a.pdf#page=10).
   Both show the shrine name, paired lettered posts, lanterns and an altar
   on the right. Keep the open vehicle side distinct from a party wall.
   The nearest route, east-cut, is 9.44 m away. Hold the entrance bearing,
   height and ground connection. See the measurements below.
2. **Tai Chang Street.** Keep the "W" and "Shr" by No. 8 distinct from
   the tap. The well symbol is only 0.51 m from the recess route. Check
   the carrying path before sizing a rim. Compare pp. 36-39 and Ho 054-055
   with the 1991 view. Markers 30 and 34 share a topic. A pump photograph
   cannot by itself connect a public tap to a particular flat. For No. 12
   use marker 23 and pp. 54-57. Check the two frontages. For the probable
   No. 10 barber use marker 13 and pp. 180-181. Verify the printed number.
3. **Yamen.** Compare pp. 124-125 and 134 with Ho 112-113 for the gate,
   walkway, eaves, planting and cannon remains. Keep proposed work separate.
   The 1987 School and Clinic marks fall in yamen-hall and yamen-east.
   Verify 1989 occupants separately. Marker 28 concerns a meeting, not
   water supply. Hold the venue address pending independent evidence.
4. **Temple comparisons.** Compare Tin Hau (marker 31) with Ho 114-1
   and the two [Chung Hwa views](../../tools/city-book/README.md#chung-hwa-comparisons).
   Use the entrance columns and grille to relate the doorway to the
   tiled roof and debris on the mesh. The registered temple envelope
   touches three resident lots. Recheck those walls before cutting a door.
   Ho 114-2 belongs with Fuk Tak. U09 shows a workshop shrine. Neither
   the workshop address nor the product is established.
5. **Services.** Compare Ho 058-059, pp. 41-47 and U28. Extract low pipes,
   overhead cables, junctions, meters, waste and channels. Keep each run
   open at its last visible point. The model's 637 water runs, 547 power
   runs, 294 meter banks and 228 drain sections are design records.
   They cannot establish historical connections or drainage destinations.

## Coverage and remaining work

| Check | Result | Hold |
| --- | --- | --- |
| Survey | Six initial marks and 14 more readings | Resolve use and orientation separately |
| Named places | 58 records including comparisons and leads | Check addresses and dates individually |
| Outlines | 329 lots and nine overhead spans | See exceptions below |
| Book maps | All 40 numbered circles linked to topics | Confirm each site independently |
| Public space | Four enclosed gaps compared to two surveys | Keep clear, see survey.json |
| Street fittings | Pilot lists and five sheets | Inventory remaining streets and hidden edges |
| Services | Model counts and source views linked | Physical endpoints unknown |
| Images | 237 candidate links and 132 unassigned layers or crops | Inspect the parent view before assignment |
| Conflicts | Eight traces compared to 1984 and 1987 | No confirmed new through path |
| Routes | 256 directions, 280428 static steps, 185 doorways, 27987 floor probes, 2241 sight rays | Walk new placements both ways with a load and check sight lines |

Of 297 floor records, 288 match lots and nine belong over streets. Of the
41 lots without these records, 21 follow the retained approach, two have
occupied shells and 18 have other shell geometry. The latter include two
east lots, five perimeter lots, two southeast sites and nine Yamen-area
lots. No missing building follows from the count alone. Five lots touching
the reserved boundary are excluded from the detailed review. Kwong Ming
uses its retained route and Tung Tsing is outside the walking survey.

The mesh check includes recessed drain beds. Omitting them produced false
holes in Tai Chang central, ttt-b-east and back-south. Door checks use the
current open leaf and reserved interior. These static checks cover the
existing network only. Walkable access to a new feature still needs review.

## Approach checks

The site check uses the fitted public routes, the city collision test and
the actual blockout floor and wall buffers. The reference drawings alone
would leave six plausible lines from the three nearest paths to points
0.85 m outside four edges at Fuk Tak, allowing a 0.45 m radius. No shell
obstructed the eye-level rays. All twelve end points were outside the game
ground. Neither direction of any probe is a playable approach yet. The
later blank survey also omits the city. It cannot date the shrine's removal.

At a 0.21 m radius Mei cleared all 256 directions. At 0.30 m, 223 passed.
At 0.45 m, 131 passed. The larger radii are comparison cases for carrying,
not historical measurements. They test the centre line, without traffic,
moving props or a turn of the body. Read the first obstruction and requested
step in probe-mesh.json. Keep both Tai Chang well recesses clear. The second
W is 0.53 m from the 2A spur. Recheck with the real load and occupied space
after placement. Do not widen a recorded passage to pass this test.
