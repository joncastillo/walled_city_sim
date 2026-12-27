import * as T from 'three'
import { wallFinish } from '../../../materials/wall-finish'
import { enamel } from '../../../components/signs/enamel'
import { box } from '../../../../engine/objects'
import { factory } from '../shops/noodle'
import { repairStall } from '../shops/repair'
import { lightFactory } from './shop-light'
import { settle, shareMaterials } from '../shops/shared/settle'
import { noodle, repair, type Shop } from './shops'

// The older lane's noodle factory and repair stall, set into the north block. Both keep their model coordinates
// (x into the shop, z across it); only the group holding them is moved and turned.
export function laneWorkshop(room: T.Group, s: Shop, low: boolean) {
  const model = new T.Group()
  // Model x runs into the shop.
  const turn = (at: { x: number, z: number }) => { model.rotation.y = -Math.PI / 2; model.position.set(at.z, 0, -at.x) }
  if (s.kind === 'noodle') {
    turn(noodle)
    noodleFactory(model, room, low)
    lightFactory(model)
  } else {
    turn(repair)
    repairStall(model, model as unknown as T.Scene, { signX: repair.x - .2, lamp: low ? 0 : 2.2, tube: 1.5 })
    const tile = wallFinish('tile', 99, '#a9aa98', .23)
    for (const z of [-5.4, -3]) box(model, [(repair.x + 5.5) / 2, 1.5, z], [5.5 - repair.x, 3, .14], tile)
    box(model, [5.58, 1.5, repair.z], [.16, 3, 2.54], tile)
  }
  room.add(model)
  shareMaterials(room)
  settle(room)
}

// The factory's lane front, in model coordinates: an open door beside a serving counter and window.
export function noodleFactory(model: T.Group, room: T.Group, low: boolean) {
  factory(model, model as unknown as T.Scene, { half: true, lamp: low ? 0 : 2.2, tube: 1.6 })
  const x = noodle.x + .06, tile = wallFinish('tile', 99, '#b9b9a5', .23), steel = '#424843'
  box(model, [(x + 1.7) / 2, -.047, -1.8], [1.7 - x, .1, 2.5], wallFinish('cement', 31, '#8d867a', 1.1))
  // The counter under the window, its posts and the head beam over both.
  box(model, [x, .44, -1.03], [.16, .88, .99], tile)
  box(model, [x - .03, .9, -1.03], [.26, .035, .99], '#8d918c')
  for (const z of [-2.57, -1.52, -.56]) box(model, [x, 1.15, z], [.09, 2.3, .06], steel)
  for (const z of [-1.2, -.88]) box(model, [x, 1.6, z], [.025, 1.36, .02], steel)
  box(model, [x, 2.32, -1.56], [.09, .06, 2.08], steel)
  box(model, [x, 2.68, -1.8], [.16, .66, 2.5], tile)
  box(model, [x, 1.15, -2.76], [.16, 2.3, .38], tile)
  // Trays of fresh noodle nests wait on the counter for collection, two high.
  const bamboo = new T.MeshStandardMaterial({ color: '#a8854e', roughness: .8 }), dough = new T.MeshStandardMaterial({ color: '#e3c77e', roughness: .7 })
  const nest = new T.TorusKnotGeometry(.038, .006, 64, 5, 5, 7)
  for (const [z, high] of [[-1.3, 2], [-.83, 1]]) for (let k = 0; k < high; k++) {
    const y = .93 + k * .075
    box(model, [x - .04, y, z], [.24, .012, .36], bamboo)
    for (const [dx, dz, w, d] of [[-.115, 0, .012, .36], [.115, 0, .012, .36], [0, -.175, .24, .012], [0, .175, .24, .012]]) box(model, [x - .04 + dx, y + .024, z + dz], [w, .048, d], bamboo)
    for (let i = 0; i < 6; i++) {
      const m = new T.Mesh(nest, dough)
      m.position.set(x - .095 + (i % 2) * .11, y + .028, z - .11 + Math.floor(i / 2) * .11)
      m.rotation.set(-Math.PI / 2, 0, i * 1.3)
      m.scale.z = .7
      model.add(m)
    }
  }
  // Piers make the front as wide as Keung's.
  for (const side of [-1, 1]) box(room, [side * 1.42, 1.5, .08], [.36, 3, .16], tile)
  const sign = enamel('\u{751f}\u{8a18}\u{88fd}\u{9eb5}\u{5ee0}', 1.6, .4, '#d6cdb5', '#251e18', 0)
  sign.position.set(0, 2.82, -.06)
  sign.rotation.y = Math.PI
  room.add(sign)
}
