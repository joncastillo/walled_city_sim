import * as T from 'three'
import { floorLights } from './floor-light'
import { tier, textureURL } from './quality'
import { sceneTexture, sceneImage } from './scene-image'

// The baked light picture of one floor of a building, in the size that suits the graphics setting. On High the
// small file comes first and the full one replaces it when the player is near that floor (floor-light.ts).
// Call 'updateFloors' each frame with the player's height.

const floors = floorLights(sceneImage)
export const updateFloors = floors.update

export async function floorLight(key: string, original: string, y: number) {
  const query = new URLSearchParams(location.search)
  const full = query.has('studyCapture') || query.has('look') || query.has('preview')
  const url = full || tier === 'mid' ? original : textureURL(key,original,'low')
  const map = await sceneTexture(url)
  map.colorSpace = T.SRGBColorSpace
  map.generateMipmaps = false
  map.minFilter = T.LinearFilter
  if (tier === 'high' && url !== original) floors.add(map,original,y + 1.35)
  return map
}
