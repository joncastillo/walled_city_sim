import { sceneTexture } from '../../../../engine/scene-image'
// Baked light on the walls, floors and ceilings of Mei's home, one map for day and one for night.
// Compare with ?bake=off.
import * as T from 'three'
import { applySurfaceBake, type BakeInfo } from '../../../../engine/lighting/surface-bake'
import { meiHome } from '../buildings/mei-building'

const files = import.meta.glob<string>('./*/surface-light.webp', { eager: true, query: '?url', import: 'default' })
const infos = import.meta.glob<BakeInfo>('./*/surface-light.json', { eager: true, import: 'default' })
const times = ['day', 'night'] as const
// How strongly each map is drawn, set by eye against the game's own exposure.
const strength = { day: 2.6, night: 1.7 }
const maps = new Map<string, T.Texture>()
let finishes: T.MeshStandardMaterial[] = [], shown = ''

export async function loadMeiLight() {
  if (new URLSearchParams(location.search).get('bake') === 'off') return
  for (const time of times) {
    const url = files['./' + time + '/surface-light.webp']
    if (!url) continue
    const map = await sceneTexture(url)
    map.colorSpace = T.SRGBColorSpace
    map.generateMipmaps = false
    map.minFilter = T.LinearFilter
    map.channel = 1
    maps.set(time, map)
  }
}

export function setMeiTime(night: boolean) {
  const time = night ? 'night' : 'day'
  if (time === shown) return
  shown = time
  meiHome.lampGlass.color.set(night ? '#fff0d2' : '#8d8a80')
  const map = maps.get(time), info = infos['./' + time + '/surface-light.json']
  if (!map) return
  for (const m of finishes) {
    m.lightMap = map
    m.lightMapIntensity = info.scale * strength[time]
  }
}

// Call once, after the building is built and before its meshes are merged.
export function applyMeiLight(shell: T.Object3D) {
  const day = maps.get('day'), info = infos['./day/surface-light.json']
  if (!day || !info) return
  finishes = applySurfaceBake(shell, day, info, strength.day, true) || []
  shown = ''
}
