import * as T from 'three'
import { cottonFace } from './cloth'

// The printed sheets and woven blankets. The pictures are flat guides until the painted ones replace them.
const pictures = import.meta.glob<string>('./textures/*.webp', { eager: true, query: '?url', import: 'default' })
const made = new Map<string, T.MeshStandardMaterial>()

export function printed(name: 'peach-floral' | 'pink-floral' | 'grey-blanket' | 'red-blanket') {
  let cloth = made.get(name)
  if (!cloth) {
    const map = new T.TextureLoader().load(pictures['./textures/' + name + '.webp'])
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 8
    made.set(name, cloth = cottonFace(map))
  }
  return cloth
}
