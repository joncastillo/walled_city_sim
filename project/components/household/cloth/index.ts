import * as T from 'three'
import { tier, textureURL } from '../../../../engine/quality'
import { pictureInView, picturesInView } from '../../../../engine/view-pictures'

const maps = import.meta.glob<string>('./textures/*.webp', { eager: true, query: '?url', import: 'default' })

// Add a cotton weave to a cloth material that already has its own colour map. The weave tile is 6 cm square,
// so pass the size of the cloth in metres. Make the tile with tools-project/materials/make.py cotton-weave.
export function weave(cloth: T.MeshStandardMaterial, width: number, height: number, tile = .06) {
  const load = (name: string) => {
    const file = name + '.webp', path = Object.keys(maps).find(key => key.endsWith('/' + file))!
    const url = textureURL(file, maps[path]), map = picturesInView() ? pictureInView(file, url) : new T.TextureLoader().load(url)
    map.wrapS = map.wrapT = T.RepeatWrapping
    map.repeat.set(width / tile, height / tile)
    map.anisotropy = tier === 'high' ? 8 : 4
    return map
  }
  cloth.normalMap = load('prop-cotton-weave-normal')
  cloth.normalScale.set(.8, .8)
  cloth.roughnessMap = load('prop-cotton-weave-rough')
  cloth.roughness = 1
  return cloth
}
