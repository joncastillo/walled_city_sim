import { crossings, halfWidth, laneStart } from '../../kwong-ming/workshop/map'
import { shopEntry } from '../../tung-tau-tsuen/shops/plan'

export const street = { west: 9, east: 24.3, north: 5.1, south: 11.9 }
export const exitFront = { x: street.west, z: laneStart, yaw: Math.PI / 2 }
export const skyline = { x: street.east + 6.5, z: (street.north + street.south) / 2, yaw: -Math.PI / 2 }
export const passage = { north: laneStart - halfWidth, south: laneStart + halfWidth }
export const shop = { west: 14.1, east: 17.5, back: 15.1, doorLeft: 15.06, doorRight: 16.54 }
export const shopCounter = { west: 16.52, east: 17.38, north: 12.94, south: 14.66 }
export const bikeShop = { x: 12.3, west: 10.7, east: 13.9 }
export const cycleParking = { west: 9.05, east: 10.85, north: 11.3, south: 11.89 }
export const streetFurniture = [
  { west: 11.2, east: 12.45, north: 5.14, south: 5.66 },
  { west: 19.5, east: 20.5, north: 11.3, south: 11.86 },
  { west: 21.4, east: 22.24, north: 5.17, south: 5.83 },
  cycleParking,
  { west: 13.96, east: 14.87, north: 11.05, south: 11.87 },
]

type Bounds = typeof shopCounter

function contains(x: number, z: number, bounds: Bounds, r: number) {
  return x > bounds.west + r && x < bounds.east - r &&
    z > bounds.north + r && z < bounds.south - r
}

export function outsideAt(x: number, z: number, r: number): boolean {
  const tunnel = x > crossings[0].east - 2 * r && x < street.west + 2 * r &&
    z > passage.north + r && z < passage.south - r
  const entrance = x > shop.doorLeft + r && x < shop.doorRight - r &&
    z > street.south - 2 * r && z < street.south + 0.22 + 2 * r
  const interior = contains(x, z, {
    west: shop.west, east: shop.east, north: street.south + 0.22, south: shop.back,
  }, r) && !contains(x, z, shopCounter, -r)
  const dx = x - bikeShop.x, depth = z - street.south
  const cycles = depth > -2 * r && depth < shopEntry.back - r &&
    Math.abs(dx) < (depth < shopEntry.counterStart - r ? shopEntry.halfWidth : shopEntry.aisle) - r
  return tunnel || entrance || interior || cycles ||
    (contains(x, z, street, r) && !streetFurniture.some(bounds => contains(x, z, bounds, -r)))
}
