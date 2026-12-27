// Painted cloth and card: a canvas picture, with the shared cotton weave under it where it is cloth.
import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { weave } from '.'

export type Draw = (c: CanvasRenderingContext2D, r: () => number) => void
const made = new Map<string, T.MeshStandardMaterial>()
export function memo(key: string, make: () => T.MeshStandardMaterial) {
  if (!made.has(key)) made.set(key, make())
  return made.get(key)!
}
// Threads, dirt and faded patches over whatever was painted.
export function worn(c: CanvasRenderingContext2D, r: () => number, w: number, h: number, amount = 1) {
  for (let i = 0; i < w * h / 14; i++) {
    c.fillStyle = i % 2 ? 'rgba(255,244,214,.14)' : 'rgba(40,22,12,.13)'
    c.fillRect(r() * w, r() * h, 1 + r(), 1 + r() * 2)
  }
  for (let i = 0; i < 26 * amount; i++) {
    const x = r() * w, y = r() * h, s = 6 + r() * w / 8, fade = c.createRadialGradient(x, y, 0, x, y, s)
    fade.addColorStop(0, i % 3 ? 'rgba(92,62,30,.16)' : 'rgba(240,228,200,.14)')
    fade.addColorStop(1, 'rgba(92,62,30,0)')
    c.fillStyle = fade
    c.fillRect(x - s, y - s, s * 2, s * 2)
  }
}
export const printed = (key: string, w: number, h: number, draw: Draw, rough = .95) => memo(key, () => {
  const r = random(key.length * 131 + w)
  const map = canvasMap(w, h, c => draw(c, r))
  return new T.MeshStandardMaterial({ map, roughness: rough, side: T.DoubleSide })
})
// One pair of weave maps for each size of cloth, shared by every colour.
const weaves = new Map<number, T.MeshStandardMaterial>()
function woven(material: T.MeshStandardMaterial, metres: number) {
  if (!weaves.has(metres)) weaves.set(metres, weave(new T.MeshStandardMaterial(), metres, metres))
  const { normalMap, roughnessMap, normalScale } = weaves.get(metres)!
  Object.assign(material, { normalMap, roughnessMap, roughness: 1 })
  material.normalScale.copy(normalScale)
  return material
}
export const cloth = (key: string, w: number, h: number, draw: Draw, metres = .6) => memo(key, () => woven(printed(key + ':print', w, h, draw).clone(), metres))
let soiled: T.Texture | undefined
export const plain = (color: string, metres = .6) => memo('plain' + color + metres, () => {
  soiled ??= canvasMap(128, 128, c => { c.fillStyle = '#f1ede4'; c.fillRect(0, 0, 128, 128); worn(c, random(5), 128, 128) })
  return woven(new T.MeshStandardMaterial({ color, map: soiled, side: T.DoubleSide }), metres)
})
export const solid = (color: string, roughness: number, metalness = 0) => memo('solid' + color + roughness + metalness, () => new T.MeshStandardMaterial({ color, roughness, metalness }))
export function flower(c: CanvasRenderingContext2D, x: number, y: number, s: number, petal: string, heart: string) {
  c.fillStyle = petal
  for (let k = 0; k < 5; k++) { const a = Math.PI * 2 * k / 5; c.beginPath(); c.ellipse(x + Math.cos(a) * s, y + Math.sin(a) * s, s * .85, s * .48, a, 0, Math.PI * 2); c.fill() }
  c.fillStyle = heart; c.beginPath(); c.arc(x, y, s * .42, 0, Math.PI * 2); c.fill()
}
