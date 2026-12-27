import * as T from 'three'
import { box, random, rod, wire } from '../../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'
import { reclaimed } from '../../../../materials/reclaimed'
import { benchBoard } from './bench-boards'
import { benchDrawers } from './bench-drawers'
import { benchFooting } from './bench-footing'
import { benchWear } from './bench-top'
import { vice } from './bench-vice'
import { benchExtras } from './bench-extras'

// The workbench under the clocks, in the stall's frame: three boards on a welded angle frame with a lower
// shelf, two drawers, a vice at the far end and the odds and ends that live on it. The top is at y .845.
export function repairBench(g: T.Group) {
  const r = random(1187), wood = reclaimed(2), end = reclaimed(3), iron = aged('#5a564b')
  const metal = new T.MeshStandardMaterial({ color: '#a9aca4', roughness: .3, metalness: .85 })
  // Boards of unequal width with dark seams between them, their ends a little ragged. The front one is worn.
  let z = -5.31
  for (const [i, share] of [.34, .31, .35].entries()) {
    const wide = .68 * share, x = 3.4 + (r() - .5) * .012, long = 2.4 + r() * .014
    benchBoard(g, x - long / 2, x + long / 2, z + .0015, z + wide - .0015, .845, .05, wood, i === 2 ? .43 : undefined)
    z += wide
  }
  box(g, [3.4, .806, -4.97], [2.38, .012, .66], '#1d140c')
  // Countersunk screws down into the rails, each slot left where the driver stopped.
  for (let x = 2.3; x < 4.55; x += .28) for (const at of [-5.25, -4.69]) {
    const sx = x + r() * .02
    rod(g, [sx, .8445, at], [sx, .8458, at], .0045, '#2a2620', 10)
    box(g, [sx, .8459, at], [.0072, .0003, .0012], '#8a857a').rotation.y = r() * 3
  }
  const film = benchWear(2.4, .66)
  film.position.set(3.4, .8456, -4.98)
  g.add(film)

  // Angle-iron legs with foot plates, rails under the shelf and a brace across the back.
  const feet: [number, number][] = []
  for (const x of [2.24, 3.4, 4.56]) {
    for (const at of [-5.26, -4.68]) {
      const front = at > -5 ? 1 : -1
      box(g, [x, .4, at + front * .022], [.05, .8, .006], iron)
      // The second flange ends inside the first and is a hair shorter and further in, so the two share no face.
      box(g, [x - .0215, .4, at - front * .0015], [.006, .798, .047], iron)
      box(g, [x, .005, at], [.078, .01, .078], iron)
      feet.push([x, at])
      for (const y of [.215, .77]) rod(g, [x, y, at + front * .025], [x, y, at + front * .031], .008, metal, 6)
    }
    box(g, [x, .205, -4.97], [.03, .03, .58], iron)
    box(g, [x, .775, -4.97], [.03, .03, .58], iron)
  }
  for (const at of [-5.245, -4.695]) box(g, [3.4, .21, at], [2.34, .032, .012], iron)
  // Welded gussets stiffen each front leg against the long rail.
  for (const [x, side] of [[2.263, 1], [3.377, -1], [3.423, 1], [4.537, -1]]) {
    const corner = new T.Shape([new T.Vector2(0, 0), new T.Vector2(side * .065, 0), new T.Vector2(0, -.065)])
    const gusset = new T.Mesh(new T.ExtrudeGeometry(corner, { depth: .005, bevelEnabled: false }), iron)
    gusset.position.set(x, .195, -4.694)
    g.add(gusset)
  }
  rod(g, [2.25, .24, -5.268], [3.39, .76, -5.268], .008, iron, 8)
  rod(g, [3.41, .76, -5.268], [4.55, .24, -5.268], .008, iron, 8)
  z = -5.3
  for (let i = 0; i < 2; i++) {
    benchBoard(g, 2.22, 4.58, z + .002, z + .278, .255, .03, wood)
    z += .28
  }
  // A folded wad of carton under the one foot that rocked.
  box(g, [4.602, .0025, -4.668], [.034, .004, .046], '#8a6a42').rotation.y = .2

  benchDrawers(g, wood, end)
  vice(g, 4.47, .845, -4.7)
  benchExtras(g)
  benchFooting(g, feet, -4.655)
  // A flex stapled along the back edge down to the floor.
  wire(g, [[4.62, 1.03, -5.3], [4.6, .9, -5.318], [4.4, .854, -5.3], [3.6, .852, -5.302], [2.5, .852, -5.3], [2.22, .83, -5.315], [2.2, .3, -5.31], [2.3, .01, -5.28]], .004, '#1b1815')
  for (const [x, y, at] of [[4.4, .854, -5.3], [3.6, .852, -5.302], [2.5, .852, -5.3]]) {
    box(g, [x, y + .0047, at], [.004, .0016, .0132], metal)
    for (const s of [-.0058, .0058]) box(g, [x, (y + .0047 + .845) / 2, at + s], [.004, y + .0047 - .845, .0016], metal)
  }
}
