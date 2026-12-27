// The cast iron stand: two pierced side castings, the slatted treadle on its bar, the flywheel with its pitman rod
// and the leather belt going up through the table.
import * as T from 'three'
import { flat, type Parts, type XYZ } from '../../props/parts'
import { iron } from './finishes'

// A casting drawn in the side's own plane: [z, y] points along a smooth bar.
function bar(p: Parts, x: number, points: [number, number][], r: number) {
  p.cord(iron(), points.map(([z, y]): XYZ => [x, y, z]), r)
}
function scroll(p: Parts, x: number, z: number, y: number, size: number, way: number, from = 0) {
  bar(p, x, Array.from({ length: 22 }, (_, i): [number, number] => {
    const t = i / 21, a = from + way * t * Math.PI * 3, r = size * (1 - t * .78)
    return [z + Math.cos(a) * r, y + Math.sin(a) * r]
  }), .0055)
}

export const wheelAt: XYZ = [.25, .31, 0]

export function stand(p: Parts) {
  for (const x of [-.34, .34]) {
    for (const s of [-1, 1]) {
      // Splayed foot, waisted leg and the shoulder under the table.
      bar(p, x, [[s * .215, .014], [s * .19, .03], [s * .12, .09], [s * .095, .24], [s * .12, .44], [s * .16, .6], [s * .17, .72]], .016)
      p.ball(iron(), [.05, .024, .07], [x, .012, s * .215], 12)
      scroll(p, x, s * .07, .56, .065, s, Math.PI / 2)
      scroll(p, x, s * .055, .2, .045, -s, -Math.PI / 2)
      bar(p, x, [[s * .12, .09], [s * .03, .16], [0, .3], [-s * .03, .42], [-s * .13, .5], [-s * .163, .62]], .0075)
    }
    bar(p, x, [[-.17, .72], [0, .715], [.17, .72]], .016)
    bar(p, x, [[-.095, .24], [0, .265], [.095, .24]], .008)
    p.add(iron(), new T.TorusGeometry(.055, .007, 8, 28).rotateY(Math.PI / 2), [x, .375, 0])
  }
  // Ties between the sides.
  p.bar(iron(), [-.34, .14, 0], [.34, .14, 0], .012)
  p.bar(iron(), [-.34, .64, -.14], [.34, .64, -.14], .01)

  // Treadle: a lattice plate in a rounded frame, tilted on its bar.
  const tilt = .14, at = (u: number, v: number): XYZ => [-.06 + u, .12 + v * Math.sin(tilt), .02 - v * Math.cos(tilt)]
  for (const u of [-.17, .17]) p.bar(iron(), at(u, -.12), at(u, .12), .009)
  for (const v of [-.12, .12]) p.bar(iron(), at(-.17, v), at(.17, v), .009)
  for (let i = -3; i <= 3; i++) {
    const u = i * .046
    p.bar(iron(), at(u - .03, -.115), at(u + .03, .115), .0042, .0042, 6)
    p.bar(iron(), at(u + .03, -.115), at(u - .03, .115), .0042, .0042, 6)
  }
  p.bar(iron(), at(-.22, 0), at(.22, 0), .008)
  p.bar(flat('#77766e', .4, .7), at(.15, -.05), [wheelAt[0] + .03, wheelAt[1] - .035, 0], .006)

  // Flywheel with curved spokes.
  const [wx, wy] = wheelAt, big = .14
  p.add(iron(), new T.TorusGeometry(big, .012, 10, 48).rotateY(Math.PI / 2), wheelAt)
  p.add(iron(), new T.TorusGeometry(big - .022, .004, 6, 40).rotateY(Math.PI / 2), wheelAt)
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3
    bar(p, wx, [0, .34, .68, 1].map((t): [number, number] => [Math.cos(a + Math.sin(t * Math.PI) * .32) * big * t, wy + Math.sin(a + Math.sin(t * Math.PI) * .32) * big * t]), .006)
  }
  p.bar(flat('#77766e', .4, .7), [wx - .04, wy, 0], [wx + .05, wy, 0], .016)
  p.bar(iron(), [wx - .03, wy, 0], [.34, wy + .065, 0], .009)
  // The belt, up both sides of the wheel to the small pulley on the head.
  const leather = flat('#6e4626', .6)
  for (const s of [-1, 1]) p.cord(leather, [[wx + .012, wy, s * big], [wx + .016, .7, s * .075], [.255, .93, s * .05]], .0038)
}
