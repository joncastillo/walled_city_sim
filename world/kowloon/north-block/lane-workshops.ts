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
export function laneWorkshop(room: T.Group, s: Shop, low: boolean) {
  const model = new T.Group()
  if (s.kind === 'noodle') {
    // The room runs east behind the hairdresser, at the end of a short passage, so it is not turned.
    room.rotation.y = 0
    model.position.set(noodle.x - s.x, 0, noodle.z - s.z)
    factory(model, model as unknown as T.Scene, { half: true, lamp: low ? 0 : 2.2, tube: 1.6 })
    const floor = wallFinish('cement', 31, '#8d867a', 1.1)
    const startX = s.notch!.at(-1)![0], endX = noodle.x + 1.7
    box(room, [(startX + endX) / 2 - s.x, -.047, 0], [endX - startX, .1, s.width], floor)
    const sign = enamel('\u{751f}\u{8a18}\u{88fd}\u{9eb5}\u{5ee0}', .95, .28, '#d6cdb5', '#251e18', 0)
    sign.position.set(-.1, 2.3, 0)
    sign.rotation.y = -Math.PI / 2
    room.add(sign)
  } else {
    model.rotation.y = -Math.PI / 2
    model.position.set(repair.z, 0, -repair.x)
    repairStall(model, model as unknown as T.Scene, { signX: repair.x - .2, lamp: low ? 0 : 2.2, tube: 1.5 })
    const tile = wallFinish('tile', 99, '#a9aa98', .23)
    for (const z of [-5.4, -3]) box(model, [(repair.x + 5.5) / 2, 1.5, z], [5.5 - repair.x, 3, .14], tile)
    box(model, [5.58, 1.5, repair.z], [.16, 3, 2.54], tile)
  }
  room.add(model)
  shareMaterials(room)
  settle(room)
}
