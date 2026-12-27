import type { Area } from '../../../engine/areas'
import { storeyAreas, type Storeyed } from '../../../engine/storeys'
import { sites } from './ground/sites'
import { gate } from './ground/tung-tau-tsuen/approach/plan'
import { street, streetLocal } from './survey/south'
import sizes from './area-sizes.json'

// The parts of the world that can be built by themselves, and later than the rest. The lane and the shells of its
// buildings are always built. area-sizes.json holds the megabytes of shapes of each on lighter graphics, as measured by
// npm run check:areas -- --write.
const fromSouthStreet = (x: number, z: number) => {
  const at = streetLocal(x, z)
  return Math.hypot(Math.max(street.west - at.x, 0, at.x - street.east), Math.max(street.north - at.z, 0, at.z - street.south))
}

// Every building of ground/sites.ts that is built by storey. One that is not stands whole from the start, on a phone too.
const storeyed = sites.flatMap(site => site.storeys ?? [])
export const builtWhole = sites.filter(site => !site.storeys).map(site => site.id)

const places = [
  // Tung Tau Tsuen Road, 97 m beyond the lane's north end. The fog hides it until about 40 m.
  { id: 'north-road', name: 'Tung Tau Tsuen Road', near: 45, away: (_x: number, z: number) => Math.max(0, z - gate.z - 1) },
  // South Street. Walls hide it from the lane. Its four large shops come by themselves, after it.
  { id: 'south-street', name: 'South Street', near: 12, away: fromSouthStreet },
  { id: 'south-shops', name: 'South Street shops', near: 12, away: fromSouthStreet },
]

export type WorldArea = Area & { name: string, building?: Storeyed, storey?: number }
const measured: Record<string, number> = sizes
export const worldAreas: WorldArea[] = [
  ...places.map(place => ({ ...place, mb: measured[place.id] ?? 0 })),
  ...storeyed.flatMap(building => storeyAreas(building, measured)),
]

// Megabytes of these areas that a phone holds beside the lane. The areas at any one place must fit in it together, as a
// link can start there (tools-project/check-areas.mjs). An iPhone 14 Pro Max (6 GB) closed most loads with 170 of them.
export const phoneRoom = 130

// The same for a street that was made ahead (engine/ready-made/), where nothing is built on the phone.
export const readyRoom = 150

// Things there that the game finds by name and moves: they are kept whole.
export const keptWhole = ['can-A', 'can-B', 'can-C', 'bench-fan', 'bench-lamp', 'bench-beam', 'test-screen',
  'salon-spray', 'salon-comb', 'salon-broom']

// The most that one area may hold. Split a larger one: a phone builds and lets go of a whole area at a time.
export const areaLimit = 50
