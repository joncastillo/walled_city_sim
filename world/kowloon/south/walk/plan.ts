import { crossings, halfWidth, laneStart, seal } from '../../kwong-ming/workshop/map'
import { shopEntry } from '../../tung-tau-tsuen/shops/plan'
import { laneShopAt, onShopFitting } from './lane-shops'

export const street = { west: 9, east: 24.3, north: 5.1, south: 11.9 }
export const exitFront = { x: street.west, z: laneStart, yaw: Math.PI / 2 }
export const skyline = { x: street.east + 6.5, z: (street.north + street.south) / 2, yaw: -Math.PI / 2 }
export { seal }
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
export const bikeShop = { x: 5.5, west: 3.8, east: 7.2 }
export const porkShop = { x: 12.3, west: 10.7, east: 13.9 }
export const streetFurniture = [
  { west: 9.5, east: 10.75, north: 5.14, south: 5.66 },
  { west: 19.5, east: 20.5, north: 11.3, south: 11.86 },
  { west: 22.3, east: 23.14, north: 5.17, south: 5.83 },
  { west: 13.96, east: 14.87, north: 11.05, south: 11.87 },
  { west: 23.5, east: 24.3, north: 9.55, south: 11.4 }, // sacks and jerry can
  // Basket, gas cylinders, desk, piecework and radio (lane-studies-goods.ts).
  { west: 17.55, east: 18.55, north: 11.05, south: 11.9 },
  { west: 9.6, east: 10.6, north: 11.0, south: 11.9 },
  { west: 9.75, east: 10.65, north: 5.1, south: 5.65 },
  { west: 20.75, east: 23.0, north: 11.1, south: 11.9 },
  { west: 23.05, east: 23.65, north: 11.4, south: 11.9 },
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
  // Sacks and boards stacked against the north wall of the passage.
  const stacked = contains(x, z, { west: 1.95, east: 3.3, north: passage.north, south: passage.north + .62 }, -r)
  if (onShopFitting(x, z, r)) return false
  return tunnel && !tipped && !stacked || entrance || interior || cycles || pork || !!laneShopAt(x, z, r) ||
    (contains(x, z, street, r) && !streetFurniture.some(bounds => contains(x, z, bounds, -r)))
}
