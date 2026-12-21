import * as T from 'three'
import { noodleWorks } from '../../studies/shops/noodle-shop-2'
import { flourDust } from './flour-dust'
import { crossings } from './map'
import { shop2Front } from './plan'

// noodle_shop_2 at the dead end of the south west lane, its open front facing back toward the junction.
export function noodleShop2(g: T.Group, scene: T.Scene, low: boolean) {
  const { group } = noodleWorks()
  const z = crossings[0].at.z
  group.position.set(shop2Front, 0, z)
  group.rotation.y = Math.PI / 2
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
    only.position.set(shop2Front - 1.9, 2.3, z)
    only.intensity = 4.8
    only.distance = 5.8
  }
}
