// The instrument trolley and the tray set on it. The trolley stands on the floor over its origin.
import * as T from 'three'
import { age, flat, material, Parts, texture } from '../../props/parts'
import { dull, enamel, label, rubber, rust, steel } from './finishes'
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
