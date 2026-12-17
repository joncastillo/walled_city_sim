import { northEdge, southEdge } from './map'

// Inferred inner faces of successive buildings, in metres from the lane centre.
export const skyGaps = [
  { west: -.89, east: .52, north: northEdge, south: -7.9, floors: [7, 6] },
  { west: -.68, east: 1.13, north: -7.9, south: -4.56, floors: [6, 8] },
  { west: -1.18, east: .61, north: -4.56, south: -.1, floors: [8, 7] },
  { west: -.81, east: .92, north: -.1, south: 4, floors: [6, 7] },
  { west: -1.07, east: .75, north: 4, south: southEdge, floors: [7, 6] },
]
