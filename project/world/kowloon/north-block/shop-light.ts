import type * as T from 'three'
import { sceneTexture } from '../../../../engine/scene-image'
import { applySurfaceBake } from '../../../../engine/lighting/surface-bake'
import { LinearFilter, SRGBColorSpace } from 'three'
import keungUrl from './keung-light/surface-light.webp?url'
import keungInfo from './keung-light/surface-light.json'
import noodleUrl from './noodle-light/surface-light.webp?url'
import noodleInfo from './noodle-light/surface-light.json'

let keung: T.Texture | undefined
let noodle: T.Texture | undefined

export async function loadShopLights() {
  if (new URLSearchParams(location.search).get('bake') === 'off') return
  const maps = await Promise.all([keungUrl, noodleUrl].map(sceneTexture))
  for (const map of maps) {
    map.colorSpace = SRGBColorSpace
    map.generateMipmaps = false
    map.minFilter = LinearFilter
  }
  ;[keung, noodle] = maps
}

// Apply each atlas before settling geometry. Live light still reaches moving
// people, flame sprites, reflective highlights and merchandise.
export function lightStock(stock: T.Group) {
  if (keung) applySurfaceBake(stock, keung, keungInfo, 12)
}
export function lightFactory(model: T.Group) {
  if (noodle) applySurfaceBake(model, noodle, noodleInfo, 5.4)
}
