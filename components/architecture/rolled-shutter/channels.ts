import * as T from 'three'
import { box, random, rod } from '../../../engine/objects'

// The two side channels of a roller shutter, from the paving `floor` up to `head`. Each is a pressed U that
// holds the curtain and bottom rail between its lips, greased where they slide, cleated back to the jamb face
// at x `backing`, shod at the foot and rusted where the wet stands. x is the coil's axle.
export function channels(g: T.Group, x: number, from: number, to: number, floor: number, head: number, backing: number,
  sheet: T.Material, iron: T.Material, rust: T.Material, seed: number) {
  const r = random(seed + 7), height = head - floor, mid = floor + height / 2
  const grease = new T.MeshStandardMaterial({ color: '#211c14', roughness: .38, metalness: .3 })
  const grit = new T.MeshStandardMaterial({ color: '#4c4438', roughness: 1 })
  for (const [z, s] of [[from, 1], [to, -1]]) {
    const at = z + s * .02
    box(g, [x - .0435, mid, at - s * .014], [.099, height, .008], sheet)
    // The lips stop a little short of the back plate at both ends, so their ends are not in one plane with its ends.
    for (const dx of [-.09, .004]) box(g, [x + dx, mid, at], [.006, height - .006, .03], sheet)
    // Old grease dragged down the web by the curtain's ends, heaviest low down.
    box(g, [x - .072, mid, at - s * .0096], [.014, height - .05, .001], grease)
    box(g, [x - .066, floor + .2, at - s * .0092], [.034, .34, .001], grease)
    for (let y = floor + .12; y < head - .04; y += .34) {
      rod(g, [x - .093, y, at + s * .004], [x - .098, y, at + s * .004], .008, iron, 10)
      box(g, [x - .0982, y, at + s * .004], [.0008, .011, .0022], '#14110c')
    }
    // Iron cleats carry the channel off the jamb: a web back to the timber and a screwed tab on its face.
    for (const rise of [.5, 1.16, 1.76]) {
      const y = floor + rise, reach = backing - x - .007
      if (reach > .002) box(g, [x + .007 + reach / 2, y, at - s * .004], [reach, .045, .005], iron)
      box(g, [backing - .002, y, at + s * .012], [.004, .045, .032], iron)
      rod(g, [backing - .004, y, at + s * .018], [backing - .008, y, at + s * .018], .0065, rust, 8)
    }
    for (let i = 0; i < 22; i++) box(g, [x - .0935, floor + .025 + r() ** 2.4 * .46, at + (r() - .5) * .022], [.0012, .01 + r() * .045, .003 + r() * .012], rust)
    box(g, [x - .043, floor + .007, at], [.114, .014, .046], rust)
    // Grit and flakes of paint packed into the mouth of the track.
    for (let i = 0; i < 34; i++) {
      const size = .003 + r() ** 2 * .009
      box(g, [x - .1 + r() * .11, floor + .014 + size * .2, at + s * (r() * r() * .05 - .008)], [size, size * .5, size * (.6 + r())], i % 4 ? grit : rust).rotation.y = r() * 3
    }
  }
}
