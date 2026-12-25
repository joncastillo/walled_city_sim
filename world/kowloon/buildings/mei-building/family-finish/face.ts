// One painted wall face with its skirting board, and the group that fittings are placed on: u along, y up, out into the room.
import type * as T from 'three'
import { block, finish, onWall } from '../flat-kit'
import { frameOf, wallFace, type Face } from '../flat-shell'
import { scheme } from './plan'
import { liftedPaint } from './relief'

export function paintedWall(g: T.Object3D, face: Face) {
  wallFace(g, face, scheme)
  const w = onWall(g, face), board = finish('#3f3426', .6, 0, 'wood')
  let at = 0
  const run = (a: number, b: number) => { if (b - a > .03) block(w, [(a + b) / 2, .045, .006], [b - a - .002, .09, .014], board) }
  for (const hole of [...face.holes ?? []].filter(h => h.h[0] === 0).sort((p, q) => p.u[0] - q.u[0])) {
    run(at, hole.u[0] - .065)
    at = hole.u[1] + .065
  }
  run(at, frameOf(face).length)
  liftedPaint(w, face)
  return w
}
