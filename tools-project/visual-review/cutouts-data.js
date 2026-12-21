// Source and render rectangles are [left, top, width, height] in original pixels.
const photos = [
  {"id": "U01", "name": "Taxis frontage", "file": "U01-taxis-frontage.jpg", "parts": [
    {"id": "U01-01", "rect": [0, 80, 464, 802], "label": "Enclosure depth and patchwork", "shots": [{"view": "current-cages", "area": [0, 0, 759, 579], "rating": 2, "note": "Missing screened bays, teal paint and pot clusters."}]},
    {"id": "U01-02", "rect": [367, 946, 702, 433], "label": "Density over shops", "shots": [{"view": "current-traffic", "area": [264, 242, 737, 337], "rating": 2, "note": "The gaps are too regular and too wide."}]},
    {"id": "U01-03", "rect": [0, 1331, 1069, 273], "label": "Taxis at the kerb", "shots": []},
  ]},
  {"id": "U02", "name": "Dentist shutters", "file": "U02-dentist-shutters.jpg", "parts": [
    {"id": "U02-01", "rect": [132, 68, 257, 267], "label": "Projecting green balconies", "shots": [{"view": "current-cages", "area": [0, 0, 715, 622], "rating": 2, "note": "Cages need panel infill and laundry."}]},
    {"id": "U02-02", "rect": [153, 212, 210, 198], "label": "Triangular supports", "shots": [{"view": "current-detail", "area": [605, 181, 275, 389], "rating": 2, "note": "Missing gussets, ties and wall plates."}]},
    {"id": "U02-03", "rect": [21, 376, 463, 287], "label": "Folding gate, shutter and green awning", "shots": [{"view": "current-rim", "area": [77, 346, 726, 346], "rating": 2, "note": "Shutter and gate present. The awning and threshold depth differ."}]},
  ]},
  {"id": "U03", "name": "Courtyard", "file": "U03-courtyard.jpg", "parts": [
    {"id": "U03-01", "rect": [0, 22, 720, 275], "label": "Uneven upper floors", "shots": [{"view": "current-roof", "area": [110, 138, 968, 467], "rating": 1, "note": "Roof heights vary but exposed blank blocks dominate. Compare skyline only."}]},
    {"id": "U03-02", "rect": [130, 248, 345, 173], "label": "Gate and temporary laundry", "shots": []},
    {"id": "U03-03", "rect": [0, 351, 504, 151], "label": "Curving dividers", "shots": []},
  ]},
  {"id": "U04", "name": "Corner", "file": "U04-corner.jpg", "parts": [
    {"id": "U04-01", "rect": [471, 41, 676, 956], "label": "Angled corner and projecting bays", "shots": [{"view": "current-corner", "area": [44, 0, 913, 717], "rating": 1, "note": "A shallow inset replaces the rounded corner. Use for depth cues only."}]},
    {"id": "U04-02", "rect": [1208, 205, 799, 710], "label": "Balcony depth", "shots": [{"view": "current-cages", "area": [22, 60, 704, 519], "rating": 2, "note": "The cages lack alternating deep and shallow bays."}]},
    {"id": "U04-03", "rect": [348, 970, 1557, 369], "label": "Pale canopies and island", "shots": []},
  ]},
  {"id": "U05", "name": "Cages", "file": "U05-cages.jpg", "parts": [
    {"id": "U05-01", "rect": [0, 0, 1044, 902], "label": "Painted grilles", "shots": [{"view": "current-cages", "area": [154, 147, 484, 371], "rating": 2, "note": "The bars are sparse and the side panels are missing."}]},
    {"id": "U05-02", "rect": [676, 0, 840, 669], "label": "Underside supports", "shots": [{"view": "current-cages", "area": [66, 112, 495, 260], "rating": 1, "note": "No closely spaced underside ribs."}]},
    {"id": "U05-03", "rect": [348, 833, 1372, 478], "label": "Planters and striped awning", "shots": []},
  ]},
  {"id": "U06", "name": "Estate", "file": "U06-estate.jpg", "parts": [
    {"id": "U06-01", "rect": [0, 0, 594, 1311], "label": "Dark stair core and frame", "shots": [{"view": "lit-estate", "area": [77, 0, 495, 855], "rating": 1, "note": "No distinct core in this view."}, {"view": "current-estate", "area": [77, 0, 495, 855], "rating": 4, "note": "The recessed strip reads clearly. Add weathering at the slab ends."}]},
    {"id": "U06-02", "rect": [717, 96, 921, 628], "label": "Shutters and infill", "shots": [{"view": "lit-estate", "area": [539, 52, 550, 415], "rating": 1, "note": "Openings look like black slots."}, {"view": "current-estate", "area": [539, 52, 550, 415], "rating": 3, "note": "Closer green panels. Several bays still share the same open windows."}]},
    {"id": "U06-03", "rect": [266, 519, 942, 492], "label": "Laundry on the rails", "shots": [{"view": "lit-estate", "area": [11, 363, 495, 285], "rating": 1, "note": "Only a few coloured rectangles."}, {"view": "current-estate", "area": [11, 363, 495, 285], "rating": 2, "note": "Flat blocks lack folds, pegs and overlapping garments."}]},
    {"id": "U06-04", "rect": [922, 792, 1085, 574], "label": "Yellow globe lamps", "shots": [{"view": "current-day", "area": [1001, 631, 99, 138], "rating": 2, "note": "Visible at a distance. Need a closer view for the bases."}]},
  ]},
  {"id": "U07", "name": "Pipe canopy", "file": "U07-pipe-canopy.jpg", "parts": [
    {"id": "U07-01", "rect": [0, 0, 963, 963], "label": "Straight pipes and elbows", "shots": [{"view": "current-pipes", "area": [66, 173, 913, 440], "rating": 2, "note": "Uniform dark rods lack pale sleeves and elbow changes."}]},
    {"id": "U07-02", "rect": [614, 396, 1045, 980], "label": "Tied bundles and hanging scraps", "shots": [{"view": "current-pipes", "area": [330, 406, 462, 398], "rating": 1, "note": "Little overlap. No visible wrapping or caught scraps."}]},
    {"id": "U07-03", "rect": [1270, 757, 778, 963], "label": "Loose hose loops crossing a sign", "shots": [{"view": "current-pipes", "area": [0, 190, 418, 588], "rating": 1, "note": "Most lines cross rigidly. Add flexible loops with anchored ends."}]},
    {"id": "U07-04", "rect": [799, 0, 1249, 705], "label": "Crowded overhead gaps", "shots": [{"view": "current-pipes", "area": [330, 0, 770, 458], "rating": 2, "note": "Too much open sky between runs."}]},
  ]},
  {"id": "U08", "name": "Other side", "file": "U08-other-side.jpg", "parts": [
    {"id": "U08-01", "rect": [82, 82, 1966, 697], "label": "Stepped roof and aerials", "shots": [{"view": "current-roof", "area": [66, 78, 1034, 415], "rating": 1, "note": "Roof boxes have no visible aerial clusters. Compare silhouettes only."}]},
    {"id": "U08-02", "rect": [0, 628, 1597, 656], "label": "Chain mesh and vegetation", "shots": []},
  ]},
  {"id": "U09", "name": "Workshop sacks", "file": "U09-workshop-sacks.jpg", "parts": [
    {"id": "U09-01", "rect": [0, 0, 1311, 492], "label": "Fans and fluorescent strips", "shots": []},
    {"id": "U09-02", "rect": [983, 423, 737, 765], "label": "Sacks and paper notices", "shots": []},
    {"id": "U09-03", "rect": [1454, 205, 574, 1052], "label": "Lit shrine and cabinet", "shots": []},
    {"id": "U09-04", "rect": [0, 587, 881, 752], "label": "Mixer hardware", "shots": []},
  ]},
  {"id": "U10", "name": "Dentist interior", "file": "U10-dentist-interior.jpg", "parts": [
    {"id": "U10-01", "rect": [27, 31, 621, 205], "label": "High fascia and fasteners", "shots": [{"view": "lit-clinic", "area": [297, 164, 506, 112], "rating": 0, "note": "No fascia above the chair."}, {"view": "current-clinic", "area": [297, 164, 506, 112], "rating": 2, "note": "A sign is present. Different wording and missing stained backing."}]},
    {"id": "U10-02", "rect": [232, 287, 416, 379], "label": "Articulated exam lamp", "shots": [{"view": "lit-clinic", "area": [627, 104, 440, 293], "rating": 2, "note": "Arm present but the lamp is undersized."}, {"view": "current-clinic", "area": [627, 104, 440, 293], "rating": 3, "note": "Better shade and arm. Check hinge profile and bracket thickness."}]},
    {"id": "U10-03", "rect": [266, 573, 348, 369], "label": "Chair and instrument base", "shots": [{"view": "lit-clinic", "area": [363, 294, 638, 414], "rating": 2, "note": "Similar recline, different padding and base."}, {"view": "current-clinic", "area": [363, 294, 638, 414], "rating": 3, "note": "Dark padding and cream body read better. Unit and chair spacing differ."}]},
    {"id": "U10-04", "rect": [27, 625, 219, 338], "label": "Wall and floor tile", "shots": [{"view": "lit-clinic", "area": [55, 320, 583, 527], "rating": 1, "note": "Plain brown floor, larger green wall tiles."}, {"view": "current-clinic", "area": [55, 320, 583, 527], "rating": 2, "note": "The reference has darker flooring and pink wall mosaic."}]},
  ]},
  {"id": "U11", "name": "Sloping side", "file": "U11-sloping-side.jpg", "parts": [
    {"id": "U11-01", "rect": [0, 33, 389, 397], "label": "Grilles and aerial booms", "shots": [{"view": "current-front", "area": [99, 0, 616, 570], "rating": 1, "note": "The cages have no visible aerial booms."}]},
    {"id": "U11-02", "rect": [143, 289, 464, 232], "label": "Sign supports and spacing", "shots": [{"view": "current-day", "area": [11, 181, 451, 467], "rating": 2, "note": "The spacing varies but the triangular supports are missing."}]},
    {"id": "U11-03", "rect": [82, 513, 593, 297], "label": "Rising pavement and small stalls", "shots": []},
  ]},
  {"id": "U12", "name": "Mailboxes", "file": "U12-mailboxes.jpg", "parts": [
    {"id": "U12-01", "rect": [20, 72, 382, 338], "label": "Painted slots and hanging lids", "shots": []},
    {"id": "U12-02", "rect": [293, 276, 369, 410], "label": "Tall box and uneven spacing", "shots": []},
    {"id": "U12-03", "rect": [68, 614, 532, 369], "label": "Tilted boxes and papers", "shots": []},
  ]},
  {"id": "U13", "name": "Bakery", "file": "U13-bakery.jpg", "parts": [
    {"id": "U13-01", "rect": [287, 48, 665, 252], "label": "Sacks and overhead storage", "shots": []},
    {"id": "U13-02", "rect": [256, 273, 614, 266], "label": "Dusted baking bench", "shots": []},
    {"id": "U13-03", "rect": [123, 382, 829, 293], "label": "Trays and baked rounds", "shots": []},
  ]},
  {"id": "U14", "name": "Alley", "file": "U14-alley.jpg", "parts": [
    {"id": "U14-01", "rect": [102, 0, 697, 273], "label": "Lintel and low cable runs", "shots": [{"view": "current-lane", "area": [220, 35, 627, 354], "rating": 2, "note": "Lines sag but the lintel and loose ends are missing."}]},
    {"id": "U14-02", "rect": [686, 27, 328, 478], "label": "Deep wall opening", "shots": [{"view": "current-inner", "area": [759, 156, 341, 570], "rating": 2, "note": "The tiled return is visible but lacks a recessed window."}]},
    {"id": "U14-03", "rect": [236, 205, 542, 443], "label": "People and clear width", "shots": [{"view": "current-service", "area": [297, 190, 539, 622], "rating": 2, "note": "Lane is clear. No people here to anchor scale."}]},
  ]},
  {"id": "U15", "name": "Toilet", "file": "U15-toilet.jpg", "parts": [
    {"id": "U15-01", "rect": [109, 61, 396, 277], "label": "Vents and high cistern", "shots": []},
    {"id": "U15-02", "rect": [205, 287, 218, 532], "label": "Long flush pipe and pull", "shots": []},
    {"id": "U15-03", "rect": [68, 481, 491, 420], "label": "Damp plaster at the floor", "shots": [{"view": "toilet", "area": [144, 156, 288, 378], "rating": 1, "note": "The older toilet has tiled jambs. No matching worn plaster."}]},
    {"id": "U15-04", "rect": [150, 717, 341, 266], "label": "Recessed squat pan", "shots": [{"view": "washroom", "area": [288, 234, 250, 228], "rating": 3, "note": "The earlier flat has a recessed pan with different footrests."}]},
  ]},
  {"id": "U16", "name": "Fish ball vat", "file": "U16-fish-ball-vat.jpg", "parts": [
    {"id": "U16-01", "rect": [430, 55, 1167, 505], "label": "Tubes and racks", "shots": []},
    {"id": "U16-02", "rect": [451, 724, 1044, 642], "label": "Vat and nested bowls", "shots": []},
    {"id": "U16-03", "rect": [1331, 273, 717, 1093], "label": "Stacked plastic crates", "shots": []},
  ]},
  {"id": "U17", "name": "Water point", "file": "U17-water-point.jpg", "parts": [
    {"id": "U17-01", "rect": [328, 287, 1290, 533], "label": "Tap rail and junctions", "shots": [{"view": "water", "area": [336, 66, 365, 168], "rating": 3, "note": "The post and branching rail are recognizable. Tee spacing differs."}]},
    {"id": "U17-02", "rect": [799, 423, 962, 847], "label": "Hose drops and couplings", "shots": [{"view": "water", "area": [461, 78, 269, 198], "rating": 1, "note": "The older view lacks the long connected hose loops."}]},
    {"id": "U17-03", "rect": [0, 847, 758, 519], "label": "Wet floor and loose hoses", "shots": [{"view": "water", "area": [86, 270, 327, 264], "rating": 1, "note": "There is a sheen, but no visible coils or tile grid."}]},
  ]},
  {"id": "U18", "name": "Open corner", "file": "U18-open-corner.jpg", "parts": [
    {"id": "U18-01", "rect": [0, 82, 600, 390], "label": "Green balcony bands", "shots": [{"view": "current-front", "area": [44, 26, 869, 579], "rating": 1, "note": "Short isolated grilles instead of green bands. Compare treatment only."}]},
    {"id": "U18-02", "rect": [516, 25, 648, 397], "label": "Corner return and height changes", "shots": [{"view": "current-corner", "area": [341, 0, 759, 579], "rating": 2, "note": "Plain strips are present. Roof transitions are hidden."}]},
    {"id": "U18-03", "rect": [0, 397, 1176, 220], "label": "Cleared ground and temporary fencing", "shots": []},
  ]},
  {"id": "U19", "name": "Corridor fire", "file": "U19-corridor-fire.jpg", "parts": [
    {"id": "U19-01", "rect": [164, 53, 696, 762], "label": "Tiled columns and gate", "shots": [{"view": "current-inner", "area": [726, 138, 374, 631], "rating": 2, "note": "Tiled edges are visible. Lacks the small mosaic and deep gate shadow."}]},
    {"id": "U19-02", "rect": [737, 92, 901, 788], "label": "Smoke and burning drum", "shots": []},
    {"id": "U19-03", "rect": [614, 736, 1332, 578], "label": "Paper piles and incense", "shots": []},
  ]},
  {"id": "U20", "name": "Daylight alley", "file": "U20-daylight-alley.jpg", "parts": [
    {"id": "U20-01", "rect": [0, 41, 778, 887], "label": "Deep metal gate reveals", "shots": [{"view": "current-lane", "area": [11, 147, 385, 622], "rating": 2, "note": "The opening lacks narrow flutes and worn edges."}]},
    {"id": "U20-02", "rect": [717, 0, 880, 723], "label": "Transition from plaster to tile", "shots": [{"view": "current-lane", "area": [616, 276, 385, 389], "rating": 1, "note": "Panels appear continuous without a tiled return."}]},
    {"id": "U20-03", "rect": [1065, 164, 922, 996], "label": "Light pool and leaning board", "shots": [{"view": "current-lane", "area": [286, 276, 550, 458], "rating": 2, "note": "The gradient is darker and the bright exit is missing."}]},
  ]},
  {"id": "U21", "name": "Ball courts", "file": "U21-ball-courts.jpg", "parts": [
    {"id": "U21-01", "rect": [0, 778, 369, 587], "label": "Fencing and court lines", "shots": []},
    {"id": "U21-02", "rect": [348, 246, 1065, 573], "label": "Stepped roof breaks", "shots": [{"view": "current-roof", "area": [110, 130, 880, 518], "rating": 1, "note": "Plain slab tops lack rooftop rooms, rails and the dense stepped profile."}]},
    {"id": "U21-03", "rect": [1085, 737, 963, 614], "label": "Shed roofs next to the road", "shots": []},
  ]},
  {"id": "U22", "name": "Pavement dining", "file": "U22-pavement-dining.jpg", "parts": [
    {"id": "U22-01", "rect": [505, 61, 860, 697], "label": "Diagonal stays under balconies", "shots": [{"view": "before-detail", "area": [550, 52, 363, 475], "rating": 2, "note": "Same plain bracket silhouette."}, {"view": "current-detail", "area": [550, 52, 363, 475], "rating": 2, "note": "Straight arms lack ties and curved ends."}]},
    {"id": "U22-02", "rect": [164, 328, 546, 798], "label": "Overlapping sign boards", "shots": [{"view": "before-day", "area": [0, 199, 484, 458], "rating": 3, "note": "The same arrangement, brighter faces."}, {"view": "current-day", "area": [0, 199, 484, 458], "rating": 3, "note": "Several signs overlap at eye level. Letter spacing is too even."}]},
    {"id": "U22-03", "rect": [478, 696, 791, 820], "label": "Scalloped awning and stall", "shots": [{"view": "current-shop", "area": [616, 242, 484, 441], "rating": 1, "note": "A small canopy stands apart from the wall. Missing fabric folds."}]},
    {"id": "U22-04", "rect": [164, 1147, 928, 881], "label": "Tables, stools and pavement gap", "shots": [{"view": "current-shop", "area": [99, 467, 913, 397], "rating": 1, "note": "Walking space remains. No tables or utensils visible."}]},
  ]},
  {"id": "U23", "name": "Kent road", "file": "U23-kent-road.jpg", "parts": [
    {"id": "U23-01", "rect": [336, 139, 315, 415], "label": "Window stains and vents", "shots": [{"view": "current-cages", "area": [693, 121, 407, 510], "rating": 2, "note": "Missing stains below bays and deep reveals."}]},
    {"id": "U23-02", "rect": [184, 331, 310, 293], "label": "Kerb and shop approach", "shots": [{"view": "current-side", "area": [77, 475, 748, 380], "rating": 2, "note": "Roadside lacks the small parked lorries."}]},
    {"id": "U23-03", "rect": [0, 316, 171, 269], "label": "Low estate podium", "shots": [{"view": "current-estateLow", "area": [0, 302, 1100, 285], "rating": 1, "note": "Flat unbroken base, missing the recessed podium."}]},
  ]},
  {"id": "U24", "name": "Road railings", "file": "U24-road-railings.jpg", "parts": [
    {"id": "U24-01", "rect": [440, 106, 441, 647], "label": "Projecting laundry cages", "shots": [{"view": "current-cages", "area": [0, 52, 737, 570], "rating": 2, "note": "Grilles are too open and little hangs from them."}]},
    {"id": "U24-02", "rect": [255, 647, 626, 344], "label": "Kerb rail and delivery vehicles", "shots": [{"view": "current-traffic", "area": [220, 432, 803, 276], "rating": 2, "note": "Short repeated railing and one van. Missing crowd and loading activity."}]},
    {"id": "U24-03", "rect": [0, 885, 573, 436], "label": "Street width and opposite pavement", "shots": [{"view": "current-estateLow", "area": [0, 380, 1089, 441], "rating": 2, "note": "Broad carriageway and railing. Mostly bare opposite pavement."}]},
  ]},
  {"id": "U25", "name": "Road west", "file": "U25-road-west.jpg", "parts": [
    {"id": "U25-01", "rect": [410, 287, 921, 682], "label": "Receding balcony layers", "shots": [{"view": "current-traffic", "area": [44, 0, 891, 518], "rating": 2, "note": "Closer massing but large blank panels."}]},
    {"id": "U25-02", "rect": [1270, 0, 778, 1119], "label": "Stacked sign silhouettes", "shots": [{"view": "current-side", "area": [44, 69, 770, 544], "rating": 2, "note": "The spacing is too even above the road."}]},
    {"id": "U25-03", "rect": [553, 901, 963, 464], "label": "Roadside vehicle scale", "shots": [{"view": "current-traffic", "area": [572, 406, 484, 294], "rating": 1, "note": "Single van gives a scale cue. Bus and other vehicles absent from this static view."}]},
  ]},
  {"id": "U26", "name": "Board frames", "file": "U26-board-frames.jpg", "parts": [
    {"id": "U26-01", "rect": [287, 477, 962, 543], "label": "Paint loss around lettering", "shots": [{"view": "before-detail", "area": [0, 242, 616, 466], "rating": 1, "note": "Flat ink and clean borders."}, {"view": "current-detail", "area": [0, 242, 616, 466], "rating": 3, "note": "Edge wear is visible. The ink needs less even coverage."}]},
    {"id": "U26-02", "rect": [881, 0, 757, 358], "label": "Small address and rule", "shots": [{"view": "before-detail", "area": [341, 700, 484, 164], "rating": 2, "note": "Secondary line has even weight."}, {"view": "current-detail", "area": [341, 700, 484, 164], "rating": 2, "note": "Secondary lettering is present but still too regular."}]},
    {"id": "U26-03", "rect": [1516, 93, 532, 1060], "label": "Side returns and exposed arms", "shots": [{"view": "before-detail", "area": [539, 60, 517, 648], "rating": 2, "note": "Flat returns and identical struts."}, {"view": "current-detail", "area": [539, 60, 517, 648], "rating": 2, "note": "Flat returns with no individual joint plates."}]},
    {"id": "U26-04", "rect": [102, 66, 1045, 504], "label": "Cast shadows behind panels", "shots": [{"view": "before-day", "area": [0, 52, 429, 484], "rating": 1, "note": "All the white panels glow in shade."}, {"view": "current-day", "area": [0, 52, 429, 484], "rating": 3, "note": "Less glow reveals shade. The wall lacks contact shadows."}]},
  ]},
  {"id": "U27", "name": "Wet threshold", "file": "U27-wet-threshold.jpg", "parts": [
    {"id": "U27-01", "rect": [809, 164, 539, 1167], "label": "Folded gate and corroded hinge", "shots": [{"view": "current-gate", "area": [363, 0, 649, 847], "rating": 2, "note": "The folded panel is worn, with no visible hinge pins."}]},
    {"id": "U27-02", "rect": [593, 840, 688, 614], "label": "Cracked threshold", "shots": [{"view": "current-kerb", "area": [649, 43, 451, 441], "rating": 1, "note": "No chipped raised lip in the current view."}]},
    {"id": "U27-03", "rect": [364, 1270, 971, 778], "label": "Surface wavelets", "shots": [{"view": "current-kerb", "area": [187, 311, 726, 536], "rating": 1, "note": "Specular patches are broad and uniform. No broken wavelets."}]},
  ]},
  {"id": "U28", "name": "Lane services", "file": "U28-lane-services.jpg", "parts": [
    {"id": "U28-01", "rect": [676, 0, 921, 466], "label": "Low pipe canopy", "shots": [{"view": "current-pipes", "area": [176, 294, 825, 535], "rating": 2, "note": "Needs thinner lines, supports and stronger sag."}]},
    {"id": "U28-02", "rect": [1577, 0, 471, 679], "label": "Mailboxes next to tile", "shots": [{"view": "current-inner", "area": [737, 147, 363, 527], "rating": 0, "note": "The comparable tiled doorway has no mailboxes. Confirm placement before adding any."}]},
    {"id": "U28-03", "rect": [512, 573, 963, 759], "label": "Clear narrow path", "shots": [{"view": "current-lane", "area": [286, 285, 550, 579], "rating": 3, "note": "The route is narrow, with too few large containers."}]},
  ]},
  {"id": "U29", "name": "Street and park", "file": "U29-street-and-park.jpg", "parts": [
    {"id": "U29-01", "rect": [123, 55, 1802, 778], "label": "Variation in occupied bays", "shots": [{"view": "current-traffic", "area": [0, 17, 836, 441], "rating": 2, "note": "Empty wall panels dominate the shop fronts."}]},
    {"id": "U29-02", "rect": [369, 682, 1679, 396], "label": "Awning and kerb rhythm", "shots": [{"view": "current-traffic", "area": [0, 372, 957, 336], "rating": 1, "note": "Missing continuous awnings and pavement bustle."}]},
    {"id": "U29-03", "rect": [0, 942, 1536, 423], "label": "Trees and park shelters", "shots": [{"view": "current-estateLow", "area": [44, 259, 1023, 372], "rating": 1, "note": "Sparse trees without shelters. Confirm which edge the park occupied."}]},
  ]},
]
