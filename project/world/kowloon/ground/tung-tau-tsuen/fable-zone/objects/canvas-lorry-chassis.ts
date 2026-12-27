import * as T from 'three'
import { cellUV, type Parts, type V3 } from './canvas-lorry-kit'
import { cell, skins } from './canvas-lorry-skins'

// The running gear: ladder frame, axles on leaf springs, single front and twin rear wheels, tank, battery,
// exhaust, spare wheel, mudguards, tail lamps and plate. Nose toward -x; wheels stand on y 0.
export const axles = { front: -1.9, rear: 1.25, radius: .385 }

// A cross-ply lorry tyre turned on its profile: [radius, distance across]. Its picture runs three times round.
function tyreShape() {
  const profile = [[.205, -.082], [.25, -.1], [.32, -.108], [.362, -.096], [.381, -.078], [.385, -.05], [.385, .05], [.381, .078], [.362, .096], [.32, .108], [.25, .1], [.205, .082]]
  const g = new T.LatheGeometry(profile.map(([r, w]) => new T.Vector2(r, w)), 36), uv = g.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3, uv.getY(i))
  return g.rotateX(Math.PI / 2)
}

// A pressed steel wheel. Front wheels show a domed centre; the outer wheel of a rear pair is dished inward with
// the axle end standing out of it. face is +1 or -1: the side of the lorry the wheel faces.
function wheel(k: Parts, x: number, z: number, face: number, deep: boolean) {
  const s = skins(), rim = cell('rim')
  k.put(s.tyre, tyreShape(), [x, axles.radius, z])
  const dish = deep
    ? [[0, .1], [.055, .1], [.066, .085], [.07, -.02], [.125, -.045], [.17, -.04], [.2, .0], [.206, .085], [.215, .09]]
    : [[0, .075], [.05, .07], [.075, .05], [.085, .03], [.13, .025], [.175, -.01], [.2, -.02], [.206, .075], [.215, .08]]
  // Turned from the rim inward, so the lathe's faces look out of the wheel.
  k.put(s.fittings, cellUV(new T.LatheGeometry(dish.reverse().map(([r, w]) => new T.Vector2(r, w)), 24), rim), [x, axles.radius, z], [face * Math.PI / 2, 0, 0])
  // Six wheel nuts and six hand holes.
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2, at = (r: number, out: number): V3 => [x + Math.cos(a) * r, axles.radius + Math.sin(a) * r, z + face * out]
    k.put(s.steel, new T.CylinderGeometry(.012, .012, .02, 6).rotateX(Math.PI / 2), at(.105, deep ? -.025 : .037))
    const b = a + Math.PI / 6
    k.put(s.chassis, new T.CircleGeometry(.02, 10), [x + Math.cos(b) * .152, axles.radius + Math.sin(b) * .152, z + face * (deep ? -.04 : .012)], [0, face > 0 ? 0 : Math.PI, 0])
  }
  // The brake drum behind, so the wheel is not hollow from the other side.
  k.put(s.chassis, new T.CylinderGeometry(.19, .19, .12, 20).rotateX(Math.PI / 2), [x, axles.radius, z - face * .03])
}

// A pack of spring leaves, bowed down to the axle.
function spring(k: Parts, x: number, z: number) {
  const s = skins()
  for (let i = 0; i < 4; i++) {
    const half = .56 - i * .11, y = .52 - i * .016
    for (const end of [-1, 1]) k.box(s.chassis, x + end * half / 2, y + .03 * (half / .56), z, half + .01, .014, .06, [0, 0, end * .11], .5)
  }
  k.box(s.chassis, x, .47, z, .09, .13, .08, [0, 0, 0], .5)
  for (const end of [-1, 1]) k.box(s.chassis, x + end * .56, .6, z, .05, .1, .07, [0, 0, 0], .5)
}

