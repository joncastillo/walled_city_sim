# Service routes and surrounding streets

## The evidence

Lau, Lai and Ho describe electricity from China Light and Power and a
private supply of well water for washing and flushing in their
[2018 study, PDF p. 6](https://hub.hku.hk/bitstream/10722/259448/1/Content.pdf#page=6).
[City in Time](https://www.cityintime.hk/en/article/carpenter-road-ca-1987/)
records resident accounts of metering and water charges. Compare
*City of Darkness* pp. 36-41 and 46-47 with Betty Ho's 1986 plates 058-059.
The latter show drainage separately from overhead cables and low suspended
supply pipes. The archive IDs are in [the plate guide](../../tools/city-book/README.md).

## What to trace

The printed profiles and image captions in *City of Darkness* separate
several networks that look similar in photographs.

- **Drinking water.** Pages 36-39 and the p. 215 key identify No. 30 as
  the public standpipe. People carried water away in containers. The hoses
  around this tap periodically refilled small tanks at local food factories
  (p. 38). Keep each hose end open unless the image shows its connection.
  Use 036-P0 and the 039-P0 details for the tap, fittings and paving.
  The cage on the wall does not identify a well pump.
- **Private supply.** The book reports 67 working wells in the 1987 survey.
  The two well symbols near Tai Chang are a small subset. Page 37 describes
  a common sequence of pump, roof storage and descending branches. Pumping
  was intermittent. Suppliers could compete in one building (p. 38).
  Do not place a pump at every public tap or assume a direct mains bypass.
  The P50 crop `lane-20261220/ground-15` shows a rectangular cover with
  beans drying on top. The catalog calls it a tank top. The visible
  cover does not establish the container below or a universal tank shape.
  The p. 37 well rim and buckets are useful comparisons. The p. 215 key
  assigns No. 34 to a well. Keep both nearby survey circles in the audit.
- **Electricity.** CLP engineer Mok Chung Yuk describes three early supply
  points on Tung Tau Village Road and United Road, then the wider rollout
  from 1977. Some cables went under raised paving. Others followed walls.
  A church provided space for a transformer. Two additional substations
  took several years to set up after permission in 1984 (pp. 46-47).
  The account does not locate those sites precisely.
- **Street equipment.** The 1987 and 1989 eastern sheets show an ET
  (electric transformer) south of Lung Chun Road. The footprints differ.
  Use the 1989 outline for context. The November 1989 western sheet
  11-NW-15B edition 10 labels a substation west of Carpenter Road Park.
  Neither establishes a feed to any particular building.
- **Meters.** 046-P0 shows a narrow stair position. 047-P0 shows a
  corridor bank. 047-P1 shows exposed connections and boards. The caption
  describes ground-floor distribution with wires fixed to exterior walls.
  Check both faces of a passage before placing meter rows. Some owners
  continued a lower connection upstairs. Count units separately from rooms.
- **Rain and waste.** Page 37 describes an earlier open waste system and
  later sewage mains. [Betty Ho, 1986](https://tehne.com/library/ho-siu-fong-betty-redevelopment-kowloon-city-feasibility-study-hong-kong-1986),
  printed p. 47, figure 5.10, documents sewage entering open drains.
  Use 058-1 for the lane channel and 058-2 for the exposed pipe junction.
  The picture does not locate the outfall of any modelled toilet. The
  simulation separates the two systems pending a local trace.

## What is stored

Run from the repository root with the private scene login.

    python project/tools/city/connections.py
    python project/tools/city/connections.py --verify
    python tools/workflow/service_links.py --map kowloon-persistent cuts PART
    python project/tools/city/references.py --gaps

Use connections.py --publish after reviewing the change. This rebuilds
the generated service graph. Preserve switch states. Review the ID changes
and back up the existing graph before publishing. The private database view
kowloon_service_evidence reports geometry, inferred connection, comparison
and rule per feed. A logical edge does not mean a wire mesh has been drawn.

- Trace the power source, street run, building protection, meter, unit
  fuse box, room circuit, switch or socket and load. Check the other
  dwelling and stair lights stay on when a unit is isolated.
- Ground-floor boards need a ground-floor wall behind both battens.
  In the full model each numbered case and fuse box has the ID used in
  the database. The first board also has a separate shared meter and
  fuse. Low graphics group the rows. The counters, tails, cases and
  backings are studies of 046-P0 and 047-P0/P1. Their readings, board
  layouts and the routes from the street are estimates. A row of boxes
  marks a distribution point, not the position of each front door.
  Run `node project/tools/city/check-objects.mjs` to check both service
  renderings, including the height of each junction.
- Trace the water source, main valve, riser, pump, roof tank, outlet,
  downfeed, unit valve and wet fixture. The detailed roofs have modelled
  tanks. Their pump loads use common circuits. Check with storage both
  available and depleted. A dry room gets no invented tap.
- Of 380 stacks on the experimental map, 198 have a separate fill
  pipe and a tank. The other 102 stacks on these buildings start
  at those tanks. Their branches run below the deck, clear of the
  hatch. For 80 stacks without local storage, supply beyond the
  incoming pipe remains unresolved. Do not add a second street feed
  or mark a pump at a surveyed well on this basis. The floor branches
  include ground level. Read the assignments with the valve states.
- An estimated board slot represents one prospective unit. A drawn stack
  may serve several units. Assigning the first matching unit to a modelled
  toilet is provisional. Unmatched fixtures stay communal. The 98
  unlocated delivery links have no identified pump or tank. South facade studies
  have no known street connection. Do not treat any of these as measurements.
- Use `kowloon_unit_connections` to find the meter, main fuse, unit
  panel, room circuit, stop valve and supplying water branch together.
  The 294 banks have 8,442 modelled unit positions. Of these, 8,338
  have an estimated lot and floor, including 123 on nine neighbouring
  buildings above the lanes. Keep the 104 unassigned slots outside the
  placement pass. A position on a neighbouring board gives no evidence
  for a shared water system. For example, the top floor above North 12
  has a meter on the Youth Centre board. Its water supply stays unknown.
  The slot order and destination are modelling decisions. The
  separate detailed scene records cover 128 apartments,
  85 named rooms and 25 common spaces in the original lane.
- For rain, compare the pipe mouth in services.ts with the channel
  polygon, including its holes. Of 265 outlets, 145 overlap a single
  bed in plan and 120 have unresolved surface runoff. The elevation,
  fall, blockages and actual water path still need checking in the scene.
- Inspect .local/places/source-gaps.jsonl before placing an item. Link its
  actual evidence in object_sources. Record place and look independently.
  A rule, a shared module and a comparison cannot verify a specific sighting.
  Use the original photo and surrounding objects for a one-to-one match.
- The roof layer has 49 estimated huts. Compare 203-P0 (corrugated faces
  and gate) with 205-P0 (weathered enclosure and roof clutter). Keep their
  placement marked as inferred. Verify roof edges, openings, access,
  dimensions and visible material in the relevant view before adding a hut.
  The photographs do not justify a blanket plywood specification.

## Map context

Run `python project/tools/city/surroundings.py` to rebuild the walking
map overlay. Use **Places** on the full map to see the year and source.
The circles locate approximate readings. They do not move the player, add
collisions, show a doorway or extend the playable area. The eight interior
marks are two temples, two smaller shrines, two wells and two latrines on
11-NE-11A edition 11, May 1987. Keep the tap separate. The player, fitted
paths and lot outlines use the existing registration.

Use the [sheet register and survey credit](full-city-layout.md) and these
readings for the surrounding district. Each outline goes through HK1980.
Places visible on the same sheet can belong to different service networks.

- **East and south.** 11-NE-11A edition 12, October 1989. The southeast
  basketball courts and football field appear on both the 1987 and 1989
  sheets. The construction area in May 1987 is labelled Carpenter Road Park
  by October 1989. Read the estate blocks, market, schools, dispensary,
  maternity home, pump house and service buildings from the later sheet.
- **West.** 11-NW-15B edition 10, November 1989. A second football field
  lies to the west. The pool, cottage area, temple, school and electrical
  buildings help distinguish this edge. Check the position of
  [Hau Wong Temple](https://www.amo.gov.hk/en/historic-buildings/monuments/kowloon/monuments_108/index.html)
  against Junction Road and Tung Tau Tsuen Road.
- **North.** Use 11-NW-10D edition 8, November 1989, to E837500. The
  stair layout differs from edition 7, July 1987. Continue east on
  11-NE-6C edition 8, September 1987, checked against edition 9,
  September 1991. There is no single 1989 reading across the join.
  Use the period label New Kowloon Cemetery No. 1. Its approximate extent,
  terrace edges, tracks, 17 stair runs and 30 spot heights (24.5 to 77.1 m)
  replace the modern locator. Do not infer individual graves, exact
  property boundaries, accessible routes or slopes between readings.
  The Pui Man rows are contiguous outlines. Do not count each as a house.

Source coordinates are in [survey_marks.py](../../tools/city/survey_marks.py),
[outer_sites.py](../../tools/city/outer_sites.py),
[southern_frontage.py](../../tools/city/southern_frontage.py),
[hillside.py](../../tools/city/hillside.py) and
[surroundings.py](../../tools/city/surroundings.py). Preserve the crop
scales when checking a mark. Keep the original scans private. The public
file holds only the drawn overlay and source sheet identifiers and years.

## Matching the outskirts

The walking map includes 97 separate building outlines and 83 contiguous
rows outside the core. The two estate buildings across Tung Tau Tsuen Road
are already in the main drawing. Do not trace them a second time.

- Compare the October 1982 orthophoto with November 1984, May 1987 and
  October 1989. The earlier roofs south of Lung Chun Road do not belong in
  the 1989 park. The southeast courts span roughly 73 by 32 m, the field
  48 by 65 m and the western field 38 by 54 m. These are outline spans.
  Piles on the courts vary between views. Do not bake them into the ground.
- The southeast courts carry four sets of markings. The 1989 aerials
  and the undated Lands Department view `etnet-landsd` support the
  layout. Lines are approximate. See the [park history, sections 4.4
  and 4.5](https://www.mdpi.com/2073-445X/15/12/2442) for what was built.
  Look for original SMO flights A05121 and A08605. The same paper gives
  two dates for 48242. Check the catalogue before using it. All three
  are leads only.
- Keep the two markets separate. The June 1988 west sheet labels a market
  east of Holy Family Canossian School. In November 1989 the parcel is
  outlined with no use given. Leave it unfilled. Across Carpenter Road,
  October 1989 shows Kowloon City Market beside the maternity home.
  Follow the southern frontage to Nga Tsin Wai Road, leaving the breaks
  marked CIP open. These are drawn blocks, not verified walking routes.
- The October survey gives the park label and a detached building at the
  south bend. The [Lambot aerial](https://commons.wikimedia.org/wiki/File:Kowloon_Walled_City_-_1989_Aerial.jpg)
  shows a small flat roof there. Leave the building unnamed. It also
  shows the pair of white roofs beside the west frontage. Only the first
  survey outline says Lat. The two smaller open pavilions are farther south.
- The raised crossing, round pad and lower bends on the
  [Cobb aerial](https://www.natgeomedia.com/book-news/content-photo-9405-15749.html)
  are consistent with the [park's cycling track](https://www.vairhk.org/places/carpenter-road-park).
  The [March view](https://commons.wikimedia.org/wiki/File:Aerial_view_of_Kowloon_Walled_City_in_Hong_Kong_on_1989-03-27.jpg)
  shows an earlier state. Use [park_track.py](../../tools/city/park_track.py)
  for the six visible pieces, projected to an estimated 8 mPD with a rise
  of up to 3 m at the crossing. Do not connect the lower bends to the
  bridge. Stop at the frame edge. Edition 15 (1997) checks alignment only.
- East of the city the staggered apartment slabs match the plan. Their
  bases are partly hidden. North of the estate, the slope and long slab
  hide much of the Pui Man frontage. The centre of the cemetery label
  falls outside all three views. Keep these as map context until a
  second angle resolves the doors, storeys and access.

Run `python project/tools/city/district_review.py --photos` to rebuild the
private district comparisons in `.local/places/surroundings.html`. The 13
notes in `library/kowloon-surroundings/v1/` are review records. Use the
original photos and sheets linked from each note for extraction.
