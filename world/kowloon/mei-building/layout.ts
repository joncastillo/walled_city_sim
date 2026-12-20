import { inner, lot, stair } from './plan'
import type { Room, Side, Window } from './rooms/module'
import { alcove } from './rooms/alcove'
import { frontHome } from './rooms/front-home'
import { landing } from './rooms/landing'
import { shopRoom } from './rooms/shop-room'
import { sideHome } from './rooms/side-home'
import { stall } from './rooms/stall'

// Where each room stands: its north-west inside corner. A room's wall on its door side has the door ('door'),
// is solid ('closed') or is left out ('none').
export type Placed = { room: Room, x: number, z: number, wall: 'door' | 'closed' | 'none', name: string }

// The homes on these floors have dug up through the ceiling: a ladder behind the stair, an attic above.
export const atticFrom = [4, 7]

// The names of the front and side homes from 1 / F up. The trades are labelled on the cutaway
// (public/references/grand-panorama-1.jpg to 5), which is not tied to addresses, so which floor has which is our
// choice. The brothel and Mei's home are the owner's. Nothing is furnished yet.
export const uses: [string, string][] = [
  ['Acupuncture clinic', 'Acupuncturist\'s home'],
  ['Brothel', 'Sewing workshop'],
  ['Dumpling maker', 'Family flat'],
  ['Neighbour\'s flat', 'Mei\'s home'],
  ['Clinic', 'Operating room'],
  ['Mahjong parlour', 'Family flat'],
  ['Bird shop', 'Family flat'],
  ['Brush workshop', 'Family flat'],
  ['Altar room', 'Old resident\'s room'],
  ['Flat with washing machine', 'Flat with bunk and kitchenette'],
]

export const street: Placed[] = [
  { room: stall, x: inner.east - stall.width, z: -1.9, wall: 'none', name: stall.name },
  { room: shopRoom, x: inner.east - shopRoom.width, z: .05, wall: 'none', name: shopRoom.name },
]

const top = stair.south + .12
export function floorPlan(floor: number): Placed[] {
  const [front, side] = uses[floor - 1]
  const attic = atticFrom.includes(floor - 1), ladder = atticFrom.includes(floor)
  return [
    { room: landing, x: inner.east - landing.width, z: top, wall: 'none', name: landing.name },
    { room: frontHome, x: inner.east - frontHome.width, z: inner.south - frontHome.depth, wall: 'door', name: front },
    { room: sideHome, x: inner.west, z: top, wall: 'door', name: side },
    { room: alcove, x: inner.west, z: inner.north, wall: attic ? 'closed' : ladder ? 'none' : 'door',
      name: attic ? (floor === 5 ? 'Mei\'s attic' : 'Attic') : side },
  ]
}

// The ladder stands against the west wall of the alcove and climbs north.
export const ladder = { west: inner.west, east: inner.west + .8, top: -3.75, bottom: -2.35 }

export const rect = ({ room, x, z }: Placed) => ({ west: x, east: x + room.width, north: z, south: z + room.depth })

// The wall on a room's door side, as [west, east, north, south]: just outside the room.
export function doorWall(placed: Placed) {
  const a = rect(placed), side = placed.room.door!.side
  if (side === 'north') return [a.west, a.east, a.north - .1, a.north]
  if (side === 'south') return [a.west, a.east, a.south, a.south + .12]
  if (side === 'east') return [a.east, a.east + .1, a.north, a.south]
  return [a.west - .1, a.west, a.north, a.south]
}

export function doorway(placed: Placed) {
  const [west, east, north, south] = doorWall(placed), { side, from, to } = placed.room.door!
  return side === 'north' || side === 'south'
    ? { west: placed.x + from, east: placed.x + to, north, south, along: 'x' as const }
    : { west, east, north: placed.z + from, south: placed.z + to, along: 'z' as const }
}

export function toiletRect({ room, x, z }: Placed) {
  const t = room.toilet!
  return { west: x + t.x, east: x + t.x + t.width, north: z + t.z, south: z + t.z + t.depth }
}

// The walls of a room's toilet cubicle as [west, east, north, south]: those not already walls of the room,
// with the doorway left out.
export function toiletWalls(placed: Placed) {
  if (!placed.room.toilet) return []
  const t = toiletRect(placed), a = rect(placed), { side, from, to } = placed.room.toilet.door, d = .07
  const sides: Record<Side, number[]> = {
    north: [t.west, t.east, t.north, t.north + d], south: [t.west, t.east, t.south - d, t.south],
    west: [t.west, t.west + d, t.north, t.south], east: [t.east - d, t.east, t.north, t.south],
  }
  return (Object.keys(sides) as Side[]).filter(s => Math.abs(t[s] - a[s]) > .01).flatMap(s => {
    const [w, e, n, so] = sides[s]
    if (s !== side) return [sides[s]]
    return s === 'north' || s === 'south'
      ? [[w, t.west + from, n, so], [t.west + to, e, n, so]]
      : [[w, e, n, t.north + from], [w, e, t.north + to, so]]
  }).filter(([w, e, n, s]) => e - w > .001 && s - n > .001)
}

// The one drain stack, outside the south wall where the two homes meet. Every toilet backs on to it.
export const stack = { x: -5, z: lot.south + .07 }

// A room's windows in the outer wall on one side, in building coordinates along that wall.
export function windowsOn(side: Side, rooms: Placed[]) {
  return rooms.flatMap(p => p.room.windows.filter(w => w.side === side).map((w: Window) => {
    const at = side === 'north' || side === 'south' ? p.x : p.z
    return { from: at + w.from, to: at + w.to, sill: w.sill, head: w.head }
  })).sort((a, b) => a.from - b.from)
}
