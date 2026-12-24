import * as T from 'three'
import { textureURL } from '../../../../engine/quality'
import { pictureInView, picturesInView } from '../../../../engine/view-pictures'

// Painted pictures kept beside the shop's code. Each file starts as a drawn guide and is repainted later.
const files = import.meta.glob<string>('./textures/*.webp', { eager: true, query: '?url', import: 'default' })
const made = new Map<string, T.MeshStandardMaterial>()

/** A matt picture material. `lift` gives it a little light of its own, for goods that stand in deep shade. */
export function shopPicture(name: string, lift = .06, extra: T.MeshStandardMaterialParameters = {}) {
  const key = name + lift + JSON.stringify(extra)
  let found = made.get(key)
  if (found) return found
  const file = name + '.webp', url = textureURL(file, files['./textures/' + file])
  const map = picturesInView() ? pictureInView(file, url) : new T.TextureLoader().load(url)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  found = new T.MeshStandardMaterial({ map, roughness: .6, envMapIntensity: .3, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: lift, ...extra })
  made.set(key, found)
  return found
}
