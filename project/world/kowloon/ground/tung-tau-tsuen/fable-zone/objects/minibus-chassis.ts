import * as T from 'three'
import { Bag } from './lot-9-kit'
import { ARCH, AXLES, HW, WHEEL, cuts, grid } from './minibus-kit'
import type { BusPaints } from './minibus-paint'

// The running gear of the minibus: wheels (twins at the back), the dark of the wheel wells, frame, axles, tank,
// exhaust, the spare slung under the tail and the mud flaps.
const BLACK = '#1b1b1c', UNDER = '#252422', IRON = '#33302c', RIM = '#b9b4a0'
const lathe = (points: [number, number][], sides: number) => new T.LatheGeometry(points.map(([r, y]) => new T.Vector2(r, y)), sides)
// A wheel's dish, given from the hub outward: turned so that it faces out of the wheel.
const dish = (points: [number, number][], sides: number) => lathe([...points].reverse(), sides)
const TYRE: [number, number][] = [[.2, -.1], [.33, -.105], [.358, -.085], [.37, -.05], [.37, .05], [.358, .085], [.33, .105], [.2, .1]]

// A 16 inch steel wheel in a 7.00 tyre. s is +1 on the kerb side. A front wheel's dish stands out round the hub;
// a back wheel is a twin, the outer one dished inward with the hub standing through it.
function wheel(b: Bag, p: BusPaints, x: number, s: number, twin: boolean) {
  const turn = (geo: T.BufferGeometry) => geo.rotateX(s * Math.PI / 2), z = s * (HW - .13)
  for (const off of twin ? [0, -.245] : [0]) {
    const at: [number, number, number] = [x, WHEEL, z + s * off]
    b.put(p.trim, turn(lathe(TYRE, 22)), { at, tint: BLACK })
    // Tread grooves round the crown, and the dust the sidewall carries.
    for (const g of [-.05, 0, .05]) b.put(p.trim, turn(lathe([[.3705, g - .006], [.3705, g + .006]], 22)), { at, tint: '#0c0c0c' })
    b.put(p.trim, turn(lathe([[.24, .1005], [.33, .1055]], 22)), { at, tint: '#3a3630' })
  }
  const at: [number, number, number] = [x, WHEEL, z]
  if (twin) {
    b.put(p.trim, turn(dish([[0, -.03], [.085, -.03], [.1, -.045], [.15, -.04], [.185, .03], [.2, .085], [.21, .092], [.21, .075], [.2, -.09]], 24)), { at, tint: RIM })
    b.put(p.trim, turn(dish([[0, .085], [.05, .085], [.062, .07], [.075, -.03]], 14)), { at, tint: '#6a4a3a' })
    for (let i = 0; i < 6; i++) b.put(p.bright, new T.CylinderGeometry(.012, .012, .03, 6).rotateX(Math.PI / 2), { at: [x + Math.cos(i * 1.047) * .115, WHEEL + Math.sin(i * 1.047) * .115, z - s * .03], tint: '#77736a' })
  } else {
    b.put(p.trim, turn(dish([[0, .1], [.055, .1], [.07, .075], [.1, .065], [.15, .03], [.175, .045], [.195, .08], [.21, .092], [.21, .075], [.2, -.09]], 24)), { at, tint: RIM })
    b.put(p.bright, turn(dish([[0, .125], [.03, .12], [.048, .105], [.052, .09]], 12)), { at, tint: '#8f8c84' })
    for (let i = 0; i < 6; i++) b.put(p.bright, new T.CylinderGeometry(.012, .012, .024, 6).rotateX(Math.PI / 2), { at: [x + Math.cos(i * 1.047) * .085, WHEEL + Math.sin(i * 1.047) * .085, z + s * .078], tint: '#77736a' })
  }
  // Hand holes in the dish, and the drum behind.
  for (let i = 0; i < 6; i++) b.put(p.trim, new T.SphereGeometry(.024, 6, 4), { at: [x + Math.cos(i * 1.047 + .5) * .152, WHEEL + Math.sin(i * 1.047 + .5) * .152, z + s * (twin ? -.035 : .034)], size: [1.3, 1, .3], turn: [0, 0, i * 1.047 + .5 + Math.PI / 2], tint: '#0c0c0c' })
  b.put(p.trim, new T.CylinderGeometry(.15, .15, .12, 14).rotateX(Math.PI / 2), { at: [x, WHEEL, z - s * .08], tint: '#3a2e26' })
}

