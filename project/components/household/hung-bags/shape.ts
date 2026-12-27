import * as T from 'three'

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
