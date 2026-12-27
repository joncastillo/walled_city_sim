import * as T from 'three'
import { box, paint, random, rod, wire } from '../../../../../engine/objects'
import { aged } from '../../../../materials/oxidation'
import { reclaimed } from '../../../../materials/reclaimed'

// The doorway joinery and the goods a general store hangs out each morning. face is the wall plane;
// the street is towards -Z. Nothing crosses the doorway or stands more than .2 m proud of the wall.
export function sundriesFront(g: T.Group, west: number, doorLeft: number, doorRight: number, east: number, face: number) {
  const wood = reclaimed(2), pale = reclaimed(0), iron = aged('#4a4a42'), cane = reclaimed(1), r = random(311)
  const mid = (doorLeft + doorRight) / 2, span = doorRight - doorLeft
  // Head, drip mould, stone sill and the track the shutter boards slot into.
  box(g, [mid, 2.33, face - .008], [span + .1, .075, .05], wood)
  box(g, [mid, 2.375, face - .022], [span + .16, .018, .075], wood)
  box(g, [mid, .014, face - .02], [span, .028, .15], aged('#77756a'))
  for (const z of [-.04, .03]) box(g, [mid, .032, face + z], [span - .09, .008, .012], iron)
  for (const x of [doorLeft, doorRight]) {
    box(g, [x, 1.18, face - .012], [.075, 2.34, .032], wood)
    for (const y of [.35, 1.2, 2.05]) rod(g, [x, y - .03, face - .032], [x, y + .03, face - .032], .009, iron, 8)
  }
  // Shutter boards taken down for the day, numbered and stood against the west pier.
  for (let i = 0; i < 4; i++) {
    const x = west + .1 + i * .125
    const board = box(g, [x, .985, face - .065 - (i % 2) * .016], [.112, 1.96, .022], i % 2 ? wood : pale)
    board.rotation.z = (r() - .5) * .016
    box(g, [x, 1.72, face - .079 - (i % 2) * .016], [.03, .045, .004], '#7a2a1c')
  }
  // A rail of soft goods: feather dusters and straw brooms, heads down.
  const hook = (x: number, y: number) => wire(g, [[x, y + .07, face - .02], [x, y + .075, face - .1], [x, y + .02, face - .11]], .004, iron)
  rod(g, [west + .56, 2.02, face - .035], [doorLeft - .1, 2.02, face - .035], .012, iron, 8)
  for (const [i, x] of [west + .64, west + .82].entries()) {
    hook(x, 1.93)
    rod(g, [x, 1.95, face - .1], [x, 1.02 + i * .1, face - .1], .012, cane, 10)
    const straw = paint(i ? '#9c8146' : '#ae9350'), top = 1.04 + i * .1
    for (let k = 0; k < 70; k++) {
      const u = r() - .5, v = r() - .5
      rod(g, [x + u * .05, top + .03, face - .1 + v * .025], [x + u * .24, top - .36 - r() * .06, face - .1 + v * .07], .0028, straw, 3)
    }
    for (const y of [top, top - .05]) rod(g, [x, y - .008, face - .1], [x, y + .008, face - .1], .036 + (top - y) * .3, '#6a2a20', 12)
  }
  // Enamel basins hung by their rims on the east pier, and tin pails below.
  const basin = [[0, .055], [.085, .052], [.12, .012], [.15, 0], [.158, .008], [.128, .022], [.092, .066], [0, .07]]
    .map(([a, b]) => new T.Vector2(a, b))
  for (const [i, color] of ['#cfd3c4', '#9fbcae', '#d8cfae'].entries()) {
    const enamel = new T.MeshStandardMaterial({ color, roughness: .25, metalness: .15, side: T.DoubleSide })
    const x = doorRight + .27 + (i % 2) * .34, y = 1.86 - i * .26
    const dish = new T.Mesh(new T.LatheGeometry(basin, 32), enamel)
    dish.position.set(x, y, face - .095)
    dish.rotation.x = Math.PI / 2
    g.add(dish)
    const rim = new T.Mesh(new T.TorusGeometry(.154, .006, 8, 36), paint('#27433c'))
    rim.position.set(x, y, face - .091)
    g.add(rim)
    wire(g, [[x, y + .15, face - .095], [x, y + .19, face - .06], [x, y + .195, face - .005]], .003, iron)
  }
  const tin = new T.MeshStandardMaterial({ color: '#8b918c', roughness: .36, metalness: .7, side: T.DoubleSide })
  for (const x of [doorRight + .3, doorRight + .66]) {
    const pail = new T.Mesh(new T.CylinderGeometry(.13, .1, .24, 28, 1, true), tin)
    pail.position.set(x, .12, face - .15)
    g.add(pail)
    rod(g, [x, .004, face - .15], [x, .012, face - .15], .1, tin, 28)
    for (const [y, radius] of [[.238, .131], [.1, .112], [.014, .101]]) {
      const hoop = new T.Mesh(new T.TorusGeometry(radius, .005, 6, 32).rotateX(Math.PI / 2), tin)
      hoop.position.set(x, y, face - .15)
      g.add(hoop)
    }
    wire(g, [[x - .128, .22, face - .15], [x - .09, .16, face - .25], [x, .14, face - .29], [x + .09, .16, face - .25], [x + .128, .22, face - .15]], .0035, iron)
  }
}
