import { furniture, type Shop } from '../../../north-block/shops'

// The dentist clinic and Wah Sing, in the north wall of the old lane's South Street. Fronts stand on the building line
// (z 5.1) and the rooms run north, in the same shop frame the north block uses. Placement is invented.
const north = 5.1
const site = (kind: 'dentist' | 'store', x: number, out: number, width: number, depth: number): Shop =>
  ({ lot: -1, kind, x, z: north + out, nx: 0, nz: -1, tx: -1, tz: 0, edge: -1, width, depth, lane: 0, out: 0 })
// The clinic's ledge lies on its own front plane, so it stands 15 mm proud of the wall or the two flicker.
export const clinic = site('dentist', 15.15, .015, 6.2, 4.8)
export const wahSing = site('store', 19.95, 0, 3.2, 3.8)
export const laneShops = [clinic, wahSing]

const local = (s: Shop, x: number, z: number) => [s.x - x, s.z - z] as const

// How far the clinic's washing trough stands out from its front, towards the middle of the square.
export { washOut } from '../../../shops/dentist/plan'
import { washOut } from '../../../shops/dentist/plan'

// Counters, furniture and the clinic's standpipe basin, which stands out on the pavement.
export function onShopFitting(x: number, z: number, r: number) {
  return laneShops.some(s => {
    const [along, into] = local(s, x, z)
    return furniture[s.kind]!.some(([a0, a1, i0, i1]) => {
      // The one box wholly out on the pavement is the clinic's trough.
      const out = s === clinic && i1 < 0 ? washOut : 0
      return along > a0 - r && along < a1 + r && into > i0 - out - r && into < i1 - out + r
    })
  })
}

export function laneShopAt(x: number, z: number, r: number) {
  return laneShops.find(s => {
    const [along, into] = local(s, x, z)
    return !onShopFitting(x, z, r) && into > -.3 && into < s.depth - r - .1 && Math.abs(along) < s.width / 2 - r - .12
  })
}
