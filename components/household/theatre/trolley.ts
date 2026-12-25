// The instrument trolley and the drip stand. Both stand on the floor over their origin.
import * as T from 'three'
import { age, flat, material, Parts, texture, type XYZ } from '../../props/parts'
import { dull, enamel, glass, label, porcelain, rubber, rust, steel } from './finishes'
import { bottle, forceps, gauze, kidneyDish, scalpel, speculum, swabJar } from './instruments'

// The green cloth under the instruments, creased where it was folded.
const drape = () => material('or-drape', () => new T.MeshStandardMaterial({ color: '#5c8174', roughness: .95, map: texture(256, 256, 71, (c, r, w, h) => {
  c.fillStyle = '#eef0ea'; c.fillRect(0, 0, w, h)
  for (let i = 0; i < w; i += 3) { c.fillStyle = `rgba(20,40,30,${r() * .16})`; c.fillRect(i, 0, 1, h); c.fillRect(0, i, w, 1) }
  for (const [x, y, wide, tall] of [[w / 2, 0, 3, h], [0, h / 2, w, 3]]) { c.fillStyle = 'rgba(0,20,10,.3)'; c.fillRect(x, y, wide, tall); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(x + 3, y + 3, wide, tall) }
  c.fillStyle = 'rgba(90,30,16,.4)'; c.beginPath(); c.ellipse(w * .72, h * .7, 13, 8, .5, 0, 7); c.fill()
  age(c, r, w, h, .6)
}) }))

export function trolley() {
  const p = new Parts(), w = .56, d = .38, top = .82
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    const lx = x * w * .47, lz = z * d * .45
    p.bar(steel(), [lx, .085, lz], [lx, top + .05, lz], .012)
    p.ball(steel(), [.03, .02, .03], [lx, top + .052, lz], 10)
    // Castor: fork, axle and rubber tyre.
    p.box(dull(), [.028, .03, .034], [lx, .078, lz], .005)
    p.add(rubber(), new T.TorusGeometry(.028, .012, 8, 20).rotateY(Math.PI / 2 + x * z * .35), [lx, .04, lz])
    p.add(dull(), new T.CylinderGeometry(.015, .015, .03, 12).rotateZ(Math.PI / 2).rotateY(x * z * .35), [lx, .04, lz])
  }
  for (const y of [.3, top]) {
    p.box(steel(), [w, .012, d], [0, y, 0], .004)
    for (const z of [-1, 1]) p.bar(steel(), [-w * .47, y + .045, z * d * .45], [w * .47, y + .045, z * d * .45], .006)
    for (const x of [-1, 1]) p.bar(steel(), [x * w * .47, y + .045, -d * .45], [x * w * .47, y + .045, d * .45], .006)
  }
  for (const [x, z] of [[-.2, .14], [.22, -.12], [.1, .15]]) p.ball(rust(), [.02, .002, .013], [x, top + .0065, z], 8)
  // Push handle.
  p.cord(steel(), [[w * .47, top + .04, -d * .3], [w * .57, top + .05, -d * .3], [w * .57, top + .05, d * .3], [w * .47, top + .04, d * .3]], .009)

  const y = top + .006
  p.box(drape(), [.27, .004, .25], [-.1, y + .002, 0], .001)
  for (const [i, x] of [-.2, -.155].entries()) forceps(p, [x, y + .004, .01 * i], .17, .06 - i * .1)
  forceps(p, [-.105, y + .004, -.02], .13, -.04)
  scalpel(p, [-.062, y + .004, .02])
  scalpel(p, [-.04, y + .004, .012])
  speculum(p, [0, y + .004, .02])
  kidneyDish(p, [.165, y, .09], .08)
  gauze(p, [.165, y + .006, .09], 3, .045)
  swabJar(p, [.1, y, -.11])
  bottle(p, [.19, y, -.1], '碘酒', .03, .15)
  bottle(p, [.24, y, -.02], '酒精', .027, .17, '#a9c4b8')

  // Below: an enamel basin, a roll of cotton wool, folded towels and more dressings.
  const low = .306
  p.turned(enamel(), [[0, .006], [.09, 0], [.135, .075], [.147, .078], [.13, .072], [.086, .014], [0, .016]], [-.09, low, 0], 32)
  p.add(flat('#25406a', .25), new T.TorusGeometry(.147, .004, 8, 40).rotateX(Math.PI / 2), [-.09, low + .078, 0])
  p.add(flat('#e8e5d8', 1), new T.CylinderGeometry(.05, .05, .17, 24).rotateX(Math.PI / 2), [.13, low + .05, -.02])
  p.add(label('脫脂棉', '#1f3f6e'), new T.CylinderGeometry(.0505, .0505, .08, 24, 1, true).rotateX(Math.PI / 2), [.13, low + .05, -.02])
  for (let i = 0; i < 3; i++) p.box(flat(['#d9d6c8', '#a8b9b0', '#d9d6c8'][i], 1), [.17 - i * .008, .022, .13], [.17, low + .112 + i * .022, -.03], .01)
  return p.group()
}

