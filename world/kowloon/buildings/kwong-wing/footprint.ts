import { local, type Pixel } from '../../ground/kwong-ming/map'
import trace from '../../ground/kwong-ming/trace.json'

// Register the resident plan on the street frontage. A rigid rotation and
// translation retain all four traced lengths and angles at the lane's scale.
// The threshold and lightwell tie this local fit to the playable street.
const id = '3-1'
const points = trace.lots.find(l => l.id === id)!.at
const ne = local(points[1] as Pixel), se = local(points[2] as Pixel)
const dx = se.x - ne.x, dz = se.z - ne.z
const length = Math.hypot(dx, dz)
export function register(pixel: number[]) {
  const {x, z} = local(pixel as Pixel)
  return {
    x: -1.55 + ((x - se.x) * dz - (z - se.z) * dx) / length,
    z: -6.1 + ((x - se.x) * dx + (z - se.z) * dz) / length,
  }
}
export const footprint = points.map(register)
const [nw, frontNorth, frontSouth, sw] = footprint
export const slope = (sw.x - nw.x) / (sw.z - nw.z)
export const backEdge = (z: number) => nw.x + (z - nw.z) * slope
export const northEdge = (x: number) => nw.z + (x - nw.x) * (frontNorth.z - nw.z) / (frontNorth.x - nw.x)
export const southEdge = (x: number) => sw.z + (x - sw.x) * (frontSouth.z - sw.z) / (frontSouth.x - sw.x)
export const entrance = register(trace.doors.find(d => d.lot === id)!.at).z
