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
// height, what to draw instead, optional resident id]. The building keeps Mei out of the blocks; the game draws the kinds.
export type Item = [string, number, number, 'n' | 's' | 'w' | 'e', number, number, number?, string?, string?]

// The same pose can belong to several people in one room. Keep the
// resident on the item through a move, rotation or change of floor.
export function resident(id: string, ...item: Item): Item {
  item[8] = id
  return item
}
// 'walls' and 'doors' are a business's own partitions, as in a Room.
export type Fitting = { name: string, items: Item[], walls?: number[][], doors?: number[][] }

// Shared code a room may use for pictures painted in code.
export { paintedMaps } from '../../../../../../engine/lazy-maps'
export { clamp, fbm, hash, mix, smooth } from '../../../../../materials/lattice-noise'
export { random } from '../../../../../../engine/objects'
export { canvasMap } from '../../../../../materials/canvas-map'

export const doorHead = 2.05
export const wallThickness = .1
