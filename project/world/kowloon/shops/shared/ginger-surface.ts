import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

// Periodic grain so a scar can run all the way around a knob.
function grain(r: () => number, width: number, height: number) {
  const values = Float32Array.from({ length: width * height }, () => r() - .5)
  const sample = (x: number, y: number) => values[(y % height) * width + x % width]
  return (u: number, v: number) => {
    const x = u * width, y = v * height, i = Math.floor(x), j = Math.floor(y)
    const row = (k: number) => sample(i, k) * (1 - x + i) + sample(i + 1, k) * (x - i)
    return row(j) * (1 - y + j) + row(j + 1) * (y - j)
  }
}

export const scars = 5

export function gingerSkin() {
  const r = random(117)
  const patch = grain(r, 9, 12), scuff = grain(r, 34, 45), fibre = grain(r, 164, 54)
  return canvasMap(256, 256, c => {
    const image = c.createImageData(256, 256)
    for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
      const u = x / 256, v = 1 - y / 256
      const mottling = patch(u, v), wear = scuff(u, v), strands = fibre(u, v)
      const band = v * scars + .12 * wear + .05 * strands
      const d = band - Math.round(band)
      const crease = Math.exp(-500 * d * d) * (46 + 70 * mottling)
      const lip = Math.exp(-350 * (d - .064) ** 2) * (24 + 40 * wear)
      const flakes = Math.max(0, wear + mottling + .3 * strands - .32) * 88
      const tone = 51 * mottling + 31 * wear + 26 * strands + 20 * (r() - .5) + lip - crease
      image.data.set([149 + tone + flakes, 108 + tone + flakes, 60 + tone * .83 + flakes, 255], 4 * (y * 256 + x))
    }
    c.putImageData(image, 0, 0)
  })
}

export function gingerFlesh() {
  const r = random(813), pulp = grain(r, 16, 16), threads = grain(r, 60, 68)
  return canvasMap(128, 128, c => {
    const image = c.createImageData(128, 128)
    for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
      const u = x / 128, v = y / 128, fleck = threads(u, v), grain = pulp(u, v)
      const radius = Math.hypot(x - 64, y - 64) + grain * 3 + fleck
      const rind = Math.max(0, Math.min(1, (radius - 58) / 4))
      const core = Math.exp(-.18 * (radius - 42 - 3 * grain) ** 2)
      const tone = 20 * grain + 30 * fleck + 16 * (r() - .5) - 14 * core - 13 * radius / 64
      image.data.set([239 + tone - 83 * rind, 213 + tone - 106 * rind, 138 + tone - 77 * rind, 255], 4 * (y * 128 + x))
    }
    c.putImageData(image, 0, 0)
  })
}
