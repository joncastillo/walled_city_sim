// 10/F furniture cleaned from shape drafts by tools-project/blender/b1/draft-props.py. The file holds shapes and
// material names; the names are matched here to the modelled furniture's own materials or to painted maps.
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { paintedMap } from '../../../materials/painted'
import { wallBags } from '../hung-bags'
import { teaTable } from '../folding-table/tea-table'
import { shoeRack } from '../shoe-rack'
import url from './home-props-drafts.glb?url'
import longtableUrl from './room-props-longtable.glb?url'

// Keyed by the name a room module uses. Only drafts that beat the code-built piece in the game are listed.
const kept = ['almirah', 'studydesk', 'washtub', 'stool', 'sink', 'oven', 'tv']
export const draftProps = new Map<string, T.Object3D>()

export async function loadDraftProps(shared: Iterable<T.Object3D>) {
  if (draftProps.size) return
  const known = new Map<string, T.Material>()
  for (const prop of shared) prop.traverse(o => { if (o instanceof T.Mesh) for (const m of [o.material].flat()) known.set(m.name, m) })
  const own: Record<string, T.Material> = { 'draft-screen': new T.MeshStandardMaterial({ map: paintedMap('zinc', 'color'), color: '#1c262a', roughness: .45 }) }
  draftProps.set('table', teaTable())
  draftProps.set('bags', wallBags())
  draftProps.set('shoerack', shoeRack())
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
  // The long altar table's frame alone; 8/F keeps the offerings of the modelled piece on it (interiors/b1-dressing.ts).
  const [table] = (await new GLTFLoader().loadAsync(longtableUrl)).scene.children
  draftProps.set('longtable-body', table)
}
