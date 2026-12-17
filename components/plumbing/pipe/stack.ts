import * as T from 'three'
import { rod, wire, box } from '../../../engine/objects'
import { aged } from '../../../materials/oxidation'
import { painted } from '../../../materials/painted'

// A cast iron soil stack with bell joints and a side branch. Origin at the wall foot, +X away from the wall.
// Sweep is how far the foot curves along Z before entering the ground. Zero drops it straight in.
export function wasteStack(height: number, radius: number, sweep: number, tint = '#b9988a') {
  const g = new T.Group(), iron = painted('iron', tint, .55), strap = aged('#33271f'), x = radius + .035
  const turn = sweep < 0 ? -1 : 1
  const collar = (y: number) => {
    rod(g, [x, y - .07, 0], [x, y + .05, 0], radius * 1.22, iron, 18)
    rod(g, [x, y + .035, 0], [x, y + .068, 0], radius * 1.38, iron, 18)
  }
  const foot = sweep ? .62 : -.05
  rod(g, [x, foot, 0], [x, height, 0], radius, iron, 18)
  if (sweep) wire(g, [[x, .64, 0], [x, .46, sweep * .02], [x, .27, sweep * .14], [x, .1, sweep * .33], [x, -.06, sweep * .56]], radius, iron)
  for (const y of [.62, 1.46, 2.5]) {
    collar(y)
    rod(g, [x, y - .3, 0], [x, y - .265, 0], radius * 1.08, strap, 18)
    box(g, [.012, y - .28, 0], [.024, .045, radius * 3.4], strap)
  }
  // An upstairs waste joins at a swept branch with its own bell.
  wire(g, [[x, 1.56, 0], [x, 1.72, turn * .05], [x, 1.86, turn * .15], [x, 1.95, turn * .2]], radius * .8, iron)
  rod(g, [x, 1.9, turn * .172], [x, 2.0, turn * .226], radius * 1.12, iron, 16)
  wire(g, [[x, 1.98, turn * .215], [x, 2.2, turn * .24], [x, height * .85, turn * .24], [x, height, turn * .24]], radius * .62, iron)
  // Broken ground around the foot.
  const rubble = aged('#4b483f')
  for (let i = 0; i < 9; i++) {
    const lump = new T.Mesh(new T.DodecahedronGeometry(.028 + (i * 7 % 5) * .011, 0), rubble)
    const a = i * 2.4
    lump.position.set(x + Math.cos(a) * (radius + .05 + i % 3 * .03), .006, sweep * .44 + Math.sin(a) * (radius + .07))
    lump.rotation.set(i, i * 2, 0)
    if (lump.position.x > .01) g.add(lump)
  }
  return g
}
