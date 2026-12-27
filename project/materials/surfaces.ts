import * as T from 'three'
import { random } from '../../engine/objects'
import { canvasMap } from './canvas-map'
import { wallFinish } from './wall-finish'

export { canvasMap } from './canvas-map'

export function worn(kind: 'paving', seed: number): T.MeshLambertMaterial
export function worn(kind: 'plaster' | 'tile' | 'shutter', seed: number): T.MeshStandardMaterial
export function worn(kind: 'plaster' | 'tile' | 'paving' | 'shutter', seed: number): T.MeshLambertMaterial | T.MeshStandardMaterial
export function worn(kind: 'plaster' | 'tile' | 'paving' | 'shutter', seed: number) {
  if (kind !== 'paving') return wallFinish(kind, seed)
  const r = random(seed)
  const map = canvasMap(768, 768, (c) => {
    c.fillStyle = '#504f48'
    c.fillRect(0, 0, 768, 768)
    const step = 192
    for (let y = 0; y < 768; y += step)
      for (let x = 0; x < 768; x += step) {
        c.strokeStyle = '#252822'
        c.lineWidth = 2
        c.strokeRect(x, y, step, step)
        c.fillStyle = 'rgba(245,230,182,' + r() * 0.21 + ')'
        c.fillRect(x + 2, y + 2, step - 4, step - 4)
      }
    for (let i = 0; i < 460; i++) {
      const x = r() * 768,
        y = r() * 768,
        rad = 2 + 75 * r() ** 3
      const stain = c.createRadialGradient(x, y, 0, x, y, rad)
      stain.addColorStop(0, r() < 0.7 ? '#1a130960' : '#f6d8a333')
      stain.addColorStop(1, '#150e0500')
      c.fillStyle = stain
      c.fillRect(x - rad, y - rad, 2 * rad, 2 * rad)
      for (let j = 0; j < 26; j++) {
        c.fillStyle = r() < 0.65 ? '#15140d58' : '#c6bba750'
        c.fillRect(x + (r() - 0.5) * rad, y + (r() - 0.5) * rad, 1 + r() * 4, 1 + r() * 6)
      }
    }
    const image = c.getImageData(0, 0, 768, 768)
    for (let i = 0; i < image.data.length; i += 4) {
      const n = (r() - 0.5) * 50
      for (let j = 0; j < 3; j++) image.data[i + j] += n
    }
    c.putImageData(image, 0, 0)
  })
  return new T.MeshLambertMaterial({ map })
}
