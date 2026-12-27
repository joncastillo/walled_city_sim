import type * as T from 'three'
import { reclaimed } from '../../../materials/reclaimed'

// Scrap boards left years in sun and rain: the plank scan with its red taken out.
const cache = new Map<number, T.MeshStandardMaterial>()

export function timberFinish(variant: number) {
  let made = cache.get(variant)
  if (!made) {
    made = reclaimed(variant).clone()
    // Above one on purpose: the scan is dark, and green and blue are lifted more than red.
    made.color.setRGB(1.25, 1.5, 1.7).multiplyScalar([1.1, .85, 1.25, .7][variant % 4])
    cache.set(variant, made)
  }
  return made
}
