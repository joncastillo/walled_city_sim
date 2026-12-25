import * as T from 'three'
import { random } from '../../../../engine/objects'
import { scrap } from '../../../../components/props/ground'
import { kerbHeap } from '../../../../components/props/rubbish/kerb-heap'
import { tag } from '../../../../engine/tag'
import { sunlounger } from '../../../../components/props/roof/lounger'
import { tankTop } from '../../../../components/props/roof/tank-top'
import { slipper } from '../../../../components/props/roof/slipper'
import { roofSkin } from '../../../../components/props/roof/skin'
import { gate } from '../tung-tau-tsuen/approach/plan'
import { roofScenery } from './roof-place'
import { bayWidth, gateHalfWidth, road, roofTop } from '../tung-tau-tsuen/shops/plan'

// Loose things studied from two rooftop photographs (a sunlounger and a water tank top with drying beans; a
// patched roof) on the tallest road front, and the rubbish heaped at the road kerb in the Girard Road view.
// The road front roofs are seen, not walked. Copies no pixels.

// The roof of the eastern front's second bay.
export const studyRoof = { x: gate.x + gateHalfWidth + 1.5 * bayWidth, y: roofTop(6) - .008, z: gate.z, front: .5, back: 5.3 }

export function roofClutter(put: (piece: T.Object3D, id: string, x: number, y: number, z: number, yaw?: number) => void) {
  const { x, y, z, front, back } = studyRoof, id = 'road-roof-shed'
  const deck = roofSkin(bayWidth - .06, back - front)
  deck.userData.live = true
  put(deck, id, x, y, z + (front + back) / 2)
  put(sunlounger(), id, x + .1, y, z + 2.85, Math.PI + .3)
  for (const [i, [dx, dz, yaw]] of [[-.34, 2.22, 2.5], [-.46, 2.2, 2.85]].entries())
    put(slipper('#8a5a36', i ? -1 : 1), id, x + dx, y, z + dz, yaw)
  const tank = tankTop()
  // Instanced beans are left out of batching.
  tank.userData.live = true
  put(tank, id, x + .55, y, z + 4.3, Math.PI - .2)
  // Grit and paper blown toward the edges.
  const blown = new T.Group(), r = random(531)
  for (let i = 0; i < 70; i++) {
    const s = scrap((['crumbs', 'crumbs', 'paper', 'stick', 'crumbs', 'wrapper'] as const)[i % 6], 5300 + i)
    const side = i % 3, off = r() * r() * .3
    s.position.set(side === 0 ? (r() - .5) * 2.9 : (side === 1 ? -1 : 1) * (1.45 - off), 0, side === 0 ? back - .1 - off : front + 1 + r() * (back - front - 1.1))
    s.rotation.y = r() * 6
    s.scale.setScalar(.7)
    blown.add(tag(s, id))
  }
  put(blown, id, x, y, z)
  put(kerbHeap(), 'lane-litter', gate.x - 2.3, .001, gate.z + road.curb - .3)
  roofScenery(put)
}
