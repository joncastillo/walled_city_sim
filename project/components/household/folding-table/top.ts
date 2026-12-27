import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { random } from '../../../../engine/objects'

// Red lacquered board, years of dinners on it: paler where bowls are dragged, ringed by hot pots, chipped at the edge.
const made = new Map<string, T.MeshStandardMaterial>()
export function tabletop(color: string) {
  let top = made.get(color)
  if (top) return top
  const map = canvasMap(512, 512, c => {
    const r = random(207)
    c.fillStyle = color
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 1300; i++) {
      c.strokeStyle = i % 3 ? '#f0c8a81c' : '#2a0e0828'
      c.lineWidth = .5 + r()
      const x = r() * 512, y = r() * 512, a = r() * 7
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + Math.cos(a) * (4 + r() * 26), y + Math.sin(a) * (4 + r() * 26))
      c.stroke()
    }
    for (const [x, y, size] of [[178, 190, 52], [356, 300, 38], [220, 378, 30]]) {
      c.strokeStyle = '#e8c0a040'
      c.lineWidth = 5
      c.beginPath()
      c.arc(x, y, size, r() * 2, 4.5 + r())
      c.stroke()
    }
    for (let i = 0; i < 90; i++) {
      // Chips through the lacquer to the pale board, round the rim.
      const a = r() * 7, out = 244 + r() * 12
      c.fillStyle = i % 3 ? '#b08a5cc0' : '#3a2014c0'
      c.beginPath()
      c.ellipse(256 + Math.cos(a) * out, 256 + Math.sin(a) * out, 2 + r() * 9, 1 + r() * 4, a + 1.57, 0, 7)
      c.fill()
    }
  })
  top = new T.MeshStandardMaterial({ map, roughness: .34, envMapIntensity: .3 })
  made.set(color, top)
  return top
}