// The tray of ovum forceps set on the trolley: long spoon-ended forceps beside an enamel dish.
export function forcepsTray() {
  const p = new Parts(), y = .829
  p.box(steel(), [.22, .006, .1], [-.09, y + .003, .14], .002)
  for (const s of [-1, 1]) {
    p.box(steel(), [.22, .018, .004], [-.09, y + .012, .14 + s * .05], .0015)
    p.box(steel(), [.004, .018, .1], [-.09 + s * .11, y + .012, .14], .0015)
  }
  forceps(p, [-.09, y + .006, .12], .2, Math.PI / 2 + .05, true)
  forceps(p, [-.09, y + .006, .16], .19, Math.PI / 2 - .06, true)
  return p.group()
}

export function drip() {
  const p = new Parts()
  dripStand(p)
  dripBottle(p)
  return p.group()
}

// The wheeled five-leg stand with its telescoping pole and two curled hooks, 1.86 m tall.
export function dripStand(p: Parts) {
  for (let i = 0; i < 5; i++) {
    const a = i * 1.2566 + .3, end: XYZ = [Math.cos(a) * .24, .055, Math.sin(a) * .24]
    p.bar(dull(), [0, .11, 0], end, .017, .012)
    p.add(rubber(), new T.TorusGeometry(.022, .01, 8, 16).rotateY(a), [end[0], .032, end[2]])
  }
  p.turned(dull(), [[.03, .09], [.035, .12], [.02, .17], [.016, .2]], [0, 0, 0])
  p.bar(steel(), [0, .12, 0], [0, 1.2, 0], .014)
  p.bar(steel(), [0, 1.2, 0], [0, 1.86, 0], .009)
  p.add(rubber(), new T.CylinderGeometry(.022, .022, .05, 16), [0, 1.2, 0])
  p.add(rubber(), new T.CylinderGeometry(.007, .007, .05, 10).rotateZ(Math.PI / 2), [.035, 1.2, 0])
  for (const s of [-1, 1]) p.cord(steel(), [[0, 1.83, 0], [s * .09, 1.855, 0], [s * .13, 1.83, 0], [s * .135, 1.805, 0], [s * .12, 1.795, 0]], .006)
}

// The bottle, its label and sling, the drip chamber and the tube, hung on the stand's hook on the +x side.
export function dripBottle(p: Parts, words = '葡萄糖5%') {
  // A glass bottle hung neck down, the fluid half gone.
  const at: XYZ = [.12, 1.52, 0]
  p.turned(glass('#d6ece6', .34), [[0, .25], [.045, .248], [.055, .232], [.055, .07], [.022, .035], [.022, .008], [.026, 0]], at, 32)
  p.turned(glass('#e8f2e0', .42), [[0, .002], [.018, .01], [.018, .036], [.05, .07], [.051, .14], [0, .14]], at, 32)
  p.turned(rubber(), [[0, -.022], [.022, -.02], [.025, .004], [0, .004]], at, 20)
  p.add(label(words, '#1f3f6e'), new T.CylinderGeometry(.0562, .0562, .085, 32, 1, true, -1.3, 2.6), [at[0], at[1] + .16, at[2]])
  for (const h of [.09, .22]) p.add(steel(), new T.TorusGeometry(.0575, .0025, 6, 32).rotateX(Math.PI / 2), [at[0], at[1] + h, at[2]])
  p.cord(steel(), [[.063, 1.61, 0], [.07, 1.76, 0], [.12, 1.8, 0], [.17, 1.76, 0], [.177, 1.61, 0]], .0022)
  // Drip chamber, roller clamp and the tube looping down towards the table.
  p.turned(glass('#e6f0e8', .4), [[.004, 0], [.012, .008], [.012, .052], [.006, .062]], [.12, 1.42, 0])
  p.cord(flat('#cfd3c4', .25), [[.12, 1.42, 0], [.125, 1.3, .02], [.13, 1.1, .12], [.09, .93, .19], [.04, .98, .15], [.008, 1.2, .022]], .0032)
  p.box(porcelain(), [.018, .042, .014], [.128, 1.23, .06], .004)
  p.ball(flat('#d8d4c4'), [.012, .012, .012], [.14, 1.23, .065], 8)
}
