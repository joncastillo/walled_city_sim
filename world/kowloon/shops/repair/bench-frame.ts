import * as T from 'three'
import { box, rod } from '../../../../engine/objects'
import { contactShadow } from '../../../../components/vehicles/contact-shadow'
import { aged } from '../../../../materials/oxidation'

// The welded angle-iron stand: six legs on foot plates, a top frame the boards sit on, the shelf rails and
// a crossed brace at the back. Stall frame; the boards rest at y .82 and the shelf boards at y .225.
export function benchFrame(g: T.Group) {
  const iron = aged('#5a564b'), rust = aged('#5e3a24')
  const metal = new T.MeshStandardMaterial({ color: '#8d8b80', roughness: .45, metalness: .8 })
  for (const x of [2.24, 3.4, 4.56]) {
    for (const at of [-5.26, -4.68]) {
      const front = at > -5 ? 1 : -1
      box(g, [x, .41, at + front * .022], [.05, .82, .006], iron)
      // The second flange ends inside the first and is a hair shorter and further in, so the two share no face.
      box(g, [x - .0215, .41, at - front * .0015], [.006, .818, .047], iron)
      box(g, [x, .005, at], [.078, .01, .078], iron)
      // Mopping has taken the paint off the foot of each leg.
      box(g, [x, .047, at + front * .0254], [.0495, .074, .0006], rust)
      for (const s of [-.027, .027]) rod(g, [x + s, .01, at + s * .8], [x + s, .0135, at + s * .8], .0055, rust, 8)
      for (const y of [.21, .77]) rod(g, [x, y, at + front * .025], [x, y, at + front * .031], .008, metal, 8)
      const foot = contactShadow(.15, .15, .0055)
      foot.position.x = x
      foot.position.z = at
      g.add(foot)
    }
    box(g, [x, .21, -4.97], [.03, .03, .58], iron)
    box(g, [x, .775, -4.97], [.03, .03, .58], iron)
  }
  for (const [at, front] of [[-5.265, -1], [-4.6575, 1]]) {
    box(g, [3.4, .805, at], [2.37, .03, .005], iron)
    box(g, [3.4, .8175, at - front * .0135], [2.368, .004, .022], iron)
  }
  for (const at of [-5.245, -4.695]) box(g, [3.4, .21, at], [2.34, .032, .012], iron)
  rod(g, [2.25, .24, -5.268], [3.39, .76, -5.268], .008, iron, 8)
  rod(g, [3.41, .76, -5.268], [4.55, .24, -5.268], .008, iron, 8)
}
