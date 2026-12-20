import { inner, stair } from './plan'
import type { Room, Side, Window } from './rooms/module'
import { backRoom } from './rooms/back-room'
import { corridor } from './rooms/corridor'
import { frontRoom } from './rooms/front-room'
import { shopRoom } from './rooms/shop-room'
import { smallRoom } from './rooms/small-room'
import { stall } from './rooms/stall'

// Where each room stands: its north-west inside corner.
export type Placed = { room: Room, x: number, z: number }

export const street: Placed[] = [
  { room: stall, x: inner.east - stall.width, z: -1.9 },
  { room: shopRoom, x: inner.east - shopRoom.width, z: .05 },
]

// The same on every upper floor for now.
const rooms = stair.south + .12, south = inner.south - frontRoom.depth
export const upper: Placed[] = [
  { room: corridor, x: inner.west, z: rooms },
  { room: frontRoom, x: inner.east - frontRoom.width, z: south },
  { room: backRoom, x: inner.west, z: south },
  { room: smallRoom, x: inner.west, z: inner.north },
]

// What each upper room is: [front room, back room, small room] from 1 / F up. The trades are labelled on the
// cutaway (public/references/grand-panorama-1.jpg to 5), which is not tied to addresses, so which floor has which
// is our choice. The brothel and Mei's home are the owner's. None of it is furnished yet.
export const uses: [string, string, string][] = [
  ['Acupuncture clinic', 'Acupuncturist\'s home', 'Common toilet'],
  ['Brothel', 'Sewing workshop', 'Sewing toilet'],
  ['Dumpling maker', 'Family flat', 'Common toilet'],
  ['Mei\'s living room', 'Mei\'s bedroom and kitchen', 'Mei\'s toilet'],
  ['Clinic', 'Operating room', 'Common toilet'],
  ['Mahjong parlour', 'Family flat', 'Common toilet'],
  ['Bird shop', 'Family flat', 'Store room'],
  ['Brush workshop', 'Family flat', 'Common toilet'],
  ['Altar room', 'Old resident\'s room', 'Common toilet'],
  ['Flat: dining, television and washing machine', 'Flat: bunk bed and kitchenette', 'Toilet and bath'],
]

export function nameOf(placed: Placed, floor: number) {
  const at = upper.indexOf(placed) - 1
  return at < 0 ? placed.room.name : uses[floor - 1][[0, 1, 2][at]]
}

export const rect = ({ room, x, z }: Placed) => ({ west: x, east: x + room.width, north: z, south: z + room.depth })

// The wall that carries a door, as [west, east, north, south]: just outside the room on that side.
export function doorWall(placed: Placed) {
  const a = rect(placed), side = placed.room.door!.side
  // The wall runs across to the stair or to the next room.
  if (side === 'north') return [a.west, a.east, a.north - .1, a.north]
  if (side === 'south') return [a.west, a.east, a.south, a.south + .12]
  throw Error('Doors on the east and west walls are not used yet')
}

export function doorway(placed: Placed) {
  const [, , north, south] = doorWall(placed), { from, to } = placed.room.door!
  return { west: placed.x + from, east: placed.x + to, north, south }
}

// A room's windows in the outer wall on one side, in building coordinates along that wall.
export function windowsOn(side: Side, rooms: Placed[]) {
  return rooms.flatMap(p => p.room.windows.filter(w => w.side === side).map((w: Window) => {
    const at = side === 'north' || side === 'south' ? p.x : p.z
    return { from: at + w.from, to: at + w.to, sill: w.sill, head: w.head }
  })).sort((a, b) => a.from - b.from)
}
