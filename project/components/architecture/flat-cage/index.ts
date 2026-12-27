import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'
import { aged } from '../../../materials/oxidation'

// A shallow barred balcony: close upright bars on a welded frame, rails, a roof of the same and a thin slab.
// Origin: middle of the slab's top where it meets the wall; it faces +z. `stand` holds it off the wall on stubs,
// clear of the pipes that climb behind.
export function flatCage({ width, height, depth, seed, paint = '#5c574c', slab = '#77746a', stand = 0, bars = .075, sheet = false }:
  { width: number, height: number, depth: number, seed: number, paint?: string, slab?: string, stand?: number, bars?: number, sheet?: boolean }) {
  const g = new T.Group(), r = random(seed * 31 + 7)
  const iron = aged(paint), rust = aged('#5a3a28'), stone = aged(slab)
  const w = width / 2, back = stand, front = stand + depth
  box(g, [0, -.035, back + depth / 2], [width + .06, .07, depth], stone)
  box(g, [0, -.1, back + depth * .4], [width - .02, .055, depth * .6], rust)
  for (const s of [-1, 1]) {
    // Brackets to the wall under the slab.
    rod(g, [s * (w - .08), -.34, .008], [s * (w - .08), -.1, front - .09], .014, rust, 6)
    rod(g, [s * (w - .08), -.075, .008], [s * (w - .08), -.075, back + .03], .016, rust, 6)
    box(g, [s * (w - .08), -.34, .008], [.05, .09, .014], rust)
  }
  const posts: [number, number][] = [[-w, front], [w, front], [-w, back + .02], [w, back + .02]]
  for (const [x, z] of posts) box(g, [x, height / 2 + .002, z], [.028, height, .028], iron)
  if (sheet) {
    // Ribbed steel sheet on the lower two thirds, rusting from the foot.
    const high = height * .62
    box(g, [0, high / 2 + .006, front - .012], [width - .03, high, .01], iron)
    for (let x = -w + .05; x < w - .03; x += .055) box(g, [x, high / 2 + .006, front - .002], [.018, high - .012, .01], x > 0 && r() < .2 ? rust : iron)
    for (const s of [-1, 1]) box(g, [s * (w - .004), high / 2 + .006, back + depth / 2], [.008, high, depth - .06], iron)
  }
  for (let x = -w + bars; x < w - bars / 2; x += bars) rod(g, [x, .004, front], [x + (r() - .5) * .008, height - .004, front], .0055, r() < .2 ? rust : iron, 6)
  for (const s of [-1, 1]) for (let z = back + .1; z < front - .05; z += bars * 1.3) rod(g, [s * w, .004, z], [s * w, height - .004, z], .0055, iron, 6)
  for (const y of [.03, height * .36, height * .62, height - .012]) {
    box(g, [0, y, front + .012], [width + .03, .024, .007], iron)
    for (const s of [-1, 1]) box(g, [s * (w + .0175), y, back + depth / 2], [.006, .022, depth - .02], iron)
  }
  // The roof: bars front to back and a rail against the wall.
  for (let x = -w; x <= w + .001; x += bars * 1.6) rod(g, [x, height + .016, back + .01], [x, height + .016, front + .01], .0055, iron, 6)
  box(g, [0, height + .016, back + .03], [width, .024, .024], iron)
  return g
}
