import * as T from 'three'
import { box, rod, wire } from '../../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'
import { shopEntry } from './counter-plan'

// The curtain rolled up for the day: its hood and end plates, a short length of slats left hanging, the
// bottom bar with lifting handles and locks, and the side guides. The street is toward -Z.
export function raisedShutter(g: T.Group, face: number, clinic: boolean) {
  const track = aged(clinic ? '#53645e' : '#625546')
  const slat = aged(clinic ? '#8b9a94' : '#8f918c'), rust = aged('#74452c'), steel = aged('#a39f93')
  const w = shopEntry.halfWidth
  const z = face + .071
  box(g, [0, 2.371, z + .064], [2 * w + .18, .212, .251], track)
  // Hood lip, stiffening creases, riveted end plates.
  for (const y of [2.272, 2.47]) rod(g, [-w - .09, y, z - .062], [w + .09, y, z - .062], .011, steel, 8)
  for (const s of [-1, 1]) {
    box(g, [s * (w + .096), 2.371, z + .058], [.016, .246, .272], rust)
    for (const y of [2.29, 2.45]) rod(g, [s * (w + .05), y, z - .062], [s * (w + .05), y, z - .074], .011, steel, 6)
  }
  for (let i = -3; i <= 3; i++) rod(g, [i * w / 3.6, 2.371, z - .061], [i * w / 3.6, 2.371, z - .068], .007, rust, 6)
  for (const s of [-1, 1]) {
    const x = s * (w + .047)
    box(g, [x, 1.129, z], [.094, 2.258, .108], track)
    box(g, [x, 1.126, z - .056], [.027, 2.235, .007], '#272923')
    // Guide lips and the screws that hold each guide to the pier.
    for (const e of [-.041, .041]) box(g, [x + e, 1.129, z - .058], [.01, 2.252, .012], steel)
    for (let y = .18; y < 2.2; y += .42) rod(g, [x + s * .025, y, z - .054], [x + s * .025, y, z - .066], .01, rust, 6)
  }
  box(g, [0, 2.19, z + .004], [2 * w, .15, .018], track)
  for (let i = 0; i < 4; i++) rod(g, [-w, 2.248 - i * .037, z - .006], [w, 2.248 - i * .037, z - .006], .019, i % 3 === 1 ? track : slat, 10)
  box(g, [0, 2.092, z - .006], [2 * w, .05, .058], slat)
  box(g, [0, 2.07, z - .022], [2 * w, .008, .086], rust)
  for (const x of [-.55 * w, .55 * w]) {
    wire(g, [[x - .075, 2.09, z - .038], [x - .06, 2.048, z - .082], [x + .06, 2.048, z - .082], [x + .075, 2.09, z - .038]], .008, steel)
    for (const e of [-.075, .075]) box(g, [x + e, 2.09, z - .037], [.035, .036, .006], rust)
  }
  for (const s of [-1, 1]) {
    box(g, [s * (w - .09), 2.092, z - .04], [.09, .042, .012], steel)
    rod(g, [s * (w - .09), 2.092, z - .046], [s * (w - .09), 2.092, z - .056], .013, '#24221d', 10)
  }
  for (const depth of [-.033, .033])
    box(g, [0, .004, z + depth], [2 * w, .008, .022], track)
}
