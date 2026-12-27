import test from 'node:test'
import assert from 'node:assert/strict'
import { dropLattices, fbm, hash } from '../materials/lattice-noise.ts'

// The plain sum, which hashes every corner each time.
function noise(x, y, px, py, seed) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi
  const at = (i, j) => hash(((i % px) + px) % px, ((j % py) + py) % py, seed)
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy)
  return (at(xi, yi) * (1 - u) + at(xi + 1, yi) * u) * (1 - v) + (at(xi, yi + 1) * (1 - u) + at(xi + 1, yi + 1) * u) * v
}
function plain(u, v, n, m, seed, octaves = 4) {
  let sum = 0, amp = .5, total = 0
  for (let o = 0; o < octaves; o++) {
    sum += amp * noise(u * n, v * m, n, m, seed + o * 17)
    total += amp; amp *= .55; n *= 2; m *= 2
  }
  return sum / total
}
// Sizes, seeds and octaves the finishes use.
const uses = [[160, 104, 3, 3], [6, 4, 7], [14, 9, 11, 5], [48, 2, 31], [240, 160, 37, 3], [3, 3, 79, 6], [96, 6, 101, 3], [2, 2, 97, 3], [80, 54, 115, 4]]

test('the kept corners give exactly the plain sum', () => {
  dropLattices()
  for (const [n, m, seed, octaves] of uses) for (let k = 0; k < 4000; k++) {
    // Inside the picture, on its edges and beyond them.
    const u = k < 3000 ? (k * 0.6180339887) % 1 : (k - 3500) / 250, v = k < 3000 ? (k * 0.7548776662) % 1 : (3500 - k) / 125
    assert.ok(Object.is(fbm(u, v, n, m, seed, octaves), plain(u, v, n, m, seed, octaves)), [u, v, n, m, seed, octaves].join())
  }
})

test('more finishes than fit in the store still come out the same', () => {
  dropLattices()
  for (let seed = 0; seed < 12; seed++) for (let k = 0; k < 50; k++)
    assert.equal(fbm(k / 50, .3, 240, 160, seed, 4), plain(k / 50, .3, 240, 160, seed, 4))
})
