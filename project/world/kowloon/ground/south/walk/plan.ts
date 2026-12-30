import { shop, shopCounter, porkShop, bikeShop, passage, setback } from '../../../shops/shared/south-plan'
export { shop, shopCounter, porkShop, bikeShop, passage, setback }
import { bend, inTurn, mid, street, streetLocal } from '../../../survey/south'
import { halfWidth, seal } from '../../../survey/map'
import { shopEntry } from '../../../shops/shared/counter-plan'
import { laneShopAt, onShopFitting } from './lane-shops'

export { street }
// The invented alterations shop's number: every copy of its bill, in both passages, prints the same one.
export const meiWaPhone = '3-82 4716'
export const exitFront = { x: street.west, z: mid, yaw: Math.PI / 2 }
export const skyline = { x: street.east + 26.5, z: (street.north + street.south) / 2, yaw: -Math.PI / 2 }
export { seal }
// Rubbish tipped along the arrival passage: side -1 is its north wall.
export const passageTips = [
  { side: 1, x: 8.0, length: 1.1, depth: .7, refuse: 'household' },
  { side: 1, x: 5.65, length: 1.2, depth: .68, refuse: 'market' },
  { side: 1, x: 4.55, length: .8, depth: .55, refuse: 'paper' },
  { side: 1, x: 3.65, length: .5, depth: .42, refuse: 'builder' },
] as const
export const streetFurniture = [
  { west: 10.76, east: 12.01, north: 5.14, south: 5.66 },
  { west: 19.49, east: 20.49, north: 11.3, south: 11.86 },
  { west: 21.58, east: 22.42, north: 5.19, south: 5.59 },
  { west: 13.96, east: 14.87, north: 11.05, south: 11.87 },
  { west: 22.49, east: 23.75, north: 5.1, south: 5.72 }, // sacks
  { west: 18.88, east: 19.49, north: 7.71, south: 8.08 }, // jerry can and kerb
  // Basket, gas cylinders, desk, piecework and radio (lane-studies-goods.ts).
  { west: 17.55, east: 18.55, north: 11.05, south: 11.9 },
  { west: 9.6, east: 10.6, north: 11.0, south: 11.9 },
  { west: 9.68, east: 10.67, north: 5.1, south: 5.65 },
  { west: 20.47, east: 21.5, north: 11.08, south: 11.9 },
  { west: 22.89, east: 23.61, north: 11.34, south: 11.9 },
].map(b => b.north < 10 ? b : { ...b, north:b.north-setback, south:b.south-setback })

type Bounds = typeof shopCounter

function contains(x: number, z: number, bounds: Bounds, r: number) {
  return x > bounds.west + r && x < bounds.east - r &&
    z > bounds.north + r && z < bounds.south - r
}

export function arrivalAt(x: number, worldZ: number, r: number) {
  if (x < 1.5 || x > street.west) return false
  const z = worldZ - bend(x)
  const tunnel = z > passage.north + r && z < passage.south - r
  // The cycle shop opens north off the passage. The pork workshop is viewed from its doorway.
  const dx = x - bikeShop.x, inward = passage.north - z
  const cycles = inward > -2 * r && inward < shopEntry.back - r &&
    Math.abs(dx) < (inward < shopEntry.counterStart - r ? shopEntry.halfWidth : shopEntry.aisle) - r
  const tipped = passageTips.some(({ side, x: at, length, depth }) => contains(x, z, {
    west: at - length / 2, east: at + length / 2,
    north: side < 0 ? passage.north : passage.south - depth * .8, south: side < 0 ? passage.north + depth * .8 : passage.south,
  }, -r))
  // Sacks and boards stacked against the north wall of the passage.
  const stacked = contains(x, z, { west: 1.95, east: 3.3, north: passage.north, south: passage.north + .62 }, -r)
  return cycles || (tunnel && !tipped && !stacked)
}

export function outsideAt(wx: number, wz: number, r: number): boolean {
  if (arrivalAt(wx,wz,r) || inTurn(wx,wz,r)) return true
  const {x,z} = streetLocal(wx,wz)
  if (x < street.west-.01 || x > seal-r) return false
  const portal = x < street.west+r+.01 && Math.abs(z-mid) < halfWidth-r
  const entrance = x > shop.doorLeft + r && x < shop.doorRight - r &&
    z > street.south - 2 * r && z < street.south + 0.22 + 2 * r
  const interior = contains(x, z, {
    west: shop.west, east: shop.east, north: street.south + 0.22, south: shop.back,
  }, r) && !contains(x, z, shopCounter, -r)
  const pork = z > street.south - 2 * r && z < street.south + 1 - r && Math.abs(x - porkShop.x) < 1.15 - r
  if (onShopFitting(x, z, r)) return false
  return portal || entrance || interior || pork || !!laneShopAt(x, z, r) ||
    (contains(x, z, street, r) && !streetFurniture.some(bounds => contains(x, z, bounds, -r)))
}
