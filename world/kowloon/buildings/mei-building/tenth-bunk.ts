// The family of four on 10/F: cream over pale green oil paint, a printed lino, a lower-school child's papers over
// the desk, tiles by the stove, the earth god by the door and newsprint pasted against the damp behind the beds.
// Room metres: x 0 to 3.3 east, z 0 to 5.08 south, with the washroom box in the south-east corner. All inferred.
import type * as T from 'three'
import { bag, block, broomAt, carton, doorFrame, doorLeaf, finish, hookRail, onWall, papers, photo, riceBin, sandals, sheet, shirt, shrine,
  socket, splashback, switchRun, thermos } from './flat-kit'
import type { Face } from './flat-shell'
import type { Shell } from './tenth-shell'
import { tenthWindow } from './tenth-window'

const north: Face = { from: [0, 0], to: [3.3, 0], seed: 101, holes: [{ u: [.7, 1.55], h: [0, 2.05] }],
  marks: [{ kind: 'hands', u: 1.66, h: 1.15, w: .3, t: .5 }, { kind: 'rub', u: 1.9, h: .75, w: .7, t: .2 }, { kind: 'damp', u: 3.05, h: 2.25, w: .6, t: .5 }] }
const east: Face = { from: [3.3, 0], to: [3.3, 3.83], seed: 102, holes: [{ u: [.13, .98], h: [0, 2.05] }],
  marks: [{ kind: 'grease', u: 1.75, h: 1.5, w: 1, t: 1.1 }, { kind: 'soot', u: 1.75, h: 2.15, w: .9, t: .8 }, { kind: 'hands', u: 1.08, h: 1.1, w: .25, t: .5 }] }
const washNorth: Face = { from: [3.3, 3.83], to: [2.1, 3.83], seed: 103, holes: [{ u: [.24, .96], h: [0, 2.05] }],
  marks: [{ kind: 'damp', u: 1.1, h: .2, w: .4, t: .5 }, { kind: 'hands', u: .14, h: 1.1, w: .2, t: .4 }] }
const washWest: Face = { from: [2.1, 3.83], to: [2.1, 5.08], seed: 104, marks: [{ kind: 'damp', u: .5, h: .25, w: 1, t: .6 }] }
const south: Face = { from: [2.1, 5.08], to: [0, 5.08], seed: 105, holes: [{ u: [.56, 1.72], h: [1.78, 2.15] }],
  marks: [{ kind: 'damp', u: 1.1, h: 1.55, w: .9, t: .5 }, { kind: 'rub', u: 1.6, h: .7, w: .8, t: .3 }] }
const west: Face = { from: [0, 5.08], to: [0, 0], seed: 106,
  marks: [{ kind: 'rub', u: 1, h: .65, w: 1.7, t: .3 }, { kind: 'rub', u: 2.9, h: 1.55, w: 1.6, t: .35 }, { kind: 'damp', u: 3.9, h: .35, w: .8, t: .7 }, { kind: 'damp', u: .5, h: 2.3, w: .9, t: .45 }] }

