import * as T from 'three'
import { electrolytic, ferriteAerial, partFinishes, resistor, transistor, valve } from '../../../../components/props/electronic-parts'
import { shelfTag } from '../../../../components/retail/shelf-tag'
import { paintedMap } from '../../../../materials/painted'
import { box, random, rod, wire } from '../../../../engine/objects'
import { partsCabinet } from '../../../../components/props/electronic-parts/cabinet'

// The loose stock of the bench, in the stall's frame: parts shaken out on the newspaper, spare valves standing
// in their row and lying by their cartons, a board out of a set, a screw tray and a drawer cabinet.
export function radioParts(g: T.Group, strew: () => number) {
  const r = random(833), f = partFinishes(), top = .851
  // Strewn along the front of the paper. The stall's own stream is drawn as before, so later stock stays put.
  for (let i = 0; i < 46; i++) {
    const x = 2.75 + strew() * 1.35, z = -4.76 + strew() * .09
    const [a, b, c] = i % 3 ? [strew(), strew(), strew()] : [.5, .5, .5]
    // The soldering kit has this stretch of the paper.
    if (x > 2.89 && x < 3.53 && z < -4.69) continue
    if (i % 3 === 1) resistor(g, x, top, z, c * 6.3, i)
    else if (i % 3 === 2) a > .5 ? transistor(g, x, top, z, c * 6.3) : electrolytic(g, x, top, z, .004 + b * .003, .01 + a * .008, ['#2c4a7a', '#1c1a18', '#8a8c84'][i % 3])
    else rod(g, [x, top, z], [x, top + .006, z], .0045, i % 2 ? f.tin : f.copper, 8)
  }
  ferriteAerial(g, 3.66, top, -4.685, .12)
  for (let i = 0; i < 9; i++) valve(g, 3.62 + (i % 5) * .044 + (r() - .5) * .008, top, -4.86 + Math.floor(i / 5) * .055, .038 + r() * .028)
  valve(g, 3.86, top, -4.765, .05, true, .5)
  // Two cartons the spares came in, one with its flap up.
  for (const [x, z, yaw, open] of [[3.9, -4.83, .3, 0], [3.845, -4.865, -.2, 1]]) {
    const carton = new T.Group()
    box(carton, [0, .038, 0], [.033, .076, .033], '#c79a3c')
    box(carton, [0, .038, .0168], [.033, .03, .0006], '#8e2a1e')
    box(carton, [0, .048, .0172], [.024, .004, .0006], '#e8dab2')
    if (open) box(carton, [0, .08, -.022], [.032, .002, .03], '#b58a36').rotation.x = .9
    carton.position.set(x, top, z)
    carton.rotation.y = yaw
    g.add(carton)
  }
  // A printed circuit board out of a set, its parts still soldered on.
  const board = new T.MeshStandardMaterial({ color: '#4f9a62', map: paintedMap('circuit', 'color'), roughness: .42 })
  box(g, [2.82, .854, -4.9], [.17, .0032, .12], board)
  const up = .8556
  for (let i = 0; i < 22; i++) resistor(g, 2.75 + (i % 6) * .028 + r() * .008, up, -4.945 + Math.floor(i / 6) * .024 + r() * .006, i % 3 ? 0 : Math.PI / 2, i)
  for (const [x, z, rad] of [[2.768, -4.868, .008], [2.8, -4.855, .006], [2.885, -4.945, .007], [2.89, -4.9, .0095]]) electrolytic(g, x, up, z, rad, rad * 2.6)
  for (const [x, z] of [[2.845, -4.855], [2.862, -4.872], [2.82, -4.862]]) transistor(g, x, up, z, r() * 6)
  // Intermediate frequency cans and the little output transformer.
  for (const x of [2.83, 2.858]) { box(g, [x, up + .009, -4.945], [.017, .018, .017], f.tin); rod(g, [x, up + .018, -4.945], [x, up + .0195, -4.945], .004, '#c44a2a', 8) }
  box(g, [2.878, up + .011, -4.862], [.022, .022, .026], f.plate)
  wire(g, [[2.74, .856, -4.87], [2.71, .852, -4.85], [2.69, .852, -4.89], [2.72, .852, -4.94]], .0016, '#b3271e')

  // Divided tray of screws, springs and grub screws.
  for (const [dx, dz, w, d] of [[0, -.06, .2, .006], [0, .06, .2, .006], [-.1, 0, .006, .12], [0, 0, .006, .12], [.1, 0, .006, .12]])
    box(g, [2.56 + dx, .862, -4.8 + dz], [w, .032, d], '#7f837a')
  box(g, [2.56, .849, -4.8], [.2, .004, .12], '#66695f')
  for (let i = 0; i < 90; i++) {
    const x = 2.47 + r() * .175, z = -4.85 + r() * .1, a = r() * 6.3, y = .852 + r() * .006
    const to: [number, number, number] = [x + Math.cos(a) * .011, y + r() * .004, z + Math.sin(a) * .011]
    const metal = x > 2.56 ? f.copper : f.tin
    rod(g, [x, y, z], to, .0011, metal, 5)
    if (i % 2) rod(g, [x, y, z], [x + Math.cos(a) * .0016, y, z + Math.sin(a) * .0016], .0027, metal, 7)
  }

  const cabinet = partsCabinet()
  cabinet.position.set(3.7, .845, -5.25)
  g.add(cabinet)
  const note = shelfTag('\u96f6\u4ef6\u52ff\u52d5', '\u2022', .075)
  note.position.set(3.7, 1.095, -5.19)
  note.rotation.z = -.05
  g.add(note)
}
