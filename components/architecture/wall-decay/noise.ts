import * as T from 'three'

// Smooth value noise, so that neighbouring points of an edge move together.
export function noise(x: number, y: number) {
  const hash = (a: number, b: number) => { const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return n - Math.floor(n) }
  const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j
  const s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b)
  return T.MathUtils.lerp(T.MathUtils.lerp(hash(i, j), hash(i + 1, j), s), T.MathUtils.lerp(hash(i, j + 1), hash(i + 1, j + 1), s), t)
}
