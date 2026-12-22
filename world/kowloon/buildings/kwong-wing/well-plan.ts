import trace from '../../survey/trace.json'
import { register, southEdge } from './footprint'

// The resident plan shows a tortuous passage, not the exact extent of the shaft.
// Register its street arm in the same frame as lot 3-1. Keep the inferred gate
// and stair door, fitting a rectangular shaft inside the taper between them.
const [, n, s, bend] = trace.lots.find(l => l.id === 'light-well')!.at.map(register)
const west = -5.2, east = -2.65
const edge = (x: number) => s.z + (bend.z - s.z) * (x - s.x) / (bend.x - s.x)
export const well = { west, east, north: southEdge(east), south: edge(west), height: 30 }
export const wellDoor = { from: -3.3, to: -2.66, head: 2.05 }
export const wellEntry = {
  west: east, east: (n.x + s.x) / 2,
  north: n.z, south: s.z, jamb: .085, head: 2.474, lintel: .09,
}
export const wellView = { x: (wellDoor.from + wellDoor.to) / 2, z: (well.north + well.south) / 2 }

export function inWellEntry(x: number, z: number, r: number) {
  const e = wellEntry
  if (x < e.west - r - .04 || x > e.east + r + .05) return false
  // Leave clearance on the turn from the wider mouth into the shaft.
  const end = x < e.west + r ? well.south - .02 : e.south - e.jamb
  return z > e.north + e.jamb + r && z < end - r
}
