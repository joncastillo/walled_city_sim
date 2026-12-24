import * as T from 'three'
import { box, random, rod } from '../../../engine/objects'
import { paintedMap } from '../../../materials/painted'

// The chassis board along the floor of an opened set, at height y: cans, valves, line transformer and small parts.
export function chassisBoard(y: number) {
  const g = new T.Group(), r = random(5519)
  const metal = new T.MeshStandardMaterial({ color: '#b4b7b0', roughness: .34, metalness: .8 })
  const steel = new T.MeshStandardMaterial({ color: '#86887f', roughness: .5, metalness: .65 })
  const board = new T.MeshStandardMaterial({ color: '#c28a4e', map: paintedMap('circuit', 'color'), roughness: .55 })
  const glass = new T.MeshPhongMaterial({ color: '#cfe0e0', transparent: true, opacity: .38, depthWrite: false, shininess: 120, specular: '#ffffff' })
  // Folded steel tray with the printed board standing just above it.
  box(g, [.02, y + .006, .052], [.3, .012, .13], steel)
  box(g, [.02, y + .014, .117], [.3, .02, .003], steel)
  for (const x of [-.11, .15]) rod(g, [x, y + .014, .117], [x, y + .014, .121], .0045, metal, 8)
  const top = y + .022
  box(g, [.02, top - .002, .05], [.28, .004, .115], board)
  // Electrolytic cans in coloured sleeves.
  for (const [x, z, tall, rad, tone] of [[-.085, .082, .052, .015, '#2c4a7a'], [-.05, .09, .036, .012, '#1c1a18'], [.0, .022, .058, .017, '#8a8c84'], [.092, .095, .03, .009, '#2c4a7a']] as const) {
    rod(g, [x, top, z], [x, top + tall, z], rad, tone, 18)
    rod(g, [x, top + tall, z], [x, top + tall + .003, z], rad * .86, metal, 18)
    box(g, [x, top + tall * .5, z + rad], [rad * .35, tall * .8, .0008], '#d9d2bd')
  }
  // Valves in their sockets, the glass silvered at the crown.
  for (const [x, z, tall] of [[-.1, .032, .058], [-.062, .042, .046], [.052, .03, .052]] as const) {
    rod(g, [x, top, z], [x, top + .014, z], .017, '#2a241e', 16)
    rod(g, [x, top + .014, z], [x, top + .014 + tall, z], .0135, glass, 16)
    box(g, [x, top + .018 + tall * .4, z], [.012, tall * .6, .006], steel)
    const dome = new T.Mesh(new T.SphereGeometry(.0135, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), metal)
    dome.position.set(x, top + .014 + tall, z)
    g.add(dome)
  }
  // Line output transformer: black ferrite frame around a waxed winding.
  box(g, [.145, top + .004, .03], [.06, .008, .06], '#1c1a18')
  rod(g, [.145, top + .008, .03], [.145, top + .068, .03], .025, '#6e4a22', 20)
  for (let i = 0; i < 5; i++) rod(g, [.145, top + .016 + i * .01, .03], [.145, top + .019 + i * .01, .03], .027, '#2a1c10', 20)
  box(g, [.145, top + .074, .03], [.016, .012, .062], '#35302a')
  // Heat sink, fuse in clips, adjustment pots.
  for (let i = 0; i < 7; i++) box(g, [.06 + i * .006, top + .018, .085], [.0022, .036, .034], metal)
  rod(g, [-.025, top + .008, .103], [.02, top + .008, .103], .0055, glass, 10)
  for (const x of [-.028, .023]) box(g, [x, top + .006, .103], [.008, .012, .013], metal)
  for (const x of [.038, .062, .12]) {
    rod(g, [x, top, .106], [x, top + .01, .106], .0085, '#d8d2c0', 12)
    box(g, [x, top + .0105, .106], [.012, .001, .002], '#3a342a').rotation.y = x * 40
  }
  // Resistors with colour bands, ceramic discs and film capacitors.
  for (let i = 0; i < 46; i++) {
    const x = -.11 + r() * .23, z = .005 + r() * .1, turn = r() < .5
    if (i % 4 === 0) rod(g, [x, top + .008, z - .0018], [x, top + .008, z + .0018], .007, '#c9762a', 12)
    else if (i % 7 === 3) box(g, [x, top + .008, z], [.014, .014, .007], i % 2 ? '#a5431f' : '#35704c')
    else {
      const at = (t: number): [number, number, number] => turn ? [x + t, top + .0045, z] : [x, top + .0045, z + t]
      rod(g, at(-.011), at(.011), .0007, metal, 4)
      rod(g, at(-.006), at(.006), .0032, '#c2a06a', 8)
      for (const [b, tone] of [[-.003, '#6a2a1a'], [0, ['#1c1a16', '#b3271e', '#2c4a7a'][i % 3]], [.003, '#c4a23a']] as const)
        rod(g, at(b - .0007), at(b + .0007), .0034, tone, 8)
    }
  }
  return g
}
