// Parts of Building 1 modelled in Blender by the scripts in tools-project/blender/b1/. Each node is already placed in
// the building's own coordinates. Until loadB1Parts has run (the walking check, the light baker) a part is absent.
import { asCloth } from '../../../materials/grain'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { dress } from './materials'

const urls = import.meta.glob('./*.glb', { query: '?url', import: 'default', eager: true }) as Record<string, string>
const parts = new Map<string, T.Object3D>()
const cloth = /sheet|linen|cotton|terry|towel|jacket|cloth|quilt|blanket|pillow|canvas|denim|wool/i

export async function loadB1Parts() {
  if (parts.size) return
  const loader = new GLTFLoader()
  const scenes = await Promise.all(Object.values(urls).map(url => loader.loadAsync(url)))
  for (const { scene } of scenes) for (const part of [...scene.children]) {
    part.traverse(o => {
      if (!(o instanceof T.Mesh)) return
      o.castShadow = o.receiveShadow = true
      // Surfaces with a named finish take the shared library (materials.ts). Cloth that does not gets the runtime weave
      // of materials/grain.ts, as does every other surface left without a map.
      const named = (o.material as T.Material).userData.library
      dress(o)
      if (!named) for (const m of [o.material].flat() as T.Material[]) if (cloth.test(m.name)) asCloth(m)
      // The clinic door's lettering is seen at a slant from the passage.
      const map = (o.material as T.MeshStandardMaterial).map
      if (part.name === 'clinic-door' && map) map.anisotropy = 8
    })
    parts.set(part.name, part)
  }
}

// The finish carried by a part, for surfaces the game already draws.
export function b1Finish(name: string) {
  let found: T.Material | undefined
  parts.get(name)?.traverse(o => { if (o instanceof T.Mesh) found ??= o.material as T.Material })
  return found
}

// Adds a copy of the part to the group. False when it is not loaded, so the caller can draw its plain stand-in.

export const hasB1Part = (name: string) => parts.has(name)

export function b1Part(group: T.Object3D, name: string) {
  const part = parts.get(name)
  if (part) group.add(part.clone())
  return !!part
}
