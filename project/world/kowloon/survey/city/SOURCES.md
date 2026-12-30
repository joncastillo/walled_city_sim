# Registration and source limits

See [the survey inventory](README.md) for the street plan, park comparison,
1965 survey controls, the approach and the entrances. Coordinates in the
city source files are resident plan pixels except the estate sheet and the
height records. The playable geometry is in metres. The registration at
the south Kwong Ming junction remains fixed.

## Road and estate

Contains data from the Government of the Hong Kong SAR and the CSDI Portal.
See [the data notice](https://github.com/hoeksemaa/kowloon-walled-city/blob/a6f6b3d37e5e015a84a5e5b84dedf722453e5207/CONTEXT-NOTICE.md)
and [context data](https://github.com/hoeksemaa/kowloon-walled-city/blob/a6f6b3d37e5e015a84a5e5b84dedf722453e5207/data/context.json).
The public comparison data includes Lands Department 1:1000 survey sheets
11-NE-11A (May 1987) and 11-NW-15B (June 1988). The building coordinates
are readings from period cartography. No inference about lost buildings
uses modern ground elevations.

[estate.json](estate.json) keeps the two surveyed outlines in the comparison
frame. Mei Tung House has 34 corners. The 27-point comparison outline
of Mei Po House remains available. The game follows the 18 distinct
corners of its November 1989 survey instead. Fit the 1987 comparison
outline to HK1980 with the points in [estate-control.json](estate-control.json).
Keep the 1988 and 1989 readings separate. Two outer spans measure 17.59 m
and 15.64 m on the earlier sheet and 17.89 m and 15.88 m on the later
one. Corresponding corners differ by 0.25 to 0.83 m. The 23.2 m deck
estimate still assumes eight storeys of 2.9 m. Neither street camera
establishes its roof fittings. Record the original grid locations before
the separate fit to the gate in the playable scene.

For the Mei Tung House roof, compare the October 1982 orthophoto
T11-NE-11A-82 with the 1987 survey corners and the two 1989 views
in [estate-roofs.json](estate-roofs.json). The roof leans away from the
ground position in the aerial. Anchor the western tip and undo a local
factor of 1.028 at roof level. The next two rear corners fall within
0.3 m of their survey marks. This is a local fit. Do not transfer it
to a different roof. Trace three bright sections, keeping the two
intervening darker bays as estimates. The latter may contain stair cores.

Views A and B agree at three of five picks. The median top edge is
49.59 m above Principal Datum. Allow an estimated 0.60 m for a low rim.
The two nearby road levels give approximate deck heights of 26.7 and
26.1 m. Preserve the eastern join at 25.45 m. The broad 22 to 31.7 m
range allows for uncertain grade, parapet and projection. Do not assume
that the 1982 terrace details survived or that a dark bay gives access.

Register the near kerb at the original game gate, turn by -0.034 radians, and compare both
kerbs with the curved frontage in the resident plan. The kerb samples and
this rotation are estimates. The near kerb passes about 2 m from the
No. 26 lane mouth. The western exit beside No. 40 is about 3 m from it.

Keep the five dressed shop fronts and the eastern lengths of the existing
slab with their stair screens. The last 34 m of the extension blend into
the existing straight road at x = -29 m in the gate frame. The new 9 m
podium depth and 6.2 m deck continue the fitted parts of the existing model.
At the eastern bend fill the 5.2 square metre gap between the estimated
podium rear line and the fitted base. In the last 12.13 m of the eastern
wing, taper the rear podium wall to the 9 m deep shop core. Keep the rear
overhang of the retained stair, which projects about 6 m past that wall.
The 20 mm deck lip belongs to the existing podium. Keep the registered
outline intact. The transition, historical supports and western podium
limit remain provisional. Mei Po is a separate block in the background.
The map does not document an interior route through the estate.

## What changes at street level

- The compiler reuses an existing approach lot inside its clipped band.
  It corrects five outlines there for both the rendered wall and collision.
  Detailed homes retain their own shell and collision. The band and their
  fitted lengths take priority over a duplicate shell on the map line.
- Door positions are projected onto a specific edge. At a short return,
  overlapping door, retained shop or doubtful arrow, consult the overlay.
  A shut panel is a study. It does not establish an address or access.
  Widths of 0.72 to 1.08 m and the 2.12 m head are fit estimates. Compare
  the P09 threshold study (0.88 m by 2.20 m, 95 mm sill) and the shutter
  studies on the approach. A flush test floor is a placeholder. The
  true sill at each new frontage remains unknown.
- A 0.96 m wide reserve follows the brown line where it fits behind a
  closed wall. It stops short of party walls. A ground entrance does not
  fix an interior landing level. Keep both end doors closed on unverified
  links. The dashed turns have an estimated soffit, including the 2.45 m
  provisional head under No. 26. No upper traffic follows those outlines.
- Tai Chang retains the early provisional tap point near No. 8. Its basic
  fitting copies the original spout and cross head. The working tap,
  bucket, flow and delivery remain in place on the old walk. See the
  [address register](../../../../docs/research/shop-addresses.md).
- The five joins to the existing game follow the fitted walls. Preserve
  the street door studies, stair opening, packing shop, sign, trough and
  bicycle shop. A local fit at a join has no historical survey accuracy.
  Collision uses the clear ground left after the same wall cuts. A public
  route buffer limits access at unmapped edges.

## Rebuild and verify

Run from the repository root with Python and Shapely 2.1.

    python project/tools/city/verify.py
    python project/tools/city/build.py
    python project/tools/city/build.py --check
    node project/tools/city/preflight.mjs

Use `--report FILE` on the build command to retain dimensions, floor
reserves, door verdicts and coverage for private review. Generated JSON is
compact to keep it practical on phones. The plot files remain the editing
source. The static check follows the game's axis order at 24 mm intervals.
It does not replace the in-game checks with the traffic and shopkeeper.

## South panorama

Ian Lambot's 1989 South panorama (`library/blue0`, in the development
log) resolves individual front edges. The [readings](south-elevation.json)
are in original pixels. A long seam-to-seam span gives 12.79 px/m. The
alley to the pale corner gives 12.52 px/m. The baseline uses the survey
grid. Local registration errors of up to about 1.5 m remain at the seams.
The panorama is unsuitable for measuring depth directly.

1. Trace the visible edge of the street face. Exclude signs, lighter sheds
   and the roof of the next building. Mark the slab rows below it.
2. Infer a street reference behind the trees and sports fence. Allow 14 px
   either way and 7 percent in scale. Check the result against storey counts,
   band spacing and the local ground model. These bounds are estimates.
3. Where a corner can also be picked out in view A, check the horizontal
   residual and height independently. At No. 84 subtract the raised room
   from the A pick before comparing the lower coping. The sign continues to
   No. 82. It supplies a level tie only.
4. Store both picks, the fit error, the level interval and the open issue.
   Solid teal in the portable overlay means two photo readings. A dashed
   teal line means a street elevation only. Neither settles the hidden roof
   edges, feature depth, door ownership, or walkable access.

## Earlier aerial edge checks

For four long frontages on Lung Chun Road, [the 1982 edge readings](earlier-edges.json)
give a separate check on the two 1989 obliques. The 1982 aerial shows
the upper corners displaced from the ground survey.

1. Use the apparent enlargement of Mei Tung House and its west corner
   to estimate the local centre of displacement in the October aerial.
   Infer a working camera elevation from the estimated top and the road
   spot. This assumes the same projection across the short test area.
   It is a local model of the image, not surveyed flight information.
2. At each frontage end, project the displacement onto the line from
   this centre through the ground corner. Use similar triangles to get
   a height estimate. Keep the perpendicular miss in metres. The largest
   of the eight misses is 1.29 m, which can still cover a doorway.
3. Keep the earlier result separate. The two ends at Nos. 156-154 differ
   by 3.56 m. The visible step may predate the target period. At Nos.
   146-140 the trial outline of a possible cover uses an estimated plane
   only. Both remain dashed in the overlay.
4. At Nos. 152-150 two pale walls and roofs in A stand above the front.
   Trace them separately. The fitted returns stop at the lot boundary.
   At No. 118 the panorama supports an aerial and laundry frame. The
   west white strip could be cloth. Its supports are unknown.

The 1987 night view by Greg Girard, [MoMA, section 9](https://post.moma.org/hong-kong-is/),
is useful for comparing construction at the southwest corner. The
undated southern view P20 is context only. Neither sets a 1989 level.
