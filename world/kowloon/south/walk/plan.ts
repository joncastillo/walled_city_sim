import { crossings, halfWidth, laneStart } from '../../kwong-ming/workshop/map'
import { shopEntry } from '../../tung-tau-tsuen/shops/plan'

export const street = { west: 9, east: 24.3, north: 5.1, south: 11.9 }
export const exitFront = { x: street.west, z: laneStart, yaw: Math.PI / 2 }
export const skyline = { x: street.east + 6.5, z: (street.north + street.south) / 2, yaw: -Math.PI / 2 }
// The passage is walled off here, so the south street and its shops cannot be reached on foot.
export const seal = 3.5
export const passage = { north: laneStart - halfWidth, south: laneStart + halfWidth }
export const shop = { west: 14.1, east: 17.5, back: 15.1, doorLeft: 15.06, doorRight: 16.54 }
export const shopCounter = { west: 16.52, east: 17.38, north: 12.94, south: 14.66 }
// Rubbish tipped along the arrival passage: side -1 is its north wall.
export const passageTips = [
  { side: 1, x: 8.0, length: 1.1, depth: .7, refuse: 'household' },
  { side: 1, x: 5.65, length: 1.2, depth: .68, refuse: 'market' },
  { side: 1, x: 4.55, length: .8, depth: .55, refuse: 'paper' },
  { side: 1, x: 3.65, length: .5, depth: .42, refuse: 'builder' },
] as const
export const bikeShop = { x: 5.5, west: 4.135, east: 6.865 }
export const porkShop = { x: 12.3, west: 10.7, east: 13.9 }
export const streetFurniture = [
  { west: 11.2, east: 12.45, north: 5.14, south: 5.66 },
  { west: 19.5, east: 20.5, north: 11.3, south: 11.86 },
  { west: 21.4, east: 22.24, north: 5.17, south: 5.83 },
  { west: 13.96, east: 14.87, north: 11.05, south: 11.87 },
]

type Bounds = typeof shopCounter

function contains(x: number, z: number, bounds: Bounds, r: number) {
  return x > bounds.west + r && x < bounds.east - r &&
    z > bounds.north + r && z < bounds.south - r
}

export function outsideAt(x: number, z: number, r: number): boolean {
  if (x > seal - r) return false
  const tunnel = x > crossings[0].east - 2 * r && x < street.west + 2 * r &&
    z > passage.north + r && z < passage.south - r
  const entrance = x > shop.doorLeft + r && x < shop.doorRight - r &&
    z > street.south - 2 * r && z < street.south + 0.22 + 2 * r
  const interior = contains(x, z, {
    west: shop.west, east: shop.east, north: street.south + 0.22, south: shop.back,
  }, r) && !contains(x, z, shopCounter, -r)
  // The cycle shop opens north off the passage. The pork workshop is viewed from its doorway.
  const dx = x - bikeShop.x, inward = passage.north - z
  const cycles = inward > -2 * r && inward < shopEntry.back - r &&
    Math.abs(dx) < (inward < shopEntry.counterStart - r ? shopEntry.halfWidth : shopEntry.aisle) - r
  const pork = z > street.south - 2 * r && z < street.south + 1 - r && Math.abs(x - porkShop.x) < 1.15 - r
  const tipped = passageTips.some(({ side, x: at, length, depth }) => contains(x, z, {
    west: at - length / 2, east: at + length / 2,
    north: side < 0 ? passage.north : passage.south - depth * .8, south: side < 0 ? passage.north + depth * .8 : passage.south,
  }, -r))
  return tunnel && !tipped || entrance || interior || cycles || pork ||
    (contains(x, z, street, r) && !streetFurniture.some(bounds => contains(x, z, bounds, -r)))
}
