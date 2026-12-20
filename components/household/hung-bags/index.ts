import * as T from 'three'
import { rod, wire, random } from '../../../engine/objects'

// Plastic bags of things hung on nails along a batten, against a wall facing +Z. Origin at the middle of the
// batten. Bags of one colour share a material.
const film = ['#a8423a', '#d8d2c0', '#c78a8a', '#5f7fa0'].map(color => new T.MeshStandardMaterial({ color, roughness: .32, metalness: .02, flatShading: true }))

export function hungBags(count = 3, seed = 3) {
  const g = new T.Group(), r = random(seed), span = count * .2
  rod(g, [-span / 2, 0, .012], [span / 2, 0, .012], .012, '#6a4a2a', 6)
  for (let i = 0; i < count; i++) {
    const x = -span / 2 + .1 + i * .2 + (r() - .5) * .04, width = .06 + r() * .045, drop = .17 + r() * .19
    const material = film[(i + seed) % film.length], neck = -.07 - r() * .08
    const sack = new T.SphereGeometry(1, 15, 12), at = sack.attributes.position, turn = r() * 6
    for (let k = 0; k < at.count; k++) {
      const px = at.getX(k), py = at.getY(k), pz = at.getZ(k)
      // Drawn in at the neck, heavy and flat at the bottom, creased down the sides.
      const full = .2 + .8 * Math.sqrt(Math.min(1, (1 - py) * .75))
      const crease = 1 + .16 * Math.sin(Math.atan2(pz, px) * 7 + turn + py * 3) * (1 - py * py)
      const crumple = 1 + .09 * Math.sin(px * 11 + turn) * Math.sin(py * 13 + pz * 9)
      // What is inside pushes the film out in a few places, and squares off the bottom.
      const lump = 1 + .28 * Math.max(0, Math.sin(px * 3.1 + turn) * Math.sin(py * 4.3 + turn * 2)) * Math.max(0, .4 - py)
      const flat = (v: number) => Math.sign(v) * Math.abs(v) ** .72
      at.setXYZ(k, flat(px) * full * crease * lump * crumple, Math.max(py, -.74 - .06 * px), pz * full * crease * lump * crumple)
    }
    sack.computeVertexNormals()
    const bag = new T.Mesh(sack, material)
    bag.scale.set(width, drop / 2, width * .48)
    bag.position.set(x, neck - drop / 2, .012 + width * .55)
    g.add(bag)
    for (const side of [-1, 1]) wire(g, [[x + side * .012, neck - .015, .012 + width * .55], [x + side * .034, neck / 2, .04], [x, .004, .026]], .004, material)
    rod(g, [x, 0, 0], [x, .006, .035], .004, '#55524a', 5)
  }
  return g
}
