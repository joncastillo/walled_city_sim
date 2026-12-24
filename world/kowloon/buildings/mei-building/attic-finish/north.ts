// The window wall: a short curtain Mei can pull across, and her own drawings taped up beside the ladder.
import type * as T from 'three'
import { block, curtain, finish, onWall, papers, sheet } from '../flat-kit'
import { walls } from './plan'

export function north(g: T.Object3D) {
  const w = onWall(g, walls.north), tape = finish('#c9ae6c', .5)
  curtain(w, .9, 1.3, 2.19, .98, '#c9a84e', '#7c3a30')
  for (const [x, y, wide, tall, turn] of [[.34, 1.56, .28, .22, .05], [.58, 1.3, .2, .16, -.08], [.26, 1.24, .18, .14, .02]]) {
    sheet(w, x, y, wide, tall, turn, papers.drawing)
    for (const s of [-1, 1]) block(w, [x + s * wide * .4, y + tall / 2 - .004, .012], [.045, .018, .002], tape).rotation.z = turn - s * .7
  }
}
