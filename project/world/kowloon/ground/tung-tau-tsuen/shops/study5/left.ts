// The strip of the next tenement at the photo's left edge (study-5.jpg x 0 to .03, "left edge block"): bay 9's east
// end, against the passage divider. Ids in the comments are the list's. The photo shows only a sliver of each thing,
// so widths are inferred from what the thing is. From the second floor up study5-front.ts builds these cells.
import * as T from 'three'
import { box, rod, wire } from '../../../../../../../engine/objects'
import { panel, sash, type Finishes } from './kit'

// Front face of bay 9's lower floors (frontage.ts).
const low = .32

export function leftEdge(o: T.Group, f: Finishes) {
  // ll-red-frame: the red balcony rail and its posts, floor slats behind.
  const rz = -.06
  for (const x of [16.02, 16.51, 17.0]) box(o, [x, 7.98, rz], [.034, .68, .034], f.red)
  for (const y of [7.66, 8.12, 8.3]) box(o, [16.51, y, rz - .024], [1.02, .032, .014], f.red)
  for (let x = 16.12; x < 16.96; x += .11) rod(o, [x, 7.66, rz - .004], [x, 8.12, rz - .004], .008, f.red, 6)
  for (const x of [16.02, 17.0]) for (const y of [7.66, 8.3]) rod(o, [x, y, rz], [x, y, low], .013, f.red, 6)
  for (let z = .02; z < low - .03; z += .08) box(o, [16.51, 7.645, z], [1.0, .012, .045], f.dark)

  // left-shop-windows: dark windows above the red boards, pale bars over them, on two storeys' lines.
  for (const [y0, y1] of [[5.12, 5.92], [6.18, 6.52]]) {
    panel(o, 16.0, 17.0, y0, y1, low, .012, f.black)
    for (let i = 0; i < 3; i++) {
      const light = sash(.31, y1 - y0 - .04, 2, 2, f.dark, f.glass)
      light.position.set(16.17 + i * .325, (y0 + y1) / 2, low - .032)
      o.add(light)
    }
    for (let x = 16.08; x < 16.98; x += .12) rod(o, [x, y0, .235], [x, y1, .235], .007, f.white, 6)
    for (const y of [y0 + .02, y1 - .02]) rod(o, [16.01, y, .22], [16.99, y, .22], .008, f.white, 6)
    for (const x of [16.03, 16.97]) for (const y of [y0 + .02, y1 - .02]) rod(o, [x, y, .22], [x, y, low], .007, f.white, 6)
  }

  // bl-white-pipes: three cream pipes down the front, strapped, their ends turned into the wall.
  for (const [i, x] of [16.845, 16.905, 16.965].entries()) {
    const z = .12 - i * .006, y0 = 4.42 + i * .07, y1 = 5.95 - i * .05
    rod(o, [x, y0, z], [x, y1, z], .024, f.cream, 10)
    for (const y of [y0, y1]) {
      wire(o, [[x, y - .004 * (y === y0 ? -1 : 1), z], [x, y + .03 * (y === y0 ? -1 : 1), z + .05], [x, y + .04 * (y === y0 ? -1 : 1), low + .02]], .024, f.cream)
      rod(o, [x, y - .02, z], [x, y + .02, z], .03, f.cream, 10)
    }
  }
  for (const y of [4.62, 5.7]) {
    box(o, [16.905, y, .082], [.17, .028, .012], f.dark)
    for (const x of [16.83, 16.98]) rod(o, [x, y, .08], [x, y, low], .006, f.dark, 5)
  }
}
