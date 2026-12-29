import * as T from 'three'
import { box, rod, wire } from '../../../../../../../engine/objects'
import { aged } from '../../../../../../materials/oxidation'
import { enamel } from '../../../../../../components/signs/enamel'
import { numberPlate1A } from './number-plate'
import { corridor, doorZ, lot } from '../../plan'
import type { WingKit } from '../../kit'
import { cableHangers } from './cable-hangers'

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
  if (bay === 0) {
    const plate = numberPlate1A()
    plate.position.y = .158
    plate.rotation.y = -Math.PI / 2
    g.add(plate)
  } else {
    const plate = enamel('1' + 'ABC'[bay], .143, .076, '#294441', '#f4edd7', 0, '', .25)
    plate.position.set(-.005, .158, 0)
    plate.rotation.y = -Math.PI / 2
    g.add(plate)
    box(g, [-.0025, .158, 0], [.005, .076, .143], brass)
    for (const side of [-1, 1]) {
      rod(g, [-.005, .158, side * .058], [-.009, .158, side * .058], .0045, brass, 8)
    }
  }
  for (const side of [-1, 1]) {
    rod(g, [-.02, -2.05, side * .455], [-.02, 0, side * .455], .006, timber, 8)
  }
  return g
}

// Swing in on the south jamb to leave a clear turn into the toilet on the north side.
// The frame made by wallZ projects 70 mm from the corridor centre line.
export function openEntrance({ g, span, solid, wood, iron }: WingKit, n: number, bay: number, y: number) {
  const hinge = corridor + .072, end = hinge + .832
  const front = doorZ(bay) + .42, back = front + .044
  span(hinge, end, front, back, y + .012, y + 2.044, wood)
  solid(n, hinge, end, front, back)
  for (const lift of [.19, 1.03, 1.76]) {
    rod(g, [hinge, y + lift, front], [hinge, y + lift + .09, front], .007, iron, 8)
  }
  for (const face of [front, back]) {
    const out = face === front ? -1 : 1
    const grip = face + out * .028, slip = face + out * .003
    span(end - .132, end - .082, Math.min(face, grip), Math.max(face, grip), y + .98, y + 1.03, iron)
    span(hinge + .326, hinge + .506, Math.min(face, slip), Math.max(face, slip), y + 1.45, y + 1.72, '#a3241c')
  }
}

// The risers pass in front of the overhead runs. Allow 22 mm between
// the iron sleeve and the outermost horizontal supply.
export const riserX = lot.west + .18

export function corridorHardware() {
  const g = new T.Group()
  g.name = 'Pipe couplings and shelf brackets'
  const iron = aged('#474539'), wall = lot.west
  for (const z of [-16.4, -13.1, -9.26]) {
    const brass = aged('#826548')
    for (const at of [.45, 1.84]) {
      const mid = at + .032
      rod(g, [riserX, at, z], [riserX, at + .064, z], .036, iron, 12)
      for (const y of [at, at + .06]) rod(g, [riserX, y, z], [riserX, y + .004, z], .039, brass, 12)
      rod(g, [wall, mid, z], [wall + .012, mid, z], .045, iron, 12)
      rod(g, [wall + .012, mid, z], [riserX - .034, mid, z], .01, iron, 8)
    }
    rod(g, [riserX, 0, z], [riserX, .025, z], .054, iron, 12)
    rod(g, [riserX, 2.49, z], [riserX, 2.52, z], .046, iron, 12)
  }
  g.add(cableHangers(wall))
  for (let z = lot.north + .6; z < lot.south - .5; z += 1.4) {
    for (const [dx, y, radius] of [[.05, 2.42, .03], [.1, 2.34, .022]]) {
      rod(g, [wall + dx, y, z - .011], [wall + dx, y, z + .011], radius + .004, iron, 10)
      rod(g, [wall, y, z], [wall + dx - radius, y, z], .006, iron, 6)
    }
  }
  for (const z of [-11.47, -10.89]) {
    box(g, [wall + .105, .89, z], [.21, .02, .025], iron)
    rod(g, [wall, .73, z], [wall + .186, .88, z], .012, iron, 8)
  }
  return g
}

export { plant } from './plant'
