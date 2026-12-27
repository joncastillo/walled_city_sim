import { inner, stair, toilets } from './plan'
import type { Fitting, Item, Room, Side, Window } from './rooms/module'
import { acupunctureClinic } from './rooms/acupuncture-clinic'
import { acupuncturistsHome } from './rooms/acupuncturists-home'
import { brothel } from './rooms/brothel'
import { sewingWorkshop } from './rooms/sewing-workshop'
import { neighboursFlat } from './rooms/neighbours-flat'
import { meisHome } from './rooms/meis-home'
import { clinic } from './rooms/clinic'
import { operatingRoom } from './rooms/operating-room'
import { dumplingMaker } from './rooms/dumpling-maker'
import { altarRoom } from './rooms/altar-room'
import { oldResidentsRoom } from './rooms/old-residents-room'
import { brushWorkshop } from './rooms/brush-workshop'
import { washingFlat } from './rooms/washing-flat'
import { bunkFlat } from './rooms/bunk-flat'
import { attic, meisAttic } from './rooms/attic'
import { familyHome } from './rooms/family-home'
import { alcove } from './rooms/alcove'
import { frontHome } from './rooms/front-home'
import { landing } from './rooms/landing'
import { salon } from './rooms/salon'
import { sideHome } from './rooms/side-home'
import { wholeFloor } from './rooms/whole-floor'

// Where each room stands: its north-west inside corner. A room's wall on its door side has the door ('door'),
// is solid ('closed') or is left out ('none').
// blocks are floor rects in room coordinates that walking goes round, as [west, east, north, south].
export type Placed = { room: Room, x: number, z: number, wall: 'door' | 'closed' | 'none', name: string, shut?: boolean, blocks?: [number, number, number, number][] }

// The rooms are fitted: walls, furniture, ladders and attics. Add &plain to the address for the bare building.
export const fitted = { rooms: typeof location === 'undefined' || !new URLSearchParams(location.search).has('plain') }

// The homes on these floors have dug up through the ceiling: a ladder behind the stair, an attic above.
export const atticFrom = [4, 7]

// What is on each floor from 1 / F up: the names of the front and side homes, or one name for a business that
// takes the whole floor. The trades are labelled on the cutaway (public/references/grand-panorama-1.jpg to 5),
// which is not tied to addresses, so which floor has which is our choice. The brothel and Mei's home are the
// owner's, and so is giving the brothel and the workshops whole floors.
export const uses: (string | [string, string])[] = [
  ['Acupuncture clinic', 'Acupuncturist\'s home'],
  'Brothel',
  'Sewing workshop',
  ['Neighbour\'s flat', 'Mei\'s home'],
  'Family home',
  'Dumpling maker',
  ['Clinic', 'Operating room'],
  ['Altar room', 'Old resident\'s room'],
  'Brush workshop',
  ['Flat with washing machine', 'Flat with bunk and kitchenette'],
]

// What each home or business puts in its room.
const fittings: Record<string, Fitting> = Object.fromEntries([acupunctureClinic, acupuncturistsHome, brothel, sewingWorkshop, neighboursFlat, meisHome, clinic, operatingRoom, dumplingMaker, altarRoom, oldResidentsRoom, brushWorkshop, washingFlat, bunkFlat, attic, meisAttic, familyHome].map(f => [f.name, f]))

// Everything on a floor, placed in the building.
export function furniture(floor: number): Item[] {
  // The corner behind the stair shares its home's name; it is furnished only as an attic.
  return floorPlan(floor).flatMap(p => (fittings[p.room !== alcove ? p.name : p.wall === 'closed' ? p.name : '']?.items ?? [])
    .map(([kind, x, z, ...rest]): Item => [kind, p.x + x, p.z + z, ...rest]))
}

// Every unit has its own electric meter: the two shops at street level, then each home or business above.
export const units = ['G1', 'G2', ...uses.flatMap((use, i) => typeof use === 'string' ? [`${i + 1}`] : [`${i + 1}A`, `${i + 1}B`])]

export const street: Placed[] = [
  { room: salon, x: inner.east - salon.width, z: stair.south + .12, wall: 'none', name: salon.name },
]

const top = stair.south + .12
// Most neighbours keep their doors closed. Mei's home, the acupuncturist's and the flat with the washing machine
// stand open, and so does the old resident on 8 / F.
export const shutHomes = ['Neighbour\'s flat', 'Flat with bunk and kitchenette']

const acupuncturist = 'Acupuncturist\'s home'

// The bench, drum and paper burner of the 8/F altar room, drawn by altar-room-finish.ts, in room coordinates.
const altarBlocks: Placed['blocks'] = [[0, .3, .93, 1.95], [2.98, 3.35, 2.55, 2.95], [2.98, 3.35, 3.08, 3.45]]

