import * as T from 'three'
import { hold } from './painted'

const files = import.meta.glob('./street/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>
const phone = matchMedia('(pointer:coarse)').matches

function load(name: string, color: boolean) {
  const map = new T.Texture()
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 8
  if (color) map.colorSpace = T.SRGBColorSpace
  hold(new T.ImageLoader().loadAsync(files[`./street/${name}${phone ? '-phone' : ''}.webp`]).then(image => { map.image = image; map.needsUpdate = true }))
  return map
}

// Painted road and pavement. Each picture covers `tile` metres, which box() reads from userData.grain.
function surface(name: string, tile: number, roughness: number, relief: number) {
  const m = new T.MeshStandardMaterial({
    map: load(name, true), normalMap: load(name + '-normal', false), normalScale: new T.Vector2(relief, relief), roughness,
  })
  m.userData.grain = tile
  return m
}

export const paintedAsphalt = () => surface('asphalt', 10, .86, 1.1)
export const paintedPaving = () => surface('paving', 1.8, .82, .9)
