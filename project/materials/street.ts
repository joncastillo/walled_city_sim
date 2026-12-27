import { sceneImage } from '../../engine/scene-image'
import * as T from 'three'
import { textureURL } from '../../engine/quality'
import { hold } from './painted'
import { pictureInView, picturesInView } from '../../engine/view-pictures'

const files = import.meta.glob('./street/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>

function load(name: string, color: boolean) {
  const url = textureURL(name+'.webp',files[`./street/${name}.webp`])
  const map = picturesInView() ? pictureInView(name+'.webp', url) : new T.Texture()
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 8
  if (color) map.colorSpace = T.SRGBColorSpace
  if (!picturesInView()) hold(sceneImage(url).then(image => { map.image = image; map.needsUpdate = true }))
  return map
}

// Painted road and pavement. Each picture covers `tile` metres, which box() reads from userData.grain.
function surface(name: string, tile: number, relief: number) {
  const m = new T.MeshStandardMaterial({
    map: load(name, true), normalMap: load(name + '-normal', false), roughnessMap: load(name + '-rough', false), normalScale: new T.Vector2(relief, relief), roughness: 1,
  })
  m.userData.grain = tile
  return m
}

export const paintedAsphalt = () => surface('asphalt', 10, 1.1)
export const paintedPaving = () => surface('paving', 1.8, .9)
