import * as T from 'three'
import { noodleWorks } from '../../studies/shops/noodle'
import { mixer, cutter } from '../../../../components/props/noodle-machines'
import { flourStack } from '../../../../components/props/flour-bag'
import { steamer } from '../../../../components/props/steamer'
import { box } from '../../../../engine/objects'
import { tag } from '../../../../engine/tag'
import { wallFinish } from '../../../../materials/wall-finish'
import { noodleTray } from './stock'
import { flourDust } from './flour-dust'
import { noodleBay, repairShift, workshop } from './plan'

// The noodle workshop study set into the lane, its open front at workshop.front and its room running east, and the
// walls of the repair stall that moved north of it.
export function noodleShop(g: T.Group, scene: T.Scene, low: boolean) {
  const { group } = noodleWorks()
  const { front, north, south, partition } = workshop
  group.position.set(front, 0, (north + south) / 2)
  group.rotation.y = -Math.PI / 2
  g.add(group)
  group.updateMatrixWorld(true)
  // Every material is a draw call once baked, and the study makes many that differ in nothing: share them.
  const same = new Map<string, T.Material>()
  const shared = (m: T.Material) => {
    const s = m as T.MeshStandardMaterial
    if (!s.color) return m
    const maps = [s.map, s.bumpMap, s.normalMap, s.roughnessMap, s.metalnessMap, s.alphaMap, s.emissiveMap].map(t => t?.uuid)
    const key = JSON.stringify([s.type, s.color.getHex(), s.emissive?.getHex(), s.emissiveIntensity, s.roughness, s.metalness, s.bumpScale, s.transparent, s.opacity, s.alphaTest, s.depthWrite, s.side, s.vertexColors, s.userData, maps,
      (m as T.MeshPhongMaterial).shininess, (m as T.MeshPhongMaterial).reflectivity, (m as T.MeshPhongMaterial).specular?.getHex(), (m as T.MeshPhongMaterial).envMap?.uuid])
    if (!same.has(key)) same.set(key, m)
    return same.get(key)!
  }
  const lights: T.PointLight[] = []
  group.traverse(part => {
    if (part instanceof T.PointLight) return void lights.push(part)
    if (!(part instanceof T.Mesh) || part instanceof T.SkinnedMesh) return
    if (part instanceof T.InstancedMesh) {
      if (low) part.count = Math.ceil(part.count / 2)
      return
    }
    for (let p: T.Object3D | null = part; p && p !== group; p = p.parent) if (p.userData.live) return
    // The bake moves each geometry into place and merges by material, so neither may be shared or an array.
    part.geometry = part.geometry.clone()
    part.material = shared(Array.isArray(part.material) ? part.material[0] : part.material)
  })
  // On a phone the room's painted textures are drawn at half size.
  if (low) group.traverse(part => {
    if (!(part instanceof T.Mesh)) return
    for (const m of [part.material].flat() as T.MeshStandardMaterial[]) for (const texture of [m.map, m.bumpMap]) {
      const full = texture?.image
      if (!texture || !(full instanceof HTMLCanvasElement) || full.width < 256) continue
      const half = document.createElement('canvas')
      half.width = full.width / 2
      half.height = full.height / 2
      half.getContext('2d')!.drawImage(full, 0, 0, half.width, half.height)
      texture.image = half
      texture.needsUpdate = true
    }
  })
  // The bake keeps only meshes. Every lamp costs each lit surface, so the room keeps three of the study's four, one on phones.
  for (const [i, lamp] of lights.entries()) {
    // The lane's own fill already lifts this room, so its lamps run lower than in the study and fall off sooner,
    // leaving the upper walls and the back in shadow as in the photograph.
    lamp.intensity *= [.6, .72, 1, .8][i] ?? 1
    lamp.distance *= .85
    if ((low ? [1] : [0, 1, 3]).includes(i)) scene.attach(lamp)
    else lamp.removeFromParent()
  }
  // A phone's one lamp hangs in the middle and does the work of all of them.
  if (low) {
    const only = lights[1]
    only.position.set(front + 1.9, 2.3, (north + south) / 2)
    only.intensity = 4.8
    only.distance = 5.8
  }

  // The fittings of the old, smaller room.
  const put = (piece: T.Object3D, id: string, x: number, y: number, z: number, yaw = 0) => {
    flourDust(piece, -.3)
    piece.position.set(x, y, z)
    piece.rotation.y = yaw
    g.add(tag(piece, id))
  }
  const paint = (color: string) => new T.MeshStandardMaterial({ color, roughness: .6, metalness: .3 })
  put(mixer(paint('#77766a'), paint('#a7a89e')), 'shop-noodle-mixer', 5.02, .9, -1.85, -Math.PI / 2)
  put(cutter(paint('#466042'), paint('#a7a89e')), 'shop-noodle-cutter', 4.98, .9, -1.05, -Math.PI / 2)
  const bags = new T.Group()
  bags.add(flourStack(6, 2))
  put(bags, 'shop-flour-bags', 1.44, 0, -1.15, Math.PI / 2)
  const steam = new T.Group()
  steam.add(steamer(5))
  put(steam, 'shop-noodle-steamer', 1.45, 0, -3.55)
  const tray = new T.Group()
  noodleTray(tray)
  tray.position.set(-.46, .415, .1)
  scene.add(tag(tray, 'shop-noodle-nests'))

  // The repair stall: ceiling, back and north walls, and the upper strip above the workshop's lower side wall.
  const plasterwork = wallFinish('plaster', 31, '#9d9582', 1.1), { inner, rear } = noodleBay
  const from = noodleBay.north + repairShift, mid = (from + partition) / 2
  const wall = (at: [number, number, number], size: [number, number, number]) => tag(box(g, at, size, plasterwork), 'shop-repair-stall')
  wall([(inner + rear) / 2, 3.06, mid], [rear - inner, .12, partition - from])
  wall([rear + .06, 1.5, mid - .06], [.12, 3, partition - from + .12])
  wall([(inner + rear) / 2, 1.5, from - .06], [rear - inner, 3, .12])
  wall([(inner + rear) / 2, 2.85, partition + .06], [rear - inner, .3, .12])
}
