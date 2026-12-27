import type * as T from 'three'
import { random } from '../../../../../engine/objects'
import { rubble } from '../../../../components/props/worn-stone'
import { tag } from '../../../../../engine/tag'

// Small pieces of broken coat lying along the foot of a wall, bunched where more has come away.
// from and to are [x, z] on the floor, in the parent's frame, and `out` the way from the wall into the room: the
// pieces spill that way only. Damage is invented.
export function crumbs(parent: T.Object3D, { from, to, out, floor, seed, doc = 'lane-stones' }:
  { from: [number, number], to: [number, number], out: [number, number], floor: number, seed: number, doc?: string }) {
  const r = random(seed), long = Math.hypot(to[0] - from[0], to[1] - from[1])
  for (let i = 0; i < Math.round(long * 34); i++) {
    const t = (Math.floor(r() * 4) + .5 + (r() - .5) * .8) / 4
    const radius = .004 + .016 * r() * r(), piece = rubble(radius, seed + i), spill = .06 * r() * r()
    piece.position.set(from[0] + (to[0] - from[0]) * t + out[0] * spill,
      floor + piece.userData.sink, from[1] + (to[1] - from[1]) * t + out[1] * spill)
    piece.rotation.y = r() * 6
    parent.add(tag(piece, doc))
  }
}
