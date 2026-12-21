import * as T from 'three'
import { floorLights } from '../../engine/floor-light'
import { tier, textureURL } from '../../engine/quality'
import { sceneTexture, sceneImage } from '../../engine/scene-image'

const floors = floorLights(sceneImage)
export const updateFloors = floors.update

export async function floorLight(key: string, original: string, y: number) {
  const query = new URLSearchParams(location.search)
  const full = query.has('studyCapture') || query.has('look') || query.has('preview')
  const url = full || tier === 'mid' ? original : textureURL('world/kowloon/' + key,original,'low')
  const map = await sceneTexture(url)
  map.colorSpace = T.SRGBColorSpace
  map.generateMipmaps = false
  map.minFilter = T.LinearFilter
  if (tier === 'high' && url !== original) floors.add(map,original,y + 1.35)
  return map
}
