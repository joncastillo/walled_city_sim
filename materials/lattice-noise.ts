// Fractal value noise that repeats over the unit square, for finishes painted in code.
//
// Each cell corner has a random number, worked out from its place by a hash. A picture asks for the same corners
// many times over, so they are kept. On 2026-12-24 hashing them again for every texel took about 25 s of the
// loading screen. The numbers are exactly those of the plain sum; tools-project/lattice-noise.test.mjs checks that.

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }
export const mix = (a: number[], b: number[], t: number) => [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * t)

export const hash = (x: number, y: number, s: number) => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1442695041)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295
}

// The corners of one octave, filled in as they are asked for. NaN marks one not yet worked out.
type Octave = { across: number, down: number, seed: number, corners: Float64Array }
type Sum = { n: number, m: number, seed: number, octaves: Octave[] }
let sums = new Map<number, Sum[]>(), kept = 0
// At most 32 MB of corners. Past that they are dropped and worked out again.
const most = 4e6

// Frees the corners. The next picture works out its own.
export function dropLattices() { sums = new Map(); kept = 0 }

function sumOf(n: number, m: number, seed: number, count: number) {
  const key = (seed * 1024 + n) * 1024 + m
  let list = sums.get(key)
  // Two sums may share a key, so what they were made for is checked.
  const known = list?.find(sum => sum.n === n && sum.m === m && sum.seed === seed && sum.octaves.length === count)
  if (known) return known
  const octaves: Octave[] = []
  let cells = 0
  for (let o = 0; o < count; o++) {
    const across = n * 2 ** o, down = m * 2 ** o
    cells += across * down
    octaves.push({ across, down, seed: seed + o * 17, corners: new Float64Array(across * down).fill(NaN) })
  }
  if (kept + cells > most) { dropLattices(); list = undefined }
  kept += cells
  const sum = { n, m, seed, octaves }
  if (list) list.push(sum)
  else sums.set(key, [sum])
  return sum
}

function corner(octave: Octave, i: number, j: number) {
  const { across, down, corners } = octave
  if (i < 0 || i >= across) i = ((i % across) + across) % across
  if (j < 0 || j >= down) j = ((j % down) + down) % down
  const at = j * across + i, value = corners[at]
  return value === value ? value : corners[at] = hash(i, j, octave.seed)
}

// 'n' by 'm' whole cells at the first octave; each further octave has twice as many.
export function fbm(u: number, v: number, n: number, m: number, seed: number, count = 4) {
  const { octaves } = sumOf(n, m, seed, count)
  let sum = 0, amp = .5, total = 0
  for (let o = 0; o < count; o++) {
    const octave = octaves[o], x = u * octave.across, y = v * octave.down
    const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j
    const a = fx * fx * (3 - 2 * fx), b = fy * fy * (3 - 2 * fy)
    sum += amp * ((corner(octave, i, j) * (1 - a) + corner(octave, i + 1, j) * a) * (1 - b)
      + (corner(octave, i, j + 1) * (1 - a) + corner(octave, i + 1, j + 1) * a) * b)
    total += amp
    amp *= .55
  }
  return sum / total
}
