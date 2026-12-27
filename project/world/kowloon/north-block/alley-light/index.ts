import * as T from 'three'
import { sceneTexture } from '../../../../../engine/scene-image'
import { applySurfaceBake } from '../../../../../engine/lighting/surface-bake'
import { pavement } from './receivers'
import url from './surface-light.webp?url'
import info from './surface-light.json'

export async function loadAlleyLight() {
  if (new URLSearchParams(location.search).get('bake') === 'off') return
  const map = await sceneTexture(url)
  map.colorSpace = T.SRGBColorSpace
  map.generateMipmaps = false
  map.minFilter = T.LinearFilter
  return map
}

// Bind only the Alley B ribbon and the exposed lower faces of its concrete
// extensions. Rain, puddles, fixtures and moving people keep their live light.
export function lightAlley(block: T.Group, map?: T.Texture) {
  if (!map) return
  const floor = block.getObjectByName('Alley B paving')
  if (!(floor instanceof T.Mesh)) throw Error('Missing Alley B paving')
  const { patch, project } = pavement(floor.material)
  const receivers = new T.Group()
  receivers.children = [patch, ...block.children.filter(o => o.name === 'Alley B walls')]
  if (applySurfaceBake(receivers, map, info, 8, true)) project(floor)
}
