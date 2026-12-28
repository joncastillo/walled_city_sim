import * as T from 'three'
import { random } from '../../../../../../../../engine/objects'
import { canvasMap } from '../../../../../../../materials/canvas-map'

let finish: T.MeshPhongMaterial

export function panFinish() {
  if (finish) return finish
  const size = 512
  const r = random(761)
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
      const wear = 32 * scale + 17 * foot + 22 * edge * (.7 + mottling)
      const tint = 10 * mottling + 5 * grit
      const p = 4 * i
      pixels.data[p] = 209 + tint - .8 * wear
      pixels.data[p + 1] = 205 + tint - wear
      pixels.data[p + 2] = 190 + tint - 1.23 * wear
      pixels.data[p + 3] = 255
      sheen[i] = radius < 37 ? 0 : 207 + 52 * mottling - 129 * scale - 95 * foot - 125 * edge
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
  finish = new T.MeshPhongMaterial({ map, specularMap, vertexColors: true, shininess: 62, specular: '#898478' })
  return finish
}
