import * as T from 'three'
import { loadPeople, loadCrowd } from '../../../../../components/characters/people'
import { loadRoomProps } from '../../../../../components/household/room-props'
import { loadHomeProps } from '../../../../../components/household/home-props'
import { loadTradeProps } from '../../../../../components/household/trade-props'
import { loadWaterCan } from '../../../../../components/household/water-can'
import { wingOn } from '../build'
import { floorY } from '../plan'
import { surfaces } from './receivers'

export async function wingScene(n: number) {
  await Promise.all([loadPeople(), loadRoomProps(), loadHomeProps(), loadTradeProps(), loadWaterCan()])
  await loadCrowd()
  const built = wingOn(new T.Group())
  built.updateMatrixWorld(true)
  const receivers = surfaces(built, n)
  const targets = new Set(receivers.children)
  const room = new T.Group()
  const bounds = new T.Box3()
  // Include furniture, lamps and the slab overhead as occluders. Omit moving residents.
  for (const part of built.children) {
    bounds.setFromObject(part)
    if (bounds.max.y < floorY(n) - .2 || bounds.min.y >= floorY(n + 1) - .001 || part.userData.doc === 'pipe') continue
    function visit(o: T.Object3D) {
      if (o.userData.live || o.userData.excludeFromBake || o instanceof T.SkinnedMesh) return
      if (o instanceof T.Mesh) {
        const m = Array.isArray(o.material) ? o.material[0] : o.material
        if (!m.transparent && !m.alphaTest) {
          const copy = new T.Mesh(o.geometry, part.userData.doc === 'wing-lamp'
            ? new T.MeshBasicMaterial()
            : new T.MeshStandardMaterial({ color: m.color ?? 0x888888, metalness: m.metalness ?? 0 }))
          copy.applyMatrix4(o.matrixWorld)
          copy.userData.liveLight = !targets.has(o)
          room.add(copy)
        }
      }
      o.children.forEach(visit)
    }
    visit(part)
  }
  if (!targets.size) throw Error('Missing light receivers')
  return { room, size: 1024, samples: 96, lamp: 24, lampColor: [.92, 1, .91], sky: [.65, .73, .85] }
}
