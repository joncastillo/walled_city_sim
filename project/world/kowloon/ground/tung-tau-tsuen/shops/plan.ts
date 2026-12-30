import { shopEntry, type Tenant } from '../../../shops/shared/counter-plan'
import { grocer } from '../../../shops/grocer/plan'
import { herbs } from '../../../shops/herbalist/plan'
import { clinic } from '../../../shops/clinic/plan'
import { blocked } from '../fable-zone/plan'
export { shopEntry }

export const road = {
  // The carriageway is 12 m kerb to kerb, four lanes, as the resident plan and the photograph from above show
  // (docs/research/tung-tau-tsuen-road.md). The far pavement runs to the shop fronts under Mei Tung House.
  // East of x 17.2 the walk runs on through the Fable-only zone to the junction (../fable-zone/plan.ts).
  west: -17.2, east: 45.1, frontEast: 17.2, frontage: 0, curb: -3.4, farCurb: -15.4, farWalk: -22.5,
  // Centre lines of the four lanes, city side first. The two kerb lanes hold parked and waiting vehicles.
  lanes: [-4.9, -7.9, -10.9, -13.9],
}
export const roadLamps = { x: [-16.9, -6.5, 3.5, 13.5], z: road.curb + .4, height: 7.2, reach: 1.6 }

