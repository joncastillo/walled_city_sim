# Kowloon footprint and roof comparison

The [20-building pilot](height-pilot.md) checks individual matches against
1989 imagery and tests how sensitive the results are to alignment.

This compares the [public reconstruction](https://kowloon.wangyufeng.org/en/)
and its [base data](https://kowloon.wangyufeng.org/assets/city-base-sQROaLPE.json)
with our resident plan and generated city records. Use disagreements to
target research. Neither reconstruction independently verifies the other.

## What the counts mean

Our 297 floor records cover 288 of 329 resident outlines plus nine over-street
records. Comparing 422 public polygons to 297 floor records mixes two counts.
The outline difference is 93. The other 32 come from 41 outlines without
a matching floor record minus the nine extras. A missing record alone does
not establish a missing building.

Before alignment, nominal footprint unions are 19,792 square metres locally
and 19,774 in the public data. Median polygon areas are 50.2 and 32.8 square
metres respectively. The scales differ. Similar totals can conceal different
street widths, setbacks and subdivisions.

For a rough comparison, fit the filled footprint masks at four pixels per
metre by affine correlation. The fitted local coordinates in metres are
`x = 0.860029 u + 0.392791 v - 54.577575` and
`z = -0.416265 u + 0.868114 v - 94.516662` for public coordinates u,v.
Intersect repaired polygons from plan.ring with the transformed polygons.

- At least 60% of each of 185 public polygons lies within one of 77 local
  outlines that each contain multiple such polygons. Conversely 23 public
  polygons contain multiple local ones by the same rule. Check both splits
  and merges. Nineteen public polygons overlap our union by less than 20%.
  Check edge alignment before calling any of them omissions.
- Require at least 65% overlap in both directions and a local floor count.
  Of 115 pairs, 14 agree exactly, 53 agree within one floor including exact
  matches, and 33 differ by at least three. Changing the threshold to 55%
  or 70% gives 64 of 143 or 49 of 106 within one floor.
- Only 18 of the 115 have local photo-based counts. Ten agree within one
  floor and two differ by at least three. Recheck these against dated
  elevations first. Check the ground floor convention, roof huts and
  adjoining towers. The other project's estimates largely use a 3D model.
  Our 297 records include 245 height estimates and 16 earlier survey counts.

## Roof access

[A postman's account](https://www.atlasobscura.com/articles/kowloon-walled-city)
supports ladders and gangways. It cannot locate specific crossings.
Our [generator](../../tools/city/rooftops.py) uses roof gaps and steps.
It also puts sheets over some joints and chooses between planks and sheets
for eligible gaps. Of 311 records, 51 are ladders, 37 planks and 223 sheets.
Treat the material and placement as inferred unless a view resolves them.

As a sensitivity check, connect each pair of roof IDs in crossings.json.
The largest connected group has 70 roofs, falling to nine when sheet edges
are excluded. This measures dependence on assumptions, not walkability.
Check the three ladder links at 78 Lung Chun against aerials and roof-level
views for landings, parapets and access before changing their number.

## Interiors and a route for review

The public furniture lists for upper floors contain 41 altar entries and
10 stoves, compared with seven altars and 81 stoves at ground level.
No toilet type appears in those lists. These are templates, not counts of
rendered fixtures or households. The listed altars measure 0.84 by 0.34 m.
Check actual clearance and household evidence before rejecting an altar.

[Lau, Lai and Ho, pp. 3-4 of the PDF](https://hub.hku.hk/bitstream/10722/259448/1/Content.pdf#page=3)
report both kitchens and toilets in the flats studied at 24 Tung Tau Tsuen
Road. They are less certain about West City Road. Check Fig. 1 against
Public Records Office file HKRS396/1-4 before assigning a particular unit.

For an independent check, request access to Suenn Ho's
[route map](https://www.mplus.org.hk/en/collection/objects/route-map-kowloon-walled-city-research-project-showing-routes-1-5-ca17-2-3/)
and [cassette 11](https://www.mplus.org.hk/en/collection/objects/video-footage-kowloon-walled-city-research-project-cassette-11-kowloon-tong-office-routes-4-7-clearance-ca17-1-11/)
at M+. Start with route 4. Match doors and turns by timestamp and distinguish
clearance-era changes from the target year. Request reproduction rights
separately before publishing archival images.
