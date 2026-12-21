import { sceneTexture } from '../../../../../engine/scene-image'
import * as T from 'three'
import { applySurfaceBake, type BakeInfo } from '../../../../../engine/lighting/surface-bake'
import { surfaces } from './receivers'

const files = import.meta.glob<string>('./*/surface-light.webp', { eager: true, query: '?url', import: 'default' })
const info = import.meta.glob<BakeInfo>('./*/surface-light.json', { eager: true, import: 'default' })
const maps = new Map<number, T.Texture>()

export async function loadWingLight() {
  if (new URLSearchParams(location.search).get('bake') === 'off') return
  for (const [file, url] of Object.entries(files)) {
    const floor = Number(file.split('/')[1])
    const map = await sceneTexture(url)
    map.colorSpace = T.SRGBColorSpace
    map.generateMipmaps = false
    map.minFilter = T.LinearFilter
    maps.set(floor, map)
  }
}

export function applyWingLight(building: T.Group) {
  for (const [floor, map] of maps) {
    const atlas = info['./' + floor + '/surface-light.json']
    if (atlas) applySurfaceBake(surfaces(building, floor), map, atlas, floor === 1 ? 19 : 11)
  }
}
