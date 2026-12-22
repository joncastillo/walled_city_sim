import { walkable } from '../../studies/hairdresser/layout'

// An illustrative placement only. No address has been verified for this room.
export const salon = {
  x: -1.5,
  advance: .53,
  z: 2,
  closed: new URLSearchParams(location.search).get('gate') === 'closed',
  // The salon is demolished with the old building.
  enabled: false as boolean,
}

export const barberSpot = {x:-2.63,z:2.018,radius:.185}

// The north block salon on alley B: one long narrow room with its door in the short end on the cross lane, after
// City of Darkness pp. 180-181 and study-9. Metres in the shop's frame: a runs along the alley from the middle of the
// opening (positive away from the cross lane), i runs into the lot from the alley face. Sizes are estimates.
export const salonRoom = {
  southAt: -2.54, southSlope: .161, // the cross lane face is skewed to the alley
  north: 1.9, west: .16, east: 2.69,
  door: { from: .55, to: 1.45, high: 2.1 }, // along the cross lane face, from the alley corner
  back: { door: [1.15, 1.85], a: [.2, 1.9], i: [2.85, 3.6], outer: 3.68 },
  counter: { a: -.57, chairs: [-1.05, 0, 1.05], chairI: 1.77, client: 0 },
  barber: { a: -.72, i: 1.22 }, stand: { a: -.12, i: 1.33, r: .17 },
}

const chairs = salonRoom.counter.chairs.map(z => [salonRoom.counter.a + z, salonRoom.counter.chairI, .37])
const posts = [...chairs, [salonRoom.barber.a, salonRoom.barber.i, .19], [salonRoom.stand.a, salonRoom.stand.i, salonRoom.stand.r]]
// [a0, a1, i0, i1]: the counter, the shampoo chair, the waiting chairs, the open door leaf, the trolley.
const solids = [[-2.19, 1.05, 2.33, 2.75], [.38, 1.85, 0, .66], [-2.35, -1.28, 0, .61], [-2.8, -1.76, 1.4, 1.47], [1.6, 1.9, .8, 1.3]]
// In the back room: the washing machine and the stock shelves.
const stores = [[.2, .8, 3.0, 3.6], [.85, 1.9, 3.36, 3.6]]
const hit = (list: number[][], a: number, i: number, r: number) =>
  list.some(([a0, a1, i0, i1]) => a > a0 - r && a < a1 + r && i > i0 - r && i < i1 + r)

// Can a person of radius r stand at (a, i)? The street doorway is checked by the caller, in the door face's frame.
export function onSalonFloor(a: number, i: number, r: number) {
  const { southAt, southSlope, north, west, east, back } = salonRoom
  if (a > back.door[0] + r && a < back.door[1] - r && i > 2.4 && i < 3.05) return true
  if (i > back.i[0] + r) return a > back.a[0] + r && a < back.a[1] - r && i < back.i[1] - r && !hit(stores, a, i, r)
  if (i < west + r || i > east - r || a > north - r || a < southAt - southSlope * i + .14 + r) return false
  return !hit(solids, a, i, r) && posts.every(([pa, pi, pr]) => Math.hypot(a - pa, i - pi) > pr + r)
}

export function insideSalon(x: number, z: number, r: number) {
  if(Math.hypot(x-barberSpot.x,z-barberSpot.z)<barberSpot.radius+r)return false
  return salon.enabled && !salon.closed && walkable(x - salon.x, z - salon.z, r, salon.advance)
}
