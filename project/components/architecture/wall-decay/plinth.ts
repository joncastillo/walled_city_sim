import type * as T from 'three'
import { random } from '../../../../engine/objects'
import { face, type Side } from './face'
import { mortar } from './finishes'

// A cement damp course along the foot of a wall, its top edge broken. from, to and height in metres;
// foot is the floor measured from the middle of the face.
export function plinth(wall: T.Mesh, side: Side, from: number, to: number, foot: number, height: number, seed: number, tint?: string) {
  const f = face(wall, side), r = random(seed), points: number[] = [], shades: number[] = []
  const n = Math.max(2, Math.round((to - from) / .07)), out = .014
  let top = height
  const tops = Array.from({ length: n + 1 }, () => {
    top = Math.max(height * .72, Math.min(height * 1.12, top + (r() - .5) * height * .2))
    return r() < .07 ? top * .6 : top
  })
  for (let i = 0; i < n; i++) {
    const a = from + (to - from) * i / n, b = from + (to - from) * (i + 1) / n
    const low = foot, ya = foot + tops[i], yb = foot + tops[i + 1]
    points.push(a, low, out, b, low, out, b, yb, out, a, low, out, b, yb, out, a, ya, out)
    shades.push(.5, .5, .9, .5, .9, .9)
    points.push(a, ya, out, b, yb, out, b, yb + .006, 0, a, ya, out, b, yb + .006, 0, a, ya + .006, 0)
    shades.push(1.25, 1.25, 1.25, 1.25, 1.25, 1.25)
  }
  f.add(points, mortar(tint), undefined, shades)
}
