import * as T from 'three'
import picture from './dial.webp'
import { canvasMap } from '../../../materials/canvas-map'
import { hold } from '../../../materials/painted'
import { sceneImage } from '../../../../engine/scene-image'

// Shared faces of the sets: the printed tuning scale, the punched grille plate and the woven speaker cloth.
let scale: T.MeshStandardMaterial | undefined
export function dial() {
  if (scale) return scale
  const map = new T.Texture()
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  hold(sceneImage(picture).then(image => { map.image = image; map.needsUpdate = true }))
  return scale = new T.MeshStandardMaterial({ map, roughness: .12 })
}

function tiled(size: number, draw: (c: CanvasRenderingContext2D) => void, across: number, down: number) {
  const map = canvasMap(size, size, draw)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(across, down)
  return map
}

let punched: T.MeshStandardMaterial | undefined
// Aluminium sheet punched in staggered rows; map it on a plane about 10 cm across.
export function grille() {
  return punched ??= new T.MeshStandardMaterial({ roughness: .36, metalness: .7, map: tiled(32, c => {
    c.fillStyle = '#c4c3b8'
    c.fillRect(0, 0, 32, 32)
    for (const [x, y] of [[8, 8], [24, 24]]) {
      c.fillStyle = '#e8e7dc'
      c.beginPath(); c.arc(x + 1, y + 1, 6, 0, 7); c.fill()
      c.fillStyle = '#171612'
      c.beginPath(); c.arc(x, y, 5.6, 0, 7); c.fill()
    }
  }, 14, 14) })
}

let woven: T.MeshStandardMaterial | undefined
export function cloth() {
  return woven ??= new T.MeshStandardMaterial({ roughness: .95, map: tiled(32, c => {
    c.fillStyle = '#7d6a48'
    c.fillRect(0, 0, 32, 32)
    for (let i = 0; i < 32; i += 4) {
      c.fillStyle = '#a8946a'
      c.fillRect(i, 0, 2, 32)
      c.fillStyle = '#4c3e2899'
      c.fillRect(0, i, 32, 2)
    }
  }, 8, 8) })
}

const metals = new Map<string, T.MeshStandardMaterial>()
// Smooth plated or brushed metal; the painted zinc reads as blotches at this size.
export function metal(color = '#e4e2da', roughness = .3) {
  const key = color + roughness
  if (!metals.has(key)) metals.set(key, new T.MeshStandardMaterial({ color, roughness, metalness: .72 }))
  return metals.get(key)!
}
