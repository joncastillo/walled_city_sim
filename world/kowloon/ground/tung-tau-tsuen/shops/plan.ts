import { shopEntry, type Tenant } from '../../../shops/shared/counter-plan'
import { grocer } from '../../../shops/grocer/plan'
import { herbs } from '../../../shops/herbalist/plan'
import { clinic } from '../../../shops/clinic/plan'
export { shopEntry }

export const road = {
  west: -17.2, east: 17.2, frontage: 0, curb: -3.4, farCurb: -10.7, farWalk: -13.2,
}
export const gateHalfWidth = 1.13
export const bayWidth = (road.east - gateHalfWidth) / 5

// Storeys above each bay's shop, and where its roof falls. Anything set on a road front roof reads roofTop,
// so a change of height carries the roof furniture with it.
export const floorsAbove = [10, 10, 11, 12, 12, 11, 11, 10, 10, 11]
export const beamY = (bay: number) => 3.12 + [0, .25, .08, .38, .17][bay % 5]
export const roofTop = (bay: number) => beamY(bay) + floorsAbove[bay] * 2.72

export const bayCenter = (bay: number) =>
  (bay < 5 ? -1 : 1) * (gateHalfWidth + (bay % 5 + .5) * bayWidth)

export function letShops<T extends Tenant>(slots: [number, T][]) {
  const used = new Set<number>(), names = new Set<string>()
  return slots.map(([bay, tenant]) => {
    // Bay 0 has the pavement stall. Bay 5 holds the photographic dental window.
    if (!Number.isInteger(bay) || bay < 1 || bay === 5 || bay > 9 || used.has(bay) || names.has(tenant.id))
      throw Error('Unavailable frontage ' + bay + ' for ' + tenant.id)
    used.add(bay)
    names.add(tenant.id)
    return { ...tenant, bay, x: bayCenter(bay) }
  })
}

export const businesses = letShops<typeof grocer | typeof clinic | typeof herbs>([
  [2, grocer], [6, clinic], [7, herbs],
])

export const parked = { x: 6.2, z: road.curb - 1.14, halfLength: 2.32, halfWidth: 0.94 }
export const stalls = [
  { west: -12.95, east: -11.0, north: -2.73, south: -1.88 },
  { west: -6.05, east: -4.24, north: -2.2, south: -1.39 },
  { west: 4.65, east: 6.52, north: -2.54, south: -1.68 },
  { west: 10.23, east: 12.15, north: -1.94, south: -1.11 },
]
export const railings = [
  { west: -16.8, east: -13.4, north: -3.34, south: -3.24 },
  { west: -8.6, east: -6.3, north: -3.34, south: -3.24 },
  { west: 7.65, east: 10.1, north: -3.34, south: -3.24 },
  { west: 13.68, east: 16.74, north: -3.34, south: -3.24 },
  { west: -13.7, east: -4.25, north: -10.95, south: -10.85 },
  { west: 4.6, east: 13.65, north: -10.95, south: -10.85 },
]
// Stock set out in front of the bay west of the gate. It leaves over 2.5 m of pavement to the kerb.
export const goodsFront = { x: -(gateHalfWidth + bayWidth / 2) + .08, z: .09 }
const goods = { west: goodsFront.x - 1.75, east: goodsFront.x + 1.6, north: goodsFront.z - .76, south: goodsFront.z }
const obstacles = [...stalls, ...railings, goods]

export function roadsideAt(x: number, z: number, r: number, row: readonly (Tenant & { x: number })[] = businesses): boolean {
  const { halfWidth, counterStart, aisle, back } = shopEntry
  if (z >= -r && z < back - r && row.some(shop => {
    const dx = x - shop.x
    if (Math.abs(dx) >= halfWidth - r) return false
    if (z < counterStart - r) return true
    return dx > -aisle + r && dx < shop.right - r
  })) return true
  if (Math.abs(x - parked.x) < parked.halfLength + r && Math.abs(z - parked.z) < parked.halfWidth + r)
    return false
  if (Math.abs(x) < gateHalfWidth - r && z > -0.75 && z < 0.55) return true
  return x > road.west + r && x < road.east - r && z > road.farWalk + r &&
    z < road.frontage - r && !obstacles.some(bounds =>
      x > bounds.west - r && x < bounds.east + r && z > bounds.north - r && z < bounds.south + r)
}
