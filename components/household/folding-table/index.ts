import * as T from 'three'
import { box, rod, paint } from '../../../engine/objects'

// A small round folding table on crossed steel legs, with bowls, chopsticks and a teapot.
export function foldingTable(color = '#8a3524', laid = true) {
  const g = new T.Group(), steel = '#9a9a92', top = .68
  rod(g, [0, top - .018, 0], [0, top, 0], .31, color, 32)
  rod(g, [0, top - .03, 0], [0, top - .018, 0], .315, steel, 32)
  // The pivot block under the top, and rubber feet, as the drawing's crossed legs show.
  rod(g, [0, top - .09, 0], [0, top - .03, 0], .045, '#4a4a40', 10)
  for (const x of [-.21, .21]) for (const z of [-.15, .15]) rod(g, [x, 0, z], [x * .97, .03, z], .019, '#222220', 8)
  for (const z of [-.15, .15]) {
    rod(g, [-.21, 0, z], [.19, top - .04, z], .012, steel, 8)
    rod(g, [.21, 0, z], [-.19, top - .04, z], .012, steel, 8)
  }
  for (const [x, y] of [[-.21, .012], [.21, .012], [0, .29]]) rod(g, [x, y, -.15], [x, y, .15], .009, steel, 6)
  if (!laid) return g
  for (const [x, z] of [[-.15, .08], [.13, .13], [.09, -.15]]) {
    const bowl = new T.Mesh(new T.LatheGeometry([[0, 0], [.03, 0], [.055, .03], [.062, .052], [.055, .05], [.028, .012], [0, .012]].map(([r, y]) => new T.Vector2(r, y)), 18), paint('#d5d8cc'))
    bowl.position.set(x, top, z)
    g.add(bowl)
    for (const d of [0, .012]) rod(g, [x + .075 + d, top + .004, z - .09], [x + .06 + d, top + .004, z + .09], .003, '#8a5a30', 5)
  }
  rod(g, [-.07, top, -.08], [-.07, top + .085, -.08], .055, '#7d8a86', 16)
  rod(g, [-.07, top + .085, -.08], [-.07, top + .11, -.08], .02, '#4a4a40', 10)
  rod(g, [-.02, top + .04, -.08], [.035, top + .08, -.08], .009, '#7d8a86', 6)
  box(g, [-.135, top + .05, -.08], [.02, .05, .012], '#4a4a40')
  return g
}
