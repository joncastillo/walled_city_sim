import * as T from 'three'
import { box, random, rod, wire } from '../../../../engine/objects'
import { partFinishes, resistor } from '.'

// A repairer's cabinet of small drawers with clear fronts, each holding its parts behind a paper slip.
// Base at the origin, front faces +Z. About .32 x .23 x .12 m.
export function partsCabinet(columns = 5, rows = 4, seed = 4021) {
  const g = new T.Group(), r = random(seed), f = partFinishes()
  const w = .062, h = .052, d = .11, wide = columns * w, tall = rows * h
  const steel = new T.MeshStandardMaterial({ color: '#566a70', roughness: .48, metalness: .55 })
  const clear = new T.MeshPhongMaterial({ color: '#d2e0da', transparent: true, opacity: .16, depthWrite: false, shininess: 120, specular: '#ffffff' })
  box(g, [0, tall + .01, 0], [wide + .016, .012, d + .006], steel)
  box(g, [0, .006, 0], [wide + .016, .012, d + .006], steel)
  box(g, [0, tall / 2 + .008, -d / 2], [wide + .012, tall, .004], steel)
  for (let i = 0; i <= columns; i++) box(g, [-wide / 2 + i * w, tall / 2 + .008, 0], [.004, tall, d], steel)
  for (let j = 1; j < rows; j++) box(g, [0, .01 + j * h, 0], [wide, .003, d], steel)
  for (let i = 0; i < columns; i++) for (let j = 0; j < rows; j++) {
    const x = -wide / 2 + (i + .5) * w, y = .012 + j * h
    // One drawer is left pulled out.
    const out = i === 3 && j === 2 ? .045 : r() * .004
    const front = d / 2 + out
    box(g, [x, y + .002, out], [w - .007, .0028, d - .006], '#8f9a94')
    for (const s of [-1, 1]) box(g, [x + s * (w - .008) / 2, y + .014, out], [.0016, .024, d - .006], clear)
    box(g, [x, y + h / 2 - .002, front], [w - .006, h - .006, .002], clear)
    box(g, [x, y + .034, front + .0016], [.033, .012, .0006], j % 2 ? '#e8dab2' : '#d9b7a2')
    box(g, [x - .004 + r() * .006, y + .034, front + .0021], [.014 + r() * .01, .0022, .0004], '#3a2c20')
    box(g, [x, y + .014, front + .004], [.02, .005, .006], f.tin)
    for (let k = 0; k < 9; k++) {
      const px = x + (r() - .5) * .036, pz = out + d / 2 - .012 - r() * .035, py = y + .004 + r() * .006
      if (i % 3 === 0) resistor(g, px, py, pz, r() * 3, k + i)
      else if (i % 3 === 1) rod(g, [px, py, pz], [px, py + .009, pz], .0042, ['#2c4a7a', '#b86d32', '#1c1a18', '#c3c5bd'][(i + j) % 4], 8)
      else wire(g, [[px - .008, py, pz], [px, py + .006, pz + (r() - .5) * .01], [px + .008, py, pz]], .0011, j % 2 ? f.copper : f.tin)
    }
  }
  return g
}
