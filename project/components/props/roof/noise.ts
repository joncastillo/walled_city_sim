const hash = (x: number, z: number) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s) }
export const noise = (x: number, z: number) => {
  const i = Math.floor(x), k = Math.floor(z), u = x - i, v = z - k, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v)
  const low = hash(i, k) + (hash(i + 1, k) - hash(i, k)) * a, high = hash(i, k + 1) + (hash(i + 1, k + 1) - hash(i, k + 1)) * a
  return low + (high - low) * b
}
export const fbm = (x: number, z: number) => noise(x, z) * .5 + noise(x * 2.1 + 7, z * 2.1 + 3) * .27 + noise(x * 4.7 + 1, z * 4.7 + 9) * .15 + noise(x * 13, z * 13) * .08
