// The Fable-only zone: 28 m of Tung Tau Tsuen Road east of the original walk, up to the junction with Tung Tsing Road.
// Everything in this folder is made by Claude Fable alone, as a comparison of models (docs-project/fable-zone.md).
// Coordinates are the road's: x east, z south into the city, the building line at z 0, the gate at x 0.
export const zone = { west: 17.26, east: 45.16, lotWidth: 3.1, storey: 2.72 }

// The nine lots of the city side, west to east: [file in objects/, storeys, what it is]. A lot is built with its west
// front corner at the origin, its front wall on z 0 and the building going back to +z. Things may stand out to z -1.2.
export const lots: [string, number, string][] = [
 [ "lot-1", 11, "A rendered tenement of 11 storeys. Ground floor: a dentist with a glazed front showing plaster teeth and dentures, a white board with black brush characters over it. Upper floors: caged balconies of flat iron, washing, a few window coolers, a vertical clinic sign."],
 [ "lot-2", 12, "Tenement of 12 storeys. Ground floor: a noodle and congee shop open to the pavement, steel counter, stools, a striped canvas blind. Upper floors: enclosed balconies glazed with small panes, pipes down the front."],
 [ "lot-3", 10, "Tenement of 10 storeys, older and lower than its neighbours. Ground floor: a hardware and household goods shop, brooms, buckets and coils of hose hung out. Upper floors: open verandahs with iron railings, plants in tins."],
 [ "lot-4", 13, "Tenement of 13 storeys. Ground floor: a roller shutter half down, a herbal tea counter with brass urns beside it. Upper floors: cages on every floor, some boarded with sheet, a large vertical sign for a doctor."],
 [ "lot-5", 12, "Tenement of 12 storeys. Ground floor: a stair entrance with a letter box rack and a metal gate, and a narrow watch repair kiosk. Upper floors: rendered wall with steel windows, cables, an aerial mast."],
 [ "lot-6", 11, "Tenement of 11 storeys. Ground floor: a rice and oil shop, sacks, tins, a hanging balance. Upper floors: balconies with green painted railings and bamboo washing poles."],
 [ "lot-7", 12, "Tenement of 12 storeys. Ground floor: a barber with a striped pole and a glazed door. Upper floors: cages, a water tank bracket, two horizontal name boards hung out over the pavement."],
 [ "lot-8", 10, "Tenement of 10 storeys beside the corner. Ground floor: a provisions store under a long white board with four black brush characters, a second vertical white board at its door. Upper floors: a verandah with a low parapet at first floor, then caged balconies in pale green."],
 [ "lot-9", 9, "The corner building, 9 storeys. Ground floor: the corner store of the 1980s junction photograph: a long red Coca-Cola board (white script, with a red panel of white characters beside it), a white canopy, a blue and white striped sheet hung down the west side, a red chest cooler, drink crates, a keeper. A first version is in world/kowloon/north-block/road-junction-fittings.ts (cornerStore): start from it and improve it. Upper floors: open verandahs, washing, a rusted sign frame."]
]

