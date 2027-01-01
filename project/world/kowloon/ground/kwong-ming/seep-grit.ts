import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

// One tile covers about 5 cm. Coarse islands of scale break up into fine grit
// and dark pits. Use the same grains for the colour and the surface relief.
export function grit() {
  const size = 256, r = random(730)
  const field = new Float32Array(size * size)
  for (let n = 8; n <= size; n *= 2) {
    const grid = Float32Array.from({ length: n * n }, () => r() - .5)
    const at = (x: number, y: number) => grid[(y % n) * n + x % n]
    for (let i = 0; i < field.length; i++) {
      const u = (i % size) * n / size, v = Math.floor(i / size) * n / size
      const x = Math.floor(u), y = Math.floor(v)
      const row = (k: number) => T.MathUtils.lerp(at(x, k), at(x + 1, k), u - x)
      field[i] += T.MathUtils.lerp(row(y), row(y + 1), v - y)
    }
  }
  const map = canvasMap(size, size, c => {
    const pixels = c.createImageData(size, size)
    field.forEach((value, i) => {
      const pit = 1 - T.MathUtils.smoothstep(value, -.92, -.62)
      const tone = 203 + value * 49 - pit * 58 + (r() - .5) * 39
      pixels.data.set([tone, tone, tone, 255], i * 4)
    })
    c.putImageData(pixels, 0, 0)
  })
  map.colorSpace = T.NoColorSpace
  return map
}

// Split only the UV seam after averaging normals. Follow the profile over the lip
// and back into the bore, so the broken face gets as much grain as the barrel.
export function wrapIron(iron: T.BufferGeometry, around: number, rows: number) {
  const p = iron.attributes.position, uv: number[] = []
  const a = new T.Vector3(), b = new T.Vector3()
  let distance = 0
  for (let row = 0; row < rows; row++) {
    const start = row * around
    if (row) {
      let length = 0
      for (let i = start; i < start + around; i++) {
        length += a.fromBufferAttribute(p, i).distanceTo(b.fromBufferAttribute(p, i - around))
      }
      distance += length / around
    }
    for (let i = 0; i < around; i++) uv.push(i * 4 / around, distance * 19)
  }
  uv.push(0, distance * 19)
  for (const name of ['position', 'color', 'normal']) {
    const attribute = iron.attributes[name]
    const data = new Float32Array((p.count + rows) * 3)
    data.set(attribute.array)
    for (let k = 0; k < rows; k++) {
      a.fromBufferAttribute(attribute, k * around).toArray(data, (p.count + k) * 3)
    }
    iron.setAttribute(name, new T.BufferAttribute(data, 3))
  }
  for (let k = 0; k < rows; k++) uv.push(4, uv[k * around * 2 + 1])
  const indices = iron.index!.array
  for (let i = 0; i < indices.length; i += 3) {
    if (![0, 1, 2].some(j => indices[i + j] % around === around - 1)) continue
    for (let j = i; j < i + 3; j++) {
      if (indices[j] < rows * around && indices[j] % around === 0) indices[j] = p.count + indices[j] / around
    }
  }
  iron.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
}

export function projectGrit(geometry: T.BufferGeometry, mortar: boolean) {
  const p = geometry.attributes.position, uv: number[] = []
  for (let i = 0; i < p.count; i++) {
    const across = mortar ? p.getZ(i) : p.getZ(i) + p.getY(i) * .7
    uv.push(across * 21, p.getX(i) * 21)
  }
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
}
