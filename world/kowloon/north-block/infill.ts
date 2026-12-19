import { random } from '../../../engine/objects'
import type { Plan } from './plan'

// Plots around the twelve traced lots (Q12), so the block stands in the walled city's solid mass of towers and not in a
// field (panorama, blue0). They are inferred, not traced, and nothing on them can be entered. build.ts dresses them with
// the same concrete, windows, cages, extensions and pipes as the traced lots. Rects are [x0, x1, z0, z1] in metres;
// alley B ends at z 48.
const rects: [number, number, number, number][] = [
  [-70, -29.5, 1.3, 13], [12, 70, 1.3, 13],
  [-70, -30, 13.6, 48], [30.5, 70, 13.6, 48], [-70, 70, 50, 62],
]

export function infill(): { id: number, poly: Plan[], filler: true }[] {
  const r = random(1947), plots: { id: number, poly: Plan[], filler: true }[] = []
  for (const [a, b, c, d] of rects) {
    for (let x = a; x < b - 1;) {
      const next = Math.min(b, x + 5 + r() * 6), end = b - next < 3 ? b : next
      // Uneven building lines, set back by up to half a metre.
      const z = c + r() * .5
      plots.push({ id: 100 + plots.length, poly: [[x, z], [end, z], [end, d], [x, d]], filler: true })
      x = end
    }
  }
  return plots
}
