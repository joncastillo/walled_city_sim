import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { random } from '../../../../engine/objects'

// Grit of broken render or new mortar, one tile to 0.5 m.
function grit(base: string, seed: number, stones: number) {
  const map = canvasMap(256, 256, c => {
    const r = random(seed)
    c.fillStyle = base
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 60; i++) {
      const x = r() * 256, y = r() * 256, s = 10 + r() * 45, g = c.createRadialGradient(x, y, 0, x, y, s)
      g.addColorStop(0, i % 2 ? 'rgba(52,38,24,.3)' : 'rgba(196,186,166,.22)')
      g.addColorStop(1, 'rgba(120,110,95,0)')
      c.fillStyle = g
      c.fillRect(x - s, y - s, s * 2, s * 2)
    }
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = i % 3 ? 'rgba(34,27,19,.5)' : 'rgba(214,204,184,.45)'
      c.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 2)
    }
    for (let i = 0; i < stones; i++) {
      const x = r() * 256, y = r() * 256, s = 2 + r() * 6
      c.fillStyle = 'rgba(30,22,14,.55)'
      c.beginPath(); c.ellipse(x, y + 1.5, s, s * .7, r() * 3, 0, 7); c.fill()
      c.fillStyle = i % 4 ? '#8b7f6b' : '#80533a'
      c.beginPath(); c.ellipse(x, y, s, s * .7, r() * 3, 0, 7); c.fill()
    }
  })
  map.repeat.set(2, 2)
  return map
}

const made = new Map<string, T.MeshStandardMaterial>()
function once(name: string, build: () => T.MeshStandardMaterial) {
  let material = made.get(name)
  if (!material) made.set(name, material = build())
  return material
}
// tint darkens the exposed coats to sit with a wall in deep shade.
const rough = (name: string, base: string, seed: number, stones: number, tint: string) => once(name + tint, () =>
  new T.MeshStandardMaterial({ map: grit(base, seed, stones), color: tint, roughness: .97, vertexColors: true }))

export const bare = (tint = '#ffffff') => rough('bare', '#6f624f', 41, 110, tint)
export const mortar = (tint = '#ffffff') => rough('mortar', '#8d887c', 57, 24, tint)
export const broken = (tint = '#ffffff') => rough('broken', '#918771', 63, 0, tint)
export const dark = () => once('dark', () => new T.MeshStandardMaterial({ color: '#1d1813', roughness: 1 }))
export const glaze = () => once('glaze', () =>
  new T.MeshStandardMaterial({ map: grit('#aeb8b2', 71, 0), roughness: .28, vertexColors: true }))
