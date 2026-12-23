import * as T from 'three'
import { random, rod } from '../../../engine/objects'
import { aged } from '../../../materials/oxidation'

// Painted pedestrian guard rail along a kerb: capped posts on bolted feet, two rails and upright bars.
// Runs along +X from `west` to `east` at depth `z`; y = 0 is the pavement.
export function guardRail(west: number, east: number, z: number, seed: number) {
  const g = new T.Group(), r = random(1187 + seed)
  const paint = aged('#51685c'), worn = aged('#6c6f62'), rust = aged('#754126')
  const length = east - west, bays = Math.ceil(length / 1.75)
  for (let i = 0; i <= bays; i++) {
    const x = west + length * i / bays
    rod(g, [x, .012, z], [x, .98, z], .034, paint, 12)
    rod(g, [x, .98, z], [x, .996, z], .041, worn, 12)
    rod(g, [x, .996, z], [x, 1.016, z], .022, worn, 12)
    rod(g, [x, 0, z], [x, .014, z], .075, rust, 12)
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2 + .78
      rod(g, [x + Math.cos(a) * .055, .014, z + Math.sin(a) * .055], [x + Math.cos(a) * .055, .028, z + Math.sin(a) * .055], .009, worn, 6)
    }
    for (const y of [.2, .86]) rod(g, [x, y - .035, z], [x, y + .035, z], .042, r() < .4 ? rust : paint, 12)
  }
  for (const y of [.2, .86]) rod(g, [west, y, z], [east, y, z], .022, paint, 10)
  for (let i = 0; i < bays; i++) {
    const from = west + length * i / bays, bay = length / bays
    const count = Math.floor(bay / .14), knocked = r() < .45 ? 1 + Math.floor(r() * (count - 2)) : -1
    for (let k = 1; k < count; k++) {
      const x = from + bay * k / count
      // Here and there a bar has been kicked out of true.
      const bend = k === knocked ? (r() - .5) * .11 : 0
      if (bend) {
        rod(g, [x, .2, z], [x + bend, .52, z + bend * .5], .009, rust, 6)
        rod(g, [x + bend, .52, z + bend * .5], [x, .86, z], .009, rust, 6)
      } else rod(g, [x, .2, z], [x, .86, z], .009, paint, 6)
    }
  }
  return g
}
