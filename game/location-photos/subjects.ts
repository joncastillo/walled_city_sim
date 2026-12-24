// Keys are photo slugs. Values are the object tags that give the photo context.
const subjects: Record<string, string[]> = {
  'study-0': ['pipe', 'lane-pipe-bundle', 'lane-supply-pipes', 'lane-water-main', 'lane-passage-pipes', 'road-passage-pipes'],
  'study-1': ['lane-heung-chai-wall', 'stairs', 'wing-street-door', 'wing-stair', 'home-stair-steps', 'home-core-steps', 'home-stair-handrail', 'lane-stair-threshold', 'lane-stair-mosaic'],
  'study-4': ['lane-chalk-number', 'poster-ratbait', 'poster-door-ratbait', 'poster-cabinet-ratbait'],
  'study-5': ['road-sign-tung-tau-tsuen-road', ...Array.from({length: 24}, (_, i) => 'road-sign-' + i)],
  'study-6': ['home-bed', 'home-rear-bed', 'home-bedding-roll', 'thing-hung-bed', 'room-tubebunk', 'room-mei-bed', 'room-mei-bunk'],
  'study-7': ['shop-account-books', 'shop-black-telephones', 'shop-abacus'],
  'study-8': ['shop-noodle-roller', 'shop-noodle-mixer', 'shop-noodle-cutter', 'shop-dough-trough', 'shop-noodle-trays',
    'shop-noodle-heap', 'shop-flour-sacks', 'shop-noodle-nests', 'shop-drying-noodles', 'shop-noodle-bench'],
  'study-9': ['shop-barber-chair', 'shop-salon-mirror', 'shop-scissors', 'shop-customer', 'shop-barber',
    'shop-clippers', 'shop-combs', 'shop-barber-cape', 'shop-hand-mirror'],
  'study-10': ['wires', 'lane-wire-knots', 'lane-wire-drops', 'lane-wires-ground', 'lane-drip'],
  'study-13': ['home-aerials', 'road-roof-aerial', 'home-roof-child-tall', 'home-roof-child-small'],
  'study-14': ['tap', 'can', 'lane-standpipe-post', 'lane-sign-well-water', 'lane-hose-sleeve'],
  'char-siu-carcasses': ['shop-pig-carcass', 'shop-roast-pork', 'shop-chopping-block'],
  moma98: ['shop-dentist-casts', 'shop-dentist-window', 'shop-false-teeth-card', 'shop-dentist-chair',
    'shop-dentist-equipment', 'road-dentist-window', 'road-dentist-cabinet'],
  city4: ['road-sign-siu', 'road-sign-tse', 'shop-dentist-sign', 'shop-dentist-side-sign', 'lane-sign-chan-dentist',
    'road-sign-city4', 'road-belisha-beacon', 'road-keep-left', 'road-canvas-awning', 'road-tiled-door', 'road-litter-heap',
    'road-gutter-paper', 'road-cart-churns', 'road-porter-cart', 'road-basin-stand', 'road-towel-rack', 'road-dustbin',
    'road-bamboo-basket', 'road-walker-plaid', 'road-walker-yellow-skirt', 'road-walker-girl', 'road-walker-vest',
    'road-walker-white'],
  blue2: ['home-roof-washing-line', 'home-roof-laundry', 'road-roof-shed'],
  city2: ['shop-piecework-table', 'shop-wrapping-stools', 'lane-packing'],
  'fish-ball-factory': ['shop-fishball-basket'],
  'barbecue-meat-factory': ['shop-meat-drum', 'shop-roast-pork'],
  blue3: ['shop-wahsing-counter', 'shop-wahsing-shelves', 'shop-wahsing-telephone', 'shop-wahsing-calendar', 'shop-wahsing-clock'],
  city3: ['lane-iron-frames', 'lane-sign-keep-clear', 'lane-pipe-canopy', 'lane-drift-litter', 'lane-drift-heap', 'lane-drift-lamp'],
  moma96: ['lane-bulb', 'lane-gutter', 'lane-ribbed-sheet', 'shop-fishball-basket'],
}

const byTag = new Map<string, string[]>()
for (const [photo, tags] of Object.entries(subjects))
  for (const tag of tags) byTag.set(tag, [...byTag.get(tag) ?? [], photo])

export function photosFor(id?: string) {
  return id && byTag.get(id.startsWith('can-') ? 'can' : id) || []
}
