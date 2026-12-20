import { cladFront } from './cladding'
import { noodleBeds } from './noodle-beds'
import * as T from 'three'
import { wallFinish } from '../../../materials/wall-finish'
import { enamel } from '../../../components/signs/enamel'
import { box } from '../../../engine/objects'
import { factory } from '../kwong-ming/workshop/factory'
import { repairStall } from '../kwong-ming/workshop/repair-stall'
import { settle, shareMaterials } from './settle'
import { noodle, repair, type Shop } from './shops'

// The older lane's noodle factory and repair stall, set into the north block. Both keep their model coordinates
// (x into the shop, z across it); only the group holding them is moved and turned.
export function laneWorkshop(room: T.Group, s: Shop, low: boolean, root: T.Group, cladding: T.Material) {
  const model = new T.Group()
  // Model x runs into the shop.
  const turn = (at: { x: number, z: number }) => { model.rotation.y = -Math.PI / 2; model.position.set(at.z, 0, -at.x) }
  if (s.kind === 'noodle') {
    turn(noodle)
    factory(model, model as unknown as T.Scene, { half: true, lamp: low ? 0 : 1.6, tube: 1.1, wide: noodle.wide })
    noodleBeds(model)
    noodleBay(model, room, s.width)
  } else {
    turn(repair)
    repairStall(model, model as unknown as T.Scene, { signX: repair.x - .2, lamp: low ? 0 : 1.6, tube: 1.1 })
    model.getObjectByName('bench-lamp')?.removeFromParent() // one lamp to a shop
    const tile = wallFinish('tile', 99, '#a9aa98', .23)
    for (const z of [-5.4, -3]) box(model, [(repair.x + 5.5) / 2, 1.5, z], [5.5 - repair.x, 3, .14], tile)
    box(model, [5.58, 1.5, repair.z], [.16, 3, 2.54], tile)
  }
  room.add(model)
  if (s.kind === 'noodle') cladFront(root, room, s, cladding)
  shareMaterials(room)
  settle(room)
}

// The factory's lane front, in model coordinates: an open door beside a serving counter and window.
function noodleBay(model: T.Group, room: T.Group, width: number) {
  const x = noodle.x + .06, tile = wallFinish('tile', 99, '#b9b9a5', .23), steel = '#424843'
  box(model, [(x + 1.7) / 2, -.047, -1.22], [1.7 - x, .1, 3.66], wallFinish('cement', 31, '#8d867a', 1.1))
  // The counter under the window, its posts and the head beam over both.
  box(model, [x, .44, -.46], [.16, .88, 2.12], tile)
  box(model, [x - .03, .9, -.46], [.26, .035, 2.12], '#8d918c')
  for (const z of [-2.57, -1.52, -.46, .6]) box(model, [x, 1.15, z], [.09, 2.3, .06], steel)
  for (const z of [-1.2, -.88, -.14, .2]) box(model, [x, 1.6, z], [.025, 1.36, .02], steel)
  box(model, [x, 2.32, -.99], [.09, .06, 3.22], steel)
  box(model, [x, 2.68, -1.22], [.16, .66, 3.66], tile)
  box(model, [x, 1.15, -2.76], [.16, 2.3, .38], tile)
  // Piers close the sides of the front.
  for (const side of [-1, 1]) box(room, [side * (width / 2 - .18), 1.5, .08], [.36, 3, .16], tile)
  const sign = enamel('\u{751f}\u{8a18}\u{88fd}\u{9eb5}\u{5ee0}', 1.6, .4, '#d6cdb5', '#251e18', 0)
  sign.position.set(0, 2.82, -.06)
  sign.rotation.y = Math.PI
  room.add(sign)
}
