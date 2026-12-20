import { local, northExit } from '../../kwong-ming/workshop/map'
import { gateHalfWidth, roadsideAt } from '../shops/plan'

export const points = [
  { x: 0, z: northExit },
  local([701, 302]),
  { x: -2.8, z: northExit - 19 },
]
export const gate = points[points.length - 1]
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
  if (Math.abs(z - northExit - .1) < .42 + r) return false
  if (roadsideAt(x - gate.x, z - gate.z, r)) return true
  const offset = x - centerAt(z)
  // The stair grille and its drum stand out from the left wall.
  if (Math.abs(z - northExit + 7) < 0.36 + r && offset < -0.78 + r) return false
  if (Math.abs(z - northExit + 5.55) < 0.35 + r && offset < -0.67 + r) return false
  if (z > northExit - 3 - r && z < northExit + r && offset < -0.86 + r) return false
  if (Math.abs(z - northExit - noticeAt.z) < 0.18 + r &&
    offset > noticeAt.x - noticeAt.width / 2 - r) return false
  return z >= gate.z && Math.abs(offset) < gateHalfWidth - r * 1.05
}
