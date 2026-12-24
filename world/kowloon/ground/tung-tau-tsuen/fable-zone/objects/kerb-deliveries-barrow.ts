import * as T from 'three'
import { cellUV, parts, type Parts, type V3 } from './canvas-lorry-kit'
import { bake, bar, cord } from './kerb-bikes-parts'
import { cell, kerbSkins } from './kerb-deliveries-skins'

// A sack barrow: two rails of steel tube bent back into handles, three bowed cross bars, a toe plate, and two
// solid rubber wheels on an axle behind the rails. Built upright with the axle along x over the origin, the toe
// plate toward +z; tilt is how far it is leant back on its wheels, radians. The pattern is the common one;
// this barrow and its paint are invented.
export const BARROW = { wheel: .1, axleZ: -.03, rail: .1, half: .175, top: 1.17 }

export function sackBarrow(k: Parts, place: T.Matrix4, tilt: number) {
  const { goods } = kerbSkins(), b = parts(), P = cell('paint'), { wheel: R, axleZ, half } = BARROW, rz = axleZ + BARROW.rail
  const tube = (points: V3[], r = .0125) => cord(b, goods, P, points, r, 8, .4, .12)
  for (const s of [-1, 1]) {
    const x = s * half
    // Rail and handle in one length, with a rubber grip.
    tube([[x, .03, rz], [x, .5, rz], [x, .95, rz], [x, 1.08, rz - .02], [x, 1.145, rz - .085], [x, BARROW.top, rz - .2]])
    bar(b, goods, cell('grip'), [x, 1.151, rz - .11], [x, BARROW.top + .001, rz - .205], .017, 8)
    // The axle bracket: a strut back from the rail's foot and a brace down from higher up.
    bar(b, goods, P, [x, .03, rz], [x, R, axleZ], .011, 6)
    bar(b, goods, P, [x, .34, rz], [x, R, axleZ], .009, 6)
    // Wheel: solid rubber on a pressed disc, a washer and a split pin outside.
    const tyre = new T.TorusGeometry(R - .022, .022, 8, 22).rotateY(Math.PI / 2), uv = tyre.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 6 % 1, uv.getY(i))
    b.put(goods, cellUV(tyre, cell('tyre')), [s * (half + .05), R, axleZ])
    b.put(goods, cellUV(new T.CylinderGeometry(R - .034, R - .034, .026, 16).rotateZ(Math.PI / 2), cell('paint', 30)), [s * (half + .05), R, axleZ])
    b.put(goods, cellUV(new T.CylinderGeometry(.016, .016, .006, 10).rotateZ(Math.PI / 2), cell('iron')), [s * (half + .075), R, axleZ])
  }
  bar(b, goods, cell('iron'), [-half - .08, R, axleZ], [half + .08, R, axleZ], .009, 8)
  // Cross bars bowed back to cradle a sack.
  for (const y of [.26, .56, .86]) tube([[-half, y, rz], [-half * .5, y, rz - .028], [half * .5, y, rz - .028], [half, y, rz]], .0095)
  // A flat strap down the middle from the top bar to the toe plate.
  b.put(goods, cellUV(new T.BoxGeometry(.03, .86, .004), cell('paint')), [0, .44, rz - .03])
  // Toe plate with a turned-up heel, welded to the rails' feet.
  b.put(goods, cellUV(new T.BoxGeometry(half * 2 + .04, .006, .25), cell('plate')), [0, .02, rz + .112])
  b.put(goods, cellUV(new T.BoxGeometry(half * 2 + .04, .05, .006), cell('plate')), [0, .042, rz - .012])
  // Leant back about the axle.
  const lean = new T.Matrix4().makeTranslation(0, R, axleZ).multiply(new T.Matrix4().makeRotationX(-tilt)).multiply(new T.Matrix4().makeTranslation(0, -R, -axleZ))
  bake(k, b.finish('sack-barrow'), place.clone().multiply(lean))
}
