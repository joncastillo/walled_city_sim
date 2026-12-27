import * as T from 'three'
import { textureURL } from '../../engine/quality'
import { pictureInView, picturesInView } from '../../engine/view-pictures'

const made = new Map<string, T.MeshStandardMaterial>()

/** A matt material from a picture file kept beside a component's code. `files` is that folder's import.meta.glob of
 *  URLs. `lift` gives it a little light of its own, for goods that stand in deep shade. */
export function pictureMaterial(files: Record<string, string>, name: string, lift = .06, extra: T.MeshStandardMaterialParameters = {}) {
  const file = name + '.webp', url = textureURL(file, files['./textures/' + file])
  const key = url + lift + JSON.stringify(extra)
  let found = made.get(key)
  if (found) return found
  const map = picturesInView() ? pictureInView(file, url) : new T.TextureLoader().load(url)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  found = new T.MeshStandardMaterial({ map, roughness: .6, envMapIntensity: .3, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: lift, ...extra })
  made.set(key, found)
  return found
}
