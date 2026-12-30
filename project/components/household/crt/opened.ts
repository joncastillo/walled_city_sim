import * as T from 'three'
import { box, random, rod, wire, type XYZ } from '../../../../engine/objects'
import { casing, glass } from './wear'
import { bowed, feet, shell } from './case'
import { pictureTube, yokePinX } from './opened-tube'
import { chassisBoard } from './opened-chassis'

// A table television with its back taken off: the cabinet hollow, the tube, yoke, chassis and speaker inside.
// Base at the origin. The screen faces -Z and the open back +Z, toward whoever is repairing it. About .47 x .4 x .3 m.
export function openedSet() {
  const g = new T.Group(), r = random(1703)
  g.name = 'Opened CRT'
  const veneer = casing('#5a3a28', 'used', true), moulded = casing('#2c2926', 'used')
  const inside = new T.MeshStandardMaterial({ color: '#6e5338', roughness: .9 })
  const metal = new T.MeshStandardMaterial({ color: '#a7a9a2', roughness: .38, metalness: .8 })
  const w = .47, h = .352, d = .26, wall = .014, base = .034
  const turned = new T.Group()
  turned.rotation.y = Math.PI
  g.add(turned)
  // Feet and plinth as on the closed sets; the plinth is shared with the front.
  feet(g, .19, .1)
  shell(g, [0, .024, 0], [w - .04, .022, d - .02], .005, moulded)
  const panel = (at: XYZ, size: XYZ) => shell(g, at, size, .006, veneer)
  panel([0, base + wall / 2, 0], [w, wall, d])
  panel([0, base + h - wall / 2, 0], [w, wall, d])
  for (const s of [-1, 1]) {
    panel([s * (w - wall) / 2, base + h / 2, 0], [wall, h - wall * 1.6, d])
    // Bare inner face of the ply and the glued corner blocks.
    box(g, [s * (w / 2 - wall - .001), base + h / 2, 0], [.002, h - wall * 2, d - .012], inside)
    for (const y of [base + wall + .012, base + h - wall - .012]) box(g, [s * (w / 2 - wall - .014), y, d / 2 - .03], [.022, .022, .03], inside)
  }
  for (const y of [base + wall + .001, base + h - wall - .001]) box(g, [0, y, 0], [w - wall * 2, .002, d - .012], inside)
  // The rebate the back sat in: a strip of bare ply round the opening, inside the finished edge.
  for (const s of [-1, 1]) {
    box(g, [0, base + h / 2 + s * (h / 2 - wall + .0025), d / 2 + .0002], [w - wall * 2 + .01, .005, .0012], inside)
    box(g, [s * (w / 2 - wall + .0025), base + h / 2, d / 2 + .0002], [.005, h - wall * 2, .0012], inside)
  }
  // Brass screw bosses that held the back.
  const brass = new T.MeshStandardMaterial({ color: '#a8843c', roughness: .4, metalness: .85 })
  for (const x of [-w / 2 + .022, w / 2 - .022]) for (const y of [base + .024, base + h - .024]) {
    rod(g, [x, y, d / 2 - .016], [x, y, d / 2 + .002], .009, inside, 10)
    rod(g, [x, y, d / 2 + .002], [x, y, d / 2 + .0035], .0038, brass, 10)
    box(g, [x, y, d / 2 + .004], [.0055, .0012, .0006], '#22180c')
  }
  // The front, seen from the far side: surround, mask and grey glass, two knobs.
  shell(turned, [0, base + h / 2, d / 2 + .008], [w + .014, h + .012, .026], .012, moulded)
  const screen = new T.Mesh(bowed(.31, .25, .02), glass('#4a5c5c', 'used'))
  screen.position.set(-.055, base + h / 2, d / 2 + .0215)
  turned.add(screen)
  for (const y of [.27, .2]) rod(turned, [.17, y, d / 2 + .02], [.17, y, d / 2 + .042], .024, metal, 20)

  const tube = pictureTube()
  tube.position.set(.055, base + h / 2 + .012, -d / 2 + .004)
  g.add(tube)
  g.add(chassisBoard(base + wall))
  // Loudspeaker on the side: steel basket, paper cone behind and a ferrite magnet.
  const spk = new T.Group()
  spk.position.set(-w / 2 + wall + .006, base + .2, -.02)
  spk.rotation.z = -Math.PI / 2
  g.add(spk)
  const basket = new T.Mesh(new T.CylinderGeometry(.025, .058, .036, 24, 1, true), new T.MeshStandardMaterial({ color: '#4c4a44', roughness: .5, metalness: .7, side: T.DoubleSide }))
  basket.position.y = .018
  spk.add(basket)
  rod(spk, [0, .036, 0], [0, .056, 0], .029, '#1e1c1a', 24)
  rod(spk, [0, .056, 0], [0, .062, 0], .022, metal, 24)
  // The mains transformer beside it: stacked iron leaves around a copper winding.
  for (let i = 0; i < 9; i++) box(g, [-.166 + i * .0052, base + wall + .056, .062], [.004, .062, .066], '#3c3f3e')
  shell(g, [-.145, base + wall + .056, .062], [.064, .034, .05], .012, new T.MeshStandardMaterial({ color: '#8a5326', roughness: .45, metalness: .6 }))
  for (const x of [-.176, -.115]) box(g, [x, base + wall + .056, .062], [.004, .07, .072], metal)
  // Harness: loose coloured leads from board to yoke, tube base, speaker and transformer.
  const colours = ['#b3271e', '#d0a02c', '#2c4a7a', '#2a6a46', '#d8d2c0', '#1a1816']
  // Four-way plug on the outside of the tray lip. Keep the leads above the heat sink.
  box(g, [.101, .066, .1206], [.046, .009, .004], '#997952')
  for (let i = 0; i < 14; i++) {
    const from: XYZ = [-.11 + r() * .24, base + wall + .03 + r() * .02, .02 + r() * .08]
    const to: XYZ = [
      [tube.position.x + yokePinX(i / 4), tube.position.y - .0615, tube.position.z + .15],
      [.055, base + h / 2 + .01, .098], [-.2, base + .2, -.02], [-.145, base + .12, .062],
    ][i % 4] as XYZ
    const bend: XYZ = [
      (from[0] + to[0]) / 2 + (r() - .5) * .06,
      Math.min(from[1], to[1]) - .004 - r() * .03,
      (from[2] + to[2]) / 2 + .02 + r() * .04,
    ]
    // Keep the random sequence for the other looms.
    const path: XYZ[] = [from, bend, to]
    if (i % 4 === 0) {
      const x = .101 + yokePinX(i / 4)
      path.splice(0, 2, [x, .066, .1227], [x, .066, .13], [x, .071, .135], [x, .111, .128],
        [to[0] + .022, .126, .069], [to[0], to[1] - .016, to[2]])
    }
    wire(g, path, .0022, colours[i % colours.length])
  }
  // The thick red lead from the line transformer to the sucker on the side of the tube.
  wire(g, [[.165, base + wall + .1, .02], [.2, base + .22, .035], [.165, base + .31, -.01], [.118, base + h / 2 + .09, -.045]], .0055, '#8e1f18')
  const cap = new T.Mesh(new T.SphereGeometry(.022, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), new T.MeshStandardMaterial({ color: '#8e1f18', roughness: .5 }))
  cap.scale.y = .45
  cap.position.set(.118, base + h / 2 + .09, -.045)
  cap.rotation.z = -.7
  g.add(cap)
  // Settled dust on the floor of the cabinet.
  for (let i = 0; i < 60; i++) box(g, [(r() - .5) * .4, base + wall + .0022, (r() - .5) * .22], [.003 + r() * .012, .0012, .003 + r() * .01], i % 3 ? '#7d7466' : '#958b7a')
  return g
}

