import * as T from 'three'
import { random } from '../../../../engine/objects'

// A cement skirting trowelled on by hand, its top edge broken away in places. It runs along x,
// centred on the origin, and stands proud of z = 0 toward +z.
export function skirting(length: number, material: T.Material, seed = 1, height = .28) {
  const r = random(seed * 613 + 5), half = length / 2
  const top: T.Vector2[] = []
  for (let x = -half; x < half; x += .045 + r() * .05)
    top.push(new T.Vector2(x, height + .035 * Math.sin(x * 3 + seed) + (r() > .93 ? -.06 : 0) + .014 * r()))
  const shape = new T.Shape([new T.Vector2(-half, 0), ...top, new T.Vector2(half, height + .02), new T.Vector2(half, 0)])
  return new T.Mesh(new T.ExtrudeGeometry(shape, { depth: .016, bevelEnabled: true, bevelThickness: .005, bevelSize: .006,
    bevelOffset: -.006, bevelSegments: 2 }), material)
}
