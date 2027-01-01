# 1989 height and storey pilot

**No citywide winner.** Six visible frontages support our current storey
counts. The buildings behind them remain much harder to measure. The aerial
test missed nine of ten known upper edges by more than 3 metres. Leave
the world files unchanged.

## Evidence

This is a diagnostic sample, not a random survey. The [footprint comparison](roof-and-plot-audit.md)
explains the public snapshot and coordinate fit. We used the
[public base data](https://kowloon.wangyufeng.org/assets/city-base-sQROaLPE.json)
rather than assuming every runtime correction appears in that file. The
[other project](https://kowloon.wangyufeng.org/en/) reports archival changes.
A public count is not a measured roof height. The local heights below are
deck heights in metres above local grade, excluding the parapet.

The selection rule ignored the difference between counts. Of 112 eligible
pairs outside the reserved area, keep the six best matches along the south
panorama and four best with two oblique hand readings. Add the best remaining
non-photo match in each of ten plan areas outside the Lung Chun group.
Require at least 65 percent of each polygon to overlap the other. Translating
the public fit by one metre in each cardinal direction kept 15 pairs in all
four tests. Five lost eligibility once, including Nos. 72 and 78. A polygon
can still combine more than one street number.

## Twenty matches

| Local lot | Public ID | Overlap | Local storeys | Public storeys | Local deck m | Local source |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| back-13 | 237 | 85.4% | 11 | 10 | 29.43 | street elevation |
| lung-chun-72 | 220 | 82.1% | 13 | 10 | 35.12 | street elevation |
| lung-chun-80 | 224 | 82.0% | 13 | 12 | 35.32 | street elevation |
| lung-chun-98 | 261 | 75.6% | 9 | 8 | 24.68 | street elevation |
| lung-chun-78 | 219 | 75.1% | 14 | 12 | 39.05 | street elevation |
| lung-chun-76-74 | 235 | 75.1% | 13 | 13 | 36.08 | street elevation |
| west-38-1 | 173 | 93.0% | 10 | 12 | 26.6 | two views |
| lung-chun-152-150 | 377 | 92.0% | 11 | 11 | 30.46 | two views |
| ttt-40 | 163 | 89.1% | 8 | 10 | 22.1 | two views |
| west-38-36 | 214 | 87.4% | 11 | 13 | 31.28 | two views |
| west-23-12 | 280 | 93.8% | 10 | 11 | 26.56 | sculpture |
| km-12A | 111 | 88.1% | 12 | 14 | 32.88 | trace |
| nb-03 | 49 | 92.2% | 9 | 9 | 24 | film |
| north-15 | 68 | 90.0% | 10 | 14 | 26.9 | sculpture |
| ttt-38-37 | 149 | 91.7% | 11 | 11 | 29.46 | sculpture |
| west-2a | 132 | 93.9% | 10 | 14 | 27.45 | sculpture |
| back-26-20 | 215 | 84.6% | 11 | 12 | 30.32 | sculpture |
| tai-chang-10 | 339 | 92.2% | 10 | 12 | 27.78 | sculpture |
| back-60 | 311 | 95.8% | 10 | 11 | 26.84 | sculpture |
| youth-centre | 101 | 90.7% | 2 | 3 | 5.6 | youth |

The photo rows are controls. The other ten include seven park sculpture
estimates, a traced record, one film estimate and a youth centre. The
roofline fit also adjusts the seven sculpture estimates and the film
estimate. Four of 20 pairs match exactly, 11 are within one storey, nine
differ by at least two and three differ by at least three.

## South panorama

The script measures repeating vertical texture in Ian Lambot's 1989 south
panorama using the existing [facade windows and calibration](../../world/kowloon/survey/city/SOURCES.md#south-panorama).
It searches for the strongest repeat at 29-43 pixels, without supplying
recorded slab rows, floor counts or the public estimates. The distance
between the estimated street and upper edge, less the parapet, divided by
this period gives a floor estimate. Each width trim (2, 6, 10 pixels) was
tested with each top trim (6, 22, 38 pixels). All nine crops per frontage
returned the same period. The range varies the street row by 14 pixels,
scale by 7 percent, edge picks and ground at both ends. It does not account
for the wrong roof, occlusion, unequal floors or a false repeat.

| Lot | Period px | Repeat correlation | Implied floors | Sensitivity range |
| --- | ---: | ---: | ---: | ---: |
| back-13 | 35 | 0.221 | 10.77 | 10.35-11.21 |
| lung-chun-72 | 35 | 0.383 | 12.88 | 12.3-13.43 |
| lung-chun-80 | 35 | 0.661 | 12.91 | 12.5-13.31 |
| lung-chun-98 | 34 | 0.181 | 9.27 | 8.85-9.77 |
| lung-chun-78 | 36 | 0.194 | 13.9 | 13.47-14.31 |
| lung-chun-76-74 | 36 | 0.347 | 12.83 | 12.41-13.22 |

Rounding the central estimates gives six of six local counts and one of
six public counts. This is an internal consistency check. Our counts were
already informed by this panorama. The method reuses its upper edges and
ground model. Do not count a roof hut or assume identical ground storeys.
At **78 Lung Chun Road**, the evidence favours 14 total levels including
the ground floor, compatible with a top residential label of 13/F. At
**72 Lung Chun Road**, check the angled return and possible grouping before
accepting the three-storey difference. Use an independently dated street
photo for both. The short faces at No. 98 and Back 13 have weak repeats.

## Aerial checks

The four [oblique controls](../../world/kowloon/survey/city/oblique.json)
use existing corner picks. Reprojection gives these elevations above
local grade, including the estimated rim. Shared calibration and corner
selection can bias both views.

| Lot | High view m | Low view m | Absolute difference m |
| --- | ---: | ---: | ---: |
| west-38-1 | 26.22 | 27.23 | 1.01 |
| lung-chun-152-150 | 30.7 | 31.84 | 1.14 |
| ttt-40 | 21.85 | 22.7 | 0.85 |
| west-38-36 | 33.06 | 29.74 | 3.32 |

Recheck West 38-36 first because the picks differ by more than one typical
storey. At Tung Tau Tsuen 40 the two heights agree to within a metre but the
high view misses the marked horizontal position by 7.65 pixels.

For all 20 pairs we also projected a grid over each lot into the
[high aerial](https://commons.wikimedia.org/wiki/File:Kowloon_Walled_City_-_1989_Aerial.jpg)
and [March 1989 low aerial](https://commons.wikimedia.org/wiki/File:Aerial_view_of_Kowloon_Walled_City_in_Hong_Kong_on_1989-03-27.jpg).
The search sampled 2-48 m above median corner grade in 0.25 m steps,
four samples per metre and a 19-pixel correlation window. The highest mean
correlation missed the hand-read crown by a median 10.9 m on the ten
controls. Only No. 98 was within 3 m. No. 78's second peak was close to the
roof while the strongest was about eight metres low. Different roofs,
obscured streets and repeated facades can align. A high score alone cannot
select the right building. The 1982 image was excluded to avoid assuming
unchanged construction.

**Priority for new evidence** is north-15 and west-2a. Both have stable
footprint matches but a four-storey disagreement. Seek a different bearing,
especially a north or east oblique, and identify two corners on the same
deck before changing either. Neither model is validated for these two.

## Repeat the check

Use Python 3.11 or later with the city survey dependencies. Keep the
[original private inputs](roof-sweep.md) and output CSV outside Git.
Use the unmodified public snapshot, the high and low views above in order
and the original 1395 by 694 south panorama. The script checks file hashes.
The output includes alternate peaks for investigation only.

    python project/tools/city/height_pilot.py .local/other-city.json .local/view-A.jpg .local/view-B.jpg .local/view-D.jpg .local/pilot.csv