function fitOut(g: T.Group) {
  const n = onWall(g, north), e = onWall(g, east), wn = onWall(g, washNorth), ww = onWall(g, washWest), s = onWall(g, south), w = onWall(g, west)

  // North: the way through to the corner room, and the child's corner over the desk.
  doorFrame(n, .7, 1.55)
  switchRun(n, .58, 1.32, 2.52)
  socket(n, 1.68, .92)
  sheet(n, 1.77, 1.62, .27, .2, .03, papers.award)
  sheet(n, 2.07, 1.5, .2, .26, -.07, papers.drawing, .03)
  sheet(n, 1.74, 1.36, .22, .17, -.04, papers.drawing)

  // East: the door to the landing, the earth god beside it, and the stove's tiles.
  doorFrame(e, .13, .98, 2.05, '#5a4630', 'right')
  doorLeaf(e, .13, .98, 2.05, '#6f7c62')
  shrine(e, 1.19, 0)
  sheet(e, 1.17, 1.62, .22, .34, .01, papers.calendar)
  switchRun(e, 1.07, 1.24, 1.4)
  splashback(e, 1.38, 2.52, .78, 1.5, 11)
  sheet(e, 2.95, 1.8, .62, .42, -.015, papers.scenery)
  const hooks = hookRail(e, 3.6, 1.72, .36, 2)
  bag(e, hooks[0], '#4c6a74')
  shirt(e, hooks[1], '#6d5a46', .62)
  sandals(g, 3.05, .42, -Math.PI / 2 + .15, '#2f5d74')
  sandals(g, 3.0, .82, -Math.PI / 2 - .2, '#a4484a')

  // The washroom box: its door, and a broom in the angle.
  doorFrame(wn, .24, .96, 2.05, '#5d6b58', 'none')
  broomAt(ww, .14)

  // South: the high window over the lower bunk.
  tenthWindow(s, { u: [.56, 1.72], h: [1.78, 2.15], cloth: ['#8a3f38', '#e3d6b4'], paint: '#56705f', hinge: 'right', seed: 1041 })
  sheet(s, 1.55, 1.04, .42, .56, .025, papers.newsprint(3), .02)
  sheet(s, 1.93, .98, .3, .5, -.04, papers.newsprint(8))
  const towels = hookRail(s, .3, 1.45, .36, 3)
  shirt(s, towels[1], '#a9a28c', .5)

  // West: newsprint behind the beds, photographs and prints above the slung one.
  for (const [u, up, turn, seed] of [[.3, .93, .02, 1], [.76, 1.0, -.03, 2], [1.24, .9, .015, 5], [1.7, .97, -.02, 6]] as const) sheet(w, u, up, .44, .58, turn, papers.newsprint(seed), .025)
  sheet(w, 2.35, .86, .46, .6, .03, papers.newsprint(4))
  sheet(w, 3.3, .8, .44, .56, -.05, papers.newsprint(7), .04)
  sheet(w, 2.45, 1.95, .5, .36, .02, papers.scenery, .02)
  photo(w, 3.02, 1.92, .2, .15, 4, .02)
  photo(w, 3.28, 1.86, .12, .16, 1, -.03)
  photo(w, 3.07, 2.13, .15, .11, 2)
  sheet(w, 3.62, 1.85, .2, .28, -.04, papers.drawing, .03)
  sheet(w, 5.0, 1.62, .1, .62, 0, papers.couplet('出入平安'), 0)

  // On the floor: what has no other place.
  riceBin(g, 1.9, 4.88)
  carton(g, [1.9, 0, .2], [.38, .24, .3], .06)
  thermos(g, 3.13, 0, 3.55, '#9c2f28')
  sandals(g, 1.0, 3.5, Math.PI / 2 + .2, '#3f6a4a')
  sandals(g, .98, 4.35, Math.PI / 2 - .15, '#8a5a2c')
  // The child's exercise books, left on the floor by the desk.
  for (const [i, colour] of ['#3c5a7a', '#9a5a3a', '#c2b48a'].entries()) block(g, [2.25 + i * .03, .009 + i * .006, .62 + i * .02], [.15, .005, .21], finish(colour, .9), .3 + i * .4)
}

export const bunkShell: Shell = {
  faces: [north, east, washNorth, washWest, south, west],
  scheme: { upper: '#cbbf98', dado: '#6d8a6d', rail: 1.14, old: '#87a0a0', render: '#8a8476' },
  area: { size: [3.3, 5.08], rects: [[0, 3.3, 0, 3.83], [0, 2.1, 3.83, 5.08]] },
  floor: { kind: 'lino', seed: 201, colours: ['#8d5238', '#a98d60'], path: [[3.0, .55], [1.9, 1.2], [2.3, 2.6], [2.6, 3.8], [1.1, .3]],
    spills: [[2.75, 1.8, .45, '#2c1a06'], [1.45, 4.55, .45, '#1c2420'], [2.7, 3.6, .35, '#20261f']] },
  leaks: [[2.9, .5, .55], [.6, 4.5, .45]], soot: [[3.0, 1.8, .9]],
  switchTop: [.58, .02], fitOut,
}
