# Testing a roof height

**Goal.** Find levels worth checking without allowing a bad photograph
match to move a building. Keep a dated record even when a test fails.

## Reproduce the first trial

Use the original three files in the private scene database. The tool checks
their SHA-256 digests before reading pixels. See [registration](full-city-layout.md)
and [camera notes](../../world/kowloon/survey/city/SOURCES.md).

| Input | Source | Limit |
| --- | --- | --- |
| A | [Ian Lambot, 1989](https://commons.wikimedia.org/wiki/File:Kowloon_Walled_City_-_1989_Aerial.jpg) | High oblique |
| B | [Jidanni, 27 March 1989][B] | Low oblique, close to the same bearing |
| V | [Lands Department, October 1982][V] | Earlier roofs, local displacement model |

[B]: https://commons.wikimedia.org/wiki/File:Aerial_view_of_Kowloon_Walled_City_in_Hong_Kong_on_1989-03-27.jpg
[V]: https://portal.csdi.gov.hk/csdi-webpage/dataset/landsd_rcd_1631602354652_89898

From the repository root, use Python 3.12, NumPy, OpenCV, Pillow and Shapely.
Supply the three local paths in order, followed by an empty output directory.

    python project/tools/city/sweep.py HIGH.jpg LOW.jpg T11-NE-11A-82.tif .local/sweep --workers 8
    python project/tools/city/test_sweep.py

Each worker uses one CPU thread and scores a separate range of elevations.
Use up to 20 workers. Single-process mode is the default. Wall profiles and the
final report run in the main process. All of this runs locally.

1. Start with 329 resident outlines. Skip five touching the reserved
   boundary. Keep the two estate buildings on their own survey. Use a
   quarter-metre grid in the survey frame. Give each boundary pixel one
   owner, with the later outline in file order taking shared pixels.
2. Raise a plane from 9 to 68 metres above Hong Kong Principal Datum in
   half-metre increments. These 119 levels are elevations. The estimated
   street height varies by block. Do not count a roof from sea level.
3. Look up the corresponding pixel in each camera. Compare each pair over
   19 by 19 cells, allowing for differences in brightness and contrast.
   Save signed correlations, with low contrast suppressed. Average each
   pair within a footprint and rank levels by the sum of the three means.
   V is a test for possible continuity, never proof of a 1989 feature.
4. Independently sample wall sections at 20 cm intervals. Measure the
   strength of a sustained change in brightness across each short run.
   Prefer long, exposed, front-facing edges. Neither method can see
   through an intervening wall. A row of windows can beat the roof.
5. Within 2 to 48 m of each estimated ground level, retain up to three
   proposals separated by over 3 m. Compare the highest scoring proposal
   from each method to the existing hand readings of the visible upper
   edge. Keep the parapet separate from the deck. These hand estimates
   use some of the same photographs. They are a consistency check.

## Result at map revision 79293ee30

| Method | Within 3 m of 36 hand estimates | Median absolute difference |
| --- | --- | --- |
| Surface | 5 | 9.81 m |
| 2,194 wall runs | 8 | 8.76 m |

The two methods came within 3 m of one another on 60 of 324 lots.
Six of those 60 had hand readings. Both missed by over 3 m on all six.
Do not adopt a height based on their agreement.

Keep `candidates.json` with the private review. Each record includes
the component scores, competing levels, grade and any hand comparison.
The files `scores.npz` and `line-scores.npy` preserve the curves.
The signed byte array `agreement.npy` holds the three pairwise fields
averaged onto half-metre cells, in hundredths. Wall profiles contain
derived photo data. Keep all arrays private.

## Quarter-metre follow-up

The same three rasters and 324 eligible lots were scored at 237 levels
with 20 worker processes. Scoring the planes took 4.50 seconds on the
review workstation. Compared with the half-metre run, the strongest
surface proposal moved more than 3 m on 23 lots. The strongest wall
proposal moved more than 3 m on four lots.

The two methods agreed within 3 m on 64 lots. Seven had hand readings.
On all seven, at least one of the methods differed from the hand reading
by more than 3 m. No candidate was used to set a height.

At Nos. 152-150 Lung Chun Road, both rooftop enclosures are visible in
the high 1989 view. In the lower view the projected outlines fall over
light and dark patches with no reliable matching roof corners. Keep the
earlier enclosures and their estimated height ranges pending another view.

## Make the private corner index

    python project/tools/city/corner_sheets.py HIGH.jpg LOW.jpg FIRST/candidates.json QUARTER/candidates.json .local/roof-sheets

The plan numbers all 324 eligible resident lots. Each number appears on
one of the 27 sheets, where the two 1989 crops are placed side by side.
The lines show projected footprint edges at the displayed elevation.
They do not mark edges observed in either photograph. The JSON keeps
the source IDs, crop bounds, and previous height readings. Leave every
unmatched corner open. If two straight edges are visible, extend them
on the fitted plane and label their intersection as an inference.

For the next check, pick the same mapped corner in dated views, solve
the vertical elevation twice and examine the horizontal miss. Count
visible floor bands. Subtract the local grade, then an estimated parapet.
Check the earlier photograph separately. Keep uncertain edges, setbacks
and roof connections open. The sweep never writes playable geometry.

## Priority lot review, 31 December 2026

Checked each of the 27 shifted candidates against the paired 1989 crops.
Read seven at higher magnification with the projected outline at three
levels. Two existing estimates remain provisional. The lower view does
not identify corresponding corners for 21 lots. Four views are clipped
or unavailable at the projected position, including at the reserved
boundary. No new height was applied to the scene.

The estimate at Nos. 114-112 Lung Chun Road comes from the south elevation.
The two existing marks for West 24-23 solve 0.31 m apart. The low oblique
has repeated facade bands at several plausible heights for the other
lots. The high view alone cannot settle which band is the same roof.

Start the next review with a dated view from a different bearing, or an
elevation, for `back-27a`, `ttt-29-rear`, `west-3c` and `west-6a-south`.
The high view shows the relevant roof or nearby roof features in these
crops. Confirm the footprint and edge before measuring. The per-lot
verdicts, source IDs and crop bounds are saved in the private scene
database under `roof-priority-paired-review-20261231`.

The two promising spreads in the existing reference archive, `010-P0`
and `011-P0` from *City of Darkness*, align closely to the high aerial.
They are useful for detail in that view. Count them as one photograph
with A when deciding which corners have independent coverage.

## Later photographs and surveyed upper corridors

The 1985-1992 research window is for comparisons against the 1989
layout. Establish continuity for each feature before borrowing a
measurement. A demolition frame can show surviving slabs and landings
in section. Assign them to the resident plan before comparing levels.

- [Cobb aerial](https://www.nationalgeographic.com/history/article/kowloon-walled-city-history).
  The Instagram carousel's fifth slide matches the National Geographic
  original. The February 1991 issue is a lead. Confirm the particular
  photograph in that issue before treating publication as a date bound.
  The rough third camera fit had a 14.1 px median held-out error in a
  1050 px preview. Four roof crops can be compared at a better pixel
  scale, especially the stepped rear roofs at `ttt-29-rear` and
  `west-6a-south`. Those fits have not cleared the height check.
- [Demolition aerial](https://www.reddit.com/r/HongKong/comments/5lg1q2/demolition_of_the_kowloon_walled_city_199394/).
  Multiple standing rows show exposed slabs, window stacks and wall
  returns. The photo's exact capture date and the lot assignments are
  open. Treat absent roofs as missing coverage.
- [Earlier aerial](https://www.archdaily.com/493900/the-architecture-of-kowloon-walled-city-an-excerpt-from-city-of-darkness-revisited/53419514c07a809fab0000de-the-architecture-of-kowloon-walled-city-an-excerpt-from-city-of-darkness-revisited-image).
  The publisher's filename identifies 1976. The edges of the site and
  surrounding roads can help orient the demolition photo. Track changes
  before borrowing dimensions or placing any low structures.
- [1987 street view](https://gwulo.com/media/22836).
  This records awnings and street frontage. The spot is attributed in a
  comment. Match the precise bay before using it for the low roadside
  row in the [Reuters view](https://www.businessinsider.jp/post-1652)
  and [Wan Kam-yan's view](https://www.scmp.com/news/hong-kong/community/article/2138468/how-dark-legacy-kowloon-walled-city-lives-modern-day-hong).

Watanabe and Ibayashi's [survey](https://www.jstage.jst.go.jp/article/journalcpij/28/0/28_439/_pdf#page=4)
records 19 buildings and 676 units in figure 4. Figure 3 maps about
174 m of connected corridors across 14 buildings. The paper describes
the network as a second ground level, around the fourth storey in its
study area. The corridors straddle streets, cross property lines and
give access to some spaces without stairs of their own.

The Yi Hok Building label and outline match the resident parcel
`yi-hok`. The paper records 14 storeys there. A first fit puts the
study's Building X on `ttt-29-rear`. Verify the adjoining outlines
and route before treating that as an exact identity. Keep the
1997 illustrated panorama separate until a surveyed cut line or an
independent set of building-level landmarks identifies the same place.

The Experimental city setting shows a traced part of the corridor in
3D. Its 9 m deck height, 1.3 m width and 2.2 m clear height are preview
values. Both ends and vertical transitions remain open for checking
before introducing player collision or connecting the passage.
