// The old resident's room on 8/F: green wash below cream, printed lino, and what a parent, a grown child and a
// grandchild have put on the walls. The furniture is the room's own list. Room metres: x 0 to 3.3 east, z 0 to 5.08
// south, with the washroom box in the south-east corner. All inferred.
import * as T from 'three'
import { add, bag, block, bar, cord, doorFrame, finish, hat, hookRail, onWall, papers, photo, riceBin, sandals, sheet, shirt,
  socket, splashback, switchRun } from './flat-kit'
import { portraitFrame } from './eighth-papers'
import type { Face } from './flat-shell'
import type { Shell } from './tenth-shell'

const north: Face = { from: [0, 0], to: [3.3, 0], seed: 831,
  marks: [{ kind: 'damp', u: .25, h: 2.2, w: .8, t: .7 }, { kind: 'rub', u: 1.2, h: 1.05, w: 1, t: .25 }, { kind: 'hands', u: 1.75, h: 1.1, w: .3, t: .5 }] }
const east: Face = { from: [3.3, 0], to: [3.3, 3.83], seed: 832, holes: [{ u: [.35, 1.2], h: [0, 2.05] }],
  marks: [{ kind: 'hands', u: 1.3, h: 1.2, w: .2, t: .5 }, { kind: 'grease', u: 1.75, h: 1.45, w: 1, t: 1 }, { kind: 'soot', u: 1.75, h: 2.1, w: 1.1, t: .8 }, { kind: 'rub', u: 2.6, h: .85, w: .8, t: .3 }] }
const washNorth: Face = { from: [3.3, 3.83], to: [2.1, 3.83], seed: 833, holes: [{ u: [.24, .96], h: [0, 2.05] }],
  marks: [{ kind: 'damp', u: .12, h: .25, w: .3, t: .6 }, { kind: 'hands', u: 1.05, h: 1.1, w: .2, t: .4 }] }
const washWest: Face = { from: [2.1, 3.83], to: [2.1, 5.08], seed: 834, marks: [{ kind: 'damp', u: .6, h: .3, w: 1.1, t: .7 }] }
const south: Face = { from: [2.1, 5.08], to: [0, 5.08], seed: 835, holes: [{ u: [.05, 1.25], h: [.9, 2.15] }],
  marks: [{ kind: 'damp', u: .65, h: .55, w: 1.2, t: .6 }, { kind: 'rub', u: .9, h: .75, w: 1.2, t: .2 }] }
const west: Face = { from: [0, 5.08], to: [0, 0], seed: 836,
  marks: [{ kind: 'rub', u: 1, h: .75, w: 1.7, t: .3 }, { kind: 'rub', u: 2.9, h: 1.7, w: 1.6, t: .25 }, { kind: 'hands', u: 1.95, h: 1.1, w: .25, t: .5 }, { kind: 'damp', u: 4.9, h: 2.2, w: .6, t: .6 }] }

// The door standing open from its north jamb, its outer face, with the red paper, to the room.
function openDoor(g: T.Object3D) {
  const paint = finish('#667f6a', .45), panel = finish('#587060', .5), iron = finish('#37312b', .5, .6)
  const z = .39, mid = 2.9
  block(g, [mid, 1.02, z], [.8, 2.02, .036], paint)
  for (const [y, tall] of [[.52, .66], [1.46, .84]]) for (const s of [-1, 1]) block(g, [mid, y, z + s * .021], [.6, tall, .006], panel)
  block(g, [mid, .09, z + .0195], [.79, .14, .003], finish('#3d372a', .7, 0, 'wood'))
  for (const s of [-1, 1]) {
    add(g, new T.SphereGeometry(.022, 14, 10), finish('#a4843f', .35, .8), [2.57, 1.0, z + s * .045])
    bar(g, [2.57, 1.0, z], [2.57, 1.0, z + s * .04], .007, iron)
  }
  const w = new T.Group()
  w.position.set(0, 0, z + .026)
  g.add(w)
  sheet(w, mid, 1.55, .22, .22, Math.PI / 4, papers.fortune, 0).position.z = 0
}

