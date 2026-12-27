import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { random } from '../../../../engine/objects'

export type Line = { text: string, size: number, x: number, y: number, vertical?: boolean, color?: string }
export type Arrow = { x: number, y: number, length: number, angle: number }

// Brush writing straight on a dirty wall. Positions are canvas pixels at 220 per metre. Faces +Z.
export function wallWriting(width: number, height: number, lines: Line[], arrows: Arrow[], seed: number) {
  const r = random(seed), w = Math.round(width * 220), h = Math.round(height * 220)
  const map = canvasMap(w, h, c => {
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    for (const { text, size, x, y, vertical, color = '#5c1611' } of lines) {
      c.fillStyle = c.strokeStyle = color
      c.lineWidth = size * .035
      c.lineJoin = 'round'
      c.font = 'bold ' + size + 'px KaiTi, STKaiti, "Kaiti TC", DFKai-SB, serif'
      for (const [i, letter] of [...text].entries()) {
        c.save()
        const step = size * (i - (text.length - 1) / 2) * 1.04
        c.translate(x + (vertical ? 0 : step) + (r() - .5) * size * .07, y + (vertical ? step : 0) + (r() - .5) * size * .07)
        c.rotate((r() - .5) * .09)
        c.fillText(letter, 0, 0)
        c.strokeText(letter, 0, 0)
        c.restore()
      }
    }
    c.fillStyle = '#5c1611'
    for (const { x, y, length, angle } of arrows) {
      c.save()
      c.translate(x, y)
      c.rotate(angle)
      c.scale(length / 100, length / 100)
      c.fill(new Path2D('M-50 -7 L-38 0 L-50 8 Q-8 3 22 5 L15 19 L52 0 L14 -18 L22 -5 Q-10 -3 -50 -7'))
      c.restore()
    }
    // Damp, scuffs and flaking plaster take bites out of the paint.
    c.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < w * h / 42; i++) {
      c.globalAlpha = .3 + r() * .7
      c.fillRect(r() * w, r() * h, 1 + r() ** 4 * 9, 1 + r() ** 3 * 4)
    }
    for (let i = 0; i < w * h / 5200; i++) {
      c.globalAlpha = .55 + r() * .4
      c.beginPath()
      c.ellipse(r() * w, r() * h, 3 + r() ** 3 * 19, 2 + r() ** 3 * 13, r() * 3, 0, 7)
      c.fill()
    }
    c.globalAlpha = 1
  })
  const paint = new T.MeshStandardMaterial({ map, roughness: .93, alphaTest: .42, polygonOffset: true, polygonOffsetFactor: -2 })
  return new T.Mesh(new T.PlaneGeometry(width, height), paint)
}
