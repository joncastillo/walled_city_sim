//<money-tin
//<net-balls
import { ballTag } from './ball-tags'
//net-balls>
import { moneyPulley } from './money-pulley'
//money-tin>
import { sections } from './said'
import * as T from 'three'
import { beerCrate, riceBarrel } from '../../../../components/retail/bulk'
import { contactShadow } from '../../../../components/vehicles/contact-shadow'
import { comicLine, lollipops, moneyTin, netBag, pinwheels } from '../../../../components/retail/toys'
import { rod } from '../../../../../engine/objects'

export function shopTreats(g: T.Group) {
  const said = sections(g)
  function put(piece: T.Group, x: number, y: number, z: number, yaw = 0) {
    piece.position.set(x, y, z)
    piece.rotation.y = yaw
    g.add(piece)
  }
  rod(g, [2.2, 2.5, 1.52], [4.4, 2.5, 1.52], .008, '#8b6a41', 6)
  //<net-balls
  for (const [x, count, seed, price] of [[2.66, 3, 2, '$1.5'], [3.98, 2, 5, '$2']] as const) {
    const { group, tie } = netBag(count, seed)
    ballTag(group, tie, price)
    put(group, x, 2.5, 1.52)
  }
  //net-balls>
  said('shop-net-balls')
  put(pinwheels(), 3.6, 2.5, 1.52, Math.PI)
  said('shop-pinwheels')
  // The tin's cord starts at the pulley's sheave, which hangs just under the rail.
  put(moneyTin(.23), 3.04, 2.45, 1.5)
  //<money-tin
  moneyPulley(g)
  //money-tin>
  said('shop-money-tin')
  put(lollipops(), 3.02, .888, 1.63)
  said('shop-lollipops')
  // Strung below the freezer lid's handle, so neither cuts through the other.
  put(comicLine(.6, 2), 3.82, .688, 1.274, Math.PI)
  // Two screw hooks in the freezer's face hold the string's ends.
  for (const x of [3.832, 3.208]) {
    rod(g, [x, .688, 1.2895], [x, .688, 1.2875], .0065, '#77756c', 12)
    rod(g, [x, .688, 1.2875], [x, .688, 1.2645], .0022, '#77756c', 6)
  }
  said('shop-comics')
  put(riceBarrel('\u{7d72}\u{82d7}\u{7c73}', '$3', .19, .56, 'worn'), 4.73, .0004, .27)
  said('shop-rice-silk')
  put(riceBarrel('\u{7cef}\u{7c73}', '$4', .175, .5), 5.12, 0, .29)
  said('shop-rice-glutinous')
  const crates: [string, string, boolean][] = [['#1f5a3c', '\u{7345}\u{738b}', true], ['#1f5a3c', '\u{7345}\u{738b}', true], ['#b3271e', '\u{6c7d}\u{6c34}', true]]
  for (const [i, [color, name, full]] of crates.entries()) {
    // On the top crate the returns go back where a bottle was sold, along the side and ends the tin's board leaves open.
    const crate = beerCrate(color, name, full, i === 2 ? 'FFEFFEFFFFF-FFFFFEEFF-FF' : '')
    // Only the bottom crate meets the floor.
    if (i === 0) crate.add(contactShadow(.54, .4, .0021))
    // Keep all four feet on the pads below, including the unchanged top case.
    put(crate, 4.14 + (i % 2) * .002, i * .25, 1.64, Math.PI + i * .025)
    said(i < 2 ? 'shop-beer-crate' : 'shop-soda-crate')
  }
}
