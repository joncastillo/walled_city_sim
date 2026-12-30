import * as T from 'three'
import { random } from '../../../../engine/objects'

export type Cut = 'body' | 'pocket' | 'flap'

// The front occupies the left half. Cut the gussets from the unsewn half.
export function canvasPanel(width: number, height: number, dye: string, cut: Cut) {
  const material = new T.MeshStandardMaterial({ color: dye, roughness: .89, vertexColors: true })
  if (typeof document === 'undefined') return material
  const cloth = document.createElement('canvas')
  const w = Math.round(width * 2000), h = Math.round(height * 2000)
  cloth.width = 2 * w
  cloth.height = h
  const pen = cloth.getContext('2d')!
  const weave = pen.createImageData(2 * w, h)
  const rand = random(w + h)
  const warp = Array.from({ length: 2 * w }, () => 14 * rand())
  for (let y = 0; y < h; y++) {
    const weft = 11 * rand()
    for (let x = 0; x < 2 * w; x++) {
      const grain = ((x + y) % 4 < 2 ? 14 : 0) + 24 * rand()
      const fade = 5 * Math.sin(x * .047 + Math.sin(y * .06)) + 4 * Math.cos(y * .084)
      const value = 180 + warp[x] + weft + grain + fade
      const i = 4 * (2 * w * y + x)
      weave.data[i] = weave.data[i + 1] = weave.data[i + 2] = value
      weave.data[i + 3] = 255
    }
  }
  pen.putImageData(weave, 0, 0)
  function hem(inset: number, line: number, color: string, dash: number[] = []) {
    pen.beginPath()
    pen.roundRect(inset, inset, w - 2 * inset, h - 2 * inset, 21)
    pen.setLineDash(dash)
    pen.strokeStyle = color
    pen.lineWidth = line
    pen.stroke()
  }
  if (cut !== 'body') {
    const flap = cut === 'flap'
    hem(7, 15, '#301a0fb0')
    hem(15, 3, '#321e1066')
    hem(10, 1.8, '#fff3d7bb', [5, 3])
    // Contact shade along the two leather tongues.
    for (const side of [-1, 1]) {
      const x = w / 2 + side * 144
      const y = flap ? h - 95 : -20
      pen.shadowColor = '#190e06'
      pen.shadowBlur = 10
      pen.shadowOffsetY = 3
      pen.fillStyle = '#301a0f88'
      pen.beginPath()
      pen.roundRect(x - 17, y, 34, flap ? 114 : 118, 9)
      pen.fill()
    }
  }
  const map = new T.CanvasTexture(cloth)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  material.map = material.bumpMap = map
  material.bumpScale = .00032
  return material
}
