import * as T from 'three'
import { box, rod } from '../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'
import { basin, bend, metal, soft, tap, turned } from '../../../../components/household/fittings'

export function hob(g: T.Group, x: number, y: number, z: number) {
  const iron = metal('#393831'), steel = metal('#918e7e'), grip = '#282723'
  soft(g, 'Twin gas stove', [x + .4, y + .03, z + .25], [.64, .06, .34], .012, aged('#475353'))
  for (const dx of [.24, .56]) {
    const cx = x + dx
    turned(g, 'Burner', [cx, y + .06, z + .25], [
      [.05, 0], [.1, 0], [.1, .009], [.077, .012], [.077, .025], [.065, .025], [.05, 0],
    ], iron, 16)
    rod(g, [cx, y + .03, z + .42], [cx, y + .03, z + .447], .023, grip, 14)
    box(g, [cx, y + .034, z + .45], [.005, .028, .006], '#f0dbab')
  }
  const wok = x + .24, at = y + .085, mid = z + .25
  turned(g, 'Seasoned wok', [wok, at, mid], [
    [0, 0], [.077, 0], [.11, .027], [.135, .058], [.146, .083], [.145, .087],
    [.14, .085], [.132, .061], [.107, .031], [.074, .005], [0, .005],
  ], metal('#262622'), 28)
  for (const side of [-1, 1]) bend(g, 'Wok grip', [
    [wok + side * .134, at + .074, mid - .045], [wok + side * .176, at + .093, mid - .032],
    [wok + side * .176, at + .093, mid + .032], [wok + side * .134, at + .074, mid + .045],
  ], .009, iron)
  const k = x + .56
  turned(g, 'Aluminium kettle', [k, at, mid], [
    [0, 0], [.079, 0], [.094, .013], [.1, .064], [.094, .101], [.071, .126],
    [.054, .133], [.054, .14], [0, .14],
  ], steel, 24)
  turned(g, 'Kettle lid and knob', [k, at + .14, mid], [
    [0, 0], [.06, 0], [.058, .006], [.018, .013], [.018, .028], [0, .028],
  ], iron, 16)
  bend(g, 'Bakelite handle', [
    [k - .08, at + .11, mid], [k - .068, at + .193, mid], [k, at + .212, mid],
    [k + .068, at + .193, mid], [k + .08, at + .11, mid],
  ], .011, grip)
  const spout = turned(g, 'Kettle spout', [k + .081, at + .057, mid + .03],
    [[.028, 0], [.018, .09], [.021, .096], [.015, .096], [.013, .09], [.023, 0]], steel, 12)
  spout.rotation.z = -.79
}

export function sinkUnit(g: T.Group, x: number, y: number, z: number) {
  const steel = metal('#888c86')
  basin(g, x, y + .004, z, .17, steel)
  tap(g, x, y, z - .202, .15)
  bend(g, 'Sink trap', [
    [x, y - .141, z], [x, y - .32, z], [x, y - .345, z - .052],
    [x, y - .275, z - .11], [x, y - .275, z - .25],
  ], .022, '#6a6c5d')
  soft(g, 'Draining board', [x - .292, y + .005, z], [.224, .01, .34], .005, steel)
  for (let i = -3; i <= 3; i++) {
    const at = z + .043 * i
    rod(g, [x - .385, y + .01, at], [x - .2, y + .01, at], .004, steel, 6)
  }
}

export function gasCylinder(g: T.Group, x: number, y: number, z: number) {
  const red = aged('#a74935'), iron = metal('#615a4e')
  turned(g, 'Gas bottle', [x, y, z], [
    [.115, 0], [.129, 0], [.129, .03], [.119, .03], [.148, .053], [.158, .086],
    [.158, .433], [.154, .474], [.139, .505], [.094, .537], [.031, .55], [0, .55],
  ], red, 24)
  turned(g, 'Cylinder seam', [x, y + .26, z], [[.158, 0], [.162, .003], [.162, .01], [.158, .013]], iron, 24)
  rod(g, [x, y + .55, z], [x, y + .62, z], .029, iron, 10)
  for (const side of [-1, 1]) {
    const dx = x + .08 * side
    bend(g, 'Bottle guard', [
      [dx, y + .522, z - .055], [dx, y + .61, z - .045],
      [dx, y + .61, z + .045], [dx, y + .522, z + .055],
    ], .009, red)
  }
}

// The steel deck bridges the square countertop opening. Its circular cutout
// fits just inside the return of the pressed bowl.
export function sinkDeck(g: T.Group, x: number, y: number, z: number) {
  const deck = new T.Shape()
  deck.moveTo(-.176, -.18)
  deck.lineTo(.176, -.18)
  deck.lineTo(.176, .18)
  deck.lineTo(-.176, .18)
  deck.closePath()
  const hole = new T.Path()
  hole.absarc(0, 0, .147, 0, Math.PI * 2, true)
  deck.holes.push(hole)
  const rim = new T.Mesh(new T.ExtrudeGeometry(deck, { depth: .004, bevelEnabled: false, curveSegments: 24 }), metal('#888c86'))
  rim.rotation.x = -Math.PI / 2
  rim.position.set(x, y, z)
  rim.name = 'Steel inset'
  g.add(rim)
}
