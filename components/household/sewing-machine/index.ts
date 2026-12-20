import * as T from 'three'
import { box, rod, wire, paint } from '../../../engine/objects'

// A treadle sewing machine on its iron stand, base at the origin, its worker sitting on the +Z side.
export function sewingMachine(wood: T.Material | string = '#6e4527') {
  const g = new T.Group(), iron = '#1c1b19', black = '#141311', gilt = '#a8853c', steel = '#9a9c96'
  box(g, [0, .74, 0], [.82, .04, .42], wood)
  box(g, [.24, .68, 0], [.24, .08, .34], wood)
  rod(g, [.21, .68, .18], [.27, .68, .18], .008, gilt, 6)
  for (const x of [-.33, .33]) {
    wire(g, [[x, 0, -.18], [x, .14, -.1], [x, .5, -.14], [x, .72, -.17]], .014, iron)
    wire(g, [[x, 0, .18], [x, .14, .1], [x, .5, .14], [x, .72, .17]], .014, iron)
    wire(g, [[x, .14, -.1], [x, .42, .02], [x, .72, .16]], .007, iron)
    wire(g, [[x, .14, .1], [x, .42, -.02], [x, .72, -.16]], .007, iron)
    rod(g, [x, .72, -.18], [x, .72, .18], .012, iron, 6)
  }
  rod(g, [-.33, .14, 0], [.33, .14, 0], .012, iron, 6)
  box(g, [-.04, .1, .02], [.34, .016, .24], iron).rotation.x = .14
  const wheel = new T.Mesh(new T.TorusGeometry(.13, .012, 8, 28), paint(iron))
  wheel.position.set(.27, .31, 0)
  wheel.rotation.y = Math.PI / 2
  g.add(wheel)
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI / 3
    rod(g, [.27, .31 - Math.sin(a) * .13, -Math.cos(a) * .13], [.27, .31 + Math.sin(a) * .13, Math.cos(a) * .13], .006, iron, 5)
  }
  wire(g, [[.27, .44, .02], [.29, .7, .02], [.29, .9, 0]], .004, '#5a3a22')
  // The head: bed, pillar, arm and needle end, with gilt lettering lines and a hand wheel.
  box(g, [-.02, .775, 0], [.46, .03, .17], black)
  box(g, [.16, .86, 0], [.07, .16, .09], black)
  rod(g, [-.19, .945, 0], [.18, .945, 0], .042, black, 14)
  box(g, [-.19, .885, 0], [.064, .12, .07], black)
  for (const [x, w] of [[-.08, .07], [.04, .09]]) box(g, [x, .95, .042], [w, .012, .002], gilt)
  box(g, [.16, .84, .046], [.035, .06, .002], gilt)
  rod(g, [.2, .93, 0], [.245, .93, 0], .05, iron, 18)
  rod(g, [-.19, .79, .012], [-.19, .83, .012], .004, steel, 5)
  rod(g, [-.19, .97, 0], [-.19, 1.02, 0], .006, steel, 5)
  rod(g, [-.01, .985, 0], [-.01, 1.04, 0], .022, '#8d2f28', 12)
  // The large spoked wheel standing across the far end of the bench, seen side on in the panorama drawing.
  const big = new T.Mesh(new T.TorusGeometry(.17, .016, 8, 36), paint('#2a2925'))
  big.position.set(.05, 1.08, -.11)
  big.rotation.y = Math.PI / 2
  g.add(big)
  for (let i = 0; i < 2; i++) {
    const a = i * Math.PI / 2 + .7
    rod(g, [.05, 1.08 - Math.sin(a) * .17, -.11 - Math.cos(a) * .17], [.05, 1.08 + Math.sin(a) * .17, -.11 + Math.cos(a) * .17], .012, '#2a2925', 6)
  }
  rod(g, [.02, 1.08, -.11], [.09, 1.08, -.11], .035, iron, 14)
  rod(g, [.05, .76, -.11], [.05, 1.08, -.11], .012, iron, 6)
  wire(g, [[.05, 1.25, -.11], [.02, 1.02, 0], [-.01, 1.0, 0]], .003, '#5a3a22')
  // A shelf under the top, stacked with cut pieces and finished bundles.
  box(g, [0, .36, -.05], [.66, .022, .3], wood)
  for (const [x, n] of [[-.2, 4], [.06, 3], [-.03, 1]] as const) for (let i = 0; i < n; i++)
    box(g, [x, .39 + i * .038, -.06 + (i % 2) * .015], [.2 - i * .012, .034, .24], ['#5f7488', '#c8bfa8', '#7a4a42', '#8a8a74'][(i + n) % 4])
  // Work in hand: cloth fed under the needle and falling off the front.
  const cloth = new T.PlaneGeometry(.3, .5, 12, 20), at = cloth.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), over = Math.max(0, -y - .1)
    at.setXYZ(i, x + .012 * Math.sin(y * 30), .797 - over * 1.6 + .008 * Math.sin(x * 55 + y * 20), .1 - y - over * 1.05)
  }
  cloth.computeVertexNormals()
  const sheet = new T.Mesh(cloth, paint('#5f7488'))
  sheet.position.set(-.2, 0, -.06)
  g.add(sheet)
  return g
}
