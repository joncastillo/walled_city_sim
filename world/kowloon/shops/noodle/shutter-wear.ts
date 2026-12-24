import type * as T from 'three'
import { box, random, rod, wire } from '../../../../engine/objects'

// Rolled slats with their lift handles and locks, end plates on the coil, rust, and the hook pole that pulls it down.
export function shutterWear(g: T.Group, x: number, z: number, half: number) {
  const r = random(2209)
  for (const end of [-1, 1]) {
    box(g, [x - .03, 2.02, z + end * (half - .008)], [.19, .19, .012], '#3f4a44')
    rod(g, [x - .06, 2.02, z + end * (half - .02)], [x - .06, 2.02, z + end * (half + .004)], .022, '#77726a', 12)
  }
  for (let i = 0; i < 3; i++) rod(g, [x - .066, 1.93 - i * .052, z - half + .04], [x - .066, 1.93 - i * .052, z + half - .04], .006, '#8a968e', 8)
  for (const s of [-1, 1]) {
    wire(g, [[x - .076, 1.815, z + s * half * .4 - .05], [x - .1, 1.79, z + s * half * .4 - .035], [x - .1, 1.79, z + s * half * .4 + .035], [x - .076, 1.815, z + s * half * .4 + .05]], .006, '#2e2c28')
    box(g, [x - .075, 1.8, z + s * (half - .12)], [.008, .03, .07], '#8a7a52')
  }
  for (let i = 0; i < 70; i++) {
    const y = i % 2 ? 1.8 + r() * .16 : .06 + r() ** 2 * .5
    const at = i % 2 ? z + (r() - .5) * half * 1.8 : z + (i % 4 ? -1 : 1) * (half - .02)
    box(g, [x - (i % 2 ? .068 : .018), y, at], [.002, .006 + r() * .04, .004 + r() * (i % 2 ? .018 : .012)], i % 3 ? '#7a4020' : '#9a5a2a')
  }
  wire(g, [[x - .09, .01, z + half - .08], [x - .03, 1.62, z + half - .06], [x - .06, 1.68, z + half - .06], [x - .1, 1.65, z + half - .06]], .009, '#55524a')
  rod(g, [x - .092, .01, z + half - .08], [x - .07, .6, z + half - .074], .016, '#7a5530', 10)
}
