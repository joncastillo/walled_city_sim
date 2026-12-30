import assert from 'node:assert/strict'
import test from 'node:test'
import { smoothLid } from '../components/characters/people/smooth-lid.ts'

test('early convergence preserves every atlas byte from the original 300 passes', () => {
  for (const width of [8, 35, 72]) {
    const holes = [], stride = width * 4
    const original = Uint8ClampedArray.from({ length: width * stride }, (_, i) => (i * 31 + i * i) % 256)
    const actual = original.slice()
    for (let y = 1; y < width - 1; y++) for (let x = 1; x < width - 1; x++) {
      if (x + y < width) holes.push(y * stride + x * 4)
    }
    for (let pass = 0; pass < 300; pass++) for (const i of holes) for (let j = i; j < i + 3; j++) {
      original[j] = (original[j - 4] + original[j + 4] + original[j - stride] + original[j + stride] + 2) >> 2
    }
    smoothLid(actual, holes, width)
    assert.deepEqual(actual, original)
  }
})
