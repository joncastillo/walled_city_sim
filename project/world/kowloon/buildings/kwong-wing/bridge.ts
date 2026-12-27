import * as T from 'three'
import { box, random, rod, wire } from '../../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'
import { wallFinish } from '../../../../materials/wall-finish'
import { reclaimed } from '../../../../materials/reclaimed'
import { link } from '../../crossing'

// A patched footway between the two broken openings. The floor boards and
// steel bearers seat in the reveals, with a slatted screen over the drop.
export function bridge() {
  const { a, b, from, to, north, south, head } = link
  const g = new T.Group(), rng = random(904)
  g.name = '9/F workshop crossing'
  g.position.y = link.y
  const iron = aged('#685044'), tin = aged('#777e78'), block = wallFinish('bare', 93, '#93816d', .9)
  const centre = (from + to) / 2, run = b - a, width = to - from, mid = (a + b) / 2
  box(g, [centre, -.12, (north + south) / 2], [width, .06, south - north], iron)
  for (const x of [from + .085, to - .085])
    box(g, [x, -.065, (north + south) / 2], [.064, .05, south - north], iron)
  const spacing = (south - north) / 15
  for (let i = 0; i < 15; i++) {
    const z = north + (i + .5) * spacing
    box(g, [centre, -.02, z], [width - .012, .04, spacing - .003], reclaimed(i % 3))
    for (const x of [from + .085, to - .085]) rod(g, [x, 0, z], [x, .002, z], .006, iron, 6)
  }
  for (const side of [-1, 1]) {
    const x = centre + side * (width / 2 + .018)
    for (const z of [a + .04, mid, b - .04])
      rod(g, [x, -.09, z], [x, head, z], .031, iron)
    for (const y of [.16, .84, 1.04, 1.84])
      rod(g, [x, y, a], [x, y, b], .019, iron)
    for (let i = 0; i < 17; i++) {
      const z = a + (i + .5) * run / 17
      const h = .81 + rng() * .10
      box(g, [x + side * .035, h / 2, z], [.019, h, run / 17 - .004], reclaimed(i % 3))
      rod(g, [x, .84, z], [x, 1.85, z], .007, iron, 6)
    }
    for (const [u, v] of [[north, a], [b, south]]) {
      for (let i = 0; i < 12; i++) {
        const dz = (v - u) * (.6 + rng() * .38)
        box(g, [x - side * .018, (i + .5) * head / 12, (u + v) / 2],
          [.023 + rng() * .048, head / 12 - .006, dz], block)
      }
    }
  }
  for (let i = 0; i < 18; i++) {
    const x = from - .1 + (i + .5) * (width + .2) / 18
    box(g, [x, head + .009 * (i % 2), mid], [(width + .2) / 18, .013, run], tin)
  }
  wire(g, [[from, 2.02, a], [from + .22, 1.98, mid], [from, 2.04, b]], .009, '#302825')
  return g
}
