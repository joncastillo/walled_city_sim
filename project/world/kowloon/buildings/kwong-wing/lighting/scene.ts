import * as T from 'three'
import { loadPeople, loadCrowd } from '../../../../../components/characters/people'
import { loadRoomProps } from '../../../../../components/household/room-props'
import { loadHomeProps } from '../../../../../components/household/home-props'
import { loadWingProps } from '../../../../../components/household/wing-props'
import { loadTradeProps } from '../../../../../components/household/trade-props'
import { loadWaterCan } from '../../../../../components/household/water-can'
import { wingOn } from '../build'
import { floorY, firstFloorLampZ, middle, fascia, door, lot, frontReturn } from '../plan'
import { surfaces } from './receivers'

export async function wingScene(n: number) {
  await Promise.all([loadPeople(), loadRoomProps(), loadHomeProps(), loadTradeProps(), loadWaterCan(), loadWingProps()])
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
          const copy = new T.Mesh(o.geometry, part.userData.doc === 'wing-lamp' && m.userData.lamp
            ? new T.MeshBasicMaterial()
            : new T.MeshStandardMaterial({ color: m.color ?? 0x888888, metalness: m.metalness ?? 0 }))
          // Preserve the rear wall shear when copying wall-mounted fittings.
          copy.matrixAutoUpdate = false
          copy.matrix.copy(o.matrixWorld)
          copy.userData.liveLight = !targets.has(o)
          if (targets.has(o) && o.userData.bakeQuads) copy.userData.bakeQuads = o.userData.bakeQuads
          room.add(copy)
        }
      }
      o.children.forEach(visit)
    }
    visit(part)
  }
  if (!targets.size) throw Error('Missing light receivers')
  if (n === 0) {
    // The street owns the shopfront. Include it as a blocker so that
    // skylight enters through the actual entrance and lightwell doors.
    const wall = (a: number, b: number, low: number) => {
      const height = floorY(1) - low
      const panel = new T.Mesh(new T.BoxGeometry(fascia.depth, height, b - a),
        new T.MeshStandardMaterial({ color: '#a49a89' }))
      panel.position.set(lot.east + fascia.depth / 2, low + height / 2, (a + b) / 2)
      panel.userData.liveLight = true
      room.add(panel)
    }
    wall(frontReturn, door.from, 0)
    wall(door.from, door.to, fascia.head)
    wall(door.to, lot.south, 0)
  }
  if (n === 1) {
    // Match the window, flat and corridor sources in the offline 1/F study.
    // Disable emission from the modeled tubes to avoid lighting each fixture twice.
    const areaLights = [0, 1, 2].flatMap(bay => {
      const z = middle(bay), lampZ = firstFloorLampZ(bay)
      return [
        { position: [-1.1, 4.32, z], target: [-5.6, 3.65, z], power: 190, color: [.74, .86, 1], size: [1.35, 1.6] },
        { position: [-5.8, 5.31, lampZ], target: [-5.8, 3, lampZ], power: 68, color: [1, .91, .75], size: [.74, .11] },
        { position: [-8.56, 5.3, z], target: [-8.5, 3, z], power: 10, color: [1, .91, .76], size: [.7, .14] },
      ]
    })
    areaLights.push({ position: [-4.76,3.91,-6.68], target: [-6.4,2.58,-6.95], power: 36, color: [.84,1,.97], size: [.78,.06] },
      { position: [-8.58,5.3,-7.58], target: [-6.5,3.52,-7.93], power: 34, color: [1,.89,.73], size: [.65,.11] })
    return { room, size: 1536, samples: 128, lamp: 0, lampColor: [1, .91, .75], sky: [1.134, 1.404, 1.8], areaLights }
  }
  return { room, size: 1024, samples: 96, lamp: 24, lampColor: [.92, 1, .91], sky: [.65, .73, .85],
    ...(n === 0 ? { areaLights: [{ position: [-2.66,2.54,-7.6], target: [-3.23,1.12,-7.45], power: 27, color: [.86,1,.95], size: [.78,.06] }] } : {}) }
}
