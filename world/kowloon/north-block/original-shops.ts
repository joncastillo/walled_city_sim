import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { settle, shareMaterials } from './settle'
import sundry from './original/sundry.glb?url'
import dentist from './original/dentist.glb?url'

// Shops modelled from scratch in Blender and exported as one small GLB each (G65, G69). The model's shop runs towards
// -z, the room frame runs towards +z, so it is turned half a turn. Warm lamps are added here because lights do not export.
const files = { store: sundry, dentist }
const cache = new Map<string, Promise<T.Group>>()

export function originalShop(room: T.Group, kind: 'store' | 'dentist', low: boolean) {
  const url = files[kind]
  if (!cache.has(url)) cache.set(url, new GLTFLoader().loadAsync(url).then(g => g.scene))
  cache.get(url)!.then(source => {
    const model = source.clone(true)
    model.rotation.y = Math.PI
    model.traverse(o => {
      const mesh = o as T.Mesh
      if (!mesh.isMesh) return
      const mat = mesh.material as T.MeshStandardMaterial
      if (mat.name === 'shop_glass') { mat.transparent = true; mat.depthWrite = false }
      // Printed goods, paper and tiles carry a little of their own colour, standing in for bounce light (Low has no lamps here).
      if (mat.map && !mat.emissiveMap) { mat.emissiveMap = mat.map; mat.emissive = mat.color.clone(); mat.emissiveIntensity = .1; mat.needsUpdate = true }
      if (mat.name === 'shop_glow') { mat.emissive = new T.Color('#fff2cc'); mat.emissiveIntensity = 1.1 }
      if (low && mat.name === 'shop_glass') mesh.visible = false
    })
    // The fitted room never moves; unmerged it was several hundred draw calls.
    shareMaterials(model)
    settle(model)
    room.add(model)
  })
  if (!low) {
    const tube = new T.PointLight(kind === 'dentist' ? '#e8fff0' : '#f4ffe6', 4, 6, 1.5)
    tube.position.set(0, 2.45, 1.8)
    const warm = new T.PointLight('#ffcf94', 1.8, 4, 1.6)
    warm.position.set(.4, 2.2, 1)
    room.add(tube, warm)
  }
}
