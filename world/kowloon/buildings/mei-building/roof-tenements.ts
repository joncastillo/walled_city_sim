import type * as T from 'three'
import { box, glow, rod, wire } from '../../../../engine/objects'
import { painted } from '../../../../materials/painted'
import { reclaimed } from '../../../../materials/reclaimed'
import { doorway, type Placed } from './layout'
import { stair } from './plan'

// Offcuts laid across the last concrete flight in lieu of the tiled stair finish.
export function plankSteps(g: T.Group, y: number, rise: number, lastHalf = false) {
  const t = stair.tread
  for (let i = lastHalf ? 8 : 0; i < 16; i++) {
    const x = i < 8 ? stair.entry - (i + .5) * t : stair.turn + (i - 7.5) * t
    const z = stair.mid + (i < 8 ? -.59 : .53), h = y + (i + 1) * rise
    box(g, [x, h + .009, z], [t - .007, .018, i < 8 ? .78 : .92], reclaimed(i))
    for (const side of [-1, 1]) rod(g, [x, h + .018, z + side * .32], [x, h + .021, z + side * .32], .009, '#4d382d', 6)
  }
}

export function roofTenements(g: T.Group, y: number, rooms: Placed[]) {
  const [landing, front, side] = rooms
  const entry = doorway(front), gate = doorway(side)
  const timber = reclaimed(2), zinc = painted('iron', '#98a99d'), rust = painted('iron', '#b88160')
  // A salvaged frame and lapped sheets over the short partition.
  const z = entry.north, start = entry.east, end = landing.x + landing.room.width
  const bay = (end - start - .09) / 3
  for (const x of [entry.west - .045, ...[0, 1, 2, 3].map(i => start + .045 + i * bay)])
    box(g, [x, y + 1.26, z - .036], [.09, 2.52, .072], timber)
  for (const h of [.19, 1.27, 2.12])
    box(g, [(start + end) / 2, y + h, z - .086], [end - start, .078, .028], reclaimed(1))
  for (let i = 0; i < 3; i++) {
    const x = start + .09 + bay * i
    const sheet = i === 1 ? rust : zinc
    box(g, [x + (bay - .09) / 2, y + 1.25, z - .006], [bay - .09, 2.5, .012], sheet)
    for (let j = 0; j < 7; j++) box(g, [x + (j + .5) * (bay - .09) / 7, y + 1.25, z - .021], [.019, 2.5, .018], sheet)
  }
  box(g, [(entry.east + entry.west) / 2, y + 2.11, z - .034], [.86, .12, .068], timber)
  for (const at of [gate.north - .04, gate.south + .04])
    box(g, [gate.east + .035, y + 1.26, at], [.07, 2.52, .08], timber)
  // Exposed stretcher bond left unfinished at the stair exit.
  const brick = ['#c88261','#bb7658','#a56649'].map(c => painted('barecement', c, .51))
  const left = landing.x, right = -2.65
  for (let row = 0; row < 24; row++) {
    for (let j = 0; j < 10; j++) {
      const x = left + (j - .5 * (row % 2)) * .256
      const a = Math.max(x, left), b = Math.min(x + .246, right)
      if (b <= a || row > 18 + j % 5 && j > 4) continue
      box(g, [(a + b) / 2, y + row * .105 + .049, landing.z + .009], [b - a, .097, .018], brick[(j * 7 + row * 5) % 3])
    }
  }
  // Shoring under the roof slab, a bare light on a sagging supply.
  for (const x of [-4.84, -3.28, -1.71])
    box(g, [x, y + 2.45, landing.z + landing.room.depth / 2], [.102, .14, landing.room.depth], timber)
  wire(g, [[-4.84, y + 2.39, -1.6], [-4.21, y + 2.21, -1.48], [-3.28, y + 2.39, -1.59], [-2.55, y + 2.26, -1.4], [-1.71, y + 2.39, -1.58]], .012)
  rod(g, [-3.28, y + 2.39, -1.59], [-3.28, y + 2.22, -1.59], .012, '#2f261f')
  rod(g, [-3.28, y + 2.22, -1.59], [-3.28, y + 2.15, -1.59], .034, '#594237')
  rod(g, [-3.28, y + 2.15, -1.59], [-3.28, y + 2.07, -1.59], .043, glow('#ffdfac', 2))
}
