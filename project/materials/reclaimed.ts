import * as T from 'three'
import { scan } from './scans'

const cache = new Map<number, T.MeshStandardMaterial>()

// Old planks from a photo scan. Boxes lay the grain along their longest side at true scale.
export function reclaimed(variant = 0) {
  const existing = cache.get(variant)
  if (existing) return existing
  const tint = ['#d8c3a5', '#c0a98c', '#cdb595', '#b59c80'][variant % 4]
  const { map, normalMap, roughnessMap } = scan('weathered_brown_planks')
  const made = new T.MeshStandardMaterial({ map, normalMap, roughnessMap, color: tint, normalScale: new T.Vector2(.8, .8), metalness: 0, envMapIntensity: .15 })
  made.name = 'reclaimed timber'
  made.userData.grain = 1.80
  cache.set(variant, made)
  return made
}
