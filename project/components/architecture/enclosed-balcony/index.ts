import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'
import { paintedSteel } from '../barred-balcony'

// A balcony boxed in with painted sheet steel: ribbed panels below, a barred opening with a security grille on one
// side of the front, sheeted screens on the other, and ends. Origin on the wall at floor level; faces +z.
export function enclosedBalcony({ width: w, depth: d, height: h = 2.5, paint = '#6f8a7a', grille = .46, seed = 1 }:
  { width: number, depth: number, height?: number, paint?: string, grille?: number, seed?: number }) {
  const o = new T.Group(), r = random(seed)
  const skin = paintedSteel(paint, 1, 2.3), trim = paintedSteel('#7f9a8a', .8, 1.5), pale = paintedSteel('#dfe2d4', .8, 2), rust = paintedSteel('#7a5a44')
  const panel = h * .36
  // Floor, ribbed apron, roof and the dark steel beneath.
  box(o, [0, .02, d / 2], [w - .01, .15, d - .004], trim)
  box(o, [0, panel / 2 - .05, d + .011], [w, panel, .022], skin)
  for (let x = -w / 2 + .11; x < w / 2 - .05; x += .17) box(o, [x, panel / 2 - .05, d + .0255], [.022, panel - .06, .008], skin)
  for (const y of [-.035, panel - .03]) box(o, [0, y, d + .033], [w + .02, .042, .022], trim)
  for (const s of [-1, 1]) {
    // Ends: apron, then sheet to the roof with two seams.
    box(o, [s * (w / 2 - .012), h / 2 - .05, d / 2], [.02, h - .02, d - .006], skin)
    for (const y of [panel, h * .68]) box(o, [s * (w / 2 + .002), y, d / 2], [.012, .035, d - .02], trim)
    rod(o, [s * (w / 2 - .09), -.4, .012], [s * (w / 2 - .09), -.06, d - .08], .022, rust, 8)
    box(o, [s * (w / 2 - .09), -.38, .01], [.06, .15, .016], rust)
  }
  const roof = box(o, [0, h + .02, d / 2 + .06], [w + .08, .03, d + .14], trim)
  roof.rotation.x = .08
  // The opening: its share of the front to the right, the rest screened with ribbed sheet.
  const open = w * grille, x0 = w / 2 - open - .03, x1 = w / 2 - .03
  const sheet = x0 + w / 2 - .02
  box(o, [(-w / 2 + .02 + x0) / 2, (panel + h) / 2 - .05, d - .004], [sheet, h - panel - .026, .016], skin)
  for (let x = -w / 2 + .14; x < x0 - .04; x += .21) box(o, [x, (panel + h) / 2 - .05, d + .009], [.018, h - panel - .08, .008], trim)
  for (const y of [panel + (h - panel) * .33, panel + (h - panel) * .66]) box(o, [(-w / 2 + .02 + x0) / 2, y, d + .017], [sheet - .03, .022, .006], trim)
  // Inside the opening: the dim room, then the grille standing proud.
  box(o, [(x0 + x1) / 2, (panel + h) / 2 - .05, d - .3], [x1 - x0, h - panel - .06, .01], new T.MeshStandardMaterial({ color: '#141a18', roughness: 1 }))
  for (const x of [x0, (x0 + x1) / 2, x1]) box(o, [x, (panel + h) / 2 - .05, d + .012], [.038, h - panel - .026, .038], pale)
  for (let x = x0 + .085; x < x1 - .03; x += .085) rod(o, [x, panel - .01, d + .05], [x, h - .1, d + .05], .0085, pale, 6)
  for (const y of [panel + .04, panel + .46, panel + .9, h - .12]) box(o, [(x0 + x1) / 2, y, d + .036], [x1 - x0 + .03, .024, .01], pale)
  // A scrolled band over the opening.
  for (let x = x0 + .1; x < x1 - .06; x += .17) {
    const ring = new T.Mesh(new T.TorusGeometry(.055, .007, 5, 14), pale)
    ring.position.set(x + (r() - .5) * .01, h - .2, d + .05)
    o.add(ring)
  }
  return o
}
