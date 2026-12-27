// The long offering table laid before the shrine, where worshippers set down what they bring.
import * as T from 'three'
import { random } from '../../../../engine/objects'
import { brass, cloth, gilt, Parts, rosewood } from './kit'
import { candle, censer, cups, joss, oranges, peaches } from './offerings'
import { embroidery } from './shrine'

export function offeringTable(seed: number) {
  const p = new Parts(), rand = random(seed * 977 + 5), w = .92, d = .38, top = .7
  p.box(rosewood(), [w, .035, d], [0, top - .0175, 0], .012)
  p.box(rosewood(), [w - .05, .05, d - .06], [0, top - .055, 0])
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      const lx = x * (w / 2 - .055), lz = z * (d / 2 - .055)
      p.turned(rosewood(), [[0, 0], [.032, 0], [.034, .02], [.018, .05], [.022, .12], [.027, .3], [.02, .46], [.03, .5], [.03, .52], [0, .52]], [lx, 0, lz], 14)
      p.box(rosewood(), [.055, .13, .055], [lx, top - .11, lz])
    }
    p.bar(rosewood(), [x * (w / 2 - .055), .18, -d / 2 + .055], [x * (w / 2 - .055), .18, d / 2 - .055], .014)
  }
  p.bar(rosewood(), [-w / 2 + .055, .18, 0], [w / 2 - .055, .18, 0], .014)
  // The front cloth, pinned under the top, with its gold fringe.
  const z = d / 2 + .012
  p.add(embroidery(seed % 2 ? 'offer-a' : 'offer-b', 840, 270, seed % 2 ? '福壽康寧' : '添福添壽'), cloth(w - .06, .27, 6, .007), [0, top - .03, z])
  for (let i = 0; i < 72; i++) {
    const u = i / 71, x = (u - .5) * (w - .07), zz = z + Math.sin(u * Math.PI * 12) * .009
    p.bar(gilt(), [x, top - .3, zz], [x, top - .345, zz], .0024, .0016, 4)
  }
  p.add(brass(), new T.CylinderGeometry(.006, .006, w - .05, 8).rotateZ(Math.PI / 2), [0, top - .028, z - .004])

  for (const s of [-1, 1]) candle(p, [s * .41, top, .04], .13 + rand() * .06)
  const [a, b] = seed % 2 ? [oranges, peaches] : [peaches, oranges]
  a(p, [-.25, top, .02 + rand() * .04])
  b(p, [.25, top, rand() * .04])
  censer(p, [0, top, -.05], .048, 12, rand)
  cups(p, [0, top, .11], .055)
  joss(p, [seed % 2 ? .13 : -.13, top, -.11], rand)
  return p.group()
}
