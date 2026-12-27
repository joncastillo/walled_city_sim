import * as T from 'three'
import { random, wire } from '../../../../engine/objects'

// A domed cover of split cane, tan ribs with whitened ones between, as set over food or goods at a shop door and seen
// on a low box at the right edge of public/references/study-5.jpg. The weave is inferred. Metres, rim on y 0.
export function foodCover(radius = .2, high = .17, seed = 4) {
  const g = new T.Group(), r = random(seed)
  const canes = ['#a98a57', '#8f7044', '#b89c69'].map(color => new T.MeshStandardMaterial({ color, roughness: .72 }))
  const whites = ['#d4ccb6', '#bfb59c'].map(color => new T.MeshStandardMaterial({ color, roughness: .8 }))
  const dark = new T.MeshStandardMaterial({ color: '#4e3b22', roughness: .9, side: T.DoubleSide })
  // A point on the dome, a round the axis and t from the rim (0) to the crown (1).
  const at = (a: number, t: number, out = 0): [number, number, number] => {
    const lift = t * Math.PI / 2
    return [Math.cos(a) * (radius + out) * Math.cos(lift), (high + out) * Math.sin(lift), Math.sin(a) * (radius + out) * Math.cos(lift)]
  }
  // The close weave under the ribs, a shade inside them.
  g.add(new T.Mesh(new T.SphereGeometry(radius - .007, 32, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, (high - .006) / (radius - .007), 1), dark))
  const ribs = 36
  for (let i = 0; i < ribs; i++) {
    const a = i / ribs * Math.PI * 2 + (r() - .5) * .03
    const tone = i % 3 === 0 ? whites[i % 2] : canes[Math.floor(r() * 3)]
    wire(g, [0, .2, .4, .6, .8, .94].map(t => at(a, t)), .0048, tone)
  }
  const hoop = (t: number, thick: number, tone: T.Material, out: number) => {
    const points = Array.from({ length: 25 }, (_, i) => at(i / 24 * Math.PI * 2, t, out))
    wire(g, points, thick, tone)
  }
  hoop(.02, .009, canes[1], .002)
  hoop(.36, .0035, canes[0], .004)
  hoop(.68, .0035, whites[1], .004)
  hoop(.93, .006, canes[1], .002)
  const knot = new T.Mesh(new T.SphereGeometry(.022, 12, 8), canes[1])
  knot.scale.y = .7
  knot.position.y = high + .004
  g.add(knot)
  return g
}
