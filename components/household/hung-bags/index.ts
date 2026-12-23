import * as T from 'three'
import { rod, wire, random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

let mark: T.Material | undefined

// Plastic bags of things hung on nails along a batten, against a wall facing +Z. Origin at the middle of the
// batten. Bags of one colour share a material.
const film = ['#a8423a', '#d8d2c0', '#c78a8a', '#5f7fa0'].map(color => new T.MeshStandardMaterial({ color, roughness: .48, metalness: .02 }))

// Twisted hanks of cord and yarn hung in loops, as the panorama drawing shows them beside the bags.
export function hungHanks(count = 3, seed = 5) {
  const g = new T.Group(), r = random(seed), span = count * .2
  const cords = ['#cdbf98', '#9a7a48', '#b8a478', '#8a8a76'].map(color => new T.MeshStandardMaterial({ color, roughness: .95 }))
  rod(g, [-span / 2, 0, .012], [span / 2, 0, .012], .014, '#6a4a2a', 8)
  for (let i = 0; i < count; i++) {
    const x = -span / 2 + .1 + i * .2, drop = .44 + r() * .12, material = cords[(i + seed) % cords.length]
    // Two strands wound round each other from the nail down, fat in the middle and drawn in at both ends.
    for (const phase of [0, Math.PI]) {
      const points = Array.from({ length: 40 }, (_, k) => {
        const t = k / 39, turn = t * Math.PI * 5 + phase, reach = .012 + .05 * Math.sin(Math.PI * Math.min(1, t * 1.05)) ** .6
        return new T.Vector3(x + Math.cos(turn) * reach, -.05 - t * drop, .07 + Math.sin(turn) * reach * .6)
      })
      g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points), 90, .026, 7), material))
    }
    wire(g, [[x, .004, .026], [x, .03, .05], [x, -.05, .07]], .009, material)
  }
  return g
}

export function hungBags(count = 3, seed = 3) {
  const g = new T.Group(), r = random(seed), span = count * .2
  rod(g, [-span / 2, 0, .012], [span / 2, 0, .012], .012, '#6a4a2a', 6)
  for (let i = 0; i < count; i++) {
    const x = -span / 2 + .1 + i * .2 + (r() - .5) * .04, width = .06 + r() * .045, drop = .17 + r() * .19
    const material = film[(i + seed) % film.length], neck = -.07 - r() * .08
    const sack = bagShape(r() * 6)
    const bag = new T.Mesh(sack, material)
    bag.scale.set(width, drop / 2, width * .48)
    bag.position.set(x, neck - drop / 2, .012 + width * .55)
    g.add(bag)
    // The knot and its two loose ears.
    const knot = new T.Mesh(new T.SphereGeometry(.014, 10, 8), material)
    knot.position.set(x, neck - .006, .012 + width * .55)
    g.add(knot)
    for (const side of [-1, 1]) {
      const ear = new T.Mesh(new T.ConeGeometry(.012, .045, 7), material)
      ear.position.set(x + side * .018, neck + .006, .012 + width * .55)
      ear.rotation.z = -side * .8
      g.add(ear)
    }
    for (const side of [-1, 1]) wire(g, [[x + side * .012, neck - .015, .012 + width * .55], [x + side * .034, neck / 2, .04], [x, .004, .026]], .004, material)
    rod(g, [x, 0, 0], [x, .006, .035], .004, '#55524a', 5)
    // A shop's printed mark on the front of every other bag.
    if (i % 2 === 0) {
      mark ??= new T.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: .35, map: canvasMap(128, 96, c => {
        c.fillStyle = '#7c1d18'; c.textAlign = 'center'; c.font = 'bold 40px "Microsoft JhengHei", serif'
        c.fillText('\u{8CB7}\u{83DC}', 64, 46); c.font = 'bold 17px sans-serif'; c.fillText('THANK YOU', 64, 76)
        c.strokeStyle = '#7c1d18'; c.lineWidth = 3; c.strokeRect(8, 6, 112, 84)
      }) })
      const stamp = new T.Mesh(new T.PlaneGeometry(width * 1.1, width * .8), mark)
      stamp.position.set(x, neck - drop * .68, .012 + width * 1.06)
      g.add(stamp)
    }
  }
  return g
}

// A filled, knotted film bag within a unit ball: drawn in at the neck, heavy at the bottom, finely creased.
export function bagShape(turn: number) {
    const sack = new T.SphereGeometry(1, 34, 26), at = sack.attributes.position
    for (let k = 0; k < at.count; k++) {
      const px = at.getX(k), py = at.getY(k), pz = at.getZ(k)
      // Drawn in at the neck, heavy and flat at the bottom, creased down the sides.
      const full = .2 + .8 * Math.sqrt(Math.min(1, (1 - py) * .75))
      const crease = 1 + .16 * Math.sin(Math.atan2(pz, px) * 7 + turn + py * 3) * (1 - py * py)
      const crumple = 1 + .09 * Math.sin(px * 11 + turn) * Math.sin(py * 13 + pz * 9)
      // What is inside pushes the film out in a few places, and squares off the bottom.
      const lump = 1 + .28 * Math.max(0, Math.sin(px * 3.1 + turn) * Math.sin(py * 4.3 + turn * 2)) * Math.max(0, .4 - py)
      const flat = (v: number) => Math.sign(v) * Math.abs(v) ** .72
      // Sharp little folds in the film, running down from the knot.
      const folds = 1 + .07 * Math.abs(Math.sin(Math.atan2(pz, px) * 11 + py * 5 + turn)) * Math.min(1, py + .9) - .035
      at.setXYZ(k, flat(px) * full * crease * lump * crumple * folds, Math.max(py, -.74 - .06 * px), pz * full * crease * lump * crumple * folds)
    }
    sack.computeVertexNormals()
    return sack
}
