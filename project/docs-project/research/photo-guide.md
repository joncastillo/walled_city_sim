# Kowloon photo guide

Start with **U22** for the pavement, **U26** for sign construction and
**U07** for overhead services. Use **U06** for the estate opposite.
Check the street and year against the [map notes](../map-block.md)
before changing a route or placing a building.

The 29 photos arrived on 20 December 2026. Links use the Facebook
photo IDs from the supplied files. They may require sign-in. Dates,
credits and addresses remain open unless a source confirms them.
Use the images for study. A second crop or a mirrored copy counts once.

Select a thumbnail to open the full reference. These files stay outside the game build.

## Mei Tung House across Tung Tau Tsuen Road, 1989

[![Mei Tung Estate beyond the Walled City in 1989](../../public/progress/textures/mei-tung-1989.webp)](photos/mei-tung-1989-aerial.jpg)

Open the full photograph and look in the upper left, beyond the Walled City.
The Commons annotation marks Mei Tung Estate there. Gwulo identifies Mei Tung
House in this view. Use the aerial to place the estate across the road.
The oblique view alone does not establish a 45-degree footprint on the map.

Ian Lambot, 1989. The local JPEG is the full Commons version. The detail above
is cropped from it and carries the same license.
[Annotated photograph and file history](https://commons.wikimedia.org/wiki/File:Kowloon_Walled_City_-_1989_Aerial.jpg) /
[Gwulo building identification](https://gwulo.com/media/17591) /
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

## Review a detail

Open [cutouts.html](../../tools-project/visual-review/cutouts.html) in a local checkout.
Choose a photo, then a numbered area. Click either image for the full view.
Switch passes to compare generations. **Next missing view** finds an unpaired
detail. Scores and comments stay in this browser. Use **Export feedback** to
save a copy in `.local/reviews/north-block/` for the next pass.

Each score describes one visible feature. Zero means absent, 1 a hint,
2 a rough shape, 3 recognizable, 4 close and 5 a match to the visible
evidence. A missing view has no score. The initial ratings are Codex
self-reviews. Matching a feature in another location cannot confirm an
address, a camera match or approval. The first set of cutouts covers
selected details only. Continue the five passes in the
[extraction guide](../../../agentic_workflows/subtasks/_workflow_cutouts_visual-extraction.md).

1. Read the latest exported feedback. Find the photo and detail ID in
   [cutouts-data.js](../../tools-project/visual-review/cutouts-data.js). Link the ID
   to the scene task. Keep the source rectangle fixed.
2. Save a game-only WebP in `docs-project/research/views/` with a new name.
   Use the same camera and tier. Append a shot with `view` (filename without
   extension), `area`, `revision`, `scorer`, `rating` and `note`. Record
   the camera or named view and tier with the capture. Both rectangles
   use original pixels in left, top, width, height order.
3. Check both crops in the viewer. Record the visible gap and next fix.
   Keep user feedback separate from the model's score. Leave unplaced
   rooms pending until the plan and references support them.

## Cross-checks

- U01, U22, U25 and U26 share signs with the [1987 facade by Greg Girard](https://www.mplus.org.hk/en/collection/objects/kowloon-walled-citytung-tau-tsuen-road-facade-20184/). Match the brackets and shop order before estimating sizes.
- U02 repeats P04, U10 reverses [P18](https://gwulo.com/media/19655) and U20 repeats P34. Use P18 for the dental sign orientation.
- U21 shows marked courts. A [study of survey sheet 11-NE-11A](https://www.mdpi.com/2073-445x/15/12/2442) places basketball courts southeast of the City by 1987 near Tung Ching and Carpenter Roads. The camera position still needs checking. Keep these courts out of the north street.

## Street signs and shops

| Photo | Reference | What to look for | Evidence and limits |
| --- | --- | --- | --- |
| [<img src="photos/U22-pavement-dining.jpg" alt="Pavement dining" width="155">](photos/U22-pavement-dining.jpg) | [U22 Pavement dining](https://www.facebook.com/photo/?fbid=1020886703420715) | Long table, folding stools, kettle, cutlery holder, metal drums, kerb seam, projecting steel brackets and scalloped awning. Preserve a path between diners and shops. | Matches several signs in P01. Strong street-level evidence. |
| [<img src="photos/U26-board-frames.jpg" alt="Board frames" width="155">](photos/U26-board-frames.jpg) | [U26 Board frames](https://www.facebook.com/photo/?fbid=1020889923420393) | Compare brush stroke weights, small address rows, chipped borders, uneven shadows, metal frames, supports and the space behind each sign. | Close view of dental signs. Some boards overlap U22 and U25. |
| [<img src="photos/U25-road-west.jpg" alt="Road west" width="155">](photos/U25-road-west.jpg) | [U25 Road west](https://www.facebook.com/photo/?fbid=1020889926753726) | Read sign order and the drop in density down the street. Check cage depths, bus scale and the height of sign feet over the pavement. | Several boards also appear in P01. Camera looks along the frontage. |
| [<img src="photos/U01-taxis-frontage.jpg" alt="Taxis frontage" width="155">](photos/U01-taxis-frontage.jpg) | [U01 Taxis frontage](https://www.facebook.com/photo/?fbid=10242898697755484) | Read the dark green enclosures, flower pots, cage depths, timber patches and uneven sign density from separate floors. | Same frontage as P01 and study-5. Different framing, pedestrians and taxis. |
| [<img src="photos/U02-dentist-shutters.jpg" alt="Dentist shutters" width="155">](photos/U02-dentist-shutters.jpg) | [U02 Dentist shutters](https://www.facebook.com/photo/?fbid=10160289766746086) | Scissor gate, shutter, awning, white jambs and triangulated steel brackets. Use the P04 address caveat. | P04 duplicate. Taller copy at .local/reference/new/side.jpg. |
| [<img src="photos/U11-sloping-side.jpg" alt="Sloping side" width="155">](photos/U11-sloping-side.jpg) | [U11 Sloping side](https://www.facebook.com/photo/?fbid=10163427371169225) | Signs on paired rods, different heights and spacing, striped valance, shadowed threshold, projecting aerials and narrow rising pavement. | Possible overlap with P04 near the far projecting dental signs. Unconfirmed. |
| [<img src="photos/U23-kent-road.jpg" alt="Kent road" width="155">](photos/U23-kent-road.jpg) | [U23 Kent road](https://www.facebook.com/photo/?fbid=10224354477887857) | Opposite low frontage, tarpaulin truck, uneven kerb, narrow return wall, laundry and rust stains at window corners. | Compare the KENT sign with P06 before assigning a shop. |
| [<img src="photos/U24-road-railings.jpg" alt="Road railings" width="155">](photos/U24-road-railings.jpg) | [U24 Road railings](https://www.facebook.com/photo/?fbid=10224350312503725) | Compare pavement widths and railings on both sides. Deep balcony grilles, irregular cage widths, interruptions above shops, parked vehicles and setback. | Watermark HKHPDB-14424. Date and vehicle use unknown. |

## Buildings and open space

| Photo | Reference | What to look for | Evidence and limits |
| --- | --- | --- | --- |
| [<img src="photos/U04-corner.jpg" alt="Corner" width="155">](photos/U04-corner.jpg) | [U04 Corner](https://www.facebook.com/photo/?fbid=10247365990062516) | Stepped faces around a narrow white pier, teal additions, folded pale canopies, arched lights, vehicle scale and traffic island. | Street junction. Exact corner unverified. |
| [<img src="photos/U05-cages.jpg" alt="Cages" width="155">](photos/U05-cages.jpg) | [U05 Cages](https://www.facebook.com/photo/?fbid=10247365989702507) | Vary grille paint and projection, leave some bays bare. Check slatted canopy undersides, balcony braces, laundry, planters and striped awning. | Street edge. A partial 89 date stamp is visible. |
| [<img src="photos/U06-estate.jpg" alt="Estate" width="155">](photos/U06-estate.jpg) | [U06 Estate](https://www.facebook.com/photo/?fbid=10247365989982514) | Regular vertical piers, pale panels, muted green windows, continuous rails, irregular drying laundry, dark vertical recess and foreground yellow globe lights. Keep foreground fixtures separate. | Identified by the contributor as the public housing estate opposite. Exact block and bearing unverified. |
| [<img src="photos/U03-courtyard.jpg" alt="Courtyard" width="155">](photos/U03-courtyard.jpg) | [U03 Courtyard](https://www.facebook.com/photo/?fbid=1870797470188175) | Low concrete dividers, laundry behind a gate, scrub, occupied sheds and a long uneven backdrop. Check date before using ground layout. | Unlocated open space. |
| [<img src="photos/U08-other-side.jpg" alt="Other side" width="155">](photos/U08-other-side.jpg) | [U08 Other side](https://www.facebook.com/photo/?fbid=10247365989542503) | Low mesh fence and vegetation obscure lower storeys. Stagger the roof profile, vary facade depths and antenna clusters. | Contributor describes the other side. No compass bearing established. |
| [<img src="photos/U18-open-corner.jpg" alt="Open corner" width="155">](photos/U18-open-corner.jpg) | [U18 Open corner](https://www.facebook.com/photo/?fbid=10162954554788556) | Use long cage rows, pale blank wall strips and stepped heights for appearance. Do not infer open ground at the north block from this view. | Possible other edge. Date, site clearance phase and side unknown. |
| [<img src="photos/U21-ball-courts.jpg" alt="Ball courts" width="155">](photos/U21-ball-courts.jpg) | [U21 Ball courts](https://www.facebook.com/photo/?fbid=1020886626754056) | Several marked courts beside a fenced edge. A separate road passes low sheds under tall flats. Check the southeast survey before placing courts. | Embedded credit reads Post Staff Photographer. Also in an existing contact sheet. Exact camera position unverified. |
| [<img src="photos/U29-street-and-park.jpg" alt="Street and park" width="155">](photos/U29-street-and-park.jpg) | [U29 Street and park](https://www.facebook.com/photo/?fbid=1020889506753768) | Sloped awnings, crowded kerb, trees, shelter roofs, bus, pedestrians and changing roof heights. Do not infer a new crossing or road from it alone. | Aerial with park in foreground. Check orientation and time period independently. |

## Alleys and services

| Photo | Reference | What to look for | Evidence and limits |
| --- | --- | --- | --- |
| [<img src="photos/U07-pipe-canopy.jpg" alt="Pipe canopy" width="155">](photos/U07-pipe-canopy.jpg) | [U07 Pipe canopy](https://www.facebook.com/photo/?fbid=10247365990022515) | Rigid pale pipe runs above darker soft loops. Vary diameters, joint positions, droop, tied bundles and scraps. A few lines cross the sign. Preserve headroom and the walking route. | Owner notes both straight pipes and flexible hoses. Lane unknown. |
| [<img src="photos/U28-lane-services.jpg" alt="Lane services" width="155">](photos/U28-lane-services.jpg) | [U28 Lane services](https://www.facebook.com/photo/?fbid=1020889886753730) | Right wall has boxes beside a tiled jamb. Compare tank, damp lower plaster, narrow clear route and overhead bends. | Dark inner lane. Exact address unknown. |
| [<img src="photos/U12-mailboxes.jpg" alt="Mailboxes" width="155">](photos/U12-mailboxes.jpg) | [U12 Mailboxes](https://www.facebook.com/photo/?fbid=10163427371284225) | Small staggered metal boxes, several lid shapes, letters poking out, faded hand marks, perforations, one tilted box and loose wires. Avoid copying personal identifiers. | Interior wall, address unknown. |
| [<img src="photos/U17-water-point.jpg" alt="Water point" width="155">](photos/U17-water-point.jpg) | [U17 Water point](https://www.facebook.com/photo/?fbid=10247365946701432) | Central concrete pedestal, white pipe tees and elbows, brass taps, different hose bends and colours, wet tile, wall stains and painted notices. | Contributor describes a well. Date stamp reads 89 10 4. Supply below ground cannot be seen. |
| [<img src="photos/U27-wet-threshold.jpg" alt="Wet threshold" width="155">](photos/U27-wet-threshold.jpg) | [U27 Wet threshold](https://www.facebook.com/photo/?fbid=1020889516753767) | Broken step and gate hinge meet the wall. Shallow runoff follows the low edge, with interrupted wavelets and dry islands. | Wet lane at a doorway. Water source outside frame. |
| [<img src="photos/U15-toilet.jpg" alt="Toilet" width="155">](photos/U15-toilet.jpg) | [U15 Toilet](https://www.facebook.com/photo/?fbid=10163430416704225) | Squat pan, narrow wet floor, high cistern with long flush pipe and pull, two high vents, flaking plaster concentrated at floor and corners. | Unlocated toilet. |
| [<img src="photos/U20-daylight-alley.jpg" alt="Daylight alley" width="155">](photos/U20-daylight-alley.jpg) | [U20 Daylight alley](https://www.facebook.com/photo/?fbid=1020886610087391) | Strong light patch, open doorway on right, corrugated metal gate, eroded plaster beside wall tile, board leaning well off centre, bright far threshold. Use value contrast only. | P34 duplicate at higher resolution. Contributor describes daytime. The existing record credits the South China Post archive. |
| [<img src="photos/U14-alley.jpg" alt="Alley" width="155">](photos/U14-alley.jpg) | [U14 Alley](https://www.facebook.com/photo/?fbid=10163427371684225) | Compare human scale to tight clearance, low lintel, cable sag, pipe level, worn window recess and sparse tube lighting. Flash affects appearance. | Unlocated alley. |
| [<img src="photos/U19-corridor-fire.jpg" alt="Corridor fire" width="155">](photos/U19-corridor-fire.jpg) | [U19 Corridor fire](https://www.facebook.com/photo/?fbid=1020886606754058) | Small mosaic tile, metal gate, wall posters and pipework. Paper, a burning drum and smoke belong to an event, not a permanent obstruction. | Corridor scene. Black and white. Temporary activity. |

## Workshops and clinic

| Photo | Reference | What to look for | Evidence and limits |
| --- | --- | --- | --- |
| [<img src="photos/U09-workshop-sacks.jpg" alt="Workshop sacks" width="155">](photos/U09-workshop-sacks.jpg) | [U09 Workshop sacks](https://www.facebook.com/photo/?fbid=10247365989622505) | Stacked sacks, paper notices, fluorescent tubes, fans, shrine, apron and metal processing equipment. Do not assume same room as U16. | Described as a fish ball factory. Date stamp reads 89 10 4. Product and premises unconfirmed. |
| [<img src="photos/U16-fish-ball-vat.jpg" alt="Fish ball vat" width="155">](photos/U16-fish-ball-vat.jpg) | [U16 Fish ball vat](https://www.facebook.com/photo/?fbid=10247365946661431) | Large round vat with pale balls, stacked baskets, drying racks, blue drum, nested bowls, low tubes and damp floor. | Described as a fish ball factory. Date stamp reads 89 10 4. Different view from public/references/fish-ball-factory.jpg. |
| [<img src="photos/U13-bakery.jpg" alt="Bakery" width="155">](photos/U13-bakery.jpg) | [U13 Bakery](https://www.facebook.com/photo/?fbid=10163427371514225) | Dark trays of small pale rounds overlap on a narrow bench. Sacks, overhead shelf, stained wall, small fluorescent fixture and restricted work space. | Described as a bakery. |
| [<img src="photos/U10-dentist-interior.jpg" alt="Dentist interior" width="155">](photos/U10-dentist-interior.jpg) | [U10 Dentist interior](https://www.facebook.com/photo/?fbid=10163427371039225) | Chair, articulated arm, lamp, tiled floor and counter depth. Overexposure hides equipment detail. | P18 mirrored duplicate. Use P18 orientation for lettering. |
