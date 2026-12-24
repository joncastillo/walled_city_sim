import * as T from 'three'
import { Bag } from './lot-9-kit'
import type { VanPaints } from './white-van-paint'
import { AXLES, BELT, HW, WHEEL } from './white-van'

// The van's running gear and what shows through its glass: wheels, floor and wheel wells, the cab and the load.
const BLACK = '#1b1b1c', UNDER = '#2a2927'
const lathe = (points: [number, number][], sides: number) => new T.LatheGeometry(points.map(([r, y]) => new T.Vector2(r, y)), sides)

// A 14 inch pressed steel wheel with a small bright cap, in a road tyre. s is +1 on the left (kerb) side.
export function wheel(b: Bag, p: VanPaints, x: number, s: number) {
  const turn = (geo: T.BufferGeometry) => geo.rotateX(s * Math.PI / 2), at: [number, number, number] = [x, WHEEL, s * (HW - .125)]
  b.put(p.trim, turn(lathe([[.19, -.095], [.285, -.1], [.315, -.082], [.325, -.05], [.325, .05], [.315, .082], [.285, .1], [.19, .095]], 28)), { at, tint: BLACK })
  // Tread: shallow grooves round the crown.
  for (const off of [-.045, 0, .045]) b.put(p.trim, turn(lathe([[.3255, off - .006], [.3255, off + .006]], 28)), { at, tint: '#0c0c0c' })
  b.put(p.bright, turn(lathe([[0, .07], [.05, .07], [.062, .05], [.1, .042], [.15, .03], [.17, .05], [.185, .085], [.197, .092], [.197, .075], [.19, -.09]], 24)), { at, tint: '#b9b7ac' })
  b.put(p.bright, turn(lathe([[0, .1], [.03, .096], [.048, .08], [.05, .068]], 12)), { at, tint: '#d9dad6' })
  for (let i = 0; i < 5; i++) b.put(p.bright, new T.CylinderGeometry(.011, .011, .02, 6).rotateX(Math.PI / 2), { at: [x + Math.cos(i * 1.2566) * .075, WHEEL + Math.sin(i * 1.2566) * .075, at[2] + s * .052], tint: '#8a8c88' })
  // Vent slots in the dish, and the drum behind.
  for (let i = 0; i < 8; i++) b.put(p.trim, new T.SphereGeometry(.02, 6, 4), { at: [x + Math.cos(i * .7854 + .3) * .128, WHEEL + Math.sin(i * .7854 + .3) * .128, at[2] + s * .034], size: [1.3, 1, .25], turn: [0, 0, i * .7854 + .3 + Math.PI / 2], tint: '#0c0c0c' })
  b.put(p.trim, new T.CylinderGeometry(.14, .14, .12, 14).rotateX(Math.PI / 2), { at: [x, WHEEL, at[2] - s * .06], tint: '#3a2e26' })
}

// Floor, sills, the dark of the wheel wells, axles, exhaust, tank and mud flaps.
export function underside(b: Bag, p: VanPaints) {
  b.box(p.trim, 0, .745, 0, 4.3, .05, 2 * HW - .03, UNDER)
  b.box(p.trim, 0, .5, 0, 4.2, .44, 1.02, UNDER)
  for (const s of [-1, 1]) {
    for (const ax of AXLES) for (const d of [-1, 1]) b.box(p.trim, ax + d * .43, .52, s * .67, .03, .44, .33, UNDER)
    b.box(p.trim, -.06, .36, s * (HW - .05), 1.44, .1, .06, '#3a3a38'); b.box(p.trim, -1.85, .4, s * (HW - .06), .4, .16, .08, UNDER); b.box(p.trim, 1.82, .42, s * (HW - .06), .6, .2, .08, UNDER)
    // Mud flap behind the rear wheel, grey with dried spray.
    b.box(p.trim, AXLES[1] + .44, .3, s * (HW - .13), .012, .34, .24, '#3b3834', [0, 0, -.06])
  }
  b.rod(p.trim, [AXLES[0], WHEEL, -.7], [AXLES[0], WHEEL, .7], .04, '#33302c', 8); b.rod(p.trim, [AXLES[1], WHEEL, -.7], [AXLES[1], WHEEL, .7], .05, '#33302c', 8)
  b.put(p.trim, new T.SphereGeometry(.13, 10, 8), { at: [AXLES[1], WHEEL, .05], tint: '#33302c' })
  b.rod(p.trim, [-.6, .27, -.3], [1.9, .27, -.3], .028, '#5a4636', 8); b.rod(p.trim, [1.9, .27, -.3], [2.2, .3, -.5], .028, '#5a4636', 8)
  b.put(p.trim, new T.CylinderGeometry(.085, .085, .5, 10).rotateZ(Math.PI / 2), { at: [.3, .27, -.3], tint: '#5a4636' })
  b.box(p.trim, .2, .3, .38, .8, .2, .4, '#33302c')
  // The dark valance under each end, behind the bumper, and the tow eye under the nose.
  b.box(p.trim, -2.1, .33, .4, .1, .06, .04, '#33302c')
  for (const end of [-1, 1]) b.box(p.trim, end * 2.16, .36, 0, .07, .13, 1.5, UNDER)
}

