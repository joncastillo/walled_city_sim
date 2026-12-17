import { random } from '../engine/objects'

// Reuse the same noise field for the paint colour and its physical relief.
export function weathering(seed: number, size: number) {
  const r = random(seed)
  const layer = new Float32Array(size * size)
  function octave(width: number, height: number, weight: number) {
    const grid = Float32Array.from({ length: (width + 1) * (height + 1) }, () => r() - 0.5)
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
  return (ctx: CanvasRenderingContext2D, relief: boolean) => {
    const img = ctx.getImageData(0, 0, size, size)
    const pixels = img.data
    for (let i = 0; i < layer.length; i++) {
      const v = i / (size * size)
      const age = layer[i] + Math.pow(Math.abs(v - 0.51) * 2, 3) * 0.31
      const pit = Math.max(0, Math.min(1, (age - 0.37) * 10))
      const delta = relief ? layer[i] * 30 - pit * 39 : -age * 83 - pit * 35
      for (let c = 0; c < 3; c++) pixels[4 * i + c] += delta + (relief ? 0 : (1 - c) * pit * 12)
    }
    ctx.putImageData(img, 0, 0)
  }
}