// Things on the pavement and the road: [file in objects/, x, z, turn, what it is]. Built about the origin.
export const things: [string, number, number, number, string][] = [
 [ "hung-boards", 26, -0.05, 0, "Three white name boards hung out over the pavement from the lot fronts on iron frames, black or red brush characters (bonesetter, dentist, clinic), rain streaked. A first version is hungBoard in world/kowloon/north-block/road-junction-fittings.ts. Each board at least 3.2 m above the pavement. Origin: pavement at the wall; boards along x from -4 to 4."],
 [ "boarded-railings", 36, -3.25, 0, "Kerb railing of the junction: dark green square posts, top and middle rail, the lower half of some lengths filled with a white painted board, ending in a quarter bend toward the pavement. About 9 m in 2 m lengths. Origin: middle of the run on the kerb line, run along x."],
 [ "junction-signals", 43.6, -3.1, 0, "A 1980s Hong Kong traffic signal: black three-lamp head with hoods on a grey pole, a yellow backing board, and a pedestrian head (red man, green man). Two of them: one at the origin on the city kerb and one 12.6 m north (z -12.6) on the estate kerb, facing each other."],
 [ "junction-island", 40, -9.4, 0, "A narrow refuge island on the centre line of the road, 0.8 m wide and 3.2 m long with a raised kerb, and on it a fat bollard about 1.25 m tall, yellow below and white above, square with rounded corners. Nothing wider than 0.8 m: traffic passes close on both sides."],
 [ "road-surface", 31.2, -9.4, 0, "What lies on the 12 m carriageway of this 28 m stretch (x -14 to 14, z -6 to 6 about the origin): trench patches, oil stains in the kerb lanes, a zebra crossing of worn white bars near x 10, yellow lines at both kerbs, two gully gratings, a manhole cover. All flat decals within 1 cm of y 0."],
 [ "street-lamp", 30, -3, 0, "A tall street lamp of the period: tapered grey steel column about 9 m, a long arm curving out over the road, a flat lantern, a service door at the foot, a small sign plate. The arm points to -z."],
 [ "white-van", 28, -13.9, 3.141592653589793, "A white Japanese forward-control van of the mid 1980s (Toyota HiAce shape): flat nose, big windscreen, sliding side door, steel wheels, Hong Kong plates, a little rust and road dirt. Origin: middle of the van on the ground, nose toward -x."],
 [ "canvas-lorry", 35.5, -4.9, 0, "A light goods lorry with a dark green canvas tilt over hoops on its body, forward-control cab, sacks and cartons visible at the open back. Origin: middle of the lorry on the ground, nose toward -x. About 5.6 m long, 2 m wide."],
 [ "people", 38.5, -1.6, 0, "Four pedestrians of the junction photograph, using person() from components/characters/people: a man in a blue jacket mid stride, a woman with a shopping bag, an old man with a walking stick, a boy in school uniform. Natural poses (see world/kowloon/north-block/market-life.ts and road-photo-fittings.ts). Origin: pavement; keep all four within x -3 to 3, z -1 to 1."],
 ["double-decker-bus", 23, -10.9, 3.141592653589793, "A Kowloon Motor Bus double-decker of the 1980s (Leyland Fleetline / Daimler shape): cream body with a red lower band and red skirt, flat front, route number and destination blind in Chinese and English, rows of opening windows on both decks, a front door behind the front wheel and an exit door mid-body, advert panel on the side (invented advert), passengers seen through the windows, road dirt. About 9.6 m long, 2.5 m wide, 4.4 m high. Origin: middle of the bus on the ground, nose toward -x."],
 ["red-taxi", 37.4, -13.9, 3.141592653589793, "A Hong Kong urban taxi of the 1980s: a Toyota Crown or Nissan Cedric saloon, red body with a silver roof, TAXI roof sign, meter flag, chrome bumpers, Hong Kong plates, a driver at the wheel. Origin: middle of the car on the ground, nose toward -x. About 4.7 m long, 1.7 m wide."],
 ["news-stand", 33, -2.7, 0, "A pavement newspaper stand at the kerb, open toward the building line (+z): a folding trestle and wooden racks about 1.8 m wide and 0.8 m deep, newspapers in stacks under stone weights, magazines clipped to strings, cigarettes and sweets in a glass case, a big faded umbrella, and the seller on a low stool (use person() from components/characters/people). Mastheads and covers are invented and say so. Origin: middle of the stand on the pavement."]
]

// What a walker cannot pass through, for the road's walk rule: [x, z, half width, half depth] on the road's axes.
// The banner's pole and hoarding, the lamp, the island, the two signals, the van, the lorry, the bus, the taxi and the
// news stand.
export const blocked: [number, number, number, number][] = [
  [zone.west + .15, -3.12, .08, .08], [zone.west + 1.6, -3.12, 1, .1], [30, -3, .15, .15], [40, -9.4, 1.6, .4],
  [43.6, -3.1, .12, .12], [43.6, -15.7, .12, .12], [28, -13.9, 2.3, .95], [35.5, -4.9, 2.9, 1.05],
  [23, -10.9, 4.9, 1.3], [37.4, -13.9, 2.4, .9], [33, -2.7, 1, .5],
]
