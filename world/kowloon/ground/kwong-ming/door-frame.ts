import type * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'
import { tag } from '../../../../engine/tag'
import { aged } from '../../../../materials/oxidation'

// The repair stall's doorway: a timber frame with stops and hinge straps, and an iron nosing on the step.
export function repairFrame(g: T.Group, from: number, to: number) {
  const wood = aged('#5c4330'), iron = aged('#4d4038'), r = random(565)
  const put = (at: [number, number, number], size: [number, number, number], finish = wood) =>
    tag(box(g, at, size, finish), 'lane-wall-plaster')
  const mid = (from + to) / 2, wide = to - from
  for (const [z, inward] of [[from, 1], [to, -1]]) {
    put([1.485, 1.089, z + inward * .03], [.05, 2.022, .06])
    put([1.53, 1.089, z + inward * .07], [.03, 2.022, .022])
  }
  put([1.485, 2.07, mid], [.056, .075, wide - .006])
  for (const y of [.36, 1.05, 1.74]) {
    put([1.455, y, from + .03], [.008, .11, .038], iron)
    tag(rod(g, [1.448, y - .06, from + .062], [1.448, y + .06, from + .062], .008, iron, 8), 'lane-wall-plaster')
  }
  put([1.495, .083, mid], [.04, .012, wide - .1], iron)
  for (let z = from + .12; z < to - .08; z += .16)
    tag(rod(g, [1.49, .089, z], [1.49, .095, z + r() * .004], .008, iron, 8), 'lane-wall-plaster')
}
