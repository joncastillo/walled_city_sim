import * as T from 'three'
import { random } from '../../../engine/objects'
import { canvasMap } from '../canvas-map'

// A household paint after years of use: brush grain, blotches, chips and dirt worked into the edges, so a box
// drawn in one colour still shows its faces and corners. One material a colour, Lambert like the plain paints.
const made = new Map<string, T.MeshLambertMaterial>()

export function usedPaint(color: string) {
  let material = made.get(color)
  if (material) return material
  const map = canvasMap(128, 128, c => {
    const r = random([...color].reduce((n, ch) => n * 31 + ch.charCodeAt(0), 7) % 99991)
    c.fillStyle = color; c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 240; i++) { c.fillStyle = r() < .55 ? 'rgba(30,20,10,.1)' : 'rgba(255,244,220,.07)'; c.fillRect(r() * 128, r() * 128, 6 + r() * 30, 1) }
    for (let i = 0; i < 22; i++) {
      const x = r() * 128, y = r() * 128, size = 5 + r() * 22, blot = c.createRadialGradient(x, y, 0, x, y, size)
      blot.addColorStop(0, 'rgba(40,28,14,' + (.07 + r() * .14) + ')'); blot.addColorStop(1, 'rgba(40,28,14,0)')
      c.fillStyle = blot; c.fillRect(x - size, y - size, size * 2, size * 2)
    }
    for (let i = 0; i < 34; i++) { c.fillStyle = r() < .5 ? 'rgba(24,16,8,.45)' : 'rgba(220,205,170,.35)'; c.fillRect(r() * 128, r() < .5 ? r() * 9 : 119 + r() * 9, 1 + r() * 4, 1 + r() * 2) }
    c.strokeStyle = 'rgba(28,18,8,.3)'
    for (const wide of [10, 4]) { c.lineWidth = wide; c.strokeRect(0, 0, 128, 128) }
  })
  made.set(color, material = new T.MeshLambertMaterial({ map }))
  return material
}
