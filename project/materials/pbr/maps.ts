import * as T from 'three'
import { fallbackMap } from '../../../engine/phone-textures'
import { lightGraphics, tier, textureURL } from '../../../engine/quality'
import { pictureInView, picturesInView } from '../../../engine/view-pictures'

// Baked colour, normal and roughness maps for one surface, shared by every instance.
// Files are <name>-color.webp (sRGB), <name>-normal.webp (OpenGL, green up) and
// <name>-rough.webp (linear grey). Make them with tools-project/materials/make.py.
export type MapFiles = Record<string, string>

const textures = new Map<string, T.Texture>()
const finishes = new Map<string, T.MeshStandardMaterial>()

function bakedTexture(files: MapFiles, name: string, srgb: boolean) {
  if (lightGraphics && !picturesInView() && name.endsWith('-normal')) return fallbackMap('normal')
  if (lightGraphics && !picturesInView() && name.endsWith('-rough')) return fallbackMap('rough')
  const file = name + '.webp'
  const path = Object.keys(files).find(key => key.endsWith('/' + file))
  if (!path) throw Error('Missing baked map ' + file)
  const url = textureURL(file, files[path])
  const cached = textures.get(url)
  if (cached) return cached
  const map = picturesInView() ? pictureInView(file, url) : new T.TextureLoader().load(url)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = tier === 'high' ? 8 : 4
  if (srgb) map.colorSpace = T.SRGBColorSpace
  textures.set(url, map)
  return map
}

// One shared map by name, for materials that mix baked maps with their own.
export const bakedMap = bakedTexture

export type PbrOptions = Omit<T.MeshStandardMaterialParameters, 'map' | 'normalMap' | 'roughnessMap'> & {
  normal?: number
  key?: string
  // Use another set's normal map, for relief shared between products.
  normalFrom?: string
  // Likewise for roughness.
  roughFrom?: string
  // Stretch the top and bottom rows past the ends instead of repeating them.
  clampV?: boolean
}

// One standard material per name and option set. Roughness is read from the map alone.
export function pbrFinish(files: MapFiles, name: string, { normal = 1, key = '', normalFrom, roughFrom, clampV, ...rest }: PbrOptions = {}) {
  const id = name + '|' + normal + '|' + key + '|' + normalFrom + '|' + roughFrom + '|' + clampV
  if (!finishes.has(id)) {
    const made = new T.MeshStandardMaterial({
      roughness: 1, metalness: 0, ...rest,
      map: bakedTexture(files, name + '-color', true),
      normalMap: bakedTexture(files, (normalFrom ?? name) + '-normal', false),
      roughnessMap: bakedTexture(files, (roughFrom ?? name) + '-rough', false),
      normalScale: new T.Vector2(normal, normal),
    })
    made.name = name
    if (clampV) for (const map of [made.map!, made.normalMap!, made.roughnessMap!]) map.wrapT = T.ClampToEdgeWrapping
    finishes.set(id, made)
  }
  return finishes.get(id)!
}
