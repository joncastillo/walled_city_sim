import * as T from 'three'
import type { Finish } from './source.ts'
import { patchedShader, readerFor } from './values.ts'

// Says whether something that a finish reads has changed since a thing was last drawn. Three.js looks only at the values of
// its own materials, and sending everything again for each thing took the alley from 55 to 48 frames a second on a Mac
// (2026-12-28).
type Drawn = { object: T.Object3D, material: T.Material }
type Seen = { frame: number, version: number, values: unknown[] }
type Was = { material: T.Material, version: number, places?: number, colours?: number }

// A value as it was, to compare with later. A picture counts as another one when its points are sent anew.
const kept = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(kept)
  const picture = value as T.Texture | null, copied = value as T.Color | null
  if (picture?.isTexture) return picture.id + picture.version / 1e6
  return typeof copied === 'object' && copied?.clone ? copied.clone() : value
}
function same(was: unknown, now: unknown): boolean {
  if (Array.isArray(now)) return Array.isArray(was) && was.length === now.length && now.every((one, i) => same(was[i], one))
  if ((now as T.Texture | null)?.isTexture) return was === kept(now)
  const before = was as T.Color | null
  return typeof before === 'object' && before?.equals ? !!now && before.equals(now as T.Color) : was === now
}

export function changes({ vertex, fragment }: Finish) {
  const uniforms = [...vertex.globals, ...fragment.globals].filter(one => one.kind === 'uniform' && one.type !== 'sampler2D')
  const names = [...new Set([...uniforms.map(one => one.name), ...vertex.pictures, ...fragment.pictures])]
  const readers = names.map(readerFor)
  const materials = new WeakMap<T.Material, Seen>(), drawn = new WeakMap<object, Was>()
  // Things that share a material share the answer, so each material is looked at once a frame.
  function versionOf(material: T.Material, frame: number) {
    if (!readers.length) return 0
    let seen = materials.get(material)
    if (!seen) materials.set(material, seen = { frame: NaN, version: 0, values: [] })
    if (seen.frame === frame) return seen.version
    seen.frame = frame
    const uniforms = patchedShader(material).uniforms
    for (let i = 0; i < readers.length; i++) {
      const now = readers[i](material, uniforms)
      if (same(seen.values[i], now)) continue
      seen.values[i] = kept(now)
      seen.version++
    }
    return seen.version
  }
  return (thing: Drawn, frame: number) => {
    const { material } = thing, { instanceMatrix, instanceColor } = thing.object as T.InstancedMesh, was = drawn.get(thing)
    const version = versionOf(material, frame), places = instanceMatrix?.version, colours = instanceColor?.version
    if (was && was.material === material && was.version === version && was.places === places && was.colours === colours) return false
    if (was) Object.assign(was, { material, version, places, colours })
    else drawn.set(thing, { material, version, places, colours })
    return true
  }
}
