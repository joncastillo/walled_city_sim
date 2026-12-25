// The south side: the outer wall either side of the wash rooms with its two windows, and the wash rooms' own
// painted brick walls, their door frames and light switches.
import type * as T from 'three'
import { doorFrame, hookRail, papers, bag, sheet, switchRun, windowFrame } from '../flat-kit'
import { paintedWall } from './face'
import { arris } from './relief'
import { block, deep, toiletDoors, wide, windows } from './plan'

export function south(g: T.Object3D) {
  const [west, east] = windows('south')
  // The outer wall east of the wash rooms, seen left to right from the east corner.
  const right = paintedWall(g, {
    from: [wide, deep], to: [block.east, deep], seed: 534, holes: [{ u: [wide - east.to, wide - east.from - .012], h: [east.sill, east.head] }],
    marks: [{ kind: 'damp', u: 1.6, h: .45, w: 1.3, t: .8 }, { kind: 'hands', u: .9, h: 1.0, w: .2, t: .4 }],
  })
  windowFrame(right, wide - east.to, wide - east.from - .012, east.sill, east.head, ['#3f6466', '#c9b06a'])
  const left = paintedWall(g, {
    from: [block.west, deep], to: [0, deep], seed: 535, holes: [{ u: [block.west - west.to, block.west - west.from], h: [west.sill, west.head] }],
    marks: [{ kind: 'damp', u: .5, h: .5, w: 1, t: .8 }, { kind: 'rub', u: 1.2, h: .7, w: 1.4, t: .35 }],
  })
  windowFrame(left, block.west - west.to, block.west - west.from, west.sill, west.head, null)
  // The wash rooms. Their front is seen from the table, left to right from their east end.
  const length = block.east - block.west, doors = toiletDoors.map(([a, b]) => [block.east - b, block.east - a] as [number, number]).sort((p, q) => p[0] - q[0])
  const front = paintedWall(g, {
    from: [block.east, block.front], to: [block.west, block.front], seed: 536, holes: doors.map(u => ({ u, h: [0, 2.05] })),
    marks: [{ kind: 'damp', u: .12, h: .3, w: .5, t: .6 }, { kind: 'damp', u: length - .12, h: .35, w: .5, t: .7 },
      ...doors.map(([a]) => ({ kind: 'hands' as const, u: a - .12, h: 1.15, w: .24, t: .6 }))],
  })
  for (const [a, b] of doors) doorFrame(front, a, b, 2.05, '#4d5f4c', 'right')
  for (const x of [block.west, block.east]) arris(g, x, block.front, x === block.west ? 1 : -1)
  switchRun(front, doors[0][0] - .13, 1.36, 2.5)
  sheet(front, (doors[0][1] + doors[1][0]) / 2, 1.62, .2, .46, .01, papers.couplet('出入平安'))
  const side = paintedWall(g, {
    from: [block.west, block.front], to: [block.west, deep], seed: 537,
    marks: [{ kind: 'damp', u: .8, h: .4, w: .8, t: .7 }, { kind: 'rub', u: .15, h: .9, w: .3, t: .8 }],
  })
  const [first, second] = hookRail(side, .62, 1.68, .64, 2)
  bag(side, first, '#a4523c')
  bag(side, second, '#4f6a78')
  paintedWall(g, {
    from: [block.east, deep], to: [block.east, block.front], seed: 538,
    marks: [{ kind: 'damp', u: .4, h: .45, w: .8, t: .8 }, { kind: 'rub', u: 1.1, h: .9, w: .3, t: .8 }],
  })
}
