// The doctor's white coat and a towel on their peg rail. Both are modelled in Blender for the building's other clinic
// (tools-project/blender/b1/clinic-small.py); this one adds the dirt they have left on the wall. A plain cloth stands
// in where the models are not loaded, as in the walking check.
import * as T from 'three'
import { b1Part } from '../../architecture/b1-parts'
import { cloth, flat } from '../../props/parts'
import { shade } from './kit'

// This face of the washroom block is turned from the lamp, and the pale cloth on it read as black: give the cotton,
// linen and towel back the little light the walls throw on them. The library finishes glow by a flat colour, since
// their pictures are not colour pictures; the coat's own cotton glows by its picture.
const glow: Record<string, [color: string, strength: number]> = {
  'small-cotton': ['#ffffff', .085], 'small-linen': ['#cfc9b6', .07], 'small-pink': ['#b98a80', .09],
}
const lifted = new Map<string, T.Material>()

function lift(o: T.Object3D) {
  o.traverse(part => {
    const mesh = part as T.Mesh, m = mesh.material as T.MeshStandardMaterial | undefined
    const tone = m && Object.keys(glow).find(name => m.name.startsWith(name))
    if (!m || !tone) return
    let made = lifted.get(m.uuid) as T.MeshStandardMaterial | undefined
    if (!made) {
      made = m.clone()
      made.onBeforeCompile = m.onBeforeCompile
      made.customProgramCacheKey = m.customProgramCacheKey
      made.emissive.set(glow[tone][0])
      made.emissiveMap = tone === 'small-cotton' ? m.map : null
      made.emissiveIntensity = glow[tone][1]
      lifted.set(m.uuid, made)
    }
    mesh.material = made
  })
}

export function coat() {
  const g = new T.Group(), hung = new T.Group()
  // The rail is screwed flat to the plaster: stand it just clear of it.
  hung.position.z = .002
  if (!b1Part(hung, 'coat')) {
    const plain = new T.Mesh(cloth(.42, 1, 3, .02), flat('#d9d6ca', .95))
    plain.position.set(-.18, 1.84, .06)
    hung.add(plain)
  }
  lift(hung)
  // Where the hem and sleeves have brushed the limewash grey, and the shade the cloth throws on it.
  const rubbed = shade('#4a4030', .55, .6, 1.2, true, 15)
  rubbed.position.set(-.14, 1.3, .0012)
  const behind = shade('#0e0a06', .7, .5, 1.05, true, 16)
  behind.position.set(-.15, 1.33, .0016)
  g.add(rubbed, behind, hung)
  return g
}
