import * as T from 'three'
import { box } from '../../../engine/objects'

// A tower of stacked plastic drawers, the kind sold in Hong Kong hardware shops for clothes and small goods.
// Origin on the floor at the centre of the base, drawers facing +z. The frame is cream plastic.
const tones = ['#7fa6c9', '#d98fa3', '#e3d27a', '#8fbf9a', '#c9c3b4', '#b79ad1']

export function plasticDrawers(rows: number, tone = 0, width = .42, depth = .38) {
  const g = new T.Group(), h = .24
  const frame = '#d8d2c0', face = tones[tone % tones.length]
  for (const sx of [-1, 1]) box(g, [sx * (width / 2 - .012), (rows * h + .04) / 2, 0], [.024, rows * h + .036, depth - .004], frame)
  box(g, [0, .01, 0], [width, .02, depth], frame)
  box(g, [0, rows * h + .03, 0], [width, .02, depth], frame)
  box(g, [0, rows * h / 2 + .02, -depth / 2 + .01], [width - .06, rows * h, .02], frame)
  for (let i = 0; i < rows; i++) {
    const y = .04 + i * h + h / 2
    box(g, [0, y, depth / 2 - .015 - (i % 3 === 2 ? .035 : 0)], [width - .05, h - .025, .02], face)
    box(g, [0, y + .03, depth / 2 - .002 - (i % 3 === 2 ? .035 : 0)], [.12, .025, .012], frame)
  }
  return g
}
