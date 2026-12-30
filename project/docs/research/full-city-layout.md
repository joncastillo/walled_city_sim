# Full-city layout survey

The original scene uses the rotation, origin and scale in
[survey/map.ts](../../world/kowloon/survey/map.ts). The origin is the south
Kwong Ming junction at world x = 0, z = 8 m. The two junctions are 26 m
apart in the game, about 0.273 m per resident-plan pixel. Use that frame for
new outlines so that the detailed buildings keep their alignment.

## Scale check

The 1965 survey bar spans 905 pixels for 600 ft (182.88 m). The
[control points](../../world/kowloon/survey/control-points.json) mark
approximate exterior corners on both sources. The survey uses historic
boundary lines and the resident plan uses later frontages.

| Span | Survey | Resident plan at game scale | Difference |
| --- | ---: | ---: | ---: |
| Northwest to northeast, straight across the bend | 190.6 m | 183.7 m | -3.6% |
| Northwest to southwest, straight across the west edge | 129.6 m | 126.5 m | -2.4% |

The west span is a second check on scale. These picks support retaining
the estimated game scale for draft tracing. Confirm shared landmarks before
using the old survey for any individual wall or threshold.

## Ground survey

The [city inventory](../../world/kowloon/survey/city/README.md) supersedes
the three-lot draft below. It records the registration, survey readings,
entrance positions, stair branches and public routes. Use the numbered
full overlay for review. Retain the early draft for comparison.

## Tai Chang draft

The [source trace](../../world/kowloon/survey/tai-chang.json) holds three
lot candidates, two red-arrow entrance candidates, three brown approaches
with black stair endpoints and two public route traces. Coordinates are
pixels in the 850 by 672 resident plan. The edge between Nos. 8 and 10 is
obscured. Check it and the landing of the stair in No. 8 before extruding
the footprints. No. 10 still needs a verified entrance. The tap is an
area lead beside No. 8. Arrow tips and projected wall anchors have their
own coordinates. Entrance widths and threshold levels are unresolved.
The outlet to Lung Chun Road and the shop spur are
drawn separately from the existing A-D walk.

Generate the private source overlay from the repository root with Python
and Pillow:

    python project/tools/layout-overlay.py .local/full-city/layout-overlay.png

The overlay includes the 46 prior Kwong Ming trace polygons. They include
gaps and partial outlines. They provide context for the next inventory
pass. Match each to the actual scene before counting built coverage.

## Second plan and estate evidence

The [quarter-metre trace](https://github.com/hoeksemaa/kowloon-walled-city/blob/a6f6b3d37e5e015a84a5e5b84dedf722453e5207/data/plan_fine.json)
contains 474 plot codes. It is a trace of [Lord Jaraxxus's photograph of
the park display plan](https://commons.wikimedia.org/wiki/File:Streets_in_Kowloon_Walled_City.jpg),
both under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
Plot codes can split a single building and cannot stand in for building
IDs. An initial three-corner alignment puts the western Tai Chang draft
up to about 8 m east of the corresponding lane on that trace. Use the
trace for finding gaps, and match local junctions before borrowing edges.
Pass a local copy of `plan_fine.json` to `--park-trace` to include it in
the overlay. The three corner picks in `control-points.json` set the
affine comparison. Use the resident plan to place buildings in the game
frame.

The [estate survey trace](https://github.com/hoeksemaa/kowloon-walled-city/blob/a6f6b3d37e5e015a84a5e5b84dedf722453e5207/data/context.json)
identifies Mei Po House as `named:19`, from Lands Department sheet
11-NW-15B (June 1988). Its eight-storey estimate uses 2.9 m per storey.
The survey-derived base outline has 27 points. Register its position
against the period kerb and the ends of Mei Tung House before using its
dimensions. The existing slab and podium live in
[`shops/index.ts`](../../world/kowloon/ground/tung-tau-tsuen/shops/index.ts).

## Preflight handoff (historical)

Confirm the three Tai Chang outlines, trace the blocks opposite them and
measure the narrowest parts of the continuous alley. Find a supported
connection from the existing playable network to Tai Chang and put the
outlet on the same Lung Chun Road ground module. Route clearance and
placeholder walls need to come from the same rings. The original scene's
`navigation.ts` currently whitelists only its existing ground routes.

For the estate, match Mei Po House on the [2019 Planning Department
brief](https://www.pland.gov.hk/file/resources/approved_pb/hd_pb/pdf/Redevelopment_of_Mei_Tung_Estate_%28Older_Part%29.pdf)
to a dated view before placing it. The [1989 Ian Lambot aerial](https://www.mplus.org.hk/en/collection/objects/kowloon-walled-cityaerial-view-from-the-southwest-2013143/)
and the [government aerial, c.1988](https://www.grs.gov.hk/ws/hip/en/city.html)
are roof and estate leads. Exact estate alignment, roof levels, all
construction and walk tests are pending. The preflight made no geometry
or shop changes and reused zero fittings.
