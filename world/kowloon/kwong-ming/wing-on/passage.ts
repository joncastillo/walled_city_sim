import * as T from 'three'
import { box, random, rod, wire } from '../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'
import { enamel } from '../../../../components/signs/enamel'
import { corridor, doorZ, lot } from './plan'

// Surface-mounted fluorescent fitting, ceiling at y=0, tube along Z.
// Only the glass is luminous. Folded steel and ceramic sockets shade it.
export function batten(length: number, tube: T.Material) {
  const g = new T.Group(), half = length / 2, end = half - .035
  g.name = 'Fluorescent batten'
  const steel = aged('#a39d89'), black = aged('#433e36')
  box(g, [0, -.005, 0], [.07, .01, length], steel)
  rod(g, [0, -.027, -end], [0, -.027, end], .012, tube, 12)
  for (const side of [-1, 1]) {
    const z = side * (half - .015)
    box(g, [.033 * side, -.0115, 0], [.004, .003, length], black)
    box(g, [0, -.0185, z], [.036, .017, .03], steel)
    rod(g, [0, -.027, z - .015], [0, -.027, z + .015], .013, steel, 10)
    rod(g, [0, -.027, side * end], [0, -.027, side * (end + .005)], .013, black, 10)
    rod(g, [side * .024, -.01, z], [side * .024, -.012, z], .004, black, 6)
  }
  return g
}

// Raised mouldings above the old timber jambs. The enamel plates follow
// the same north-to-south labels as the building review.
export function doorTrim(bay: number) {
  const g = new T.Group(), timber = aged('#73563f'), brass = aged('#ac8457')
  g.name = 'Flat entrance ' + 'ABC'[bay]
  g.position.set(corridor - .05, 2.05, doorZ(bay))
  box(g, [-.01, .036, 0], [.02, .072, .98], timber)
  rod(g, [-.02, .059, -.495], [-.02, .059, .495], .008, timber, 8)
  const plate = enamel('1' + 'ABC'[bay], .143, .076, '#294441', '#f4edd7', 0, '', .25)
  plate.position.set(-.005, .158, 0)
  plate.rotation.y = -Math.PI / 2
  g.add(plate)
  box(g, [-.0025, .158, 0], [.005, .076, .143], brass)
  for (const side of [-1, 1]) {
    rod(g, [-.005, .158, side * .058], [-.009, .158, side * .058], .0045, brass, 8)
    rod(g, [-.02, -2.05, side * .455], [-.02, 0, side * .455], .006, timber, 8)
  }
  return g
}

export function corridorHardware() {
  const g = new T.Group()
  g.name = 'Pipe couplings and shelf brackets'
  const iron = aged('#474539'), wall = lot.west
  for (const z of [-16.4, -13.1, -9.26]) {
    for (const at of [.45, 1.84]) {
      rod(g, [wall + .06, at, z], [wall + .06, at + .064, z], .036, iron, 10)
      rod(g, [wall, at + .032, z], [wall + .03, at + .032, z], .009, iron, 6)
    }
  }
  for (const z of [-11.47, -10.89]) {
    box(g, [wall + .105, .89, z], [.21, .02, .025], iron)
    rod(g, [wall, .73, z], [wall + .186, .88, z], .012, iron, 8)
  }
  return g
}

// Terracotta rim, exposed soil and narrow folded leaves. The outer lip
// keeps the same 95 mm collision radius as the pot in the plan.
export function plant(seed: number) {
  const g = new T.Group(), r = random(seed)
  const profile = [[.058, 0], [.064, .004], [.064, .016], [.085, .215],
    [.093, .218], [.095, .223], [.095, .247], [.092, .25], [.08, .25], [.078, .226]]
  const rim = new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), 24)
  g.add(new T.Mesh(rim, aged('#9e5435')))
  rod(g, [0, .218, 0], [0, .226, 0], .078, '#39291b', 18)
  const greens = ['#536132', '#667537', '#3d562d'].map(color => new T.MeshLambertMaterial({ color, side: T.DoubleSide }))
  for (let i = 0; i < 26; i++) {
    const angle = r() * Math.PI * 2, out = r() * .09, high = .4 + r() * .35
    wire(g, [[0, .226, 0], [Math.cos(angle) * out * .5, high * .78, Math.sin(angle) * out * .5],
      [Math.cos(angle) * out, high, Math.sin(angle) * out]], .003, '#47603a')
    const geometry = new T.PlaneGeometry(1, 1, 2, 6), v = geometry.attributes.position
    const length = .072 + r() * .041, arch = r() * .044
    for (let j = 0; j < v.count; j++) {
      const t = .5 - v.getY(j), rib = 1 - Math.abs(v.getX(j)) * 2
      v.setXYZ(j, v.getX(j) * .05 * Math.sin(t * Math.PI), t * (.06 - t * arch) - rib * .007 * Math.sin(t * Math.PI), length * t)
    }
    // Leaves on the wall side turn up as they approach the plaster.
    geometry.rotateY(Math.PI / 2 - angle)
    const x = Math.cos(angle) * out
    for (let j = 0; j < v.count; j++) {
      const over = Math.max(0, x + v.getX(j) - .078)
      const bend = over - .016 * Math.tanh(over / .016)
      v.setXY(j, v.getX(j) - bend, v.getY(j) + bend)
    }
    geometry.computeVertexNormals()
    const leaf = new T.Mesh(geometry, greens[i % 3])
    leaf.position.set(x, high, Math.sin(angle) * out)
    g.add(leaf)
  }
  return g
}
