import * as T from 'three'
import { box, rod, wire } from '../../../../../../engine/objects'
import { aged } from '../../../../../materials/oxidation'

// A steel tube prop up the wall: bolted foot plate, concrete plug, saddle clips to the render and a
// porcelain insulator carrying the line across. `x` is the wall face and `sag` the low point of the line.
export function passagePost(g: T.Object3D, x: number, p: number, sag: number, rust: T.Material) {
  const at = x * .95, out = -Math.sign(x), iron = aged('#4d4238'), side = Math.sign(x)
  rod(g, [at, 0, p], [at, 2.54, p], .045, rust, 16)
  box(g, [at, .006, p], [.13, .012, .15], iron)
  for (const dx of [-.045, .045]) for (const dz of [-.055, .055]) rod(g, [at + dx, .012, p + dz], [at + dx, .028, p + dz], .008, iron, 6)
  const plug = new T.Mesh(new T.CylinderGeometry(.06, .082, .05, 14), new T.MeshStandardMaterial({ color: '#77736a', roughness: 1 }))
  plug.position.set(at, .035, p)
  g.add(plug)
  rod(g, [at, 2.54, p], [at, 2.565, p], .053, iron, 16)
  for (const y of [.55, 1.4, 2.18]) {
    rod(g, [at, y - .02, p], [at, y + .02, p], .052, iron, 16)
    box(g, [(at + x) / 2, y, p], [Math.abs(x - at), .026, .05], iron)
    box(g, [x + out * .006, y, p], [.012, .05, .15], iron)
    for (const dz of [-.055, .055]) rod(g, [x + out * .012, y, p + dz], [x + out * .022, y, p + dz], .008, iron, 6)
  }
  // The insulator sits on a short arm, and the line is tied off round its waist.
  const tip = at - side * .075
  rod(g, [at, 2.41, p], [tip, 2.41, p], .009, iron, 8)
  const pot = new T.Mesh(new T.LatheGeometry([[0, 0], [.022, 0], [.024, .018], [.014, .028], [.024, .042], [.018, .056], [0, .06]].map(([a, b]) => new T.Vector2(a, b)), 14),
    new T.MeshPhongMaterial({ color: '#d8d3c2', shininess: 60 }))
  pot.position.set(tip, 2.392, p)
  g.add(pot)
  wire(g, [[tip, 2.42, p], [x * .67, sag, p - .1], [-.794, 2.35, p - .24]], .013)
}
