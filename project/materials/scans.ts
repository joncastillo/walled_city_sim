import { scanFile, type ScanChannel, type ScanId } from './scan-catalog'
import * as T from 'three'
import { fallbackMap } from '../../engine/phone-textures'
import { lightGraphics, desktopHigh, textureURL } from '../../engine/quality'
import { watchScans } from './live-scans'
import { pictureInView, picturesInView } from '../../engine/view-pictures'

const pending: Promise<void>[] = []
export const scansReady = () => Promise.all(pending)

const textures = new Map<string, T.Texture>()

/** One painted picture of our own, loaded with the scans so that nothing is shown or baked before it arrives. */
export function painted(url: string) {
  let map!: T.Texture
  pending.push(new Promise<void>(resolve => {
    map = new T.TextureLoader().load(url, () => resolve(), undefined, () => resolve())
  }))
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = desktopHigh ? 8 : 4
  map.colorSpace = T.SRGBColorSpace
  return map
}

export function scan(name: ScanId, base?: T.Texture) {
  const fullFloor = name === 'concrete_floor_worn_001' &&
    new URLSearchParams(location.search).get('paving') === '4k'
  function texture(file: ScanChannel) {
    if (lightGraphics && !picturesInView() && file !== 'Diffuse') return fallbackMap(file === 'Rough' ? 'rough' : 'normal')
    const key = 'surfaces/' + scanFile(name, file, desktopHigh, fullFloor)
    const path = textureURL(key, '/'+key)
    const cached = textures.get(path)
    if (cached) return cached
    let map!: T.Texture
    if (picturesInView()) map = pictureInView(key, path)
    else pending.push(new Promise<void>(resolve => {
      map = new T.TextureLoader().load(path, () => resolve(), undefined, () => resolve())
    }))
    map.wrapS = map.wrapT = T.RepeatWrapping
    map.anisotropy = desktopHigh ? 8 : 4
    if (file === 'Diffuse') map.colorSpace = T.SRGBColorSpace
    textures.set(path, map)
    return map
  }
  return { map: base ?? texture('Diffuse'), normalMap: texture('nor_gl'), roughnessMap: texture('Rough') }
}

if (import.meta.env.PROD) watchScans(textures)
