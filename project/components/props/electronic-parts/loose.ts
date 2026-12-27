import * as T from 'three'
import { box, rod } from '../../../../engine/objects'
import { shopFinish } from '../../../materials/shop-finish'
import { partFinishes } from '.'

// Larger parts out of a set, and small ones lying loose, at true size in metres. Each is added to g at (x, y, z),
// y being the surface it rests on. Preview them on the repair stall bench (world/kowloon/shops/repair).
type P = T.Object3D
type Sheets = { cone: T.Material, basket: T.Material, vane: T.Material }
let made: Sheets | undefined
// Thin sheet seen from both faces: speaker paper, the pressed basket and the vanes of a tuning capacitor.
const sheets = () => made ??= {
  cone: new T.MeshStandardMaterial({ color: '#2b2924', roughness: .95, side: T.DoubleSide }),
  basket: new T.MeshStandardMaterial({ color: '#6f7068', roughness: .5, metalness: .6, side: T.DoubleSide }),
  vane: new T.MeshStandardMaterial({ color: '#c9cbc4', roughness: .38, metalness: .8, side: T.DoubleSide }),
}

// A small moving-coil loudspeaker resting on its magnet, cone up. rad is the rim radius; yaw turns the tag strip.
export function loudspeaker(g: P, x: number, y: number, z: number, rad = .033, yaw = 0) {
  const f = partFinishes(), m = sheets(), s = new T.Group(), deep = rad * .42, neck = .013, lip = neck + deep
  rod(s, [0, 0, 0], [0, .002, 0], rad * .5, f.plate, 24)
  rod(s, [0, .002, 0], [0, .011, 0], rad * .54, '#24221f', 24)
  rod(s, [0, .011, 0], [0, neck, 0], rad * .5, f.plate, 24)
  const flare = (top: number, bottom: number, tall: number, base: number, finish: T.Material) => {
    const mesh = new T.Mesh(new T.CylinderGeometry(top, bottom, tall, 32, 1, true), finish)
    mesh.position.y = base + tall / 2
    s.add(mesh)
  }
  flare(rad, rad * .5, deep, neck, m.basket)
  // The paper cone hangs inside the basket from a rolled surround, with a dome over the coil.
  const foot = lip - .0006 - deep * .8, dome = rad * .3
  flare(rad * .86, rad * .24, deep * .8, foot, m.cone)
  const roll = new T.Mesh(new T.TorusGeometry(rad * .8, .0012, 6, 32).rotateX(Math.PI / 2), m.cone)
  roll.position.y = lip - .0012
  const cap = new T.Mesh(new T.SphereGeometry(dome, 16, 5, 0, Math.PI * 2, 0, .9), m.cone)
  cap.position.y = foot - dome * .62
  const gasket = new T.Mesh(new T.RingGeometry(rad * .86, rad, 32).rotateX(-Math.PI / 2), shopFinish('greyboard', .9, 0, '#5a5040', .3))
  gasket.position.y = lip
  s.add(roll, cap, gasket)
  // Paxolin strip riveted to the basket, with the two solder tags.
  const strip = new T.Group()
  box(strip, [0, 0, 0], [.014, .007, .0012], '#7a5a34')
  for (const side of [-1, 1]) box(strip, [side * .004, .0005, .0009], [.0022, .0045, .0008], f.tin)
  strip.position.set(0, neck + deep * .5, rad * .75 + .001)
  strip.rotation.x = Math.atan2(rad * .5, deep)
  s.add(strip)
  s.position.set(x, y, z)
  s.rotation.y = yaw
  g.add(s)
}

// An air-spaced two-gang tuning capacitor standing on its frame, shaft toward +Z before yaw. open turns the
// moving vanes out of the fixed ones, in radians. About .04 x .03 x .036 m without the shaft.
export function tuningGang(g: P, x: number, y: number, z: number, yaw = 0, open = .9) {
  const f = partFinishes(), m = sheets(), v = new T.Group(), axle = .018
  box(v, [0, .001, 0], [.04, .002, .036], f.tin)
  for (const end of [-1, 1]) box(v, [0, .016, end * .0172], [.04, .028, .0016], f.tin)
  box(v, [0, .0145, 0], [.036, .025, .001], f.tin)
  rod(v, [0, axle, -.021], [0, axle, .04], .003, f.tin, 12)
  rod(v, [0, axle, .018], [0, axle, .0225], .0055, f.copper, 12)
  const half = new T.CylinderGeometry(.0125, .0125, .0004, 20, 1, false, 0, Math.PI).rotateX(Math.PI / 2)
  for (const gang of [-1, 1]) for (let k = 0; k < 8; k++) {
    const at = gang * .0088 + (k - 3.5) * .0016
    const rotor = new T.Mesh(half, m.vane)
    rotor.position.set(0, axle, at)
    rotor.rotation.z = open
    v.add(rotor)
    box(v, [-.0095, .0095, at + .0008], [.013, .013, .0004], m.vane)
  }
  v.position.set(x, y, z)
  v.rotation.y = yaw
  g.add(v)
}

// A moulded control knob lying on its back, the spun cap and pointer line upward.
export function knob(g: P, x: number, y: number, z: number, rad = .013, tone = '#1d1b18', yaw = 0) {
  const f = partFinishes(), body = shopFinish('mouldplastic', .36, 0, tone, .2), k = new T.Group()
  rod(k, [0, 0, 0], [0, rad * .5, 0], rad, body, 28)
  rod(k, [0, rad * .5, 0], [0, rad * 1.05, 0], rad * .8, body, 28)
  rod(k, [0, rad * 1.05, 0], [0, rad * 1.05 + .0006, 0], rad * .62, f.silver, 24)
  box(k, [rad * .34, rad * 1.05 + .0008, 0], [rad * .46, .0004, .0012], '#b3271e')
  k.position.set(x, y, z)
  k.rotation.y = yaw
  g.add(k)
}

// A ceramic disc capacitor lying flat, both leads running off along yaw.
export function discCapacitor(g: P, x: number, y: number, z: number, yaw = 0, tone = '#c9762a') {
  const f = partFinishes(), dx = Math.cos(yaw), dz = Math.sin(yaw)
  rod(g, [x, y, z], [x, y + .002, z], .004, tone, 14)
  for (const s of [-1, 1]) {
    rod(g, [x + dx * .003 - dz * s * .0025, y + .001, z + dz * .003 + dx * s * .0025],
      [x + dx * .026 - dz * s * .0034, y + .0005, z + dz * .026 + dx * s * .0034], .0004, f.tin, 4)
  }
}

// An electrolytic capacitor lying on its side, leads out of the base end and the stripe uppermost.
export function looseElectrolytic(g: P, x: number, y: number, z: number, yaw = 0, rad = .005, long = .014, tone = '#2c4a7a') {
  const f = partFinishes(), dx = Math.cos(yaw), dz = Math.sin(yaw), h = long / 2
  const at = (t: number, side = 0, up = rad): [number, number, number] => [x + dx * t - dz * side, y + up, z + dz * t + dx * side]
  rod(g, at(-h), at(-h + .002), rad * .9, '#1a1816', 14)
  rod(g, at(-h + .002), at(h - .001), rad, tone, 14)
  rod(g, at(h - .001), at(h), rad * .84, f.tin, 14)
  for (const s of [-1, 1]) rod(g, at(-h, s * rad * .4), at(-h - .022, s * rad * .7, .0005), .0004, f.tin, 4)
  box(g, at(0, 0, rad * 2 - .0001), [long * .7, .0004, rad * .5], '#d9d2bd').rotation.y = -yaw
}