// The cab: seats over the front axle, the dash, the wheel on the right, and cartons in the back.
export function cab(b: Bag, p: VanPaints) {
  const vinyl = '#4a443c', dash = '#2c2b29'
  b.box(p.trim, -1.36, .88, 0, .86, .24, 1.56, '#34322e')
  // Driver's seat on the right, a double seat for mates on the left.
  for (const [z, w] of [[-.45, .5], [.3, .86]] as const) {
    b.box(p.trim, -1.36, 1.05, z, .5, .1, w, vinyl); b.box(p.trim, -1.07, 1.33, z, .09, .52, w, vinyl, [0, 0, -.14])
    for (let i = 0; i < Math.round(w / .43); i++) b.box(p.trim, -1.02, 1.66, z + (i - (Math.round(w / .43) - 1) / 2) * .43, .07, .15, .24, vinyl, [0, 0, -.14])
  }
  b.box(p.trim, -1.98, 1.0, 0, .3, .12, 1.56, dash); b.box(p.trim, -1.9, 1.075, -.45, .16, .06, .36, dash, [0, 0, .3])
  b.put(p.trim, new T.TorusGeometry(.19, .014, 6, 20).rotateX(Math.PI / 2), { at: [-1.72, 1.2, -.45], turn: [0, 0, .5], tint: BLACK })
  b.rod(p.trim, [-1.72, 1.2, -.45], [-1.84, 1.0, -.45], .02, BLACK, 6); b.box(p.trim, -1.72, 1.2, -.45, .03, .012, .36, BLACK, [0, 0, .5])
  b.rod(p.trim, [-1.5, .98, -.08], [-1.56, 1.22, -.08], .009, '#8a8c88', 5); b.put(p.trim, new T.SphereGeometry(.024, 8, 6), { at: [-1.56, 1.23, -.08], tint: BLACK })
  // Rear-view mirror, a towel on the dash, a newspaper.
  b.box(p.trim, noseXAt(1.7) + .1, 1.7, 0, .02, .06, .22, BLACK); b.box(p.trim, -1.98, 1.068, .34, .2, .014, .3, '#b9a468'); b.box(p.trim, -1.96, 1.066, -.02, .22, .01, .3, '#c9c6b8', [0, .3, 0])
  // The load behind the seats: cartons stacked to the window line and a couple of sacks.
  const brown = ['#9a7a4e', '#86693f', '#ab8c5c', '#8f7448']
  let n = 0
  for (let x = -.6; x < 1.9; x += .5) for (const z of [-.5, 0, .5]) for (let k = 0; k < 2 + (n % 2); k++) {
    if ((n++ * 7) % 5 === 0) continue
    b.box(p.trim, x + ((n * 13) % 7) * .01, .77 + .15 + k * .31, z + ((n * 5) % 7) * .01 - .03, .44, .3, .44, brown[n % 4])
    b.box(p.trim, x + ((n * 13) % 7) * .01, .77 + .15 + k * .31, z + ((n * 5) % 7) * .01 - .03, .444, .05, .444, '#c9b68a')
  }
  b.box(p.trim, -.72, BELT + .2, 0, .03, .9, 1.4, '#3a3a38')
}
const noseXAt = (y: number) => -2.21 + (y - BELT) * .6125
