import * as T from 'three'
import { random } from '../../engine/objects'

// Wrap each octave so the stain mask has no visible seams.
function weathering(seed: number, size: number) {
  const r = random(seed)
  const layer = new Float32Array(size * size)
  function octave(width: number, height: number, weight: number) {
    const grid = Float32Array.from({ length: (width + 1) * (height + 1) }, () => r() - 0.5)
    for (let row = 0; row < height; row++) grid[row * (width + 1) + width] = grid[row * (width + 1)]
    grid.copyWithin(height * (width + 1), 0, width + 1)
    for (let y = 0; y < size; y++) {
      const v = (y * height) / size,
        fy = v % 1
      for (let x = 0; x < size; x++) {
        const u = (x * width) / size,
          fx = u % 1
        const a = Math.floor(v) * (width + 1) + Math.floor(u),
          b = a + width + 1
        const top = grid[a] * (1 - fx) + grid[a + 1] * fx
        const bottom = grid[b] * (1 - fx) + grid[b + 1] * fx
        layer[y * size + x] += weight * (top * (1 - fy) + bottom * fy)
      }
    }
  }
  for (const scale of [5, 13, 31, 83, 195, 410]) octave(scale, scale, 0.4)
  octave(90, 6, 0.35)
  const pixels = Uint8Array.from(layer, v => Math.min(255, Math.max(0, 128 + v * 160)))
  const mask = new T.DataTexture(pixels, size, size, T.RedFormat)
  mask.wrapS = mask.wrapT = T.RepeatWrapping
  mask.generateMipmaps = true
  mask.minFilter = T.LinearMipmapLinearFilter
  mask.magFilter = T.LinearFilter
  mask.needsUpdate = true
  return mask
}

export const patina = weathering(35, 512)
