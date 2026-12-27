import * as T from 'three'
import { rod, wire } from '../../../../engine/objects'
import { shopFinish } from '../../../materials/shop-finish'

/** A moulded plastic pail standing on y = 0, its wire bail dropped against the +Z side. */
export function pail(tint = '#4f8a68', radius = .16, height = .28) {
  const g = new T.Group(), plastic = shopFinish('mouldplastic', .42, 0, tint, .25)
  const base = radius * .76, wall = .006
  const profile = [[0, .006], [base - .012, .006], [base - .006, 0], [base, .004], [radius - .004, height - .02],
    [radius + .007, height - .016], [radius + .009, height - .002], [radius + .002, height + .003], [radius - wall, height - .004],
    [base - wall, .016], [base - wall - .008, .012], [0, .012]]
  const shell = new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), 40)
  // Repeat the grain round the wall so that it does not draw out into streaks.
  // Lay it out by distance, round the wall and up it, not by the profile's point numbers.
  const uv = shell.attributes.uv, at = shell.attributes.position
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3, (at.getY(i) + Math.hypot(at.getX(i), at.getZ(i))) / .34)
  g.add(new T.Mesh(shell, plastic))
  // Moulded stiffening band below the lip.
  const band = new T.Mesh(new T.TorusGeometry(base + (radius - base) * .84, .0035, 6, 40), plastic)
  band.rotation.x = Math.PI / 2
  band.position.y = height * .84
  g.add(band)
  const hang = height - .035
  for (const side of [-1, 1]) rod(g, [side * (radius - .004), hang, 0], [side * (radius + .016), hang, 0], .012, plastic, 10)
  const arc: [number, number, number][] = []
  for (let i = 0; i <= 12; i++) {
    const a = Math.PI * i / 12
    arc.push([(radius + .013) * Math.cos(a), hang - Math.sin(a) * .085, (radius + .016) * Math.sin(a)])
  }
  wire(g, arc, .0032, '#8d8f88')
  rod(g, [-.028, hang - .085, radius + .016], [.028, hang - .085, radius + .016], .008, shopFinish('rosewood', .4, 0, '#c9a27a'), 10)
  return g
}
