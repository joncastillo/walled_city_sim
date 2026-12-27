import type * as T from 'three'
import { random } from '../../../../engine/objects'
import { face, type Point, type Side } from './face'
import { glaze, mortar } from './finishes'

// Glazed wall tiles with rounded arrises over a grout bed, some slipped out or broken.
export function tiles(wall: T.Mesh, side: Side, u: [number, number], v: [number, number], seed: number,
  size = .15, lost = .05) {
  const f = face(wall, side), r = random(seed)
  const points: number[] = [], shades: number[] = [], bed: number[] = []
  const columns = Math.max(1, Math.round((u[1] - u[0]) / size)), rows = Math.max(1, Math.round((v[1] - v[0]) / size))
  const w = (u[1] - u[0]) / columns, h = (v[1] - v[0]) / rows, gap = .0035, bevel = .006, out = .009
  bed.push(u[0], v[0], .002, u[1], v[0], .002, u[1], v[1], .002, u[0], v[0], .002, u[1], v[1], .002, u[0], v[1], .002)
  for (let i = 0; i < columns; i++) for (let j = 0; j < rows; j++) {
    const gone = r() < lost, snapped = !gone && r() < lost * 1.6, tone = .68 + r() * .42 - (r() < .08 ? .25 : 0)
    if (gone) continue
    const a = u[0] + i * w + gap / 2, b = a + w - gap, c = v[0] + j * h + gap / 2, d = c + h - gap
    const tilt = (r() - .5) * .0025
    // A snapped tile has lost a corner along a slant.
    const cut = snapped ? .3 + r() * .4 : 0
    const rim: Point[] = [[a, c, .0025], [b, c, .0025], [b, d - (d - c) * cut, .0025], [b - (b - a) * cut, d, .0025], [a, d, .0025]]
    const crown = rim.map(([x, y]): Point => [x + (x < (a + b) / 2 ? bevel : -bevel), y + (y < (c + d) / 2 ? bevel : -bevel), out + tilt])
    const centre: Point = [(a + b) / 2, (c + d) / 2, out + .001]
    for (let k = 0; k < 5; k++) {
      const next = (k + 1) % 5
      points.push(...rim[k], ...rim[next], ...crown[next], ...rim[k], ...crown[next], ...crown[k], ...crown[k], ...crown[next], ...centre)
      for (let s = 0; s < 6; s++) shades.push(tone * .8)
      shades.push(tone, tone, tone)
    }
  }
  f.add(bed, mortar(), undefined, [.45, .45, .45, .45, .45, .45])
  f.add(points, glaze(), undefined, shades)
}
