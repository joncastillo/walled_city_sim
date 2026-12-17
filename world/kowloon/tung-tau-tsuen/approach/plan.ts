import { local, northExit } from '../../kwong-ming/workshop/map'
import { gateHalfWidth, roadsideAt } from '../shops/plan'

export const points = [
  { x: 0, z: northExit },
  local([701, 302]),
  local([652, 185]),
  local([632, 137]),
  local([608, 68]),
  local([593, 41]),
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

// Measure each branch in the same sheared coordinates used by its parent lane.
function branch(segment: number, pixel: [number, number], end: [number, number], half: number) {
  const a = points[segment - 1], b = points[segment]
  const shear = (a.x - b.x) / (a.z - b.z)
  const z = local(pixel).z
  const target = local(end)
  const side = Math.sign(target.x - centerAt(z))
  const x = centerAt(z) + side * gateHalfWidth
  const length = Math.abs(target.x - x - shear * (target.z - z))
  return { segment, side, z, x, length, half, shear, slope: (target.z - z) / length }
}

export const branches = [
  branch(1, [718, 330], [789, 297], .76),
  branch(2, [681, 262], [636, 280], .71),
]

export function northAt(x: number, z: number, r: number) {
  if (z > northExit + 0.6) return false
  if (roadsideAt(x - gate.x, z - gate.z, r)) return true
  const offset = x - centerAt(z)
  if (Math.abs(z - northExit + 3.6) < 0.35 + r && offset < -0.67 + r) return false
  if (z > northExit - 3 - r && z < northExit + r && offset < -0.86 + r) return false
  if (Math.abs(z - northExit - noticeAt.z) < 0.18 + r &&
    offset > noticeAt.x - noticeAt.width / 2 - r) return false
  for (const lane of branches) {
    const d = lane.side * (x - lane.x - lane.shear * (z - lane.z))
    if (d >= -2 * r && d < lane.length - r &&
      Math.abs(z - lane.z - d * lane.slope) < lane.half - r - .05) return true
  }
  return z >= gate.z && Math.abs(offset) < gateHalfWidth - r * 1.05
}
