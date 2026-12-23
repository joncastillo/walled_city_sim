import type * as T from 'three'
import { box } from '../../../../engine/objects'
import { tag } from '../../../../engine/tag'
import { crack, spall } from '../../../../components/architecture/wall-decay'
import { plinth } from '../../../../components/architecture/wall-decay/plinth'
import { wallFinish } from '../../../../materials/wall-finish'

// Where each lane wall has failed. All damage is invented; positions keep clear of fittings.
// u runs right as seen from the lane and v up, in metres from the middle of the face.

// The postman's recesses: a cast lintel over each steel door, a damp course and lifted coat.
export function recessWear(g: T.Group, piece: T.Mesh, side: number, length: number, index: number) {
  const inward = side < 0 ? '+x' : '-x', half = length / 2, seed = (side < 0 ? 310 : 340) + index * 7
  const tint = '#565048'
  plinth(piece, inward, -half + .006, half - .006, -1.615, .19, seed, tint)
  if (length < .4) return
  // The west bay's far piece carries the door number: leave its upper coat whole.
  if (side > 0 || index) spall(piece, inward, { u: (index ? -.12 : .1) * side, v: .98, w: Math.min(.36, length * .45), h: .24, seed: seed + 1, tint }, .012)
  spall(piece, inward, { u: (index ? .1 : -.14) * side, v: -1.12, w: Math.min(.46, length * .5), h: .3, seed: seed + 2, tint }, .01)
  crack(piece, inward, [(index ? .2 : -.18) * side, 1.55], [(index ? .02 : .04) * side, .92], seed + 3)
}

export function recessLintel(g: T.Group, face: number, side: number, door: number) {
  const cast = wallFinish('cement', 95, '#847e72', 1.3)
  tag(box(g, [face - side * .014, 2.375, door], [.028, .15, 1.08], cast), 'lane-recess-wall')
  for (const z of [-.49, .49])
    tag(box(g, [face - side * .008, 1.16, door + z], [.016, 2.29, .07], cast), 'lane-recess-wall')
}
