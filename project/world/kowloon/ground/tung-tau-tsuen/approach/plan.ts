import joins from '../../city/data/joints.json'
import trace from '../../../survey/trace.json'
import { local, northExit, type Pixel } from '../../../survey/map'
import { gateHalfWidth, roadsideAt } from '../shops/plan'

// Read the middle of the orange passage at its bends. The last two
// opposing vertices of lots 5 and 3-4 mark the edge of Tung Tau Tsuen Road.
const bends: Pixel[] = [
  [703.5, 302], [692.2, 282], [681.4, 260], [666, 226],
  [646.8, 179.4], [632, 138], [622.4, 117], [612.5, 81],
]
const west = trace.lots.find(l => l.id === '5')!.at[1]
const east = trace.lots.find(l => l.id === '3-4')!.at[0]
export const gate = local([(west[0]+east[0])/2, (west[1]+east[1])/2])
// Keep the last section square to the shop row, clear of the back walls.
export const points = [
  { x: 0, z: northExit }, ...bends.map(local),
  { x: gate.x + 2.55, z: gate.z + 6.4 }, gate,
]
export const firstTurn = points[1].z
export const lastTurn = points[points.length - 2].z
const joints: Record<string, number[][]> = joins
export const approachLots = trace.lots.map(lot => ({
  id: lot.id, height: 2.74 * lot.floors, ring: (joints[lot.id] ?? lot.at).map(p => local(p as Pixel)),
})).filter(lot => lot.ring.some(p => p.z < firstTurn) && lot.ring.some(p => p.z > lastTurn))

// Test the same footprints that form the walls. The middle of the
// approach varies in width, especially at the cross lanes.
function insideLot(x: number, z: number, r: number) {
  return approachLots.some(({ ring }) => {
    let inside = false
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const a = ring[j], b = ring[i]
      const dx = b.x - a.x, dz = b.z - a.z
      if ((a.z > z) !== (b.z > z) && x < a.x + dx * (z - a.z) / dz) inside = !inside
      const t = Math.max(0, Math.min(1, ((x-a.x)*dx + (z-a.z)*dz) / (dx*dx + dz*dz)))
      if ((x-a.x-t*dx)**2 + (z-a.z-t*dz)**2 < r*r) return true
    }
    return inside
  })
}
export const noticeAt = { x: 0.81, z: -3.4, width: 0.64 }

export function centerAt(z: number) {
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i]
    if (z >= b.z) return a.x + (b.x - a.x) * (z - a.z) / (b.z - a.z)
  }
  return gate.x
}

export function northAt(x: number, z: number, r: number) {
  if (z > northExit + 0.6) return false
  if (roadsideAt(x - gate.x, z - gate.z, r)) return true
  const offset = x - centerAt(z)
  if (z <= firstTurn && z >= lastTurn) return Math.abs(offset) < 1.55 - r && !insideLot(x, z, r)
  // The stair grille and its drum stand out from the left wall.
  if (Math.abs(z - northExit + 7) < 0.36 + r && offset < -0.78 + r) return false
  // The drum is round and stands further out than the grille's jambs (lane-surfaces.ts).
  if (Math.hypot(z - northExit + 6.75, offset + 0.765) < 0.181 + r) return false
  if (Math.abs(z - northExit + 5.55) < 0.35 + r && offset < -0.67 + r) return false
  if (z > northExit - 3 - r && z < northExit + r && offset < -0.86 + r) return false
  // The steps beside the folding gate stand out from the right wall.
  if (Math.abs(z - northExit + 1.23) < 0.41 + r && offset > 0.79 - r) return false
  if (Math.abs(z - northExit - noticeAt.z) < 0.18 + r &&
    offset > noticeAt.x - noticeAt.width / 2 - r) return false
  return z >= gate.z && Math.abs(offset) < gateHalfWidth - r * 1.05
}