function fitOut(g: T.Group) {
  const n = onWall(g, north), e = onWall(g, east), wn = onWall(g, washNorth), ww = onWall(g, washWest), s = onWall(g, south), w = onWall(g, west)
  openDoor(g)

  // North: the family over the leather cases.
  portraitFrame(n, 1.2, 1.78)
  photo(n, .82, 1.72, .2, .15, 3, .02)
  photo(n, .84, 1.93, .13, .17, 1, -.02)
  sheet(n, .4, 1.82, .34, .25, -.025, papers.award)
  // A joss holder and two cups on a bracket under the portrait.
  const red = finish('#7a2018', .4, 0, 'wood'), brass = finish('#a4843f', .35, .8)
  block(n, [1.2, 1.51, .05], [.3, .018, .09], red)
  for (const x of [1.09, 1.31]) block(n, [x, 1.47, .03], [.016, .07, .055], red)
  add(n, new T.CylinderGeometry(.03, .024, .035, 16), brass, [1.2, 1.537, .055])
  for (const [i, x] of [-.01, .003, .014].entries()) bar(n, [1.2 + x * .4, 1.553, .055], [1.2 + x, 1.66 - i * .012, .055], .0016, finish('#9a3a28', .8), 5)
  for (const x of [1.11, 1.29]) add(n, new T.CylinderGeometry(.018, .013, .03, 14), finish('#d8d5c6', .25, 0, 'china'), [x, 1.535, .055])

  // East: the door's frame, the switch beside it and tiles behind the one-ring stove.
  doorFrame(e, .35, 1.2, 2.05, '#4f6453')
  switchRun(e, 1.31, 1.32, 2.52)
  splashback(e, 1.4, 2.13, .72, 1.36, 83)
  socket(e, 2.3, 1.02)

  doorFrame(wn, .24, .96, 2.05, '#5d6b58')
  // The child's satchel on a nail by the washroom.
  bar(wn, [1.08, 1.5, 0], [1.08, 1.5, .05], .007, finish('#37312b', .5, .6))
  bag(wn, [1.08, 1.5, .045], '#2f4a68')
  const hooks = hookRail(ww, .62, 1.72, .7, 3)
  shirt(ww, hooks[0], '#44546a', .64)
  bag(ww, hooks[1], '#8a7650')
  shirt(ww, hooks[2], '#7c4a46', .48)
  hat(ww, 1.12, 1.95)

  sheet(s, 1.62, 1.55, .22, .34, -.015, papers.calendar)
  sheet(s, 1.93, 1.3, .1, .62, .01, papers.couplet('身體健康'), 0)

  // West: newspaper against the damp behind the beds, the child's pictures and a print by the clock.
  for (const [u, h, turn, seed] of [[2.25, .42, .02, 21], [2.68, .4, -.025, 22], [3.12, .43, .015, 23], [3.56, .41, -.01, 24]] as const)
    sheet(w, u, h, .43, .54, turn, papers.newsprint(seed), .025)
  sheet(w, 4.45, 1.45, .24, .19, .06, papers.drawing, .03)
  sheet(w, 4.72, 1.66, .22, .17, -.05, papers.drawing, .03)
  sheet(w, 2.88, 1.85, .48, .32, .012, papers.scenery, .02)

  // On the floor: rice, shoes inside the door, and the flex of the lamp's switch across the slab.
  riceBin(g, 3.11, 3.2)
  sandals(g, 2.95, 1.22, -1.5, '#2f5d74')
  sandals(g, 2.5, .62, -1.75, '#a4484a')
  const flex = finish('#4d4436', .7, 0, 'braid')
  cord(g, [[3.284, 2.45, 1.31], [3.27, 2.505, 1.31], [2.6, 2.49, 1.8], [1.95, 2.505, 2.2]], .0045, flex)
}

export const oldResidentShell: Shell = {
  faces: [north, east, washNorth, washWest, south, west],
  scheme: { upper: '#c6bc9a', dado: '#6f877a', rail: 1.04, old: '#9db0a4', render: '#8a857a' },
  area: { size: [3.3, 5.08], rects: [[0, 3.3, 0, 3.83], [0, 2.1, 3.83, 5.08]] },
  floor: { kind: 'lino', seed: 841, broken: 3, colours: ['#8a5f47', '#a08c68'], path: [[3.2, .8], [2.3, 1.2], [2.0, 2.4], [2.6, 3.6], [1.6, 3.4]],
    spills: [[2.95, 1.75, .4, '#2c1a06'], [2.7, 3.75, .35, '#14201c']] },
  leaks: [[.4, .5, .6], [2.8, 3.4, .4]], soot: [[2.95, 1.7, .9], [3.1, 3.55, .4]],
  switchTop: [0, 0], fitOut,
}
