import * as T from 'three'
import { tier as quality, textureURL } from '../engine/quality'
import { watchScans } from './live-scans'

const pending: Promise<void>[] = []
export const scansReady = () => Promise.all(pending)

const textures = new Map<string, T.Texture>()

export function scan(name: 'cracked_concrete_wall' | 'wood_table_001' | 'brown_leather' | 'plastered_wall' | 'concrete_floor_worn_001' | 'peeling_painted_wall' | 'dirty_tiles' | 'painted_metal_shutter' | 'weathered_brown_planks', base?: T.Texture) {
  function texture(file: string) {
    const mobile = quality !== 'high'
    const high = !mobile && name === 'concrete_floor_worn_001' &&
      new URLSearchParams(location.search).get('paving') === '4k'
    const tier = high ? '4k/' : name === 'wood_table_001' || name === 'brown_leather' || name === 'plastered_wall' || name === 'concrete_floor_worn_001' ? '' : mobile || file === 'Rough' ? '1k/' : '2k/'
    const key = 'surfaces/' + name + '/' + tier + file + '.jpg'
    const path = textureURL(key, '/'+key)
    const cached = textures.get(path)
    if (cached) return cached
    let map!: T.Texture
    pending.push(new Promise<void>(resolve => {
      map = new T.TextureLoader().load(path, () => resolve(), undefined, () => resolve())
    }))
    map.wrapS = map.wrapT = T.RepeatWrapping
    map.anisotropy = mobile ? 4 : 8
    if (file === 'Diffuse') map.colorSpace = T.SRGBColorSpace
    textures.set(path, map)
    return map
  }
  return { map: base ?? texture('Diffuse'), normalMap: texture('nor_gl'), roughnessMap: texture('Rough') }
}

if (import.meta.env.PROD) watchScans(textures)
