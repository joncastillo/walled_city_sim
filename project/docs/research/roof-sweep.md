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

## Railings, terraces and stair exits

The experimental export has walls for 306 lots, parapet geometry on
32 lot IDs, six raised enclosures across four lots and one metal
terrace railing at Nos. 76-74 Lung Chun Road. This count excludes the
original detailed buildings. Most placeholder roofs are a single deck.

The [park model scan](https://sketchfab.com/3d-models/kowloon-walled-city-3d-map-3d-v02-9836e4da24574a1f8b976c228a5acf9b)
gives more views of lower terraces and raised roof structures. Use its
map and the labelled model frontage to find the candidate lot. Match
corners and visible rises to dated photographs before changing geometry.

- West 27-26 has a raised enclosure in the blockout. The door face and
  stair landing still need evidence before it can be marked as a stair exit.
- West 19-17 may have a rear terrace. Match its second corner in another
  view before splitting the deck.
- Compare metal rail runs with the 1989 south panorama. Record endpoints,
  posts and height separately from solid parapets and clothesline frames.

Scene database progress record 802 holds the inventory and open
checks. The generated tables passed their reproducibility check.
## Possible roof exits

These positions locate existing rooftop enclosures in game metres
(x, deck y, z). They are centres for inspection. The door sides and
upper stair landings remain open.

| Lot and enclosure | Centre | Evidence to check |
| --- | --- | --- |
| West 27-26, upper room | -178.2273, 25.05, -56.0715 | The high 1989 aerial gives the small enclosure outline. Find a view of the side facing the deck. |
| Nos. 152-150 Lung Chun Road, covered room | -142.8585, 30.46, 23.2805 | The high 1989 aerial shows a light roof. Check where the stair meets the roof and whether the room has a door onto the deck. |
| No. 84 Lung Chun Road, raised room | -3.818, 37.35, 23.4134 | The 1989 south panorama shows the raised room and window openings. Look for a door or threshold on another face. |

The stair connection remains open at all three locations. Verify the
deck level, door side and landing before creating collision openings.

## West 19-17 and Lung Chun Road roof details

The West 19-17 lower ledge is consistent with the existing provisional
deck. At plausible elevations, the taller roof behind it can fall on
more than one lot. Its owner and height stay open.

Nos. 94-92 Lung Chun Road now has two provisional television aerials
from the 1989 panorama. A blind checker selected the fitted version for
the two mast groupings. Exact heads, braces and mounts remain open.
The uncertain higher volume behind the frontage stays open.

The [National Geographic Taiwan caption](https://www.natgeomedia.com/book-news/content-photo-9405-15749.html)
dates Cobb's aerial to 1989. OpenCV found 576 supporting image matches
after resizing the western crops to 538 px image width.
The September 1991 Roger Price photograph corroborates the raised room
and the distinctive facade at No. 84. It supplies no identified roof
door. See private progress record 804 for the captures
and remaining checks at Nos. 100, 106-104 and 110.

## Bronze west side coverage

The [north model photograph](https://commons.wikimedia.org/wiki/File:Kowloon_Walled_City_Park_11-03-2012%2817%29.jpg)
shows the north road label and a 1:200 scale. The
[second photograph](https://commons.wikimedia.org/wiki/File:Kowloon_Walled_City_Park_11-03-2012%2818%29.jpg)
shows the west facade, southwest corner, recessed decks and raised
roof boxes more clearly. Match the street corners and courtyard across
views before assigning a detail to a resident lot. Record each aerial,
rail and exit candidate individually. A hidden or indistinct fitting
stays unknown.

The west crop and source links are in private progress record 805.

## Southwest roof step and open checks

The bronze southwest view and the 1989 Lambot and Cobb aerials show a
short corner stack beside a taller wall. Jidanni also shows the height
break. The [Lambot print at M+](https://www.mplus.org.hk/en/collection/objects/kowloon-walled-cityaerial-view-from-the-southwest-2013143/)
identifies the bearing. The [1987 Girard night view](https://bluelotus-gallery.com/new-events/2019/11/8/city-of-darkness-by-greg-girard-amp-ian-lambot)
adds a low view of parapets and metalwork, with many roof surfaces hidden.

The period projections support the existing lower deck at No. 160
Lung Chun Road and the higher edge at No. 158. The bronze fit places
the step in the same lot pair. An independent reviewer matched the
large height break and lower lip, but found no common ground seam in
the crops. Keep both deck estimates provisional. The small white patch
on No. 160 in Lambot has no clear shape or matching mount in Cobb or
Jidanni. Leave its function and dimensions open.

| Lot or view | Reading and next evidence |
| --- | --- |
| West 19-17 and West 13-14 | The bronze recess projects across both frontages and several rear lots as the level changes. Find a west-side view that shows the ledge and its two party-wall returns. |
| West 27-26 | Lambot and Cobb both show the terrace and enclosure. The dark recess has no resolved jambs, sill or landing. Find a direct deck view or stair section. |
| Back 56-61 and Sai Kung Street | The bronze raised-box pick spans several lots in the rough fit. Match a shared wall corner and box base in a dated overhead or reverse view. |
| Nos. 110 and 106-104 Lung Chun Road | The two aerial crops repeat the same long red-brown cap. Find its supporting wall and lower storey from a higher or opposite bearing. |
| No. 100 Lung Chun Road | A separate pale edge appears by the back of the notched terrace. Find two adjoining wall corners and the next lot's roof edge. |
| Nos. 94-92, 82, 78 and 76-74 Lung Chun Road | Retain the provisional aerials and metalwork. Locate the mounts, endpoints and terrace level from a view along the parapets. |
| No. 84 Lung Chun Road | Lambot and Price support the front eave. The east return depth and any roof exit need a side or roof-level view. |
| Nos. 152-150 Lung Chun Road | Two volumes are present. A dated roof-level view or section must tie a door and landing to the same enclosure. |
| Roof hatch (source P55) | The foreground hatch is visible. Match the opposite facade or the roof outline to locate the lot, then trace the approach below the hatch. |

The exported survey has 306 lot shells, parapets on 32 lots, six
enclosures and four aerial fittings. It has two provisional metal rail
runs, at No. 78 and Nos. 76-74. The rail types do not establish safety
barriers. The survey exports no playable routes to these placeholder
roofs. Existing access belongs to the detailed buildings.

Run astra-city-20261230, private progress record 808, holds the
comparison crops, registration picks, independent reviews and the
remaining evidence checklist.

## Terminal deck trace at Nos. 160 and 158

The full Cobb frame is 2600 pixels wide. A registration against the
smaller published crop retained 1,402 training matches. Of 494 held-out
pairs, 483 transferred within 7 full-frame pixels, with a median error
of 1.15 pixels among those inliers. This measures transfer between
copies of the same frame. The camera-to-plan error is separate.

- No. 160. Trace the visible Lambot rear contact from about (875,1176)
  to (900,1187). At the current 31.23 mPD plane its endpoints lie about
  0.8 m and 0.5 m inside the mapped wall towards No. 158. Probing the
  picked pixel windows over the 13.6 to 18.8 m above-grade height range
  gives in-lot spans between 2.3 and 5.2 m. Cobb shows a possible rear
  contact at x 1237-1275, y 1356-1361. Even after aligning the near
  corner, the transferred Lambot mark does not land on this contact.
  Keep the trace provisional and the lower deck intact.
- No. 158. Lambot shows a short edge near (897,1090) to (922,1100).
  The projected segment crosses the mapped boundary at the current
  level. Full-resolution Cobb separates two overlapping roof volumes.
  Their bearing walls do not both trace to No. 158. Find a view across
  their bases from the rear before fitting a setback or either volume.
- Nos. 156-154. Cobb shows a broken row of light and dark roof surfaces
  above the front. The rear is in shadow and merges with No. 152-150's
  deck. Match the lower wall and the two ends of the break before
  dividing this placeholder.

## Western lots in the full-resolution 1989 Cobb aerial

The review compares three aerial photographs from 1989. The 2600 x 1737 Cobb image
matches the calibrated crop with a median transfer error of 1.15 native
pixels on held-out image matches. That measures transfer between copies
of the photograph. Plan alignment and absolute roof levels still carry
the earlier calibration uncertainty.
[Cobb](https://www.natgeomedia.com/book-news/content-photo-9405-15749.html),
[Lambot](https://www.mplus.org.hk/en/collection/objects/kowloon-walled-cityaerial-view-from-the-southwest-2013143/),
[Jidanni, 27 March 1989][B].

The checker first compared the source crops without lot outlines.
Then the working review compared the same crops with plan outlines at
the current levels and 6 m above and below them. Those planes test
which outlines can cross the visible features. They are probes, and
the proposed lot boundaries still need visible corners.

| Lot | Photo finding and next check |
| --- | --- |
| West 19-17 | The cluttered deck and its straight front lip recur in Lambot and Cobb. The height of the roof behind it and the owner of the bronze recess remain open. Find a wider west-side view with both party-wall returns before splitting the deck. |
| West 3C | The compact foreground roof beside the deep gap gives a landmark in both photos. Several roof tiers project through the footprint. Trace a common supporting wall corner in an overhead or reverse view before assigning a roof level. |
| West 6A South | A pale rim above the gap and a higher rectangular roof recur in both photos. Cobb exposes the turquoise window bays below the rim. The wall return and connection to the mapped lot still need an opposite view or the original survey aerial. |
| West 27-26 | The photos resolve the terrace lip and a raised enclosure in the same cluster. Cobb separates a small pale-edged feature in front of the taller volume from a dark mark on its sunlit wall. Neither has a resolved threshold or landing. Keep the existing enclosure provisional and look for a dated view across the deck or a stair section. |

Jidanni supports coarse masses and gaps. The park model helps locate
possible recesses and roof boxes. Its limited west-side controls leave
the ownership of the recess open. No verified rail mounts, roof exits
or new roof dimensions came out of these comparisons.

## Back Road roof contacts

Back Road 27, 27A and 31 were compared against the resident plan and
the full Cobb frame. The three saved sweep planes helped locate roofs
in the images. They give no ownership or access reading on their own.

- No. 27. Lambot (about 1148,777) and Cobb (about 1598,783)
  show the same near corner on a broad grey roof. The pale facade
  below it repeats. Other proposed corners land on different lots
  at the fitted levels. Find the far wall and its seam with No. 29
  before fitting the whole roof.
- No. 27A. The low grey plane in both views is a possible match.
  The bright higher eave in Cobb belongs to the background row.
  The lower roof needs a reverse or overhead view with two visible
  corners and the party-wall line.
- No. 31. The No. 27 roof repeats at the top of this crop. A separate
  pale block and stepped roof occur lower in both photos. The lower
  terrace and its support are partly hidden. Find the wall beneath
  the middle return and the edge of the adjacent lower terrace before
  splitting this deck.

The blind reviewer could identify the first corner and the two
separate roof groups. Jidanni adds coarse roof bands. Keep all three
lot shells at their provisional levels with access unresolved.

## Northern roof contacts

- NB-10. A short terrace lip next to the narrow pale wall repeats in
  Lambot and Cobb. At the current level both picked ends project into
  the adjacent youth centre. The better common fit, around 45.1 mPD,
  crosses NB-10 and NB-16. Find the shared end wall in a reverse view
  before changing the deck.
- North 10A. The tan cap beside the pale tower has a distinct eave and
  short return in both aerials. The related lower pale roof has two
  dark openings. The cap fits cannot keep all three corners within
  the resident lot, and nearby roofs hide the base. Find the lower
  wall and both party-wall seams before assigning the enclosure.
- North 21. Cobb shows a near pale wall turn with a dark recess behind
  it. Lambot shows part of that return. The tested point misses the
  lot at both the working height and the trial fit. A clearer view
  must show the second end of the return and the deck behind it.

The blind check used the source crops before the plan projections.
Jidanni gives broad roof bands. These three roof heights and access
states remain provisional.

## Tall roof edges and the West 24-23 upright

- No. 36 Tung Tau Tsuen Road. The small tall block repeats in front
  of the gridded estate facade, beside a rust-coloured roof. Its short
  eave turns onto the block's own wall. The high sweep plane crosses
  the estate facade, and the lower plane crosses the foreground.
  Match the block's base to the resident party walls before fitting it.
- West 11A. The banded tall building and the capped lower roof cluster
  repeat in the two aerials. Neighboring slabs cover one end of the
  lower wall turn. Find both ends of the same wall and its deck contact
  before taking a height or fitting a separate cap.
- West 24-23. The blunt tip and light shaft of one thin upright repeat
  above the pale front wall in Lambot and Cobb. The shaft crosses the
  near slab line in projection and appears to continue down the wall.
  Its foot and function remain unknown. At the existing 40.68 mPD
  deck, the Lambot slab-crossing pick is about 18 resident pixels
  outside the lot. The trial lower planes do not align that crossing
  with Cobb. Seek a close view of the support before fitting the upright.

The blind reviewer compared both source views before the projections.
The current roof shells and routes remain provisional.

## Back Road caps and terraces

The gray cap at Back 15-17 has a front eave, a side return, and a short
visible wall base in both Lambot and full-frame Cobb. At the current
37.55 mPD placeholder deck level, the western pick lands
outside the lot. The common trial cap plane moves it farther outside,
and the side return also leaves the footprint. Find the full base and
rear party walls in an opposite or overhead view to assign the cap.

Back 14-16 shows an adjoining red and ochre roof group. The lower dark
red cap has wall beneath the eave in both photos. Find the wall's
contact with the lower terrace and the parcel seam before placing it.
Back 16A shows the same dense stepped group in both aerials. The short
pale contact in Cobb has no unique corner match through the overlapping
Lambot roofs. Find two corners at one level and the wall beneath them.

The blind reviewer identified the forms before plan projections.
Jidanni adds the broad roof and facade bands. Keep the three
placeholder roofs at their current provisional levels.

## East-side Back Road caps

The slate-grey cap with the pale lower face repeats in the Back 23-21
and Back 25 crops. It also appears in the Back 18-6 review. The two
principal aerials support the same near corner and a short contact
below it. At the existing Back 23-21 deck level, three cap picks
project into Back 18-6 and miss Cobb's marks by 19 to 42 native pixels.
The lower common trial plane puts the picks farther away, across two
North lots. Find the full bearing walls and their mapped party lines
before attributing the cap to one lot.

Back 2 East repeats a pale stepped block above red roofs. Its lower
wall contact is obscured. Back 25 has a separate pale terrace turn
behind the shared cap. The long arm is clear in Cobb and partly hidden
in Lambot. Both require a view that connects two corners to the lower
walls. Keep the provisional roof heights and closed routes.

The [bronze southwest registration](#southwest-roof-step-and-open-checks)
also has a private sector overlay for 27 lots in scene record 829.
The camera and trial heights can move a roof mark by up to 26 image
pixels. Several projected outlines cross upper walls. Use the overlay
to locate groups before matching a single roof in dated photographs.

## Back Road 43-44A roof overlap

The Back 44 and 44A crops show the same dark angled area, gray roof
edge and pale near wall. Mapping the blind picks back into each
original image places the repeated marks within one image pixel.
This tests crop identity. It does not establish a roof-to-lot match.
The dark area's base and side are hidden, and neither image shows
a separate cap. The October 1982 view shows several adjoining roof
planes at both current and trial levels. It cannot tie the dark
area to either lot or establish continuity to 1989.

Back 43-41 shows a long upper roof edge above a stepped cluster.
The possible shared return misses the corresponding Cobb pick by
about 76 native pixels at the working level. Even the high trial
plane leaves a miss of about 62 pixels. Find both ends of that edge
and its wall base before assigning it to the footprint. The 1982
planes both span more than one earlier roof or shadow.

## Back Road box and ledge

The small upright gray box recurs in the Cobb crops for Back 56, 57
and 58. Count it once. Lambot shows a plausible raised counterpart,
but the cap corners and base do not match closely enough to assign
it. The Cobb cap falls fully inside Back 56 at tested planes 51 and
53 mPD, and inside Back 57 at 56 mPD. It falls on other lots at lower
levels. The Back 56 trials miss the possible Lambot corner by 21 to
25 pixels. Find the full cap and its footing in the same pair of
dated views before labeling it a fitting or assigning its function.

At Back 58, Cobb shows a short pale ledge below the main roof edge.
Lambot repeats a compatible main edge. The pale lower rim in Lambot
cannot be tied to the same ledge. A second view along the lower wall
must show both ends and the contact with the upper deck. Keep the
current placeholder planes and access states.

## Exterior stair lead at the southwest corner

The [1987 Girard night photograph](https://bluelotus-gallery.com/new-events/2019/11/8/city-of-darkness-by-greg-girard-amp-ian-lambot)
shows a stack of exposed switchback flights and intermediate landings
beside the low corner block. An independent reviewer matched the
paired window bays, glazed return and taller rear wall to the 1989
Lambot and Cobb views. The upper flight disappears into a covered bay
beside the low roof. Cobb shows the angled cover in the corresponding
position. The three views leave the roof-level sill, landing and
connection to the deck hidden.

The resident plan has ground entrance candidates e253 at No. 160 and
e256 at No. 158. Its nearest mapped stair endpoint, s89, sits east of
the mapped lots. The photos cannot join the visible flights to either
ground candidate or map a playable roof exit. Keep this as an exterior
stair lead for a section or direct upper-landing view.

## East shrine roofs and Kwong Ming 10-16

The east shrine and rear shrine photo crops repeat the same low roof
cluster. Cobb separates a compact flat-topped body, a narrow roof
against the taller wall and a wider slab in front. Lambot shows the
lower slab and a smaller pale return through the same gap. None
gives a shared rear corner or the hidden seam between the two lots.
The far high-rise sits across a visible paved space. It cannot set
either shrine's height. The 1980s street photo P03 looks along Tung
Tau Tsuen Road from the junction. It does not show both shrine roofs.
Keep the low annex estimates and seek a view along Tung Tsing Road
showing each roof's near and rear wall.

Kwong Ming 10-16 has a recurring bright-capped narrow structure beside
a wide low roof. At the current roof plane the cap picks fall about
18 to 22 resident pixels beyond the lot. Both cameras show a partial
side return, while the near roof hides the foot. A lower common trial
moves the cap farther off-lot. Trace the bearing wall before fitting
the raised body. The retained building geometry remains in place.

## Kwong Ming 25, 27 and 28 roof contacts

The 1989 crops for Kwong Ming 25 and 27 overlap. The blind check
identified stepped gray slabs and a short pale return in the No. 25
crop, and a large slab against a pale wall in the No. 27 crop. Both
views hide the lower bearing walls. Find the No. 25 and No. 27
boundary in a dated view that shows the step and both wall returns
before assigning the overlapping forms to either lot.

The No. 28 crop shows a recurring pale cap on a narrow tower. The
working plane at 45.65 mPD projects the picked cap corners about
26 to 36 resident plan pixels outside the lot, with about 29 to 37
native Cobb pixels of image error. The best common trial plane near
42 mPD still projects those corners 10 to 14 resident plan pixels
outside the lot. Shadows and adjacent roofs hide the tower foot.
Find a lower view that traces the wall from the cap to the assigned
footprint and separates the adjacent pale upstand. Keep the three
retained approach buildings in place.

## Kwong Ming 34-32, 37 and 38-36 roof contacts

Kwong Ming 34-32 and 38-36 repeat one stepped roof group. In Cobb,
the short pale return and the lower wall rim can be picked within
one native pixel across the two crops of that photograph. Lambot
shows the stepped group, but the individual endpoints remain
ambiguous. The 35.75 mPD trial puts the lower rim endpoints on or
within one resident pixel of 34-32 and within three pixels of 38-36.
At the two working roof heights the rim is farther from both lots.
The short return misses both lots at all six tested planes. Seek a
view of both ends of the lower rim and the supporting wall at the
parcel seam before assigning a roof edge or adopting a height.

Kwong Ming 37 has a separate raised roof with a wall return clearer
in Cobb. One corner projects within about two resident pixels of
the lot at its working plane of 49.27 mPD. The corresponding corner
is in shadow in Lambot. Cobb also shows a dark mark under an adjacent
roof edge. Neither the dark mark nor the nearby angled pieces have
a matched sill, landing or stair. A dated reverse view showing the
wall return, its foot and any landing would resolve the lead.

## Southeast roadside roofs

The SCMP archive photograph and the Bobby Yip photograph show the
same pale corner tower, its wrapped window bands and the raised
rooms behind it. The 1989 Lambot context places Carpenter Road Park
along the face receding to the left and Tung Tsing Road along the
face receding to the right. Independent source review also matched
three parts of the east roadside row in order. From the corner
these are a low gray roof with adjoining lean-tos, a raised pale
building with a shallow cap and apron, and a darker roof with a
pale projection. On the park face, several pale awnings repeat as
a group, with the individual bay boundaries hidden.

The [Government Records Service album](https://www.grs.gov.hk/ws/erp/kowloon_walled_city/kowloon_walled_city_en.html)
gives explicit southeast, east-boundary and north-junction bearings
for 1966 to 1973. The 1965 survey already used for the city scale
shows numbered roadside plots and a proposed road alignment. The
early photos and plan help trace the street bearing. The later
roof row still needs a contemporary frontage or clearance plan plus
a recognizable ground bay or address before it can be assigned to
individual lots. The wider SCMP copy adds image detail from the
same exposure. Its capture date remains open.

The registered 1984 and 1987 Lands Department sheets show the
numbered southeast plots and the road verge. The 1982 orthophoto
shows a strip of low roofs along that verge. The oblique photos
show several roof overlaps and shadows that hide the ground
divisions across the strip. Use a paired ground bay, address or
clearance plan to resolve the roof-to-plot join. The 1989 survey
edition omits the individual plots.

## Kwong Ming 47, 49 and 4 East roof edges

The crops for Kwong Ming 47 and 49 share a gray roof with a dark
front and an adjacent group of pale angled pieces. Two Cobb marks
repeat within one native pixel across the overlapping crops. Lambot
shows the stepped group, with shadow hiding the end of the low eave
and the foot of the angled pieces. Find the gray roof's two bearing
walls and the lot seam in another dated view before assigning its
edge. The angled pieces have no paired base or stair landing.

Kwong Ming 4 East crops show a pale wall topped by a solid raised
rim beside taller gridded blocks. The Lambot near turn projects
inside the lot at trial planes from 49 to 51 mPD. It still misses
the possible Cobb endpoint by about 9 to 11 native pixels. Neither
of the other Lambot rim marks stays in the lot at those planes.
Find a third bearing that shows the two roof returns clear of the
tall wall and ties them to the supporting frontage. Keep the height
provisional and the roof access closed.

## Kwong Ming east rim, latrine and Lo Yan 6

The solid pale rim in the Kwong Ming 4 East comparison also appears
in the East North crop. It carries the same wall windows and roof
clutter. Its lower end is clipped at the top of the latrine's Cobb
crop. Three independently picked marks transfer between the
overlapping views within one pixel of their original images. Index
one pale roof rim. Its bearing wall and the East North parcel seam
still need a dated tie.

The latrine crop separately shows a darker taller block behind a
low stepped roof with a pale edge. A tan wall and a lower rim are
visible in Lambot. No common corner or wall base ties the low roof
to the mapped latrine. Seek a view of the labeled ground footprint,
both low roof returns and any entrance.

At Lo Yan 6 both aerials show a gray cap over a pale front and
another flat roof behind it. In the common 31.21 mPD trial one cap
mark misses Cobb by about five native pixels and projects seven
resident pixels outside the lot. A mark on the return projects
inside the lot but misses Cobb by about 26 native pixels. A third
bearing showing both bearing walls or a dated section from entrance
e225 is needed to place the cap or either roof.

## Braced roof sign at Nos. 108 and 106-104 Lung Chun Road

The 1989 south panorama and Cobb aerial show the same pale board
with red lettering and diagonal braces above a short rail. Lambot's
overhead view shows a softer counterpart. The sign is in front of
the larger rust-capped enclosure and is distinct from the pitched
shelter already modeled at Nos. 106-104.

The panorama traces the board across the apparent No. 108 to
Nos. 106-104 frontage seam. In a camera check at the plausible
board planes of 36 to 38 mPD, the paired top marks miss by about
21 to 31 native Cobb pixels. Fitting the image marks with no height
constraint takes the board well below the sign's panorama height
and places it on another mapped lot. The three views leave the
individual brace feet and bearing ledge obscured. A view with both
feet and the numbered front seam is needed for a fixture.

## Lung Chun Road 118, 122-120 and 11A

A shallow gray cap repeats in the No. 118 and Nos. 122-120 crops.
The near corner and arm transfer within one original pixel between
the overlapping images. Both aerials show a wall beneath the cap.
At 36.39 mPD both marks project into Nos. 122-120 with native Cobb
misses of about 7 and 10 pixels. The return alone can move into
No. 118 when the plane drops to 34 mPD. The rear support is hidden,
so the height and lot remain provisional. Keep the No. 118 aerial
and lines already traced from the south panorama. The higher red
and tan planes in the Nos. 122-120 crop need a separate supporting
wall tie.

The upper fold at No. 11A repeats above a pale wall in a separate
group of roofs. The best one-point comparison near 38.32 mPD
misses Cobb by nine native pixels and projects about 76 resident
pixels outside the lot. Raising the point near the edge of the
assigned lot increases the Cobb miss. Seek a side view showing
the upper and lower returns with both bearing walls. No opening,
fitting base or roof landing could be paired.

## Lung Chun Road 146-140, 3 and 72

The Nos. 146-140 and No. 3 crops repeat a pale stepped block and
a separate lower cap. One upper turn transfers within one pixel
between crops of each source. In the No. 3 comparison that turn's
best trial is 43.19 mPD, within one resident pixel of No. 3.
The possible far end has a lower best trial and projects about
18 resident pixels outside No. 3. The lower caps obscure the
support. Find a view that shows the upper return and both bearing
walls beside the internal lane.

A long solid foreground rim at Nos. 146-140 is clearer in Cobb.
The earlier yellow-edged cover trace in Lambot projects across
visible parts of more than one roof or wall in Cobb. Several
trial planes put some corners off the lot. Keep the earlier cover
interpretation provisional until a dated side view ties the cap
and its base to the rim and frontage.

At No. 72 the gridded estate facade and lower roof group repeat.
The earlier southeast SCMP and Reuters bearings show a different
old corner tower and roadside roof row. Neither gives a useful
No. 72 roof corner. A view down the angled frontage separating
the near coping, its return and the roof behind is still needed.

## P55 roof hatch and second bearing

The [Greg Girard interview and photo set](https://i-d.co/article/photographs-of-kowloon-walled-city/)
includes the same P55 hatch exposure and a second bearing. The
latter recurs almost unchanged in the
[Courrier photo set](https://courrier.jp/news/archives/224372/).
The chair-foot wear patch has a pale outline, a hooked dark mark
and an adjoining cable. They identify the same slab across the
two bearings. The second bearing shows the opposite wire line
with a low aircraft beyond it. The hatch stays outside its frame.

P55 shows an open rectangular hatch with a concrete rim and
parallel metal members. The interior and stair direction are
hidden. P54 shows a compatible roof opening or cover but lacks
a shared slab mark or roof wall. The
[1987 Keeping Lee roof view](https://www.theguardian.com/artanddesign/gallery/2024/nov/19/inside-kowloon-walled-city-in-pictures)
and P58 share the distinctive Lion Rock crest. P55 only gives a
broad hill-facing clue. Find an opposing facade corner that can
be registered to the lot plan, then a view down the hatch or a
section tying its access to a floor. Keep the hatch unmapped.

## Checking the proposed roof rooms

On 2 January 2027, all 49 inferred rooms were checked against the
registered 1989 Lambot, [Cobb](https://www.natgeomedia.com/book-news/content-photo-9405-15749.html)
and Jidanni aerials. The seven local sheets in `.local/places/roofs.html`
show the projected deck, the proposed roof and the possible shift of its
centre at either end of the working height range. Black masks protect
the reserved area. The [review script](../../tools/city/roof_review.py)
stops if a proposed footprint or height has changed since the readings.

Seven locations merit a closer view. Check the bay at Back 18A, the
overlapping forms at Back 37-35 and Back 31, the notch at Lung Chun
100, the side return at Lung Chun 146-140, the end wall at North 20,
the cap at West 15 and the rusty sheet at West 31C. The other 42
divide into 21 overlapping buildings, 10 nearby shapes with a different
footprint, five surfaces with no clear raised edge and six masked views.
None confirms a hut at the proposed position. Use the sheet cladding
and grille on p. 203 and panels on p. 205 as appearance examples.
Do not assume a plywood structure from a view of the outer skin.

The separate geometry pass finds space for someone to stand and reach
a possible stair head on the same deck for 17 rooms, via proposed
crossings for 28 and neither for four. It also finds a possible route
to 175 of 198 tanks. Check the four rooms on Lung Chun 102A, Lung Chun
122-120, NB 09 and West 26 rear, plus the 23 remaining tanks, before
opening roofs to players. The routes in roofs.json do not establish
climbable ladders, open hatches or historical permission to cross.
