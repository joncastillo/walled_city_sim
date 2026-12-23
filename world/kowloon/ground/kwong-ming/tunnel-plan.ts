// The covered stretches of the lane, where rooms have been built across it. Metres. Positions and heights are
// design choices read by eye from period footage (scene tasks yt-tunnels-*-20261224), not survey evidence.
import { skyGaps } from './sky-gaps'

// `clear` is the lowest beam, `top` the roof of the room. Stretch B stands over the raised paving (grade.ts, up to
// .32 m), so its heights are that much greater. Every roof stops below the first upper windows (4.16 to 4.3 m).
export const covers = [
  { name: 'A', north: -15.5, south: -11.5, clear: 2.36, top: 4.23 },
  { name: 'B', north: -8.8, south: -7.4, clear: 2.92, top: 4.11 },
  { name: 'C', north: 4.6, south: 6, clear: 2.62, top: 4.13 },
]

// Between the outer walls on each side. The sides of each room are inside the neighbouring buildings.
export const coverSides = { west: -1.69, east: 1.553 }

export function coverAt(x: number, z: number) {
  if (x < coverSides.west || x > coverSides.east) return Infinity
  return covers.find(c => z >= c.north && z <= c.south)?.clear ?? Infinity
}

// From 0 in the open to 1 well under a room, easing over a metre at each mouth.
export function underCover(x: number, z: number) {
  if (Math.abs(x) > 1.6) return 0
  return Math.max(...covers.map(c => Math.min(1, Math.max(0, Math.min(z - c.north, c.south - z) + .5))))
}

// The gaps between the shop canopies that still see the sky.
export const openGaps = () => covers.reduce((gaps, c) => gaps.flatMap(gap => {
  if (c.south <= gap.north || c.north >= gap.south) return [gap]
  return [{ ...gap, south: c.north }, { ...gap, north: c.south }].filter(part => part.south - part.north > .2)
}), skyGaps)
