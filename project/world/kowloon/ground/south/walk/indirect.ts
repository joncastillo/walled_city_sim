import { sceneTexture } from '../../../../../../engine/scene-image'
import * as T from 'three'
import surfaceUrl from './surface-light.webp?url'
import info from './surface-light.json'
import { applySurfaceBake } from '../../../../../../engine/lighting/surface-bake'

let surfaces: T.Texture | undefined

// Baked bounce and contact shadow for the char siu workshop. Compare with ?bake=off.
export async function loadStallLight() {
  if (new URLSearchParams(location.search).get('bake') === 'off') return
  surfaces = await sceneTexture(surfaceUrl)
  surfaces.colorSpace = T.SRGBColorSpace
  surfaces.generateMipmaps = false
  surfaces.minFilter = T.LinearFilter
}

export function stallSurfaces(room: T.Group) {
  if (surfaces) applySurfaceBake(room, surfaces, info, 2.2)
}
