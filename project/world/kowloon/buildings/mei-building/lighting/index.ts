import * as T from 'three'
import { floorLight } from '../../../../../../engine/scene-floor-light'
import { applySurfaceBake, type BakeInfo } from '../../../../../../engine/lighting/surface-bake'
import { top, floorY } from '../plan'

const files = import.meta.glob<string>('./*/surface-light.webp', { eager: true, query: '?url', import: 'default' })
const infos = import.meta.glob<BakeInfo>('./*/surface-light.json', { eager: true, import: 'default' })
const maps = new Map<number, T.Texture>()

export async function loadMeiFloors() {
  if (new URLSearchParams(location.search).get('bake') === 'off') return
  for (const [file, url] of Object.entries(files)) {
    const floor = Number(file.split('/')[1])
    const key = 'world/kowloon/buildings/mei-building/lighting/' + file.slice(2)
    maps.set(floor, await floorLight(key,url,floorY(floor)))
  }
}

// Keep the day/night finishes of Mei's rooms on their dedicated atlases.
// A floor owns its slab, including the face above the previous floor.
export function surfaces(shell: T.Group, n: number) {
  const meshes: T.Mesh[] = []
  for (const part of shell.children) {
    if (part.userData.storey !== n) continue
    part.traverse(o => {
      if (!(o instanceof T.Mesh) || o.userData.bakeQuads || o.userData.liveLight || o.userData.excludeFromBake) return
      if (Array.isArray(o.material) || o.material.transparent || o.material.isMeshBasicMaterial || o.material.alphaTest) return
      const geo = o.geometry
      if (geo.type === 'BoxGeometry' && geo.attributes.position.count === 24) {
        const { width: a, height: b, depth: c } = geo.parameters
        if (Math.max(a * b, b * c, c * a) >= .03) meshes.push(o)
      } else if (part.userData.doc === 'home-stair-steps' && geo.type === 'PlaneGeometry' && geo.attributes.position.count === 4) {
        meshes.push(o)
      }
    })
  }
  return meshes
}

export function lightMeiFloors(shell: T.Group) {
  for (const [n, map] of maps) {
    const info = infos['./' + n + '/surface-light.json']
    if (!info) continue
    const targets = new T.Group()
    targets.children = surfaces(shell, n)
    const tiles = targets.children.filter(o => (o as T.Mesh).geometry.type === 'PlaneGeometry')
    for (const tile of tiles) tile.userData.bakeQuads = 'rows'
    applySurfaceBake(targets, map, info, n === top ? 2.2 : 3.6)
    // applyMeiLight traverses the entire shell afterwards, selecting marked quads.
    for (const tile of tiles) delete tile.userData.bakeQuads
  }
}
