// The mapped city has hundreds of walls and roofs with their own ids. Things of one kind share Mei's words here,
// so an id such as lane-20261220/resident/building/nb-10/roof/hatch finds the entry city-roof-hatch.
const CITY = 'lane-20261220/resident/'

// Neighbouring buildings get different words for their walls and roofs.
function variant(kind: string, lot: string) {
  let sum = 0
  for (const letter of lot) sum = (sum * 31 + letter.charCodeAt(0)) >>> 0
  return kind + '-' + (1 + sum % 3)
}

const fittings: [RegExp, string][] = [
  [/aerial/, 'road-roof-aerial'],
  [/^crossing/, 'city-roof-crossing'],
  [/^ladder/, 'city-roof-ladder'],
  [/lines$|wire-frame$/, 'city-roof-lines'],
  [/window|vent|opening/, 'city-roof-window'],
  [/sign$/, 'city-roof-sign'],
  [/shelter$|eave$/, 'city-roof-shelter'],
  [/^hatch/, 'city-roof-hatch'],
  [/^stair-head/, 'city-roof-stair-head'],
  [/^raised/, 'city-roof-raised'],
  [/^hut/, 'city-roof-hut'],
  [/^washing/, 'city-roof-washing'],
  [/^castoffs/, 'city-roof-castoffs'],
  [/^weeds/, 'city-roof-weeds'],
  [/^sheet-room/, 'city-roof-sheet-room'],
  [/^divider/, 'city-roof-divider'],
  [/^parapet/, 'city-roof-edge'],
]

const pipes: Record<string, string> = {
  soil: 'city-sewage-pipe', water: 'city-water-pipe', tank: 'city-roof-tank', gutter: 'city-gutter', rain: 'city-gutter', vent: 'city-vent',
}

const grounds: Record<string, string> = {
  lane: 'city-lane', asphalt: 'city-road', marks: 'city-road', paving: 'city-pavement', earth: 'city-earth', yard: 'city-yard', garden: 'city-garden',
}

export function cityEntry(id: string) {
  if (!id.startsWith(CITY)) return
  if (id === CITY+'street/tai-chang/standpipe') return 'tap'
  const [family, lot, named, ...rest] = id.slice(CITY.length).split('/')
  // A large building has several meter boards: meters, meters-2 and so on.
  const part = named?.replace(/^(meters|main|house-cable|fuse-box)-\d+$/, '$1')
  if (family === 'ground') return grounds[lot]
  if (family === 'overhead') return 'city-cover'
  if (family === 'tree') return lot.includes('palm') ? 'city-palm' : 'city-tree'
  if (family === 'shrub') return lot.includes('pot') ? 'city-plant-pot' : 'city-hedge'
  if (family === 'well') return 'city-well'
  if (family === 'yard') return lot.includes('wall') ? 'city-boundary-wall' : lot.includes('awning') ? 'city-awning' : 'city-shed'
  if (family === 'drain') return 'city-drain'
  if (family === 'water') return 'city-water-pipe'
  if (family === 'power') return 'city-power-main'
  if (family !== 'building') return
  if (/^(yamen-|old-peoples)/.test(lot)) return part === 'roof' ? 'city-yamen-roof' : rest.length ? 'city-yamen-window' : 'city-yamen'
  if (part === 'walls') return rest.length ? 'city-door' : variant('city-wall', lot)
  if (part === 'pipes') return pipes[rest[0]?.replace(/-\d+$/, '') ?? '']
  if (part === 'aerial-lead') return 'city-aerial-lead'
  if (part === 'balcony') return 'city-balcony'
  if (part === 'stair-rail') return 'city-stair-rail'
  if (part === 'added-storeys') return 'city-added-storeys'
  if (part === 'party') return variant('city-wall', lot)
  if (part === 'floors') return 'city-floor'
  if (part === 'meters') return 'city-meters'
  if (part === 'main') return 'city-power-main'
  if (part === 'house-cable' || part === 'fuse-box') return 'city-house-cable'
  if (part !== 'roof') return
  if (!rest.length) return variant('city-roof', lot)
  const name = rest.join('/')
  return fittings.find(([words]) => words.test(name))?.[1] ?? 'city-roof-room'
}
