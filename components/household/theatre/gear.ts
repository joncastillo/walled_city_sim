// Loose gear of the room: an oxygen cylinder chained to the wall and an enamel pedal bin. Each has its back on z 0.
import * as T from 'three'
import { flat, Parts, type XYZ } from '../../props/parts'
import { dull, enamel, label, rubber, rust, steel } from './finishes'
import { gauze } from './instruments'

export function cylinder() {
  const p = new Parts(), z = .12, green = flat('#2f5540', .42, .35), brass = flat('#9a8350', .32, .8)
  // Foot ring, body and domed shoulder, then the neck.
  p.turned(rust(), [[.092, 0], [.094, .035], [.08, .045]], [0, 0, z])
  p.turned(green, [[0, .02], [.083, .025], [.088, .06], [.088, 1.02], [.078, 1.085], [.052, 1.125], [.024, 1.14], [.022, 1.17], [0, 1.17]], [0, 0, z], 32)
  // The white shoulder band that marks oxygen, and its paper label.
  p.turned(flat('#d9d7ca', .5), [[.0885, .96], [.0886, 1.02], [.0792, 1.085], [.053, 1.1255]], [0, 0, z], 32)
  p.add(label('氧氣', '#8e2a20'), new T.CylinderGeometry(.0892, .0892, .17, 24, 1, true, -.75, 1.5), [0, .66, z])
  // Valve, hand wheel, regulator and gauge.
  p.bar(brass, [0, 1.16, z], [0, 1.24, z], .02)
  p.add(dull(), new T.TorusGeometry(.035, .006, 8, 20).rotateX(Math.PI / 2), [0, 1.265, z])
  for (const a of [0, Math.PI / 2]) p.bar(dull(), [-Math.cos(a) * .035, 1.265, z - Math.sin(a) * .035], [Math.cos(a) * .035, 1.265, z + Math.sin(a) * .035], .004)
  p.bar(brass, [0, 1.24, z], [0, 1.265, z], .007)
  p.bar(brass, [0, 1.2, z], [.085, 1.2, z], .013)
  p.add(brass, new T.CylinderGeometry(.042, .042, .03, 24).rotateX(Math.PI / 2), [.09, 1.235, z])
  p.add(flat('#e6e2d2', .2), new T.CircleGeometry(.034, 24), [.09, 1.235, z + .0165])
  p.bar(flat('#1c1b19', .6), [.09, 1.235, z + .018], [.108, 1.252, z + .018], .0016)
  // Its tube hangs in a loop and is hooked back over the valve.
  p.cord(rubber(), [[.085, 1.2, z], [.14, 1.12, z + .04], [.15, .86, z + .08], [.08, .74, z + .11], [-.03, .84, z + .11], [-.08, 1.06, z + .08], [-.04, 1.22, z + .03]], .0075)
  // A chain to two staples keeps it from falling.
  const ring = Array.from({ length: 30 }, (_, i): XYZ => {
    const t = i / 29, a = -.35 + t * (Math.PI + .7)
    return [-Math.cos(a) * .1, .9 - Math.sin(t * Math.PI) * .025, z + Math.sin(a) * .094]
  })
  const chain: XYZ[] = [[-.14, .93, .006], ...ring, [.14, .93, .006]]
  for (let i = 0; i < chain.length - 1; i++) p.bar(dull(), chain[i], chain[i + 1], i % 2 ? .0052 : .0032, i % 2 ? .0052 : .0032, 6)
  for (const x of [-.14, .14]) { p.box(rust(), [.035, .05, .006], [x, .93, .003]); p.ball(rust(), [.016, .016, .016], [x, .93, .009], 8) }
  return p.group()
}

export function pedalBin() {
  const p = new Parts(), z = .19
  p.turned(enamel(), [[0, .012], [.11, .012], [.116, .025], [.13, .34], [.137, .346], [.126, .348], [.112, .06], [0, .05]], [0, 0, z], 32)
  p.add(flat('#25406a', .25), new T.TorusGeometry(.135, .0055, 8, 40).rotateX(Math.PI / 2), [0, .345, z])
  p.turned(rust(), [[.114, 0], [.117, .016]], [0, 0, z], 32)
  // The lid does not shut over what has been pushed in.
  const tilt = -.38, lift = Math.sin(-tilt) * .135
  p.add(enamel(), new T.LatheGeometry([[0, .03], [.06, .024], [.128, .006], [.14, 0]].map(([x, y]) => new T.Vector2(x, y)), 32).translate(0, 0, .135).rotateX(tilt), [0, .352, z - .135])
  p.ball(dull(), [.03, .022, .03], [0, .352 + lift + .03, z - .135 + .135 * Math.cos(tilt)], 10)
  gauze(p, [.03, .325, z + .05], 4, .07)
  p.ball(flat('#6d241c', .8), [.035, .012, .028], [.045, .356, z + .07], 10)
  // Pedal and its rod.
  p.box(dull(), [.07, .012, .06], [0, .02, z + .15], .004)
  p.bar(dull(), [0, .02, z + .09], [0, .02, z + .14], .006)
  return p.group()
}