export function chassis(b: Bag, p: BusPaints) {
  for (const s of [-1, 1]) {
    AXLES.forEach((ax, i) => {
      wheel(b, p, ax, s, i === 1)
      // The well over the wheel: a dark half drum behind the arch and the wall that closes it.
      const deep = i ? .56 : .36
      b.put(p.both, grid(cuts(-.08, Math.PI + .08, 12), [0, 1], (a, t) => [ax + Math.cos(a) * (ARCH + .02), WHEEL + Math.sin(a) * (ARCH + .02), s * (HW - .04 - t * deep)], null, 1), { tint: '#1a1917' })
      b.box(p.trim, ax, WHEEL + .12, s * (HW - .05 - deep), 1.0, .78, .02, '#161514')
      // Mud flap behind the wheel, grey with dried spray.
      b.box(p.trim, ax + ARCH + .03, .33, s * (HW - .16), .012, .36, i ? .46 : .26, '#3b3834', [0, 0, -.05])
    })
    // The sill rail under the skirt, and the frame's two channels.
    b.box(p.trim, -.45, .43, s * (HW - .04), 2.2, .07, .05, UNDER)
    b.box(p.trim, 2.2, .45, s * (HW - .04), 1.1, .09, .05, UNDER)
    b.box(p.trim, 0, .55, s * .38, 5.9, .16, .07, IRON)
  }
  // The floor's underside, cross members, axles and the differential.
  b.box(p.trim, 0, .7, 0, 5.9, .06, 1.86, UNDER)
  for (const x of [-2.75, -1.3, -.4, .4, 2.0, 2.8]) b.box(p.trim, x, .6, 0, .07, .14, 1.7, IRON)
  b.rod(p.trim, [AXLES[0], WHEEL - .04, -.8], [AXLES[0], WHEEL - .04, .8], .04, IRON, 8); b.rod(p.trim, [AXLES[1], WHEEL, -.8], [AXLES[1], WHEEL, .8], .055, IRON, 8)
  b.put(p.trim, new T.SphereGeometry(.16, 10, 8), { at: [AXLES[1], WHEEL, .0], tint: IRON })
  b.rod(p.trim, [-1.6, .5, 0], [AXLES[1], WHEEL + .02, 0], .035, '#3a3632', 8)
  // Engine sump and gearbox under the cab, the tank on the off side, the silencer and its pipe out under the tail.
  b.box(p.trim, -2.3, .46, 0, .7, .3, .5, '#2b2824'); b.box(p.trim, -1.75, .5, 0, .5, .24, .32, '#2b2824')
  b.box(p.trim, .2, .5, -.66, .9, .26, .4, '#2f2d2a')
  b.put(p.trim, new T.CylinderGeometry(.09, .09, .7, 10).rotateZ(Math.PI / 2), { at: [.1, .42, .5], tint: '#5a4636' })
  b.rod(p.trim, [-1.9, .42, .3], [-.25, .42, .5], .028, '#5a4636', 6); b.rod(p.trim, [.45, .42, .5], [1.9, .56, .55], .028, '#5a4636', 6); b.rod(p.trim, [1.9, .56, .55], [3.12, .44, -.62], .028, '#5a4636', 6)
  // The spare wheel hung flat under the back, and the valance behind each bumper.
  b.put(p.trim, lathe(TYRE, 20), { at: [2.35, .5, .1], tint: '#17171a' }); b.put(p.trim, new T.CylinderGeometry(.2, .2, .1, 14), { at: [2.35, .5, .1], tint: '#6a6558' })
  for (const end of [-1, 1]) b.box(p.trim, end * 2.98, .5, 0, .06, .2, 1.7, UNDER)
}
