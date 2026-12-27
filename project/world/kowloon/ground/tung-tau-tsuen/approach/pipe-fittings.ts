import * as T from 'three'
import { box, random, rod } from '../../../../../../engine/objects'
import { aged } from '../../../../../materials/oxidation'

// What years of repairs leave on a pipe run: stop valves with red wheels, cloth lagging bound with wire,
// bolted repair clamps and tags. `at` gives the centre of pipe k at depth zero. Placement is illustrative.
export function pipeFittings(g: T.Group, length: number, seed: number, at: (k: number) => [number, number]) {
  const r = random(3511 + seed * 7), iron = aged('#53483d'), brass = aged('#8f7440'), red = aged('#8e2f22')
  const cloth = ['#8b8371', '#6f6a5e', '#9a8b6a'].map(color => new T.MeshStandardMaterial({ color, roughness: 1 }))
  // Most work has been done near the ends, within a man's reach of a ladder stood in the open.
  const depth = () => -2.4 - r() * Math.min(5, length - 3.6)
  // Valves sit on the outer two pipes of the lower layer, stems toward the walk.
  for (const k of [4, 3]) {
    const [x, y] = at(k), z = depth()
    rod(g, [x, y, z - .06], [x, y, z + .06], .042, brass, 6)
    for (const e of [-.075, .075]) rod(g, [x, y, z + e - .014], [x, y, z + e + .014], .034, brass, 6)
    rod(g, [x, y, z], [x, y - .1, z], .014, brass, 10)
    const wheel = new T.Mesh(new T.TorusGeometry(.045, .007, 6, 24), red)
    wheel.rotation.x = Math.PI / 2
    wheel.position.set(x, y - .105, z)
    g.add(wheel)
    for (const a of [0, Math.PI / 3, -Math.PI / 3])
      rod(g, [x - Math.cos(a) * .045, y - .105, z - Math.sin(a) * .045], [x + Math.cos(a) * .045, y - .105, z + Math.sin(a) * .045], .004, red, 5)
  }
  for (const k of [4, 2, 8]) {
    const [x, y] = at(k), z = depth(), long = .3 + r() * .4, skin = cloth[Math.floor(r() * 3)]
    for (let s = 0; s < long; s += .045) rod(g, [x, y, z - s], [x + (r() - .5) * .006, y + (r() - .5) * .006, z - s - .05], .037 + r() * .007, skin, 12)
    for (let s = .02; s < long; s += .11) {
      const tie = new T.Mesh(new T.TorusGeometry(.047, .0028, 5, 20), iron)
      tie.position.set(x, y, z - s)
      g.add(tie)
    }
    // A loose tail of binding hangs from the end.
    rod(g, [x, y - .04, z - long], [x + .02, y - .14 - r() * .08, z - long - .03], .006, skin, 5)
  }
  for (const k of [0, 4, 3, 9]) {
    const [x, y] = at(k % 9), z = depth()
    rod(g, [x, y, z - .05], [x, y, z + .05], .041, iron, 14)
    for (const e of [-.028, .028]) {
      box(g, [x, y - .048, z + e], [.026, .03, .018], iron)
      rod(g, [x - .026, y - .052, z + e], [x + .026, y - .052, z + e], .006, iron, 6)
    }
  }
}
