// Parts of Building 1 modelled in Blender by the scripts in tools-project/blender/b1/. Each node is already placed in
// the building's own coordinates. Until loadB1Parts has run (the walking check, the light baker) a part is absent.
import { asCloth } from '../../../materials/grain'
import { lightGraphics, textureURL } from '../../../engine/quality'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { dress, texturise } from './materials'

const urls = import.meta.glob('./*.glb', { query: '?url', import: 'default', eager: true }) as Record<string, string>
const parts = new Map<string, T.Object3D>()
let released = false
const cloth = /sheet|linen|cotton|terry|towel|jacket|cloth|quilt|blanket|pillow|canvas|denim|wool/i

export async function loadB1Parts() {
  if (parts.size) return
  const loader = new GLTFLoader()
  // A phone gets the copies with smaller pictures (tools-project/street_tiers.py), a few files at a time.
  const files = Object.entries(urls).map(([file, url]) => textureURL('b1-parts/' + file.slice(2), url))
  const width = lightGraphics ? 4 : files.length
  for (let i = 0; i < files.length; i += width) {
    const scenes = await Promise.all(files.slice(i, i + width).map(url => loader.loadAsync(url)))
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
      // The acupuncturist's parts were exported with plain colours.
      if (part.name.startsWith('acu-')) texturise(part)
      parts.set(part.name, part)
    }
  }
}

// Call once the building stands. The copies in the scene are all the game needs from then on, and the
// loaded files are a large share of a phone's memory.
export function releaseB1Parts() {
  parts.clear()
  released = true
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
  if (!part && released) console.warn('Building 1 part asked for after release: ' + name)
  if (part) group.add(part.clone())
  return !!part
}
