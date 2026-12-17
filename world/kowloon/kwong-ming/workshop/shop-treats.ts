import * as T from 'three'
import { beerCrate, riceBarrel } from '../../../../components/retail/bulk'
import { comicLine, lollipops, moneyTin, netBalls, pinwheels } from '../../../../components/retail/toys'
import { rod } from '../../../../engine/objects'

export function shopTreats(g: T.Group) {
  function put(piece: T.Group, x: number, y: number, z: number, yaw = 0) {
    piece.position.set(x, y, z)
    piece.rotation.y = yaw
    g.add(piece)
  }
  rod(g, [2.2, 2.5, 1.52], [4.4, 2.5, 1.52], .008, '#8b6a41', 6)
  put(netBalls(3, 2), 2.66, 2.5, 1.52)
  put(netBalls(2, 5), 3.98, 2.5, 1.54)
  put(pinwheels(), 3.6, 2.5, 1.5, Math.PI)
  put(moneyTin(.28), 3.04, 2.5, 1.5)
  put(lollipops(), 3.02, .888, 1.63)
  put(comicLine(.6, 2), 3.82, .77, 1.276, Math.PI)
  put(riceBarrel('\u{7d72}\u{82d7}\u{7c73}', '$3'), 4.73, 0, .27)
  put(riceBarrel('\u{7cef}\u{7c73}', '$4', .175, .5), 5.12, 0, .29)
  const crates: [string, string, boolean][] = [['#1f5a3c', '\u{7345}\u{738b}', true], ['#1f5a3c', '\u{7345}\u{738b}', true], ['#b3271e', '\u{6c7d}\u{6c34}', true]]
  for (const [i, [color, name, full]] of crates.entries()) put(beerCrate(color, name, full), 4.14 + (i % 2) * .012, i * .25, 1.64, Math.PI + (i - 1) * .05)
}
