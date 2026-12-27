import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'
import { aged } from '../../../materials/oxidation'

// A small sloping canopy of corrugated sheet on two iron stays, with a scalloped striped valance if asked.
// Origin: middle of the edge against the wall; it faces +z.
export function sheetAwning({ width, reach, fall = .2, seed, sheet = '#4c4a42', stripes }:
  { width: number, reach: number, fall?: number, seed: number, sheet?: string, stripes?: [string, string] }) {
  const g = new T.Group(), r = random(seed * 17 + 3)
  const skin = aged(sheet), iron = aged('#4a3a2e')
  const long = Math.hypot(reach, fall), tilt = Math.atan2(fall, reach)
  const top = new T.Group()
  top.rotation.x = tilt
  g.add(top)
  box(top, [0, 0, long / 2], [width, .012, long], skin)
  for (let x = -width / 2 + .025; x < width / 2 - .01; x += .055) rod(top, [x, .008, .004], [x, .008, long + .006 + r() * .012], .009, skin, 6)
  for (const s of [-1, 1]) {
    rod(g, [s * (width / 2 - .05), -.012, .006], [s * (width / 2 - .05), -fall - .006, reach - .02], .009, iron, 6)
    rod(g, [s * (width / 2 - .05), -fall - .2, .006], [s * (width / 2 - .05), -fall * .8 - .02, reach * .75], .007, iron, 6)
    box(g, [s * (width / 2 - .05), -fall - .2, .006], [.04, .07, .012], iron)
  }
  box(g, [0, -fall - .012, reach + .004], [width + .01, .018, .016], iron)
  if (stripes) {
    const cloth = stripes.map(c => new T.MeshLambertMaterial({ color: c, side: T.DoubleSide }))
    const n = Math.round(width / .055), each = width / n
    for (let i = 0; i < n; i++) {
      const x = -width / 2 + (i + .5) * each, drop = .09 + r() * .012
      const flap = new T.Shape()
      flap.moveTo(-each / 2, 0).lineTo(each / 2, 0).lineTo(each / 2, -drop + each / 2)
      flap.absarc(0, -drop + each / 2, each / 2, 0, Math.PI, true)
      const piece = new T.Mesh(new T.ShapeGeometry(flap, 8), cloth[i % 2])
      piece.position.set(x, -fall - .02, reach + .015 + Math.sin(i * 1.7) * .004)
      g.add(piece)
    }
  }
  return g
}
