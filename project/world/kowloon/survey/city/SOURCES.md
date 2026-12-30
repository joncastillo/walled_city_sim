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
frame. Mei Po House has 27 corners and a provisional 23.2 m roof based on
eight storeys at 2.9 m. Mei Tung House has 34 corners. Register the near
kerb at the original game gate, turn by -0.034 radians, and compare both
kerbs with the curved frontage in the resident plan. The kerb samples and
this rotation are estimates. The near kerb passes about 2 m from the
No. 26 lane mouth. The western exit beside No. 40 is about 3 m from it.

Keep the five dressed shop fronts and the eastern lengths of the existing
slab with their stair screens. The last 34 m of the extension blend into
the existing straight road at x = -29 m in the gate frame. The new 9 m
podium depth and 6.2 m deck continue the fitted parts of the existing model.
The transition and western podium limit remain provisional. Mei Po is a
separate block in the background. The map does not document an interior
route through the estate.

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
