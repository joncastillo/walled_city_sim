import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { noise } from '../../architecture/wall-decay/noise'

let finish: T.MeshStandardMaterial | undefined

// The upright faces of the rounded cabinet have their own full UV square.
// Pack paint height and roughness into red and green on the same sheet.
export function freezerEnamel() {
  if (finish) return finish
  const size = 512, r = random(704)
  const surface = new ImageData(size, size)
  const map = canvasMap(size, size, c => {
    const paint = c.createImageData(size, size)
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4
      const up = size - 1 - y, edge = Math.min(x, size - 1 - x)
      const grain = r() - .5, pits = noise(x / 4, y / 3)
      const patch = noise(x / 28, y / 22), streak = noise(x / 5, y / 99)
      const damp = Math.max(0, 1 - up / (46 + 78 * patch))
      const rim = Math.exp(-y / 13), corner = Math.exp(-edge / 11)
      const drip = Math.max(0, streak - .58) * Math.exp(-y / 170)
      const dirt = damp * (.14 + .24 * streak) + rim * .33 + drip * .45 + corner * .09
      const tone = 212 + 16 * (patch - .5) + 10 * grain - dirt * 150
      // The rolled foot stays wet. Flakes loosen first on its corners.
      const damage = damp ** 3 * .63 + corner * .29 + pits * .35 + patch * .33 + grain * .23
      const chip = T.MathUtils.smoothstep(damage, .91, 1.02)
      const oxide = T.MathUtils.smoothstep(damage, .8, .96)
      const rust = 110 + 59 * pits - 66 * chip + 38 * grain
      paint.data[i] = T.MathUtils.lerp(tone, rust, oxide)
      paint.data[i + 1] = T.MathUtils.lerp(tone - 4 - dirt * 18, rust * .54, oxide)
      paint.data[i + 2] = T.MathUtils.lerp(tone - 24 - dirt * 28, rust * .28, oxide)
      paint.data[i + 3] = 255
      surface.data[i] = 133 + grain * 9 + oxide * 50 - chip * 117
      surface.data[i + 1] = 95 + dirt * 126 + patch * 26 + oxide * 80
      surface.data[i + 3] = 255
    }
    c.putImageData(paint, 0, 0)
    // Crates brushed past the lower panel.
    for (let i = 0; i < 58; i++) {
      const x = r() * size, y = 489 - r() ** 2 * 217
      c.strokeStyle = i % 3 ? '#48392242' : '#fffce85a'
      c.lineWidth = .4 + r() * 1.3
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + r() ** 2 * 56, y + r() * 7 - 4)
      c.stroke()
    }
  })
  const relief = canvasMap(size, size, c => c.putImageData(surface, 0, 0))
  relief.colorSpace = T.NoColorSpace
  for (const layer of [map, relief]) layer.wrapS = layer.wrapT = T.ClampToEdgeWrapping
  finish = new T.MeshStandardMaterial({ map, bumpMap: relief, bumpScale: .0009, roughnessMap: relief, envMapIntensity: .5 })
  return finish
}
