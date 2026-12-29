import * as T from 'three'
import { box, rod, wire } from '../../../../../../../engine/objects'
import { aged } from '../../../../../../materials/oxidation'
import { enamel } from '../../../../../../components/signs/enamel'
import { doorFrame1A } from './door-frame'
import { numberPlate1A } from './number-plate'
import { corridor, doorZ, lot } from '../../plan'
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
  if (bay === 0) {
    g.add(doorFrame1A())
    const plate = numberPlate1A()
    plate.position.y = .158
    plate.rotation.y = -Math.PI / 2
    g.add(plate)
  } else {
    box(g, [-.01, .036, 0], [.02, .072, .98], timber)
    rod(g, [-.02, .059, -.495], [-.02, .059, .495], .008, timber, 8)
    const plate = enamel('1' + 'ABC'[bay], .143, .076, '#294441', '#f4edd7', 0, '', .25)
    plate.position.set(-.005, .158, 0)
    plate.rotation.y = -Math.PI / 2
    g.add(plate)
    box(g, [-.0025, .158, 0], [.005, .076, .143], brass)
    for (const side of [-1, 1]) {
      rod(g, [-.005, .158, side * .058], [-.009, .158, side * .058], .0045, brass, 8)
    }
    for (const side of [-1, 1]) {
      rod(g, [-.02, -2.05, side * .455], [-.02, 0, side * .455], .006, timber, 8)
    }
  }
  return g
}

export function corridorHardware() {
  const g = new T.Group()
  g.name = 'Cable hangers and shelf brackets'
  const iron = aged('#474539'), wall = lot.west
  g.add(cableHangers(wall))
  for (const z of [-11.47, -10.89]) {
    box(g, [wall + .105, .89, z], [.21, .02, .025], iron)
    rod(g, [wall, .73, z], [wall + .186, .88, z], .012, iron, 8)
  }
  return g
}

export { plant } from './plant'
