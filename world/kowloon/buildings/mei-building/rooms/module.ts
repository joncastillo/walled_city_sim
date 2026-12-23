// What every room declares. Positions are local: x east and z south from the room's north-west inside corner.
export type Side = 'north' | 'south' | 'east' | 'west'
export type Opening = { side: Side, from: number, to: number }
export type Window = Opening & { sill: number, head: number }
export type Room = {
  name: string
  width: number
  depth: number
  door?: Opening
  // A whole side left open to the street.
  open?: Side
  windows: Window[]
  // The room's own walls and counters as [west, east, north, south]. 'walls' are drawn to the ceiling; 'doors' get a
  // lintel above; 'blocks' and 'posts' (x, z, radius) are furniture that only stops Mei walking.
  walls?: number[][]
  doors?: number[][]
  blocks?: number[][]
  posts?: number[][]
}

// What a business or home puts in its room: [kind, x, z, the wall it has its back to, block width, block depth,
// height, what to draw instead]. The building keeps Mei out of the blocks; the game draws the kinds.
export type Item = [string, number, number, 'n' | 's' | 'w' | 'e', number, number, number?, string?]
// 'walls' and 'doors' are a business's own partitions, as in a Room.
// 'corner' furnishes the home's room behind the stair, placed from that room's own north-west corner.
export type Fitting = { name: string, items: Item[], corner?: Item[], walls?: number[][], doors?: number[][] }

// Shared code a room may use for pictures painted in code.
export { paintedMaps } from '../../../../../engine/lazy-maps'

export const doorHead = 2.05
export const wallThickness = .1
