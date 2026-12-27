import { random } from '../../../../engine/objects'
import type { Plan } from './plan'

// Plots around the twelve traced lots (Q12), so the block stands in the walled city's solid mass of towers and not in a
// field (panorama, blue0). They are inferred, not traced, and nothing on them can be entered. build.ts dresses them with
// the same concrete, windows, cages, extensions and pipes as the traced lots. Rects are [x0, x1, z0, z1] in metres;
// alley B ends at z 48.
const rects: [number, number, number, number][] = [
  [-70, -29.5, 1.3, 13], [12, 70, 1.3, 13],
  [-70, -30, 13.6, 48], [30.5, 70, 13.6, 48], [-70, 70, 50, 62],
]

// Where the plan's lot lines meet the road, read along the frontage 2.5 to 7 m inside the building line (2026-12-24,
// docs-project/research/tung-tau-tsuen-road.md). Gaps are the alley mouths the plan marks with blue arrows.
export const frontMouths = [-43.5, 40.5, 60]
const frontRow: [number, number][][] = [
  [[-70, -66], [-66, -61], [-61, -55], [-55, -50], [-50, -44.25], [-42.75, -32.5], [-32.5, -29.5]],
  [[12, 16.5], [16.5, 22], [22, 27.3], [27.3, 31], [31, 39.75], [41.25, 46], [46, 53], [53, 59.25], [60.75, 66], [66, 70]],
]

export function infill(): { id: number, poly: Plan[], filler: true }[] {
  const r = random(1947), plots: { id: number, poly: Plan[], filler: true }[] = []
  for (const [k, [a, b, c, d]] of rects.entries()) {
    const spans: [number, number][] = [], fronts: number[] = []
    for (let x = a; x < b - 1;) {
      const next = Math.min(b, x + 5 + r() * 6), end = b - next < 3 ? b : next
      // Uneven building lines, set back by up to half a metre.
      fronts.push(c + r() * .5)
      spans.push([x, end])
      x = end
    }
    // The two rows on the road take their widths and alley gaps from the plan; the rest keep their drawn widths.
    for (const [i, [x, end]] of (frontRow[k] ?? spans).entries()) {
      const z = fronts[i % fronts.length]
      plots.push({ id: 100 + plots.length, poly: [[x, z], [end, z], [end, d], [x, d]], filler: true })
    }
  }
  return plots
}
