import { sceneTexture } from '../../../../../engine/scene-image'
import * as T from 'three'
import { applySurfaceBake, type BakeInfo } from '../../../../../engine/lighting/surface-bake'
import { surfaces } from './receivers'
import { top } from '../plan'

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
  if (!maps.size) return
  building.updateMatrixWorld(true)
  for (const [floor, map] of maps) {
    const atlas = info['./' + floor + '/surface-light.json']
    if (!atlas) continue
    const room = surfaces(building, floor)
    // Nested props can share geometry. Each baked instance needs its own UVs.
    for (const mesh of room.children) if (mesh.parent !== building && mesh instanceof T.Mesh) mesh.geometry = mesh.geometry.clone()
    // The exposed deck receives direct skylight across its whole surface.
    applySurfaceBake(room, map, atlas, floor === top ? 2.75 : floor === 1 ? 3.6 : 11)
  }
}
