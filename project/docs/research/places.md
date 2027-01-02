# Places before cutouts

The target is 1989. A street number cannot identify every site. Keep
detached buildings, shrines in a recess, wall fixtures, public uses and
rooms without addresses in the [03B inventory](../../../agentic_workflows/subtasks/03B-places.md).
This is the 2 January 2027 review. No private images go into the build.

## Repeat the check

From the repository root, run the [place checker](../../tools/city/review-places/README.md).

    python project/tools/city/review-places/run.py

Use `--draft` when the database still holds the previous revision.
Read the state and count in `.local/places/review-status.json` first.
Use `changes.json` to find the affected IDs. Check the original views
before deciding a location. A full comparison also covers the route
tests, the object registry and the stored service graph.

For a focused check, the individual commands include

    python project/tools/city/verify.py --report .local/places/plan.json
    python project/tools/city/place_audit.py --photos
    python project/tools/city/survey_review.py --photos --probe
    python project/tools/city/marker_review.py --photos
    python project/tools/city/view_review.py --photos
    python project/tools/city/roof_review.py --photos
    python project/tools/city/district_review.py --photos
    python project/tools/city/frame_review.py --verify
    python project/tools/city/handoff.py --verify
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

Open markers.html to follow each of the 40 circles to its profile or
topic. See views.html for 13 sheets with an entry for every layer or
detail. The place checker links the reports at the end. Publish
markers before views with --publish. The private IDs use
`library/kowloon-markers/v1/marker-NN` and `library/kowloon-views/v1/PLATE`.
PLATE includes the crop suffix. Match the full source ID in reviewOf.
Use the views table of handoff.json for extraction. The photoIntake table
preserves the old spread associations only for audit.

