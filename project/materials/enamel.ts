import * as T from 'three'
import { canvasMap } from './canvas-map'
import { random } from '../../engine/objects'

// Smooth glossy enamel or glaze: faint mottling and yellowing, with chips and rust only along the edges and the foot
// of each face, where a machine or a sink is knocked.
const made = new Map<string, T.MeshStandardMaterial>()
export function glossEnamel(base: string, { chips = 1, roughness = .26 } = {}) {
  const key = base + chips + roughness
  let material = made.get(key)
  if (material) return material
  const map = canvasMap(512, 512, c => {
    const r = random(base.length * 131 + base.charCodeAt(1) + Math.round(chips * 7))
    c.fillStyle = base; c.fillRect(0, 0, 512, 512)
    const blot = (x: number, y: number, far: number, colour: string) => {
      const g = c.createRadialGradient(x, y, 0, x, y, far)
      g.addColorStop(0, colour); g.addColorStop(1, 'rgba(120,100,60,0)')
      c.fillStyle = g; c.fillRect(x - far, y - far, far * 2, far * 2)
    }
    for (let i = 0; i < 60; i++) blot(r() * 512, r() * 512, 30 + r() * 90, i % 3 ? 'rgba(120,100,60,.07)' : 'rgba(255,255,245,.08)')
    for (let i = 0; i < 26; i++) blot(r() * 512, 470 + r() * 60, 20 + r() * 50, 'rgba(96,74,40,.2)')
    for (let i = 0; i < 700; i++) { c.fillStyle = 'rgba(60,46,28,' + (.1 + r() * .2) + ')'; c.fillRect(r() * 512, r() * 512, 1, 1 + r() * 2) }
    for (let i = 0; i < 70 * chips; i++) {
      // Mostly along the foot, the rest down the two sides.
      const side = r()
      const x = side < .6 ? r() * 512 : side < .8 ? r() * 9 : 503 + r() * 9
      const y = side < .6 ? 512 - r() * r() * 26 : r() * 512
      const size = .8 + r() * r() * 7
      blot(x, y + size, size * 3.5, 'rgba(120,66,24,.4)')
      c.fillStyle = r() < .5 ? '#3a2a1c' : '#6e431f'
      c.beginPath()
      for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283, d = size * (.5 + r() * .7); c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d) }
      c.fill()
    }
  })
  material = new T.MeshStandardMaterial({ map, roughness, metalness: .06, envMapIntensity: .5 })
  made.set(key, material)
  return material
}
