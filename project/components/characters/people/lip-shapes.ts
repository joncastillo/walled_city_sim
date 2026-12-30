import * as T from 'three'
import tables from './lip-shapes.json'

// All four clinic figures have a working jaw but only one vowel. Map the
// other speech deltas on first use. Silent people keep the small rig.
const cues = ['pp', 'ff', 'dd', 'kk', 'ch', 'ss', 'nn', 'e', 'i', 'o', 'u']
type Part = 'Head' | 'Mouth'

export function lipShapes(cast: T.Group, model: T.Group, name: string, weights: Record<string, number>) {
  if (weights.pp !== undefined || !Object.hasOwn(tables, name)) return
  const key = name === 'nurse' && !cast.getObjectByName('mum') ? 'standalone' : name
  const table = tables[key as keyof typeof tables]
  for (const slot of ['Head', 'Mouth'] as Part[]) {
    const part = model.getObjectByName(name + slot) as T.SkinnedMesh
    const guide = cast.getObjectByName(table.source + slot) as T.SkinnedMesh
    if (!part?.morphTargetInfluences || !guide?.morphTargetDictionary) continue
    const geometry = part.geometry.clone(), changes = geometry.morphAttributes
    const count = geometry.attributes.position.count
    const channels = { ...part.morphTargetDictionary }
    for (const cue of cues) {
      if (channels[cue] !== undefined) continue
      const index = guide.morphTargetDictionary[cue]
      const samples = guide.geometry.morphAttributes.position![index]
      const delta = new T.BufferAttribute(new Float32Array(count * 3), 3)
      delta.name = cue
      for (const [start, source, length] of table[slot]) {
        for (let j = 0; j < length; j++) {
          const v = source + j
          delta.setXYZ(start + j, table.gain * samples.getX(v), table.gain * samples.getY(v), table.gain * samples.getZ(v))
        }
      }
      channels[cue] = changes.position!.length
      changes.position!.push(delta)
      if (changes.normal?.length) changes.normal.push(new T.BufferAttribute(new Float32Array(count * 3), 3))
      part.morphTargetInfluences.push(0)
      weights[cue] = 0
    }
    part.geometry = geometry
    part.morphTargetDictionary = channels
  }
}
