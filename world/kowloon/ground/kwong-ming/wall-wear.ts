import type * as T from 'three'
import { box } from '../../../../engine/objects'
import { tag } from '../../../../engine/tag'
import { crack, repair, spall } from '../../../../components/architecture/wall-decay'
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

// The blind east end of the north junction, faced straight on from the lane.
export function endWallWear(piece: T.Mesh) {
  const { depth, height } = (piece.geometry as T.BoxGeometry).parameters
  const half = depth / 2, foot = -height / 2 + .004
  plinth(piece, '-x', -half + .01, half - .01, foot, .24, 410)
  spall(piece, '-x', { u: -.52, v: .34, w: .62, h: .5, seed: 411 }, .014)
  spall(piece, '-x', { u: .42, v: -.72, w: .8, h: .46, seed: 412 }, .012)
  spall(piece, '-x', { u: .7, v: .92, w: .3, h: .24, seed: 413 }, .01)
  repair(piece, '-x', { u: -.3, v: -.98, w: .56, h: .36, seed: 414 })
  crack(piece, '-x', [.12, height / 2 - .02], [.34, -.18], 415, .009)
  crack(piece, '-x', [.25, .62], [.58, .36], 416, .006)
}

// The washing corner: splash has rotted the foot of all three walls. The gate and warning stay clear.
export function standpipeWear(back: T.Mesh, sides: T.Mesh[]) {
  plinth(back, '-z', 1.3, 1.93, -1.585, .3, 500)
  plinth(back, '-z', -1.93, -1.43, -1.585, .3, 501)
  spall(back, '-z', { u: 1.63, v: -.86, w: .46, h: .42, seed: 502 }, .013)
  spall(back, '-z', { u: 1.6, v: .78, w: .34, h: .3, seed: 503 }, .01)
  crack(back, '-z', [1.52, 1.5], [1.72, .98], 504, .007)
  for (const [i, piece] of sides.entries()) {
    const inward = i ? '-x' : '+x', flip = i ? -1 : 1
    plinth(piece, inward, -.43, .43, -1.58, .32, 510 + i)
    spall(piece, inward, { u: .03 * flip, v: -.86, w: .52, h: .46, seed: 512 + i }, .014)
    spall(piece, inward, { u: -.08 * flip, v: .22 + i * .2, w: .36, h: .42, seed: 514 + i }, .012)
    crack(piece, inward, [.2 * flip, 1.3], [-.02 * flip, .55], 516 + i, .007)
  }
}
