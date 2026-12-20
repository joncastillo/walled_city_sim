import { inner, stair, toilets } from './plan'
import type { Room, Side, Window } from './rooms/module'
import { alcove } from './rooms/alcove'
import { frontHome } from './rooms/front-home'
import { landing } from './rooms/landing'
import { shopRoom } from './rooms/shop-room'
import { sideHome } from './rooms/side-home'
import { stall } from './rooms/stall'
import { wholeFloor } from './rooms/whole-floor'

// Where each room stands: its north-west inside corner. A room's wall on its door side has the door ('door'),
// is solid ('closed') or is left out ('none').
export type Placed = { room: Room, x: number, z: number, wall: 'door' | 'closed' | 'none', name: string }

// The building shows plain: no room walls, ladders or attics. Add &rooms to the address to fit the rooms.
export const fitted = { rooms: typeof location !== 'undefined' && new URLSearchParams(location.search).has('rooms') }

// The homes on these floors have dug up through the ceiling: a ladder behind the stair, an attic above.
export const atticFrom = [4, 7]

// What is on each floor from 1 / F up: the names of the front and side homes, or one name for a business that
// takes the whole floor. The trades are labelled on the cutaway (public/references/grand-panorama-1.jpg to 5),
// which is not tied to addresses, so which floor has which is our choice. The brothel and Mei's home are the
// owner's, and so is giving the brothel and the workshops whole floors. Nothing is furnished yet.
export const uses: (string | [string, string])[] = [
  ['Acupuncture clinic', 'Acupuncturist\'s home'],
  'Brothel',
  'Sewing workshop',
  ['Neighbour\'s flat', 'Mei\'s home'],
  ['Clinic', 'Operating room'],
  'Dumpling maker',
  ['Mahjong parlour', 'Family flat'],
  ['Altar room', 'Old resident\'s room'],
  'Brush workshop',
  ['Flat with washing machine', 'Flat with bunk and kitchenette'],
]

// Every unit has its own electric meter: the two shops at street level, then each home or business above.
export const units = ['G1', 'G2', ...uses.flatMap((use, i) => typeof use === 'string' ? [`${i + 1}`] : [`${i + 1}A`, `${i + 1}B`])]

export const street: Placed[] = [
  { room: stall, x: inner.east - stall.width, z: -1.9, wall: 'none', name: stall.name },
  { room: shopRoom, x: inner.east - shopRoom.width, z: .05, wall: 'none', name: shopRoom.name },
]

const top = stair.south + .12
export function floorPlan(floor: number): Placed[] {
  const use = uses[floor - 1], whole = typeof use === 'string'
  const [front, side] = whole ? [use, use] : use
  const attic = atticFrom.includes(floor - 1), ladder = atticFrom.includes(floor)
  const corner: Placed = { room: alcove, x: inner.west, z: inner.north, wall: attic ? 'closed' : ladder ? 'none' : 'door',
    name: attic ? (floor === 5 ? 'Mei\'s attic' : 'Attic') : side }
  if (whole) return [{ room: wholeFloor, x: inner.west, z: top, wall: 'none', name: use }, corner]
  return [
    { room: landing, x: inner.east - landing.width, z: top, wall: 'none', name: landing.name },
    { room: frontHome, x: inner.east - frontHome.width, z: inner.south - frontHome.depth, wall: 'door', name: front },
    { room: sideHome, x: inner.west, z: top, wall: 'door', name: side },
    corner,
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

// A toilet's walls as [west, east, north, south]: both sides, and the front either side of its door.
export function toiletWalls(fittings = toilets) {
  return fittings.flatMap(({ west, east, north, south, door }) => [
    [west, west + .07, north, south], [east - .07, east, north, south],
    [west + .07, door.from, north, north + .07], [door.to, east - .07, north, north + .07],
  ])
}

// A room's windows in the outer wall on one side, in building coordinates along that wall.
export function windowsOn(side: Side, rooms: Placed[]) {
  return rooms.flatMap(p => p.room.windows.filter(w => w.side === side).map((w: Window) => {
    const at = side === 'north' || side === 'south' ? p.x : p.z
    return { from: at + w.from, to: at + w.to, sill: w.sill, head: w.head }
  })).sort((a, b) => a.from - b.from)
}
