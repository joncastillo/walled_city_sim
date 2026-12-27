import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { asCloth } from '../../../materials/grain'
import { random } from '../../../../engine/objects'

// Printed bedding of the time: a peony quilt, a striped ticking mattress and a towel-covered pillow.
type Print = 'peony' | 'ticking' | 'pillow' | 'roll'
const made = new Map<Print, T.MeshStandardMaterial>()

export function print(kind: Print) {
  let material = made.get(kind)
  if (material) return material
  const map = canvasMap(256, 512, c => {
    const r = random(kind.length * 331)
    c.fillStyle = { peony: '#a3403a', ticking: '#c6bc9e', pillow: '#d5cdb6', roll: '#47614f' }[kind]
    c.fillRect(0, 0, 256, 512)
    if (kind === 'ticking') {
      c.fillStyle = '#4c5f78'
      for (let x = 6; x < 256; x += 22) { c.fillRect(x, 0, 5, 512); c.fillRect(x + 8, 0, 1.5, 512) }
    } else if (kind === 'pillow') {
      c.fillStyle = '#a8483c'
      for (const y of [30, 52, 440, 462]) c.fillRect(0, y, 256, 10)
    } else {
      // Peonies and leaves in loose rows.
      for (let i = 0; i < 46; i++) {
        const x = (i % 4) * 68 + 18 + r() * 30, y = Math.floor(i / 4) * 44 + r() * 20, size = 13 + r() * 12
        c.fillStyle = '#4f6e48'
        for (let k = 0; k < 3; k++) {
          c.beginPath()
          c.ellipse(x + Math.cos(k * 2.1 + i) * size, y + Math.sin(k * 2.1 + i) * size, size * .7, size * .32, k * 2.1 + i, 0, 7)
          c.fill()
        }
        for (const [scale, ink] of [[1, '#dd8d88'], [.66, '#ecc1b4'], [.34, '#c8555a'], [.14, '#e3b85a']] as const) {
          c.fillStyle = ink
          for (let k = 0; k < 6; k++) {
            c.beginPath()
            c.arc(x + Math.cos(k * 1.05) * size * scale * .5, y + Math.sin(k * 1.05) * size * scale * .5, size * scale * .55, 0, 7)
            c.fill()
          }
        }
      }
    }
    // Washed thin in places and grubby where hands pull it.
    for (let i = 0; i < 60; i++) {
      c.fillStyle = i % 2 ? '#fff8e014' : '#2a1c0c18'
      c.beginPath()
      c.ellipse(r() * 256, r() * 512, 8 + r() * 30, 6 + r() * 20, r() * 3, 0, 7)
      c.fill()
    }
  })
  material = asCloth(new T.MeshStandardMaterial({ map, roughness: .94, side: T.DoubleSide }))
  made.set(kind, material)
  return material
}
