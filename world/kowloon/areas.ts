import type { Area } from '../../engine/areas'
import { gate } from './ground/tung-tau-tsuen/approach/plan'
import { street, streetLocal } from './survey/south'

// The parts of the world that can be built by themselves, and later than the rest. The lane and its two buildings are
// always built. Sizes are megabytes of shapes on lighter graphics, measured on 2026-12-25.
const fromSouthStreet = (x: number, z: number) => {
  const at = streetLocal(x, z)
  return Math.hypot(Math.max(street.west - at.x, 0, at.x - street.east), Math.max(street.north - at.z, 0, at.z - street.south))
}

export const worldAreas = [
  // Tung Tau Tsuen Road, 97 m beyond the lane's north end. The fog hides it until about 40 m.
  { id: 'north-road', name: 'Tung Tau Tsuen Road', mb: 66, near: 45, away: (_x, z) => Math.max(0, z - gate.z - 1) },
  // South Street. Walls hide it from the lane. Its four large shops come by themselves, after it.
  { id: 'south-street', name: 'South Street', mb: 74, near: 12, away: fromSouthStreet },
  { id: 'south-shops', name: 'South Street shops', mb: 53, near: 12, away: fromSouthStreet },
] as const satisfies readonly (Area & { name: string })[]

// Megabytes of these areas that a phone holds beside the lane. The areas at any one place must fit in it together, as a
// link can start there (tools-project/check-areas.mjs). An iPhone 14 Pro Max (6 GB) closed most loads with 170 of them.
export const phoneRoom = 130
