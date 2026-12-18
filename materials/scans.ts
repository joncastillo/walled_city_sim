import { scanFile, type ScanChannel, type ScanId } from './scan-catalog'
import * as T from 'three'
import { tier as quality, textureURL } from '../engine/quality'
import { watchScans } from './live-scans'

const pending: Promise<void>[] = []
export const scansReady = () => Promise.all(pending)

const textures = new Map<string, T.Texture>()

export function scan(name: ScanId, base?: T.Texture) {
  const mobile = quality !== 'high'
  const fullFloor = name === 'concrete_floor_worn_001' &&
    new URLSearchParams(location.search).get('paving') === '4k'
  function texture(file: ScanChannel) {
    const key = 'surfaces/' + scanFile(name, file, !mobile, fullFloor)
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
