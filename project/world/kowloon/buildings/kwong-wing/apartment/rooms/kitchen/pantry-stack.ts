import * as T from 'three'
import { rod } from '../../../../../../../../engine/objects'
import { bend, metal, soft, turned } from '../../../../../../../components/household/fittings'

// Grand panoramas 1 and 5 show tightly packed household storage extending
// above shoulder height. The metal lunch carriers themselves are inferred.
export function tiffin(g: T.Group, x: number, y: number, z: number, count: number) {
  const tin = metal('#7c817c'), clasp = metal('#525952')
  const lid = y + .056 * count
  for (let i = 0; i < count; i++) {
    turned(g, 'Lunch carrier tier', [x, y + .056 * i, z], [
      [0, 0], [.052, 0], [.059, .008], [.059, .049],
      [.062, .051], [.062, .056], [0, .056],
    ], tin, 24)
    turned(g, 'Tier seam', [x, y + .056 * i, z],
      [[.059, .046], [.06, .049], [.059, .05]], clasp, 24)
  }
  turned(g, 'Carrier lid', [x, lid, z], [
    [.062, 0], [.062, .006], [.054, .012], [.021, .014], [0, .014],
  ], tin, 24)
  for (const sign of [-1, 1]) {
    const edge = x + .063 * sign
    soft(g, 'Spring clip', [edge, (y + lid) / 2 + .007, z], [.006, lid - y + .011, .015], .002, clasp)
    rod(g, [edge, lid + .008, z - .012], [edge, lid + .008, z + .012], .005, clasp)
  }
  bend(g, 'Carrier handle', [
    [x - .063, lid + .008, z], [x - .05, lid + .045, z], [x, lid + .048, z],
    [x + .05, lid + .045, z], [x + .063, lid + .008, z],
  ], .004, clasp)
}

export function vacuumFlask(g: T.Group, x: number, y: number, z: number, tint: string) {
  const paint = metal(tint), cap = metal('#9d9782')
  turned(g, 'Vacuum flask', [x, y, z], [
    [0, 0], [.049, 0], [.055, .006], [.055, .186], [.052, .194],
    [.037, .21], [.036, .22], [0, .22],
  ], paint, 24)
  for (const h of [.005, .169, .18])
    turned(g, 'Flask bead', [x, y + h, z], [[.055, 0], [.056, .001], [.056, .005], [.055, .006]], cap, 24)
  turned(g, 'Flask cup', [x, y + .219, z], [
    [.035, 0], [.041, 0], [.04, .047], [.036, .051], [0, .051],
  ], cap)
  bend(g, 'Flask handle', [
    [x, y + .159, z + .054], [x, y + .154, z + .085], [x, y + .076, z + .085],
    [x, y + .064, z + .053],
  ], .007, '#4f3c2c')
}
