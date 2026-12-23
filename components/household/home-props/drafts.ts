// 10/F furniture cleaned from shape drafts by tools-project/blender/b1/draft-props.py. The file holds shapes and
// material names; the names are matched here to the modelled furniture's own materials or to painted maps.
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { paintedMap } from '../../../materials/painted'
import url from './home-props-drafts.glb?url'

// Keyed by the name a room module uses. Only drafts that beat the code-built piece in the game are listed.
const kept = ['almirah', 'studydesk', 'shoerack', 'washtub', 'stool', 'sink', 'oven', 'tv']
export const draftProps = new Map<string, T.Object3D>()

export async function loadDraftProps(shared: Iterable<T.Object3D>) {
  if (draftProps.size) return
  const known = new Map<string, T.Material>()
  for (const prop of shared) prop.traverse(o => { if (o instanceof T.Mesh) for (const m of [o.material].flat()) known.set(m.name, m) })
  const own: Record<string, T.Material> = { 'draft-screen': new T.MeshStandardMaterial({ map: paintedMap('zinc', 'color'), color: '#1c262a', roughness: .45 }) }
  const { scene } = await new GLTFLoader().loadAsync(url)
  for (const prop of [...scene.children]) {
    prop.traverse(o => {
      if (!(o instanceof T.Mesh)) return
      const name = (o.material as T.Material).name
      o.material = own[name] ?? known.get(name) ?? o.material
    })
    const name = prop.name === 'xstool' ? 'stool' : prop.name
    if (kept.includes(name)) draftProps.set(name, prop)
  }
}