export function chassis(k: Parts) {
  const s = skins(), r = axles.radius
  // Two channel rails and their cross members.
  for (const side of [1, -1]) {
    k.box(s.chassis, .02, .7, side * .36, 5.4, .16, .055, [0, 0, 0], .5)
    k.box(s.chassis, .02, .775, side * .335, 5.4, .012, .1, [0, 0, 0], .5)
    k.box(s.chassis, .02, .625, side * .335, 5.4, .012, .1, [0, 0, 0], .5)
    spring(k, axles.front, side * .4)
    spring(k, axles.rear, side * .44)
    wheel(k, axles.front, side * .74, side, false)
    wheel(k, axles.rear, side * .83, side, true)
    k.put(s.tyre, tyreShape(), [axles.rear, r, side * .6])
    // Mudguard over the rear pair, on strap brackets, and a mud flap behind.
    const guard = new T.CylinderGeometry(.46, .46, .5, 16, 1, true, Math.PI * .62, Math.PI * .76).rotateX(Math.PI / 2)
    k.put(s.chassis, guard, [axles.rear, r, side * .71])
    for (const dx of [-.3, .3]) k.box(s.chassis, axles.rear + dx, .9, side * .71, .03, .08, .4, [0, 0, 0], .5)
    k.box(s.chassis, axles.rear + .47, .36, side * .71, .012, .4, .46, [0, 0, -.05], .5)
    // Tail lamps on a bracket under the deck: red outermost, amber, then a small white reversing lamp.
    k.box(s.chassis, 2.74, .8, side * .72, .05, .13, .36, [0, 0, 0], .5)
    k.put(s.fittings, cellUV(new T.BoxGeometry(.03, .1, .13), cell('red')), [2.775, .8, side * .81])
    k.put(s.fittings, cellUV(new T.BoxGeometry(.03, .1, .1), cell('amber')), [2.775, .8, side * .69])
    k.put(s.fittings, cellUV(new T.BoxGeometry(.03, .07, .07), cell('white')), [2.775, .8, side * .59])
    k.put(s.fittings, cellUV(new T.CylinderGeometry(.04, .04, .012, 14).rotateZ(Math.PI / 2), cell('reflector')), [2.805, .93, side * .9])
  }
  for (const x of [-2.6, -1.15, .1, 2.0, 2.7]) k.box(s.chassis, x, .7, 0, .07, .13, .68, [0, 0, 0], .5)
  // Axles: a banjo rear axle with its differential, a beam at the front, and the propeller shaft between.
  k.rod(s.chassis, [axles.rear, r, -.8], [axles.rear, r, .8], .052, 12, .5)
  k.put(s.chassis, new T.SphereGeometry(.16, 16, 12).scale(1.05, 1, .8), [axles.rear - .02, r, 0])
  k.rod(s.chassis, [axles.front, r - .04, -.7], [axles.front, r - .04, .7], .034, 10, .5)
  k.rod(s.chassis, [-1.2, .56, 0], [axles.rear - .16, r + .02, 0], .036, 10, .5)
  k.rod(s.chassis, [-.9, .52, -.2], [1.0, .5, -.2], .02, 8, .5) // exhaust
  k.put(s.chassis, new T.CylinderGeometry(.085, .085, .55, 14).rotateZ(Math.PI / 2), [.0, .5, -.2])
  k.pipe(s.chassis, [[.3, .5, -.2], [.55, .48, -.3], [.66, .44, -.62], [.68, .42, -.9]], .022, 8, .4, .5, false, .08)
  // Fuel tank on the kerb side with two straps and a filler; battery box on the off side.
  k.put(s.chassis, new T.CylinderGeometry(.2, .2, .82, 20).rotateZ(Math.PI / 2), [-.45, .58, .62])
  for (const dx of [-.25, .25]) k.put(s.steel, new T.TorusGeometry(.203, .008, 5, 22).rotateY(Math.PI / 2), [-.45 + dx, .58, .62])
  k.put(s.steel, new T.CylinderGeometry(.035, .035, .05, 12), [-.2, .79, .68], [.5, 0, 0])
  k.box(s.chassis, -.45, .58, -.62, .52, .3, .28, [0, 0, 0], .5)
  k.box(s.steel, -.45, .74, -.62, .54, .02, .3)
  // The box's lid has a turned-down lip, two toggle clasps on the road side, and the box hangs on two flat straps.
  k.box(s.steel, -.45, .722, -.772, .54, .035, .004)
  for (const dx of [-.16, .16]) {
    k.box(s.steel, -.45 + dx, .69, -.7625, .028, .06, .005)
    k.rod(s.steel, [-.45 + dx - .014, .665, -.767], [-.45 + dx + .014, .665, -.767], .005, 6)
    k.box(s.chassis, -.45 + dx * 1.3, .6, -.622, .035, .345, .292, [0, 0, 0], .5)
  }
  k.pipe(s.chassis, [[-.2, .7, -.5], [-.1, .72, -.44], [.05, .7, -.38]], .008, 5, .4, .5)
  // The spare, slung flat under the tail.
  k.put(s.tyre, tyreShape().rotateX(Math.PI / 2), [2.08, .5, 0])
  k.put(s.fittings, cellUV(new T.CylinderGeometry(.2, .2, .04, 20), cell('rim')), [2.08, .5, 0])
  // Under-run bar and the rear plate with its lamp.
  k.put(s.fittings, cellUV(new T.BoxGeometry(.06, .09, 1.9), cell('bumper')), [2.76, .62, 0])
  k.put(s.fittings, cellUV(new T.PlaneGeometry(.46, .115).rotateY(Math.PI / 2), cell('rearPlate')), [2.772, .8, .08])
  k.box(s.chassis, 2.76, .8, .08, .02, .14, .5, [0, 0, 0], .5)
  k.box(s.steel, 2.785, .875, .08, .03, .025, .1)
}
