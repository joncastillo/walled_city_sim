import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'
import { aged } from '../../../materials/oxidation'

// Depth for a painted tenement face: slab edges, window sills and hoods, drain pipes,
// washing poles and a shopfront canopy. Lines follow the four-bay, eight-storey paintings.
// Metres in the face's own frame: origin at the foot of its middle, X across, +Z out of the wall.
export type Relief = { render: string, trim: string, seed: number }

export function facadeRelief(width: number, height: number, floors: number, { render, trim, seed }: Relief) {
  const g = new T.Group(), r = random(seed * 449 + 7), storey = height / Math.min(floors, 8), rows = Math.min(floors, 8)
  const lit = (color: string) => new T.MeshLambertMaterial({ color, emissive: new T.Color(color).multiply(new T.Color(0x302420)) })
  const slab = lit(render), sill = lit(trim), dark = lit('#2b2c2a'), iron = aged('#4d4a42'), bay = width / 4
  for (let k = 1; k <= rows; k++) {
    box(g, [0, k * storey - .06, .06], [width + .06, .13, .12], slab)
    box(g, [0, k * storey - .135, .05], [width + .02, .025, .1], dark)
  }
  for (let k = 1; k < rows; k++) for (let i = 0; i < 4; i++) {
    const x = -width / 2 + (i + .5) * bay, y = k * storey + storey * .24, w = bay * .86
    box(g, [x, y, .085], [w + .08, .06, .17], sill)
    for (const s of [-1, 1]) box(g, [x + s * w * .4, y - .09, .04], [.07, .13, .08], sill)
    box(g, [x, y + storey * .55, .09], [w + .12, .05, .18], slab)
    const roll = r()
    if (roll < .16) {
      // Washing poles pushed out on brackets, with a few things pegged on them.
      for (const s of [-1, 1]) rod(g, [x + s * w * .45, y + .55, 0], [x + s * w * .45, y + .55, .5], .018, iron, 5)
      rod(g, [x - w * .5, y + .56, .46], [x + w * .5, y + .56, .46], .016, sill, 5)
      for (let c = 0, n = 3 + Math.floor(r() * 4); c < n; c++) {
        const h = .3 + r() * .4
        box(g, [x - w * .4 + c * w * .8 / n, y + .54 - h / 2, .46], [.18 + r() * .14, h, .012], lit(['#d9d6cc', '#38445c', '#8c3f34', '#c2a25c', '#6d8a84'][Math.floor(r() * 5)]))
      }
    } else if (roll < .34) {
      // A barred box of iron round the lower half of the window.
      for (const h of [.04, .5]) {
        rod(g, [x - w / 2, y + h, .24], [x + w / 2, y + h, .24], .016, iron, 5)
        for (const s of [-1, 1]) rod(g, [x + s * w / 2, y + h, 0], [x + s * w / 2, y + h, .24], .016, iron, 5)
      }
      for (let c = 0; c <= 12; c++) rod(g, [x - w / 2 + c * w / 12, y, .24], [x - w / 2 + c * w / 12, y + .5, .24], .008, iron, 4)
    }
  }
  for (const x of [-width / 2 + .12, 0, width / 2 - .12]) {
    rod(g, [x, .2, .1], [x, rows * storey, .1], .055, slab, 8)
    for (let k = 1; k <= rows; k++) box(g, [x, k * storey - .3, .08], [.16, .06, .14], dark)
  }
  // The canopy over the pavement shops, on tie rods.
  box(g, [0, storey * .93, .55], [width, .1, 1.1], slab)
  box(g, [0, storey * .93 - .1, 1.08], [width - .004, .16, .05], sill)
  for (let i = 0; i <= 4; i++) {
    const x = -width / 2 + i * bay * .999 + (i === 0 ? .08 : i === 4 ? -.08 : 0)
    rod(g, [x, storey * 1.3, .02], [x, storey * .95, 1], .014, iron, 5)
    box(g, [x, storey * .45, .08], [.3, storey * .9, .16], slab)
  }
  return g
}
