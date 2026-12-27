import { floorLight } from '../../../../../../engine/scene-floor-light'
import * as T from 'three'
import { applySurfaceBake, type BakeInfo } from '../../../../../../engine/lighting/surface-bake'
import { surfaces } from './receivers'
import { top, floorY } from '../plan'

const files = import.meta.glob<string>('./*/surface-light.webp', { eager: true, query: '?url', import: 'default' })
const info = import.meta.glob<BakeInfo>('./*/surface-light.json', { eager: true, import: 'default' })
const maps = new Map<number, T.Texture>()

export async function loadWingLight() {
  if (new URLSearchParams(location.search).get('bake') === 'off') return
  for (const [file, url] of Object.entries(files)) {
    const floor = Number(file.split('/')[1])
    const key = 'world/kowloon/buildings/kwong-wing/lighting/' + file.slice(2)
    maps.set(floor, await floorLight(key,url,floorY(floor)))
  }
}

// 'only' is for a group that holds just that storey (wingOn in ../build.ts).
export function applyWingLight(building: T.Group, only?: number) {
  if (!maps.size) return
  building.updateMatrixWorld(true)
  for (const [floor, map] of maps) {
    if (only !== undefined && Math.max(1, floor) !== only) continue
    const atlas = info['./' + floor + '/surface-light.json']
    if (!atlas) continue
    const room = surfaces(building, floor)
    // Nested props can share geometry. Each baked instance needs its own UVs.
    for (const mesh of room.children) if (mesh.parent !== building && mesh instanceof T.Mesh) mesh.geometry = mesh.geometry.clone()
    // The exposed deck receives direct skylight across its whole surface.
    applySurfaceBake(room, map, atlas, floor === top ? 2.75 : floor === 1 ? 3.6 : 11)
  }
}
