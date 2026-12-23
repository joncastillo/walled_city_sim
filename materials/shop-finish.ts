import * as T from 'three'
import { paintedMap } from './painted'

// Finishes for hand-sized shop things. The colour map also gives the relief.
const made = new Map<string, T.MeshStandardMaterial>()

export function shopFinish(name: Parameters<typeof paintedMap>[0], roughness: number, metalness = 0, tint = '#ffffff', relief = .4) {
  const key = [name, roughness, metalness, tint, relief].join()
  if (!made.has(key)) {
    const map = paintedMap(name, 'color')
    made.set(key, new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: relief, color: tint, roughness, metalness, envMapIntensity: .6 }))
  }
  return made.get(key)!
}