export function floorPlan(floor: number): Placed[] {
  const use = uses[floor - 1], whole = typeof use === 'string'
  const [front, side] = whole ? [use, use] : use
  const attic = atticFrom.includes(floor - 1), ladder = atticFrom.includes(floor)
  const corner: Placed = { room: alcove, x: inner.west, z: inner.north, wall: attic ? 'closed' : ladder ? 'none' : 'door',
    name: attic ? (floor === 5 ? 'Mei\'s attic' : 'Attic') : side }
  if (whole) {
    const { walls, doors } = fittings[use]
    return [{ room: { ...wholeFloor, walls, doors }, x: inner.west, z: top, wall: 'none', name: use }, { ...corner, blocks: cornerGoods(floor) }]
  }
  if (floor === 10) {
    // The two tenants divided up the old roof, leaving a narrow passage to the stair.
    const passage: Room = { ...landing, depth: 1.12, windows: [
      { side: 'east', from: .15, to: .86, sill: 1.28, head: 1.98 },
    ] }
    const frontRoom: Room = { ...frontHome, depth: inner.south - top - passage.depth - .1,
      door: { side: 'north', from: .28, to: 1.14 },
      // A short screen separates the bed from the entrance.
      walls: [[1.27, 1.34, 0, 1.02]],
      windows: [
        { side: 'east', from: 1.38, to: 2.04, sill: 1.45, head: 2.08 },
        { side: 'south', from: 1.43, to: 2.95, sill: 1.68, head: 2.23 },
      ] }
    const backRoom: Room = { ...sideHome, door: { side: 'east', from: .13, to: .98 },
      windows: [{ side: 'south', from: .38, to: 1.54, sill: 1.78, head: 2.15 }] }
    return [
      // The shoe rack, the water drum and the carton by the stair door stand along the stair wall (tenth-landing.ts).
      { room: passage, x: inner.east - passage.width, z: top, wall: 'none', name: landing.name,
        blocks: [[0, .9, 0, .21], [1.35, 1.66, 0, .32], [1.91, 2.21, 0, .23]] },
      { room: frontRoom, x: inner.east - frontRoom.width, z: top + passage.depth + .1, wall: 'door', name: front, shut: shutHomes.includes(front) },
      { room: backRoom, x: inner.west, z: top, wall: 'door', name: side, shut: shutHomes.includes(side) },
      { ...corner, blocks: cornerGoods(floor) },
    ]
  }
  return [
    { room: landing, x: inner.east - landing.width, z: top, wall: 'none', name: landing.name },
    { room: frontHome, x: inner.east - frontHome.width, z: inner.south - frontHome.depth, wall: 'door', name: front, shut: shutHomes.includes(front) },
    { room: sideHome, x: inner.west, z: top, wall: 'door', name: side, shut: shutHomes.includes(side),
      blocks: side === acupuncturist ? homeBlocks : side === 'Old resident\'s room' ? oldDoorBlocks : undefined },
    side === acupuncturist ? { ...corner, blocks: cornerBlocks } : { ...corner, blocks: cornerGoods(floor) },
  ]
}

// The open door leaves of the acupuncturist's home, and the stock standing in its corner (see the Blender scripts
// acu-openings.py and acu-stock.py).
const homeBlocks: Placed['blocks'] = [[2.43, 3.3, 1.12, 1.2]]
// The old resident's door leaf, standing open into the room (eighth-home.ts).
const oldDoorBlocks: Placed['blocks'] = [[2.5, 3.3, .37, .41]]
const cornerBlocks: Placed['blocks'] = [
  [0, .34, 0, 1.75], [0, 1.62, 0, .52], [1.62, 2.28, 0, 1.45], [.34, .68, .74, 1.52], [.69, .75, 1.19, 2],
]

// Where the goods stand in the corner rooms furnished by corners.ts, as [west, east, north, south] in room
// coordinates: Mei walks round them. On 9 / F the way through to the next building stays clear.
function cornerGoods(floor: number): [number, number, number, number][] | undefined {
  if (![2, 3, 6, 9, 10].includes(floor)) return
  if (floor === 10) return [[1.72, 2.28, 0, 1.88], [0, .52, 0, 1.75], [.8, 1.42, 0, .34]]
  return floor === 9 ? [[1.82, 2.28, 0, 2], [0, .34, 1.15, 2], [1.1, 1.82, 0, .24]] : [[1.72, 2.28, 0, 1.88], [0, .52, 0, 1.75]]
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

// A room's windows in the outer wall on one side, in building coordinates along that wall.
export function windowsOn(side: Side, rooms: Placed[]) {
  return rooms.flatMap(p => p.room.windows.filter(w => w.side === side).map((w: Window) => {
    const at = side === 'north' || side === 'south' ? p.x : p.z
    return { from: at + w.from, to: at + w.to, sill: w.sill, head: w.head }
  })).sort((a, b) => a.from - b.from)
}
