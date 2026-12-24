// Mei's loft over the corner behind her stair, in room metres: x east from the west wall, z south from the window wall.
// Its walls, floor and ceiling are painted by mei-finish.ts, after study-6; this folder adds what is on them.
import { floorY, inner, stair } from '../plan'

export const atticFloor = floorY(5)
export const west = inner.west, north = inner.north
export const wide = stair.west - .12 - inner.west, deep = stair.south - inner.north

// Each wall as seen from inside the loft, left end to right end.
export const walls = {
  north: { from: [0, 0], to: [wide, 0] }, south: { from: [wide, deep], to: [0, deep] },
  west: { from: [0, deep], to: [0, 0] }, east: { from: [wide, 0], to: [wide, deep] },
} satisfies Record<string, { from: [number, number], to: [number, number] }>