// The road objects shared with the traced block (world/kowloon/north-block/road-plan.ts) are measured from a kerb
// at z -2.6. Here the kerb is at -3.4, so they are placed this much further north.
export const sharedShift = road.curb + 2.6
export const gateHalfWidth = 1.13
export const bayWidth = (road.frontEast - gateHalfWidth) / 5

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
  { west: -13.7, east: -4.25, north: road.farCurb - .25, south: road.farCurb - .15 },
  { west: 4.6, east: 13.65, north: road.farCurb - .25, south: road.farCurb - .15 },
]
// Vehicles standing in the two kerb lanes: where the middle of each is along the road, its lane (0 city kerb, nose
// west; 3 far kerb, nose east), its length and its width. The two middle lanes carry the moving traffic. The types
// are the ones in the road photographs (docs/research/tung-tau-tsuen-road.md); where each one stands is invented.
export const kerbParked: { id: string, x: number, lane: 0 | 3, length: number, width: number }[] = [
  { id: 'box-lorry', x: -11.6, lane: 0, length: 6.1, width: 2.1 },
  { id: 'stake-lorry', x: 13.6, lane: 0, length: 5.9, width: 2.1 },
  { id: 'saloon-silver', x: 22.6, lane: 0, length: 4.4, width: 1.7 },
  { id: 'hatchback-blue', x: -20.5, lane: 0, length: 3.7, width: 1.7 },
  { id: 'red-lorry', x: -8.5, lane: 3, length: 5.9, width: 2.1 },
  { id: 'minibus', x: 9.5, lane: 3, length: 6.4, width: 2.15 },
  { id: 'saloon-beige', x: -19.5, lane: 3, length: 4.4, width: 1.7 },
  { id: 'hatchback-red', x: 1, lane: 3, length: 3.7, width: 1.7 },
]
const kerbLine = road.curb + .28
// Things copied from the road photographs that stand on the pavements or at the kerb: the middle of each and its half
// width along and across the road. Mei walks round them.
export const standing: { id: string, x: number, z: number, hw: number, hd: number }[] = [
  { id: 'hydrant', x: 11.2, z: kerbLine, hw: .16, hd: .16 },
  { id: 'kent-sign', x: 12.6, z: kerbLine, hw: .09, hd: .09 },
  { id: 'litter-bin', x: 41.6, z: kerbLine, hw: .26, hd: .2 },
  { id: 'kerb-post', x: 42.5, z: kerbLine, hw: .16, hd: .16 },
  { id: 'name-stack', x: 10.77, z: -.42, hw: .06, hd: .3 },
  { id: 'orange-flag', x: 14, z: -.2, hw: .05, hd: .05 },
  { id: 'kerb-goods', x: 8.6, z: road.curb + .65, hw: 1.25, hd: .28 },
  { id: 'man-squatting', x: 10.2, z: road.curb + .85, hw: .52, hd: .36 },
  { id: 'man-at-shop', x: 8.2, z: -.95, hw: .26, hd: .26 },
  { id: 'walker-red-bag', x: 14.8, z: -1.9, hw: .26, hd: .26 },
  { id: 'man-white-shirt', x: 16.4, z: road.curb + .75, hw: .26, hd: .26 },
  { id: 'handcart', x: -10, z: road.curb + .65, hw: .55, hd: .36 },
  { id: 'motorbike', x: 1.6, z: road.curb - .9, hw: .3, hd: .95 },
  { id: 'hydrant-estate', x: -15.5, z: road.farCurb - .3, hw: .16, hd: .16 },
  { id: 'litter-bin-estate', x: -2.6, z: road.farCurb - .34, hw: .26, hd: .2 },
  { id: 'bus-stop', x: -16.8, z: road.farCurb - .7, hw: .06, hd: .06 },
  { id: 'handcart-far', x: 3, z: road.farCurb - 1.6, hw: .36, hd: .55 },
  { id: 'striped-board', x: 44.4, z: road.farCurb - .55, hw: .13, hd: .05 },
  // The pavement life of front-life (public/references/city4.jpg and study-5.jpg): people, then things.
  { id: 'front-a1', x: 15.9, z: -0.55, hw: 0.22, hd: 0.22 },
  { id: 'front-a2', x: 15.3, z: -2.85, hw: 0.22, hd: 0.22 },
  { id: 'front-a3', x: 13.2, z: -1.05, hw: 0.22, hd: 0.22 },
  { id: 'front-a4', x: 13.75, z: -0.6, hw: 0.22, hd: 0.22 },
  { id: 'front-a5', x: 12.85, z: -2.5, hw: 0.22, hd: 0.22 },
  { id: 'front-b1', x: 9.45, z: -1.3, hw: 0.22, hd: 0.22 },
  { id: 'front-b2', x: 9.05, z: -1.85, hw: 0.22, hd: 0.22 },
  { id: 'front-b3', x: 8.6, z: -2.18, hw: 0.22, hd: 0.22 },
  { id: 'front-b4', x: 8.1, z: -1.72, hw: 0.22, hd: 0.22 },
  { id: 'front-b5', x: 7.6, z: -2.15, hw: 0.22, hd: 0.22 },
  { id: 'front-b6', x: 7.2, z: -1.65, hw: 0.22, hd: 0.22 },
  { id: 'front-b7', x: 6.82, z: -2.15, hw: 0.22, hd: 0.22 },
  { id: 'front-b8', x: 7.1, z: -1.15, hw: 0.22, hd: 0.22 },
  { id: 'front-b9', x: 4.3, z: -1.3, hw: 0.22, hd: 0.22 },
  { id: 'front-b10', x: 3.75, z: -1.05, hw: 0.22, hd: 0.22 },
  { id: 'front-b11', x: 1.6, z: -2.65, hw: 0.22, hd: 0.22 },
  { id: 'front-b12', x: -0.3, z: -1.9, hw: 0.22, hd: 0.22 },
  { id: 'front-c1', x: -1.5, z: -2.2, hw: 0.22, hd: 0.22 },
  { id: 'front-c2', x: -2.1, z: -1.6, hw: 0.22, hd: 0.22 },
  { id: 'front-c3', x: -3.55, z: -3.75, hw: 0.22, hd: 0.22 },
  { id: 'front-c4', x: -4.6, z: -3.95, hw: 0.22, hd: 0.22 },
  { id: 'front-c5', x: -2.85, z: -2.35, hw: 0.22, hd: 0.22 },
  { id: 'front-c6', x: -3.45, z: -1.75, hw: 0.22, hd: 0.22 },
  { id: 'front-c7', x: -5.1, z: -1.12, hw: 0.22, hd: 0.22 },
  { id: 'front-c8', x: -6.75, z: -1.45, hw: 0.22, hd: 0.22 },
  // The trolley between the two walking off, the rubbish at the kerb and the covered box (study5-goods.ts).
  { id: 'front-trolley', x: -4.05, z: -3.86, hw: .2, hd: .4 },
  { id: 'front-heap-mid', x: -7.3, z: -3.66, hw: .5, hd: .24 },
  { id: 'front-cover', x: -15.08, z: -3.66, hw: .23, hd: .22 },
  { id: 'front-heap-west', x: -15.85, z: -3.68, hw: .56, hd: .26 },
  { id: 'front-d2', x: -6.9, z: -2.35, hw: 0.22, hd: 0.22 },
  { id: 'front-d3', x: -7.75, z: -1.7, hw: 0.22, hd: 0.22 },
  { id: 'front-d4', x: -8.35, z: -2.0, hw: 0.22, hd: 0.22 },
  { id: 'front-d5', x: -11.9, z: -1.55, hw: 0.22, hd: 0.22 },
  { id: 'front-e1', x: -15.45, z: -0.72, hw: 0.22, hd: 0.22 },
  { id: 'front-e2', x: -14.65, z: -1.55, hw: 0.22, hd: 0.22 },
  { id: 'front-e3', x: -14.1, z: -1.35, hw: 0.22, hd: 0.22 },
  { id: 'front-e4', x: -14.55, z: -2.45, hw: 0.22, hd: 0.22 },
  { id: 'front-e5', x: -16.45, z: -1.75, hw: 0.22, hd: 0.22 },
  { id: 'front-b13', x: 0.75, z: -1.85, hw: 0.24, hd: 0.3 },
  { id: 'front-awning', x: -15.6, z: 0, hw: 0, hd: 0 },
  { id: 'front-cart', x: 0.2, z: -2.65, hw: 0.96, hd: 0.42 },
  { id: 'front-sacks', x: 2.45, z: -2.82, hw: 0.42, hd: 0.3 },
  { id: 'front-sacks-west', x: -13.6, z: -2.9, hw: 0.46, hd: 0.3 },
  { id: 'front-basin', x: -3.85, z: -2.85, hw: 0.3, hd: 0.3 },
  { id: 'front-stool', x: -4.45, z: -2.82, hw: 0.21, hd: 0.21 },
  { id: 'front-bin-a', x: -3.3, z: -2.95, hw: 0.22, hd: 0.2 },
  { id: 'front-bin-b', x: -5.05, z: -2.9, hw: 0.22, hd: 0.2 },
  { id: 'front-bin-c', x: -7.45, z: -2.95, hw: 0.22, hd: 0.2 },
  // By the shop front: in the middle of the pavement it closed the way east together with front-a1 and the man in the white shirt.
  { id: 'front-basket', x: 16.6, z: -0.5, hw: 0.21, hd: 0.21 },
  { id: 'front-crates', x: -16.45, z: -0.45, hw: 0.23, hd: 0.22 },
  { id: 'front-a6', x: 16.55, z: -0.9, hw: 0.22, hd: 0.22 },
  { id: 'front-canvas', x: 16.98, z: -0.36, hw: 0.14, hd: 0.14 },
  { id: 'front-red-bags', x: 14.14, z: -2.82, hw: 0.45, hd: 0.3 },
  { id: 'front-post', x: -1.05, z: -2.98, hw: 0.07, hd: 0.07 },
  { id: 'front-tin', x: -1.44, z: -1.12, hw: 0.13, hd: 0.11 },
  { id: 'front-truck', x: -4.6, z: -3.34, hw: 0.3, hd: 0.24 },
]
// Street fittings of public/references/city4.jpg that front-life does not set (city4-street.ts): middle x and z,
// half width along and across. Their places along the road are inferred.
export const city4Spots = {
  'beacon-east': [16.95, -3.05, .1, .1], 'beacon-west': [13.3, -3.05, .1, .1], 'keep-left': [17, -3.65, .19, .17],
} satisfies Record<string, [number, number, number, number]>
// What a lighter build leaves out of the listed things: nothing stands in Mei's way that is not drawn.
export const absent = new Set<string>()
const photoBounds = [
  ...Object.values(city4Spots).map(([x, z, hw, hd]) => ({ west: x - hw, east: x + hw, north: z - hd, south: z + hd })),
  // The two poles of the pavement awning, at its outer corners.
  ...[-16.56, -14.64].map(x => ({ id: 'front-awning', west: x - .05, east: x + .05, north: -1.2, south: -1.1 })),
  ...kerbParked.map(v => ({ west: v.x - v.length / 2, east: v.x + v.length / 2, north: road.lanes[v.lane] - v.width / 2, south: road.lanes[v.lane] + v.width / 2 })),
  ...standing.map(s => ({ id: s.id, west: s.x - s.hw, east: s.x + s.hw, north: s.z - s.hd, south: s.z + s.hd })),
]
// Stock set out in front of the bay west of the gate. It leaves over 2.5 m of pavement to the kerb.
export const goodsFront = { x: -(gateHalfWidth + bayWidth / 2) + .08, z: .09 }
const goods = { west: goodsFront.x - 1.75, east: goodsFront.x + 1.6, north: goodsFront.z - .76, south: goodsFront.z }
const zoneBounds = blocked.map(([x, z, hw, hd]) => ({ west: x - hw, east: x + hw, north: z - hd, south: z + hd }))
const obstacles = [...stalls, ...railings, goods, ...photoBounds, ...zoneBounds]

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
  // Meet the west continuation with enough overlap for the player's radius.
  return x > road.west - .66 + r && x < road.east - r && z > road.farWalk + r &&
    z < road.frontage - r && !obstacles.some(bounds =>
      !absent.has((bounds as { id?: string }).id ?? '') && x > bounds.west - r && x < bounds.east + r && z > bounds.north - r && z < bounds.south + r)
}