See roofs.html for three aerials and a deck diagram per proposed room.
The private notes under `library/kowloon-roofs/v1/LOT` describe the
proposal and are excluded from primary photos. The Cobb original is
`library/kwc-roofs/cobb-1989-full`. Its registered crop and the full
picture count as one view. Compare the [roof readings](roof-sweep.md#checking-the-proposed-roof-rooms)
before extracting walls, doors or tanks. A placement hold allows
comparisons and keeps the exact location unresolved.

Seven profiles give street numbers that can be used as address leads.
Seven more name sites, 14 narrow the street and six give only a general
area. Three concern a visitor, an earlier location or a person. Three
remain disputed. Pin 17 puts the fish dumpling workshop on the back road,
but the text names 58 Lung Chun Road. Check the suffix on No. 12 for the
candy workshop (24) and the street for the muslin maker (40). The
[shop register](shop-addresses.md) gives the evidence and unresolved lots.

The [register](../../tools/city/register.py) exports the estimated footprint,
survey points and provisional standpipe to the offline map. Coordinates use
the original sheet, the resident drawing and local metres. A symbol centre
does not specify a mounting point. The overlay reserves space for review.
It changes no game collision or destination.

## Extraction order

The private [task list](../../tools/city/cutout_sources.py) has 11 batches.
Run `python project/tools/city/handoff.py` to build
`.local/places/extraction.html` and extraction.json. Use `--verify`
to check this handoff against the scene database before work starts.
Use `--publish` once for a reviewed handoff. It saves the assignments
and checks them without claiming work. If an original or task has
changed, review the change first. See the
[database query](../scene-database.md#extraction-sources).

The queue has 340 book records and 22 other studies and comparisons.
They show 338 distinct views. Keep the 29 excluded book records out
of extraction. Use the two end maps as location aids only.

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
   the tap. Follow the survey circles and the approach checks below.
   The rim dimensions remain provisional. Compare pp. 36-39 and Ho 054-055
   with the 1991 view. Markers 30 and 34 share a topic. A pump photograph
   cannot by itself connect a public tap to a particular flat. For No. 12
   use marker 23 and pp. 54-57. Check the two frontages. Page 181 places
   the barber at No. 10 (marker 13). Match the striped light, tiles and
   lettering in 038-P1 and 180-P1. The bucket in 038-P1 cannot prove
   the source or route of a water supply.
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
   open at its last visible point. The model's 534 water runs, 547 power
   runs, 294 meter banks and 228 drain sections are design records.
   They cannot establish historical connections or drainage destinations.
6. **Roofs.** Check both landings before drawing one of the metal ladders
   described on p. 203. Check tank access, the mast and the aerial lead.
   The raised opening in 205-P4 needs clear access. Panels and corrugated
   sheet in 203-P0 and 205-P0 do not identify the frame or a specific roof.
7. **Address leads.** Check the named profiles against street numbers,
   signs and thresholds. Keep the conflicts at 17, 24 and 40 unresolved.
   The Tai Chang addresses are in batch 2.
8. **Outskirts.** Check [the two markets, sports grounds and cemetery](services-and-surroundings.md#matching-the-outskirts).
   Retain the survey year. Verify any doorway or building height separately.
9. **Streets.** Keep individual mailboxes at 94 Lung Chun Road on p. 59
   separate from the bank on p. 58. Use pp. 106-107 for the third-floor
   connection between buildings. Include landings, mounts and supports.
10. **Trades.** Compare stock, work surfaces and tools. Keep each shop's
    original context even when an object appears in several photographs.
11. **Rooms.** Separate partitions, fittings and activities. Use the
    published plan as a comparison. Verify the floor and address separately.

## Coverage and remaining work

| Check | Result | Hold |
| --- | --- | --- |
| Survey | Six initial marks and 14 more readings | Resolve use and orientation separately |
| Named places | 58 records including comparisons and leads | Check addresses and dates individually |
| Outlines | 329 lots and nine overhead spans | See exceptions below |
| Book maps | All 40 circles read on both plates and checked against profiles | Three conflicts, verify access independently |
| Public space | Four enclosed gaps compared to two surveys | Keep clear, see survey.json |
| Street fittings | Pilot lists and five sheets | Inventory remaining streets and hidden edges |
| Services | Model counts and source views linked | Physical endpoints unknown |
| Images | 369 reviewed, 227 location leads, 113 comparisons and 29 excluded from placement | Verify each physical location |
| Conflicts | Eight traces compared to 1984 and 1987 | No confirmed new through path |
| Routes | 256 directions, 280372 static steps, 185 doorways, 27979 floor probes, 2235 sight rays | Walk new placements both ways with a load and check sight lines |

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
step in probe-mesh.json. Do not widen a recorded passage to pass this test.

### Two Tai Chang wells

Use the circle beside each W on 11-NE-11A-11. The label at (2601.5,3966)
put the first well about 1.2 m away from the centre at (2585,3955).
The second circle is at (2837,3896). The original walking lines passed
within 0.51 and 0.53 m of the centres. A person could walk through a rim.
The two fitted paths now go around the occupied circles. The original
street axes still control paving, pipes, drains and electrical runs.

Both paths passed both ways with the 0.45 m radius. In the blockout the
rim was visible at eye height from 47 of 47 nearby samples at No. 8 and
59 of 59 at 2A. Repeat the test with actual carried objects and any new
shrines or street clutter. Surface gaps behind the walls are now covered
without adding a walkable shortcut. Source sheet measurements, estimates
and approaches remain separate in survey.json.

Both concrete rims use the proportions in 037-P0 as a comparison. The
photograph has no visible pump pipe across the rim. Neither physical
well has an assigned pump, customer or supplier. Keep both separate
from the standpipe. No match to the three wells in the preservation
account has been established.

## Finding a picture without moving it

Use the [title search](../../tools/city/review-places/README.md#find-a-photograph)
to look up a source by ID, wording or a related term. The first 12 example
queries helped tune the word list. A second set contained 14 queries.
On those two sets Python's four word suggestions found an expected
photograph 7 and 8 times. Adding up to four local Qwen embedding
suggestions raised this to 9 and 12. The extra list is optional. This
measures lookup on a small set with a larger result list.

On 2 January, the [routing check](../../../tools/reference-search/route-check/README.md)
tested 314 unique titles without their source keys or checked assignments.
Qwen3 4B matched 126 assignments and Qwen3 8B matched 137. A title can
describe a bench while the address comes from a different page. Keep
the reviewed assignments. Leave locations and source roles to the
evidence review. The pilot reads local data and writes private results.

## Repeated images

The private review groups 1,208 records for 1,042 image files into 656
views. These include printed illustrations, stills and comparison material.
167 groups have more than one record. A shared file, an explicit crop
parent or a visually checked match can join two records. Two photographs
on a scanned page do not inherit the page as their shared view.

1. Use the first result per view. Keep the detail ID when citing a crop.
   Search returns its short `view` key and up to four other matching
   IDs from that search in `sameView`. In the database, join
   `kowloon_reference_frames` to the catalog on record ID and current
   asset hash. Count distinct `view_key` values. Preserve the role and
   date of each record. No class is promoted by sharing a frame.
2. Rebuild the private list with `python project/tools/city/frame_review.py`.
   Compare the key in `.local/places/frames.html`. For example, the
   clinic-1 cutout and 193-P0 share a view. The barber in study 9 has
   turned in 181-P0. The two visits to the doorway in 038-P1 and 180-P1
   show different people. Keep both photographs in each case.
3. When files change, run `python project/tools/city/photo_repeats.py --scan`
   once with OpenCV, NumPy and Pillow. Reuse the local feature files.
   Review the strongest pairs in `.local/places/repeat-candidates.json`
   against the originals. Each line gives two IDs, fitted points and
   candidate points. Repeated panes, poses, page corners and successive
   video frames can all match. Confirm each pair by eye before accepting it.
4. The [checked editions](repeated-photos.json) bind 149 files in 54
   groups by ID and full file digest. Keep the first member stable
   when adding another version. Run `frame_review.py --publish` after
   checking new groups. It verifies the source revisions and reads the
   saved rows back. The underlying photos and cutouts stay unchanged.
5. A rooftop photograph imported as `P12-standpipe-corner` belongs with
   206-P1 and 207-P0. It cannot identify a standpipe. Search uses the
   reviewed 207-P0 subject only for the checked copy in
   [copyReviews](reference-sets.json). The cushion detail keeps its own label.
