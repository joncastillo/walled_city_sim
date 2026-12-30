import * as T from 'three'
import { random } from '../../../../../../../../engine/objects'
import { canvasMap } from '../../../../../../../materials/canvas-map'

const finishes = new Map<string, T.MeshPhongMaterial>()

// Inferred for 1B. Grit catches at the rib roots and a broken mineral
// trail follows the fall from the raised end towards the waste.
function residue(x: number, z: number, mottling: number) {
  const rib = Math.round(x / 35)
  const across = Math.abs(z) - 190
  const end = 42 - 6 * (rib / 5) ** 4
  const run = Math.max(0, Math.abs(across) - (end - 7.5))
  const distance = Math.hypot(x - rib * 35, run) - 7.5
  const grit = Math.abs(rib) <= 5 ? Math.exp(-(((distance - 1) / 3.4) ** 2)) : 0
  const track = Math.exp(-(((z + 7 * Math.sin(x / 39)) / 24) ** 2 + ((x + 40) / 103) ** 4))
  return (32 * grit + 23 * track) * Math.max(0, .53 + 1.35 * mottling)
}

export function panFinish(flat: '1A' | '1B') {
  const cached = finishes.get(flat)
  if (cached) return cached
  const washer = flat === '1B'
  const size = 512
  const r = random(washer ? 762 : 761)
  const grain = Float32Array.from({ length: 128 * 128 }, () => r() - .5)
  function noise(x: number, z: number, scale: number) {
    const u = x / scale, v = z / scale
    const i = Math.floor(u), j = Math.floor(v)
    const row = (k: number) => {
      const a = (k & 127) * 128
      return T.MathUtils.lerp(grain[a + (i & 127)], grain[a + ((i + 1) & 127)], u - i)
    }
    return T.MathUtils.lerp(row(j), row(j + 1), v - j)
  }

  // Break up chalky deposits around the waste. Abrasion dulls the middle
  // of each tread while the sheltered flanks retain more of their glaze.
  const sheen = new Uint8ClampedArray(size * size)
  const map = canvasMap(size, size, ctx => {
    const pixels = ctx.createImageData(size, size)
    for (let i = 0; i < sheen.length; i++) {
      const x = ((i % size + .5) / size - .5) * 560
      const z = ((Math.floor(i / size) + .5) / size - .5) * 560
      const patch = noise(x, z, 22), fleck = noise(x, z, 4), grit = r() - .5
      const mottling = patch + .65 * fleck + .25 * grit
      const foot = Math.exp(-((x / 146) ** 2 + ((Math.abs(z) - 190) / 38) ** 2))
      const radius = Math.hypot((x - 96) / 1.26, z) + 6 * mottling
      const scale = Math.exp(-(((radius - 49) / 13) ** 2)) * Math.max(0, .6 + mottling)
      const edge = Math.max(0, Math.abs(x) - 254, Math.abs(z) - 244) / 20
      const deposit = washer ? residue(x, z, mottling) : 0
      const wear = deposit + 32 * scale + 17 * foot + 22 * edge * (.7 + mottling)
      const tint = 10 * mottling + 5 * grit
      const p = 4 * i
      pixels.data[p] = 209 + tint - .8 * wear
      pixels.data[p + 1] = 205 + tint - wear
      pixels.data[p + 2] = 190 + tint - 1.23 * wear
      pixels.data[p + 3] = 255
      sheen[i] = radius < 37 ? 0 : 207 + 52 * mottling - 129 * scale - 95 * foot - 125 * edge - 3 * deposit
    }
    ctx.putImageData(pixels, 0, 0)
  })
  const specularMap = canvasMap(size, size, ctx => {
    const pixels = ctx.createImageData(size, size)
    for (let i = 0; i < sheen.length; i++) {
      pixels.data.fill(sheen[i], 4 * i, 4 * i + 3)
      pixels.data[4 * i + 3] = 255
    }
    ctx.putImageData(pixels, 0, 0)
  })
  specularMap.colorSpace = T.NoColorSpace
  const finish = new T.MeshPhongMaterial({ map, specularMap, vertexColors: true, shininess: 62, specular: '#898478' })
  finishes.set(flat, finish)
  return finish
}
